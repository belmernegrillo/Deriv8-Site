import { useState } from 'react'
import { activityKinds, addActivity, attentionOf, editActivity, editEntry, kinds, removeActivity, safeHref, stageOf, stagesFor, timelineOf, toLink, type ActivityKind, type Context, type Entry, type Kind } from './model'
import { Icon, Modal, Saved, dueLabel, field, fmtDay, ghost, iconButton, label, nameOf, primary, secondary, useDialog } from './ui'

type Props = { entry: Entry; owners: string[]; today: string; context: () => Context; onChange: (entry: Entry) => void; onDelete: () => void; onClose: () => void }

/** One entry in full: who, where it stands, what is next, its links, and every dated note. */
export default function EntryPanel({ entry, owners, today, context, onChange, onDelete, onClose }: Props) {
  const ref = useDialog(onClose)
  const [confirming, setConfirming] = useState(false)
  const [view, setView] = useState<'notes' | 'details'>('notes')
  const edit = (patch: Parameters<typeof editEntry>[1]) => onChange(editEntry(entry, patch, context()))
  const stages = stagesFor(entry.kind)
  const current = stageOf(entry)
  const attention = attentionOf(entry, today)
  // An individual without a company, such as an angel investor, is titled by their own name.
  const personal = !entry.company && !!entry.contact
  const who = personal ? entry.role : [entry.contact, entry.role].filter(Boolean).join(', ')
  const heading = '!min-h-12 !border-transparent !bg-transparent !px-0 !text-[1.75rem] !leading-tight font-medium tracking-[-.025em] hover:!border-b-(--e-lineStrong)'

  return <div className="crm-scrim fixed inset-0 z-40 bg-[#16234140]" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <div ref={ref} role="dialog" aria-modal="true" aria-label={nameOf(entry)} tabIndex={-1}
      className="crm-drawer absolute inset-y-0 right-0 flex w-full flex-col border-l border-(--e-line) bg-(--e-surface) shadow-[-24px_0_60px_var(--e-panelShadow)] outline-none sm:max-w-[38rem]">
      <header className="flex items-center justify-between gap-3 border-b border-(--e-line) py-2 pr-3 pl-5 sm:pl-8">
        <label className="flex items-center gap-2 text-sm text-(color:--e-muted)">
          <span className="sr-only">Type</span>
          <select aria-label="Type" value={entry.kind} onChange={event => edit({ kind: event.target.value as Kind })} className="crm-select min-h-11 rounded-full bg-transparent pr-7 font-medium text-(color:--e-text) hover:text-(color:--e-accent)">
            {kinds.map(kind => <option key={kind.id} value={kind.id}>{kind.label}</option>)}
          </select>
        </label>
        <button type="button" onClick={onClose} aria-label="Close" className={iconButton}><Icon name="close" /></button>
      </header>

      <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-6 pb-10 sm:px-8">
        {personal
          ? <Saved name="Point of contact" value={entry.contact} onSave={contact => edit({ contact })} placeholder="Name" className={heading} />
          : <Saved name="Company" value={entry.company} onSave={company => edit({ company })} placeholder="Company" className={heading} />}
        <p className="crm-facts mt-1 flex flex-wrap items-center gap-x-2 text-[.9375rem] text-(color:--e-muted)">
          {who ? <span className="text-(color:--e-text)">{who}</span> : !entry.contact && <button type="button" onClick={() => setView('details')} className="min-h-9 text-(color:--e-accent) underline underline-offset-4">Add a contact</button>}
          {entry.email && <a href={`mailto:${entry.email}`} className="inline-flex min-h-9 items-center underline decoration-(--e-lineAccent) underline-offset-4 hover:text-(color:--e-accent) [overflow-wrap:anywhere]">{entry.email}</a>}
          <span>{entry.owner ? `${entry.owner} is responsible` : 'No one responsible yet'}</span>
        </p>
        {entry.links.length > 0 && <ul className="mt-2 flex flex-wrap gap-1.5">
          {entry.links.map(link => safeHref(link.url) && <li key={link.id}><a href={safeHref(link.url)} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-9 max-w-56 items-center gap-1.5 rounded-full border border-(--e-line) px-3 text-[.8125rem] font-medium hover:border-(--e-accent) hover:text-(color:--e-accent)"><Icon name="out" size={14} /><span className="truncate">{link.label}</span></a></li>)}
        </ul>}
        {entry.unreviewed && <p className="mt-2 text-sm text-(color:--e-muted)">Imported from a spreadsheet. Check that the details are right.</p>}

        <section aria-label="Stage" className="mt-5">
          <ol className="flex flex-wrap gap-1.5">
            {stages.map((stage, index) => {
              const active = stage.id === current.id
              const passed = !current.closed && !stage.closed && index < stages.indexOf(current)
              return <li key={stage.id}>
                <button type="button" data-stage={stage.id} aria-pressed={active} onClick={() => edit({ stage: stage.id })}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium ${active ? 'crm-stage-fill' : passed ? 'crm-stage-tint border-transparent text-(color:--e-text) hover:border-(--e-lineAccent)' : 'border-(--e-lineStrong) text-(color:--e-muted) hover:border-(--e-lineAccent) hover:text-(color:--e-text)'}`}>
                  {passed && <Icon name="check" size={14} />}{stage.label}
                </button>
              </li>
            })}
          </ol>
        </section>

        <section aria-label="Attention" className={`mt-5 ${entry.flagged ? 'rounded-2xl border border-(--crm-warnLine) bg-(--crm-warnSoft) p-4' : ''}`}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <button type="button" aria-pressed={entry.flagged} onClick={() => edit({ flagged: !entry.flagged })}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium ${entry.flagged ? 'border-(--crm-warn) bg-(--crm-warn) text-white' : 'border-(--e-lineStrong) text-(color:--e-text) hover:border-(--crm-warn) hover:text-(color:--crm-warn)'}`}>
              <Icon name="flag" size={16} fill={entry.flagged} />{entry.flagged ? 'Needs attention' : 'Flag for attention'}
            </button>
            {attention.overdue && <span className="text-sm font-medium text-(color:--crm-warn)">Next step is overdue</span>}
            {attention.quietDays > 0 && <span className="text-sm text-(color:--e-muted)">No contact in {attention.quietDays} days</span>}
          </div>
          {entry.flagged && <Saved name="Why it needs attention" value={entry.flagReason} onSave={flagReason => edit({ flagReason })} placeholder="Why? For example: waiting on references" className="mt-3" />}
        </section>

        <section aria-label="Next step" className="mt-6 grid gap-3 sm:grid-cols-[1fr_11rem]">
          <label className="grid gap-1.5"><span className={label}>Next step</span><Saved name="Next step" value={entry.nextStep} onSave={nextStep => edit({ nextStep })} placeholder="What happens next?" /></label>
          <label className="grid gap-1.5"><span className={label}>Due{entry.nextStepDue && <span className={attention.overdue ? ' text-(color:--crm-warn)' : ''}> · {dueLabel(entry.nextStepDue, today)}</span>}</span><Saved name="Next step due" type="date" value={entry.nextStepDue} onSave={nextStepDue => edit({ nextStepDue })} /></label>
        </section>

        <div role="tablist" aria-label="More about this entry" className="mt-8 flex gap-6 border-b border-(--e-lineStrong)">
          {([['notes', `Notes and history`], ['details', `Contact and links`]] as const).map(([id, text]) => <button key={id} type="button" role="tab" id={`crm-tab-${id}`} aria-selected={view === id} aria-controls="crm-tabpanel" onClick={() => setView(id)}
            className={`-mb-px min-h-11 border-b-2 text-[.9375rem] font-medium ${view === id ? 'border-(--e-accent) text-(color:--e-text)' : 'border-transparent text-(color:--e-muted) hover:text-(color:--e-text)'}`}>{text}</button>)}
        </div>
        <div role="tabpanel" id="crm-tabpanel" aria-labelledby={`crm-tab-${view}`}>
          {view === 'notes' ? <Timeline entry={entry} today={today} context={context} onChange={onChange} /> : <>
            <section aria-label="Contact" className="mt-5 grid gap-3 sm:grid-cols-2">
              {personal && <label className="grid gap-1.5 sm:col-span-2"><span className={label}>Company</span><Saved name="Company" value={entry.company} onSave={company => edit({ company })} placeholder="Optional" /></label>}
              {!personal && <label className="grid gap-1.5"><span className={label}>Point of contact</span><Saved name="Point of contact" value={entry.contact} onSave={contact => edit({ contact })} placeholder="Name" /></label>}
              <label className={`grid gap-1.5 ${personal ? 'sm:col-span-2' : ''}`}><span className={label}>Role</span><Saved name="Role" value={entry.role} onSave={role => edit({ role })} placeholder="Title" /></label>
              <label className="grid gap-1.5"><span className={label}>Email</span><Saved name="Email" type="email" value={entry.email} onSave={email => edit({ email })} placeholder="name@company.com" /></label>
              <label className="grid gap-1.5"><span className={label}>Phone</span><Saved name="Phone" type="tel" value={entry.phone} onSave={phone => edit({ phone })} placeholder="Optional" /></label>
              <label className="grid gap-1.5 sm:col-span-2"><span className={label}>Responsible at Deriv8</span>
                <select value={entry.owner} onChange={event => edit({ owner: event.target.value })} className={`crm-select ${field}`}>
                  <option value="">Unassigned</option>
                  {[...new Set([...owners, entry.owner].filter(Boolean))].map(owner => <option key={owner}>{owner}</option>)}
                </select>
              </label>
            </section>
            <Links entry={entry} context={context} onChange={onChange} />
          </>}
        </div>

        <div className="mt-10 flex items-center justify-between gap-4 border-t border-(--e-line) pt-4 text-[.8125rem] text-(color:--e-muted)">
          <span>Added {fmtDay(entry.createdAt.slice(0, 10), today)}</span>
          <button type="button" onClick={() => setConfirming(true)} className={`${ghost} hover:!text-(color:--crm-warn)`}><Icon name="trash" size={16} />Delete entry</button>
        </div>
      </div>

      {confirming && <Modal alert title={`Delete ${nameOf(entry)}?`} intro="The entry, its links and its notes are removed from this browser. You can undo right after deleting." onClose={() => setConfirming(false)}>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" data-autofocus onClick={() => setConfirming(false)} className={secondary}>Keep it</button>
          <button type="button" onClick={onDelete} className="inline-flex min-h-11 items-center rounded-full bg-(--crm-warn) px-5 text-sm font-medium text-white hover:bg-(--e-text)">Delete entry</button>
        </div>
      </Modal>}
    </div>
  </div>
}

function Links({ entry, context, onChange }: Pick<Props, 'entry' | 'context' | 'onChange'>) {
  const [url, setUrl] = useState('')
  const [name, setName] = useState('')
  const touch = (links: Entry['links']) => onChange(editEntry(entry, { links }, context()))
  const add = (event: React.FormEvent) => {
    event.preventDefault()
    if (!url.trim()) return
    touch([...entry.links, toLink(url, name, context().id)])
    setUrl('')
    setName('')
  }
  return <section aria-labelledby="crm-links" className="mt-7">
    <h3 id="crm-links" className="text-base font-medium">Links</h3>
    {entry.links.length > 0 && <ul className="mt-2 border-t border-(--e-line)">
      {entry.links.map(link => {
        const href = safeHref(link.url)
        return <li key={link.id} className="flex items-center gap-2 border-b border-(--e-line)">
          {href ? <a href={href} target="_blank" rel="noreferrer noopener" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-[.9375rem] hover:text-(color:--e-accent)">
            <Icon name="out" size={16} /><span className="shrink-0 font-medium">{link.label}</span><span className="truncate text-sm text-(color:--e-muted)">{link.url.replace(/^https?:\/\/(www\.)?/, '')}</span>
          </a> : <span className="flex min-h-11 min-w-0 flex-1 items-center truncate text-[.9375rem]">{link.url}</span>}
          <button type="button" onClick={() => touch(entry.links.filter(item => item.id !== link.id))} aria-label={`Remove link ${link.label}`} className={iconButton}><Icon name="close" size={16} /></button>
        </li>
      })}
    </ul>}
    <form onSubmit={add} className="mt-3 grid gap-2 sm:grid-cols-[1fr_9rem_auto]">
      <input aria-label="Link address" value={url} onChange={event => setUrl(event.target.value)} placeholder="Paste a link: deck, LinkedIn, website" className={field} />
      <input aria-label="Link name (optional)" value={name} onChange={event => setName(event.target.value)} placeholder="Name (optional)" className={field} />
      <button type="submit" disabled={!url.trim()} className={`${secondary} disabled:opacity-50`}>Add link</button>
    </form>
  </section>
}

type Note = { text: string; kind: ActivityKind; on: string }

/** Writes a note or rewrites one: the words, the kind of contact, and the day it happened. */
function NoteForm({ start, action, today, onSave, onCancel }: { start: Note; action: string; today: string; onSave: (note: Note) => void; onCancel?: () => void }) {
  const [text, setText] = useState(start.text)
  const [kind, setKind] = useState(start.kind)
  const [on, setOn] = useState(start.on)
  const submit = (event?: React.FormEvent) => {
    event?.preventDefault()
    if (text.trim()) onSave({ text, kind, on: on || today })
  }
  return <form onSubmit={submit} data-escape={onCancel ? true : undefined} className="rounded-2xl border border-(--e-lineStrong) bg-(--e-surface) focus-within:border-(--e-accent)"
    onKeyDown={event => { if (onCancel && event.key === 'Escape') onCancel() }}>
    <textarea aria-label={onCancel ? 'Edit note' : 'New note'} value={text} onChange={event => setText(event.target.value)} rows={3} placeholder="What happened? What did they say?" autoFocus={!!onCancel}
      onKeyDown={event => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit() }}
      className="crm-note block w-full resize-y rounded-t-2xl bg-transparent px-4 pt-3 pb-2 text-[.9375rem] leading-relaxed placeholder:text-(color:--n-second)" />
    <div className="flex flex-wrap items-center gap-2 px-2 pb-2">
      <div role="radiogroup" aria-label="Kind of note" className="flex flex-wrap gap-1">
        {activityKinds.map(item => <button key={item.id} type="button" role="radio" aria-checked={kind === item.id} onClick={() => setKind(item.id)}
          className={`min-h-9 rounded-full px-3 text-[.8125rem] font-medium ${kind === item.id ? 'bg-(--e-hover) text-(color:--e-accent)' : 'text-(color:--e-muted) hover:bg-(--e-hover)'}`}>{item.label}</button>)}
      </div>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <input aria-label="Date of this note" type="date" value={on} max="2999-12-31" onChange={event => setOn(event.target.value)} className="min-h-9 rounded-full border border-(--e-line) bg-transparent px-3 text-[.8125rem] text-(color:--e-muted) hover:border-(--e-lineAccent)" />
        {onCancel && <button type="button" onClick={onCancel} className={`${ghost} !min-h-9`}>Cancel</button>}
        <button type="submit" disabled={!text.trim()} className={`${primary} !min-h-9 !px-4`}>{action}</button>
      </div>
    </div>
  </form>
}

function Timeline({ entry, today, context, onChange }: Pick<Props, 'entry' | 'today' | 'context' | 'onChange'>) {
  const [added, setAdded] = useState(0)
  const [editing, setEditing] = useState('')
  const [removing, setRemoving] = useState('')
  const lines = timelineOf(entry)
  const tool = 'crm-quiet grid size-9 place-items-center rounded-full hover:bg-(--e-hover) hover:text-(color:--e-text)'
  return <section aria-label="Notes and history">
    <div className="mt-5"><NoteForm key={added} start={{ text: '', kind: 'note', on: today }} action="Add note" today={today}
      onSave={note => { onChange(addActivity(entry, note, context())); setAdded(count => count + 1) }} /></div>

    <ol className="crm-timeline mt-5">
      {lines.map(line => line.kind === 'change'
        ? <li key={line.id} data-quiet className="text-[.8125rem] text-(color:--e-muted)"><span className="mr-2">{fmtDay(line.on, today)}</span>{line.text}{line.author && ` · ${line.author}`}</li>
        : editing === line.id
          ? <li key={line.id}><NoteForm start={line} action="Save" today={today} onCancel={() => setEditing('')} onSave={note => { onChange(editActivity(entry, line.id, note, context())); setEditing('') }} /></li>
          : <li key={line.id}>
            <div className="crm-facts flex min-h-9 flex-wrap items-center gap-x-2 text-[.8125rem] text-(color:--e-muted)">
              <span className="font-medium text-(color:--e-text)">{fmtDay(line.on, today)}</span>
              <span>{activityKinds.find(item => item.id === line.kind)?.label ?? 'Note'}</span>
              {line.author && <span>{line.author}</span>}
              {line.editedAt && <span>edited</span>}
              {removing === line.id
                ? <span className="ml-auto flex items-center gap-1 crm-plain">Delete this note?
                  <button type="button" onClick={() => { onChange(removeActivity(entry, line.id, context())); setRemoving('') }} className="min-h-9 rounded-full px-2.5 font-medium text-(color:--crm-warn) hover:bg-(--crm-warnSoft)">Delete</button>
                  <button type="button" onClick={() => setRemoving('')} className="min-h-9 rounded-full px-2.5 font-medium hover:bg-(--e-hover)">Keep</button></span>
                : <span className="-mr-2 ml-auto flex crm-plain">
                  <button type="button" onClick={() => { setEditing(line.id); setRemoving('') }} aria-label={`Edit note from ${fmtDay(line.on, today)}`} className={tool}><Icon name="edit" size={15} /></button>
                  <button type="button" onClick={() => setRemoving(line.id)} aria-label={`Delete note from ${fmtDay(line.on, today)}`} className={tool}><Icon name="trash" size={15} /></button></span>}
            </div>
            <p className="text-[.9375rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{line.text}</p>
          </li>)}
    </ol>
  </section>
}
