import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Deriv8Logo from '../Deriv8Logo'
import LogoRings from '../LogoRings'
import Board from './Board'
import { attentionOf, dayOf, editEntry, exportRows, isOpen, kinds, lastTouch, progressOf, stageOf, stagesFor, toCsv, type Entry, type Kind } from './model'
import { ImportDialog, NewEntry, TeamDialog } from './Dialogs'
import EntryPanel from './EntryPanel'
import Login from './Login'
import { sampleEntries, useCrm } from './store'
import { Icon, StageDot, ago, download, dueLabel, ghost, iconButton, nameOf, primary, secondary, shell } from './ui'

type Tab = 'all' | Kind
const columns = 'lg:grid-cols-[2.75rem_minmax(0,1.5fr)_minmax(0,.6fr)_minmax(0,.95fr)_minmax(0,1.45fr)_6.75rem_1.25rem]'

// The list can be ordered by any of its columns. Entries with nothing in that column always come last.
const sorts = {
  company: { label: 'Company and contact', value: (entry: Entry) => nameOf(entry).toLowerCase() },
  owner: { label: 'Responsible', value: (entry: Entry) => entry.owner.toLowerCase() },
  stage: { label: 'Stage', value: (entry: Entry) => progressOf(entry) },
  next: { label: 'Next step', value: (entry: Entry) => isOpen(entry) ? entry.nextStepDue : '' },
  last: { label: 'Last contact', value: (entry: Entry) => lastTouch(entry) },
} as const
type SortKey = keyof typeof sorts
type Sort = { key: SortKey; down: boolean } | null
const viewKey = 'deriv8-crm-view'
const savedView = () => { try { return localStorage.getItem(viewKey) === 'board' ? 'board' : 'list' } catch { return 'list' } }
const entryInUrl = () => new URLSearchParams(window.location.search).get('entry') ?? ''

const sessionKey = 'deriv8-crm-session'
const inSession = () => { try { return sessionStorage.getItem(sessionKey) === '1' } catch { return false } }

/** The page at /internal: a mock sign-in first, then the CRM. Signing in lasts until the tab is closed. */
export default function CrmPage() {
  const [signedIn, setSignedIn] = useState(inSession)
  const sign = (on: boolean) => { setSignedIn(on); try { if (on) sessionStorage.setItem(sessionKey, '1'); else sessionStorage.removeItem(sessionKey) } catch { /* Sign-in then lasts until the page reloads. */ } }
  useEffect(() => {
    const title = document.title
    document.title = 'Deriv8 CRM'
    // An unlisted page: ask search engines not to index it.
    const robots = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex, nofollow' })
    document.head.append(robots)
    return () => { document.title = title; robots.remove() }
  }, [])
  return signedIn ? <Workspace onSignOut={() => sign(false)} /> : <Login onDone={() => sign(true)} />
}

/** Deriv8's internal CRM: one list of VCs, investors and clients, with a detail panel for notes and history. */
function Workspace({ onSignOut }: { onSignOut: () => void }) {
  const { data, problem, commit, undo, context } = useCrm()
  const [tab, setTab] = useState<Tab>('all')
  const [stage, setStage] = useState('')
  const [owner, setOwner] = useState('')
  const [attentionOnly, setAttentionOnly] = useState(false)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>(null)
  const [view, setView] = useState<'list' | 'board'>(savedView)
  const [openId, setOpenId] = useState(entryInUrl)
  const [dialog, setDialog] = useState<'' | 'new' | 'import' | 'team'>('')
  const [menu, setMenu] = useState(false)
  const [toast, setToast] = useState<{ text: string; undo?: boolean } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const today = dayOf(new Date())
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])

  useEffect(() => {
    const onPop = () => setOpenId(entryInUrl())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 7000)
    return () => clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    if (!menu) return
    const away = (event: Event) => { if (!(event instanceof KeyboardEvent ? event.key !== 'Escape' : menuRef.current?.contains(event.target as Node))) setMenu(false) }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', away)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', away) }
  }, [menu])

  // The entry in view is part of the address, so a link to it can be shared and Back closes it.
  const open = useCallback((id: string) => {
    const url = new URL(window.location.href)
    if (id) url.searchParams.set('entry', id); else url.searchParams.delete('entry')
    if (id && !entryInUrl()) window.history.pushState(null, '', url); else window.history.replaceState(null, '', url)
    setOpenId(id)
  }, [])

  const entries = useMemo(() => data.entries.filter(entry => !entry.deleted), [data.entries])
  const owners = useMemo(() => [...new Set([...data.team, ...entries.map(entry => entry.owner)].filter(Boolean))], [data.team, entries])
  const inTab = useMemo(() => entries.filter(entry => tab === 'all' || entry.kind === tab), [entries, tab])
  const stages = tab === 'all' ? [{ id: 'open', label: 'Open' }, { id: 'won', label: 'Won' }, { id: 'lost', label: 'Lost or passed' }] : stagesFor(tab)
  const inStage = (entry: Entry, id: string) => id === 'open' ? isOpen(entry) : entry.stage === id
  const attentionCount = inTab.filter(entry => attentionOf(entry, today).needed).length

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    const rank = (entry: Entry) => { const state = attentionOf(entry, today); return !isOpen(entry) ? 3 : state.flagged ? 0 : state.overdue ? 1 : 2 }
    return inTab.filter(entry => (!stage || inStage(entry, stage)) && (!owner || entry.owner === owner) && (!attentionOnly || attentionOf(entry, today).needed)
      && words.every(word => `${entry.company} ${entry.contact} ${entry.role} ${entry.email} ${entry.owner} ${entry.nextStep} ${entry.flagReason} ${entry.timeline.map(line => line.text).join(' ')}`.toLowerCase().includes(word)))
      .sort((a, b) => {
        const name = nameOf(a).localeCompare(nameOf(b))
        // Until a column is chosen: what needs attention first, then the soonest next step, then the latest contact.
        if (!sort) return rank(a) - rank(b) || (a.nextStepDue || '9').localeCompare(b.nextStepDue || '9') || lastTouch(b).localeCompare(lastTouch(a)) || name
        const [first, second] = [sorts[sort.key].value(a), sorts[sort.key].value(b)]
        if ((first === '') !== (second === '')) return first === '' ? 1 : -1
        const order = typeof first === 'number' ? first - (second as number) : first.localeCompare(second as string)
        return (sort.down ? -order : order) || name
      })
  }, [inTab, stage, owner, attentionOnly, query, today, sort])

  const current = entries.find(entry => entry.id === openId)
  const save = (entry: Entry) => commit(state => ({ ...state, entries: state.entries.map(item => item.id === entry.id ? entry : item) }))
  const filtered = !!(stage || owner || attentionOnly || query)
  // A column label sorts A to Z first, then Z to A, then returns to the default order.
  const sortBy = (key: SortKey) => setSort(now => now?.key !== key ? { key, down: false } : now.down ? null : { key, down: true })
  const show = (next: 'list' | 'board') => { setView(next); if (next === 'board') setStage(''); try { localStorage.setItem(viewKey, next) } catch { /* The choice simply is not remembered. */ } }
  const clear = () => { setStage(''); setOwner(''); setAttentionOnly(false); setQuery('') }
  const hasSample = entries.some(entry => entry.sample)
  const stamp = today
  const act = (run: () => void) => () => { setMenu(false); run() }
  const openCount = entries.filter(isOpen).length

  return <div className="narrative tone-daylight crm">
    <header className="sticky top-0 z-30 border-b border-(--e-line) bg-(--n-glass) backdrop-blur-md">
      <div className={`${shell} flex min-h-16 items-center gap-3`}>
        <a href={import.meta.env.BASE_URL} aria-label="Deriv8 website" className="inline-flex min-h-11 shrink-0 items-center"><Deriv8Logo className="h-5" darkInk /></a>
        <span className="border-l border-(--e-lineStrong) pl-3 text-sm font-medium">CRM <span className="ml-1 font-normal text-(color:--e-muted) max-sm:hidden">Internal</span></span>
        <span className="ml-auto" />
        <label className="flex items-center gap-2 text-sm text-(color:--e-muted) max-sm:hidden">
          <span className="max-md:sr-only">You are</span>
          <select value={data.me} onChange={event => commit(state => ({ ...state, me: event.target.value }))} className="crm-select min-h-11 max-w-32 rounded-full bg-transparent pr-7 pl-1 font-medium text-(color:--e-text) hover:text-(color:--e-accent)">
            <option value="">Choose name</option>
            {data.team.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <div ref={menuRef} className="relative">
          <button type="button" aria-label="Import, export and team" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(value => !value)} className={iconButton}><Icon name="more" size={20} /></button>
          {menu && <div role="menu" className="crm-modal absolute right-0 z-40 mt-1 grid w-64 rounded-2xl border border-(--e-line) bg-(--e-surface) p-1.5 shadow-[0_16px_40px_var(--e-panelShadow)]">
            <label className="mb-1 flex items-center justify-between gap-2 border-b border-(--e-line) px-3 pb-1 text-sm text-(color:--e-muted) sm:hidden">You are
              <select value={data.me} onChange={event => commit(state => ({ ...state, me: event.target.value }))} className="crm-select min-h-11 rounded-full bg-transparent pr-7 font-medium text-(color:--e-text)">
                <option value="">Choose name</option>
                {data.team.map(name => <option key={name}>{name}</option>)}
              </select>
            </label>
            {([
              ['Import spreadsheet or backup', () => setDialog('import')],
              ['Export as spreadsheet (CSV)', () => download(`deriv8-crm-${stamp}.csv`, `\uFEFF${toCsv(exportRows(entries))}`, 'text/csv;charset=utf-8')],
              ['Download backup', () => download(`deriv8-crm-backup-${stamp}.json`, JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 1), 'application/json')],
              ['Team', () => setDialog('team')],
              hasSample
                ? ['Remove sample data', () => { commit(state => ({ ...state, entries: state.entries.filter(entry => !entry.sample) })); setToast({ text: 'Sample data removed', undo: true }) }]
                : ['Load sample data', () => { commit(state => ({ ...state, entries: [...state.entries, ...sampleEntries(new Date())] })); setToast({ text: 'Sample data loaded. Remove it from this menu.', undo: true }) }],
              ['Sign out', onSignOut],
            ] as [string, () => void][]).map(([text, run]) => <button key={text} type="button" role="menuitem" onClick={act(run)} className="min-h-11 rounded-xl px-3 text-left text-sm hover:bg-(--e-hover)">{text}</button>)}
          </div>}
        </div>
        <button type="button" onClick={() => setDialog('new')} className={primary}><Icon name="plus" size={16} /><span>New<span className="max-sm:hidden"> entry</span></span></button>
      </div>
    </header>

    <main className="pb-24">
      <div className="daylight-hero border-b border-(--e-line)">
        <div className={`${shell} relative flex items-end justify-between gap-6 overflow-hidden pt-9 pb-7`}>
          <div>
            <h1 className="text-[clamp(2rem,4vw,2.75rem)] leading-[1.05] font-medium tracking-[-.03em]">Pipeline</h1>
            <p className="mt-2 text-[1.0625rem] text-(color:--e-muted)">
              {entries.length === 0 ? 'VCs, investors and clients in one place.' : <>{openCount} open {openCount === 1 ? 'conversation' : 'conversations'}{attentionCount > 0 && tab === 'all' ? <>, <span className="font-medium text-(color:--crm-warn)">{attentionCount} need{attentionCount === 1 ? 's' : ''} attention</span></> : ''}.</>}
            </p>
          </div>
          {entries.length > 0 && <div className="pointer-events-none -my-6 w-28 shrink-0 max-md:hidden"><LogoRings paused={false} still={still} rise /></div>}
        </div>
      </div>

      {problem && <div className={`${shell} mt-5`}><p role="alert" className="rounded-2xl border border-(--crm-warnLine) bg-(--crm-warnSoft) px-4 py-3 text-[.9375rem]">{problem}</p></div>}

      {entries.length === 0 ? <section className={`${shell} grid justify-items-center pt-14 text-center`}>
        <div className="w-44"><LogoRings paused={false} still={still} rise /></div>
        <h2 className="mt-8 text-2xl font-medium tracking-[-.02em]">Start with the first conversation</h2>
        <p className="mt-2 max-w-md text-[1.0625rem] leading-relaxed text-(color:--e-muted)">Add a VC, an investor or a possible client. Or bring in the spreadsheet the team uses today.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setDialog('new')} className={primary}><Icon name="plus" size={16} />New entry</button>
          <button type="button" onClick={() => setDialog('import')} className={secondary}>Import spreadsheet</button>
        </div>
        <button type="button" onClick={() => commit(state => ({ ...state, entries: [...state.entries, ...sampleEntries(new Date())] }))} className={`${ghost} mt-3 underline decoration-(--e-lineAccent) underline-offset-[5px]`}>See it with sample data</button>
      </section> : <div className={shell}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-6">
          <div role="tablist" aria-label="Type" className="-mx-1 flex max-w-full gap-1 overflow-x-auto px-1 py-1">
            {([['all', 'All'], ...kinds.map(kind => [kind.id, kind.plural])] as [Tab, string][]).map(([id, text]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setStage('') }}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium sm:px-4 ${tab === id ? 'bg-(--e-text) text-white' : 'text-(color:--e-muted) hover:bg-(--e-hover) hover:text-(color:--e-text)'}`}>
              {text}
              <span className={tab === id ? 'text-white/70' : 'text-(color:--n-second)'}>{entries.filter(entry => id === 'all' || entry.kind === id).length}</span>
            </button>)}
          </div>
          <div className="ml-auto flex w-full flex-wrap items-center gap-2 lg:w-auto">
            <div role="group" aria-label="View" className="flex rounded-full border border-(--e-lineStrong) bg-(--e-surface) p-1">
              {([['list', 'List'], ['board', 'Stages']] as const).map(([id, text]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => show(id)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium ${view === id ? 'bg-(--e-text) text-white' : 'text-(color:--e-muted) hover:text-(color:--e-text)'}`}><Icon name={id} size={16} />{text}</button>)}
            </div>
            <button type="button" aria-pressed={attentionOnly} onClick={() => setAttentionOnly(value => !value)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium ${attentionOnly ? 'border-(--crm-warn) bg-(--crm-warn) text-white' : 'border-(--e-lineStrong) bg-(--e-surface) hover:border-(--crm-warn)'}`}>
              <span className={attentionOnly ? '' : 'text-(color:--crm-warn)'}><Icon name="flag" size={16} fill /></span>Needs attention<span className={attentionOnly ? 'text-white/80' : 'text-(color:--e-muted)'}>{attentionCount}</span>
            </button>
            <select aria-label="Responsible" value={owner} onChange={event => setOwner(event.target.value)} className="crm-select min-h-11 rounded-full border border-(--e-lineStrong) bg-(--e-surface) pr-9 pl-4 text-sm font-medium hover:border-(--e-lineAccent)">
              <option value="">Everyone</option>
              {owners.map(name => <option key={name} value={name}>{name === data.me ? `${name} (you)` : name}</option>)}
            </select>
            <label className="relative min-w-40 flex-1 lg:w-56 lg:flex-none">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center text-(color:--e-muted)"><Icon name="search" size={16} /></span>
              <input type="search" aria-label="Search companies, people and notes" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search" className="min-h-11 w-full rounded-full border border-(--e-lineStrong) bg-(--e-surface) pr-4 pl-10 text-sm placeholder:text-(color:--n-second) hover:border-(--e-lineAccent)" />
            </label>
          </div>
        </div>

        {view === 'list' && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div role="group" aria-label="Stage" className="-mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1 py-1">
            {stages.map(item => {
              const count = inTab.filter(entry => inStage(entry, item.id)).length
              return <button key={item.id} type="button" aria-pressed={stage === item.id} onClick={() => setStage(stage === item.id ? '' : item.id)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[.8125rem] font-medium ${stage === item.id ? 'border-(--e-accent) bg-(--e-hover) text-(color:--e-accent)' : 'border-(--e-line) text-(color:--e-muted) hover:border-(--e-lineAccent) hover:text-(color:--e-text)'}`}>
                {item.id !== 'open' && <StageDot stage={item.id} />}{item.label}<span className={count ? 'text-(color:--e-text)' : ''}>{count}</span>
              </button>
            })}
          </div>
          <div className="ml-auto flex items-center gap-1 lg:hidden">
            <select aria-label="Sort by" value={sort?.key ?? ''} onChange={event => setSort(event.target.value ? { key: event.target.value as SortKey, down: false } : null)} className="crm-select min-h-10 rounded-full bg-transparent pr-7 pl-1 text-[.8125rem] font-medium text-(color:--e-muted)">
              <option value="">Sort: attention first</option>
              {(Object.keys(sorts) as SortKey[]).map(key => <option key={key} value={key}>Sort: {sorts[key].label.toLowerCase()}</option>)}
            </select>
            {sort && <button type="button" onClick={() => setSort({ ...sort, down: !sort.down })} aria-label={sort.down ? 'Descending. Switch to ascending' : 'Ascending. Switch to descending'} className={`${iconButton} !size-10 ${sort.down ? 'rotate-180' : ''}`}><Icon name="up" size={16} /></button>}
          </div>
        </div>}

        {view === 'list' && <div role="group" aria-label="Sort the list" className={`mt-4 hidden items-center gap-x-4 border-b border-(--e-lineStrong) pb-1 text-[.8125rem] text-(color:--e-muted) lg:grid ${columns}`}>
          <span />
          {(Object.keys(sorts) as SortKey[]).map(key => {
            const on = sort?.key === key
            return <button key={key} type="button" onClick={() => sortBy(key)} aria-label={`${sorts[key].label}: ${on ? sort.down ? 'sorted descending' : 'sorted ascending' : 'not sorted'}`}
              className={`crm-sort -ml-2 inline-flex min-h-9 w-fit items-center gap-1 rounded-full px-2 whitespace-nowrap hover:bg-(--e-hover) hover:text-(color:--e-text) ${on ? 'font-medium text-(color:--e-text)' : ''}`}>
              {sorts[key].label}<span className={`${on ? 'text-(color:--e-accent)' : 'crm-sort-hint'} ${on && sort.down ? 'rotate-180' : ''}`}><Icon name="up" size={14} /></span>
            </button>
          })}
          <span />
        </div>}
        {shown.length === 0 ? <div className="grid justify-items-center py-16 text-center">
          <p className="text-lg font-medium">Nothing matches</p>
          <p className="mt-1 text-(color:--e-muted)">{filtered ? 'Try a different search, or clear the filters.' : 'There are no entries of this type yet.'}</p>
          {filtered ? <button type="button" onClick={clear} className={`${secondary} mt-5`}>Clear filters</button> : <button type="button" onClick={() => setDialog('new')} className={`${secondary} mt-5`}><Icon name="plus" size={16} />New entry</button>}
        </div> : view === 'board' ? <Board entries={shown} tab={tab} today={today} onOpen={open} onMove={(entry, to) => save(editEntry(entry, { stage: to }, context()))} /> : <ul className="max-lg:mt-4 max-lg:border-t max-lg:border-(--e-lineStrong)">
          {shown.map(entry => <Row key={entry.id} entry={entry} today={today} onOpen={() => open(entry.id)} onChange={patch => save(editEntry(entry, patch, context()))} />)}
        </ul>}
        {shown.length > 0 && <p className="mt-4 flex flex-wrap items-center gap-x-3 text-[.8125rem] text-(color:--e-muted)">
          <span>{shown.length} of {entries.length} {entries.length === 1 ? 'entry' : 'entries'}{hasSample ? '. Includes sample data.' : ''}</span>
          {filtered && <button type="button" onClick={clear} className="min-h-9 font-medium text-(color:--e-accent) underline underline-offset-4">Clear filters</button>}
        </p>}
      </div>}
    </main>

    {current && <EntryPanel key={current.id} entry={current} owners={owners} today={today} context={context} onChange={save} onClose={() => open('')}
      onDelete={() => { commit(state => ({ ...state, entries: state.entries.map(item => item.id === current.id ? { ...item, deleted: true as const, updatedAt: new Date().toISOString() } : item) })); open(''); setToast({ text: `${nameOf(current)} deleted`, undo: true }) }} />}
    {dialog === 'new' && <NewEntry data={data} kind={tab === 'all' ? 'client' : tab} context={context} onClose={() => setDialog('')} onOpen={id => { setDialog(''); open(id) }}
      onAdd={entry => { commit(state => ({ ...state, entries: [...state.entries, entry] })); setDialog(''); clear(); setToast({ text: `${nameOf(entry)} added` }) }} />}
    {dialog === 'import' && <ImportDialog data={data} context={context} onClose={() => setDialog('')} onImport={(next, text) => { commit(state => ({ ...state, entries: next })); setDialog(''); setToast({ text, undo: true }) }} />}
    {dialog === 'team' && <TeamDialog data={data} onClose={() => setDialog('')} onSave={team => commit(state => ({ ...state, team, me: team.includes(state.me) ? state.me : '' }))} />}

    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] grid justify-items-center px-4">
      {toast && <div className="crm-modal pointer-events-auto flex items-center gap-1 rounded-full bg-(--e-text) py-1 pr-1.5 pl-5 text-sm text-white shadow-[0_12px_32px_#16234140]">
        <span className="py-2">{toast.text}</span>
        {toast.undo && <button type="button" onClick={() => { undo(); setToast(null) }} className="min-h-9 rounded-full px-3 font-medium text-[#ffe69a] hover:bg-white/10">Undo</button>}
        <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="grid size-9 place-items-center rounded-full hover:bg-white/10"><Icon name="close" size={14} /></button>
      </div>}
    </div>
  </div>
}

function Row({ entry, today, onOpen, onChange }: { entry: Entry; today: string; onOpen: () => void; onChange: (patch: Partial<Entry>) => void }) {
  const state = attentionOf(entry, today)
  const closed = !isOpen(entry)
  const touched = lastTouch(entry)
  return <li className={`crm-row relative grid grid-cols-[2.75rem_minmax(0,1fr)_1.25rem] items-center gap-x-4 gap-y-1.5 border-b border-(--e-line) py-3 lg:py-2 ${columns} ${closed ? 'text-(color:--e-muted)' : ''}`}>
    <button type="button" aria-pressed={entry.flagged} aria-label={entry.flagged ? `Clear flag on ${nameOf(entry)}` : `Flag ${nameOf(entry)} for attention`} title={entry.flagged ? entry.flagReason || 'Needs attention' : 'Flag for attention'}
      onClick={() => onChange({ flagged: !entry.flagged })} className={`relative z-10 grid size-11 place-items-center rounded-full hover:bg-(--crm-warnSoft) max-lg:self-start ${entry.flagged ? 'text-(color:--crm-warn)' : 'crm-quiet text-(color:--e-lineAccent) hover:text-(color:--crm-warn)'}`}>
      <Icon name="flag" fill={entry.flagged} />
    </button>
    <div className="min-w-0">
      <button type="button" onClick={onOpen} className="block max-w-full truncate text-left text-base font-medium text-(color:--e-text) after:absolute after:inset-0">{nameOf(entry)}</button>
      <p className="flex min-w-0 items-center gap-x-1.5 text-sm text-(color:--e-muted)">
        <span className="shrink-0">{kinds.find(kind => kind.id === entry.kind)!.label}</span>
        {(entry.company ? entry.contact : entry.role) && <span className="truncate">· {entry.company ? entry.contact : entry.role}{entry.company && entry.role && <span className="max-sm:hidden">, {entry.role}</span>}</span>}
        {entry.owner && <span className="shrink-0 lg:hidden">· {entry.owner}</span>}
      </p>
    </div>
    <span className="text-(color:--e-lineAccent) max-lg:row-start-1 max-lg:col-start-3 lg:order-last"><Icon name="chevron" size={16} /></span>
    <span className="truncate text-sm max-lg:hidden">{entry.owner || <span className="text-(color:--e-muted)">Unassigned</span>}</span>
    <label data-stage={entry.stage} className="crm-stage-tint relative z-10 flex w-full max-w-44 items-center gap-2 rounded-full pl-3 text-(color:--e-text) max-lg:col-start-2">
      <StageDot />
      <select aria-label={`Stage of ${nameOf(entry)}`} value={entry.stage} onChange={event => onChange({ stage: event.target.value })} className="crm-select min-h-9 min-w-0 flex-1 rounded-full bg-transparent pr-7 text-sm font-medium text-inherit">
        {stagesFor(entry.kind).map(stage => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
      </select>
    </label>
    <div className="min-w-0 text-sm max-lg:col-start-2">
      {entry.flagged && entry.flagReason && <p className="truncate font-medium text-(color:--crm-warn)">{entry.flagReason}</p>}
      {closed ? <span className="max-lg:hidden">{stageOf(entry).closed === 'won' ? 'Closed' : 'No longer active'}</span>
        : entry.nextStep ? <p className="flex min-w-0 items-baseline gap-2"><span className="truncate">{entry.nextStep}</span>
          {entry.nextStepDue && <span className={`shrink-0 text-[.8125rem] ${state.overdue ? 'font-medium text-(color:--crm-warn)' : 'text-(color:--e-muted)'}`}>{dueLabel(entry.nextStepDue, today)}</span>}</p>
          : <span className="text-(color:--n-second)">No next step</span>}
    </div>
    <span className={`text-sm max-lg:col-start-2 max-lg:text-[.8125rem] ${state.quietDays ? 'text-(color:--crm-warn)' : 'text-(color:--e-muted)'}`} title={state.quietDays ? `No contact in ${state.quietDays} days` : undefined}><span className="lg:hidden">Last contact </span>{ago(touched, today)}</span>
  </li>
}
