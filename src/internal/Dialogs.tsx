import { useMemo, useState } from 'react'
import { createEntry, findDuplicate, importRows, kinds, mapColumns, mergeEntries, parseCsv, stagesFor, type Context, type Entry, type Kind } from './model'
import type { Data } from './store'
import { Icon, Modal, field, iconButton, label, nameOf, primary, secondary } from './ui'

const fieldNames: Record<string, string> = { company: 'Company', contact: 'Point of contact', role: 'Role', email: 'Email', phone: 'Phone', owner: 'Responsible', kind: 'Type', stage: 'Stage', note: 'Notes', link: 'Links', nextStep: 'Next step', nextStepDue: 'Due date' }

/** The short form for a new lead. Everything else can be filled in later from the entry itself. */
export function NewEntry({ data, kind: startKind, context, onAdd, onOpen, onClose }: { data: Data; kind: Kind; context: () => Context; onAdd: (entry: Entry) => void; onOpen: (id: string) => void; onClose: () => void }) {
  const [kind, setKind] = useState<Kind>(startKind)
  const [form, setForm] = useState({ company: '', contact: '', email: '', owner: data.me, stage: '', note: '', link: '' })
  const [tried, setTried] = useState(false)
  const set = (name: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm(current => ({ ...current, [name]: event.target.value }))
  const stages = stagesFor(kind)
  const twin = findDuplicate(data.entries, form)
  const missing = !form.company.trim() && !form.contact.trim()
  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    setTried(true)
    if (missing) return
    onAdd(createEntry({ ...form, kind, stage: stages.some(stage => stage.id === form.stage) ? form.stage : stages[0].id }, context()))
  }
  return <Modal title="New entry" onClose={onClose}>
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div role="radiogroup" aria-label="Type" className="grid grid-cols-3 gap-1 rounded-full border border-(--e-lineStrong) p-1">
        {kinds.map(item => <button key={item.id} type="button" role="radio" aria-checked={kind === item.id} onClick={() => setKind(item.id)}
          className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full text-sm font-medium ${kind === item.id ? 'bg-(--e-text) text-white' : 'text-(color:--e-muted) hover:bg-(--e-hover) hover:text-(color:--e-text)'}`}>
          {item.label}</button>)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5"><span className={label}>Company</span>
          <input data-autofocus value={form.company} onChange={set('company')} aria-invalid={tried && missing} aria-describedby={tried && missing ? 'crm-new-error' : undefined} autoComplete="off" className={field} /></label>
        <label className="grid gap-1.5"><span className={label}>Point of contact</span>
          <input value={form.contact} onChange={set('contact')} aria-invalid={tried && missing} autoComplete="off" className={field} /></label>
      </div>
      {tried && missing && <p id="crm-new-error" role="alert" className="-mt-2 text-sm font-medium text-(color:--crm-warn)">Add a company or a contact name.</p>}
      {twin && <p role="status" className="-mt-1 flex flex-wrap items-center gap-x-2 rounded-xl bg-(--crm-warnSoft) px-3.5 py-2 text-sm">
        <span>{nameOf(twin)}{twin.company && twin.contact ? ` (${twin.contact})` : ''} is already in the CRM.</span>
        <button type="button" onClick={() => onOpen(twin.id)} className="min-h-9 font-medium text-(color:--e-accent) underline underline-offset-4">Open it</button>
      </p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5"><span className={label}>Responsible at Deriv8</span>
          <select value={form.owner} onChange={set('owner')} className={`crm-select ${field}`}><option value="">Unassigned</option>{data.team.map(name => <option key={name}>{name}</option>)}</select></label>
        <label className="grid gap-1.5"><span className={label}>Stage</span>
          <select value={stages.some(stage => stage.id === form.stage) ? form.stage : stages[0].id} onChange={set('stage')} className={`crm-select ${field}`}>{stages.map(stage => <option key={stage.id} value={stage.id}>{stage.label}</option>)}</select></label>
      </div>
      <label className="grid gap-1.5"><span className={label}>First note <span className="font-normal">(optional)</span></span>
        <textarea value={form.note} onChange={set('note')} rows={2} placeholder="How did this start?" className={`${field} resize-y py-2.5 leading-relaxed`} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5"><span className={label}>Email <span className="font-normal">(optional)</span></span><input type="email" value={form.email} onChange={set('email')} autoComplete="off" className={field} /></label>
        <label className="grid gap-1.5"><span className={label}>Link <span className="font-normal">(optional)</span></span><input value={form.link} onChange={set('link')} placeholder="Website, LinkedIn, deck" autoComplete="off" className={field} /></label>
      </div>
      <div className="mt-2 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className={secondary}>Cancel</button>
        <button type="submit" className={primary}>{twin ? 'Add anyway' : 'Add entry'}</button>
      </div>
    </form>
  </Modal>
}

/** Brings in the team's spreadsheet (CSV), or a teammate's backup file. */
export function ImportDialog({ data, context, onImport, onClose }: { data: Data; context: () => Context; onImport: (entries: Entry[], message: string) => void; onClose: () => void }) {
  const [file, setFile] = useState<{ name: string; text: string } | null>(null)
  const [kind, setKind] = useState<Kind>('client')
  const [owner, setOwner] = useState(data.me)
  const [error, setError] = useState('')

  const plan = useMemo(() => {
    if (!file) return null
    try {
      if (/^\s*[{[]/.test(file.text)) {
        const parsed = JSON.parse(file.text) as Partial<Data> | Entry[]
        const theirs = (Array.isArray(parsed) ? parsed : parsed.entries ?? []).filter(entry => entry?.id && entry.kind && Array.isArray(entry.timeline))
        if (!theirs.length) return { error: 'This backup has no entries.' }
        const merged = mergeEntries(data.entries, theirs)
        return { backup: true as const, ...merged }
      }
      const rows = parseCsv(file.text)
      const mapping = mapColumns(rows[0] ?? [])
      if (rows.length < 2) return { error: 'This file has no rows under its header.' }
      if (mapping.company === undefined && mapping.contact === undefined) return { error: 'No Company or Contact column was found. Name one of the columns "Company" or "Contact" and try again.' }
      return { backup: false as const, header: rows[0], mapping, ...importRows(rows, data.entries, kind, owner, context()) }
    } catch { return { error: 'This file could not be read. Export the sheet as CSV and try again.' } }
  }, [file, kind, owner, data.entries, context])

  const pick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0]
    if (!picked) return
    setError('')
    try { setFile({ name: picked.name, text: await picked.text() }) } catch { setError('This file could not be opened.') }
  }
  const problem = error || (plan && 'error' in plan ? plan.error : '')
  const ready = plan && !('error' in plan) ? plan : null
  const fresh = (value: number) => value === 1 ? '1 new entry' : `${value} new entries`

  return <Modal title="Import" intro="Bring in the current spreadsheet as a CSV file, or a backup from a teammate. Entries already here are matched, never duplicated or overwritten." onClose={onClose}>
    <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-(--e-lineAccent) px-4 py-5 text-center hover:bg-(--e-hover) has-focus-visible:outline-2 has-focus-visible:outline-(--e-accent)">
      <input type="file" accept=".csv,.json,text/csv,application/json" onChange={pick} className="sr-only" data-autofocus />
      <span className="text-[.9375rem] font-medium [overflow-wrap:anywhere]">{file ? file.name : 'Choose a file'}</span>
      <span className="text-sm text-(color:--e-muted)">{file ? 'Choose a different file' : 'CSV spreadsheet or CRM backup (.json)'}</span>
    </label>
    {problem && <p role="alert" className="mt-4 rounded-xl bg-(--crm-warnSoft) px-3.5 py-2.5 text-sm font-medium text-(color:--crm-warn)">{problem}</p>}

    {ready && !ready.backup && <>
      <dl className="mt-5 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {Object.entries(ready.mapping).map(([name, at]) => <div key={name} className="flex justify-between gap-3 border-b border-(--e-line) py-1.5"><dt className="text-(color:--e-muted)">{fieldNames[name]}</dt><dd className="truncate font-medium">{ready.header[at]}</dd></div>)}
      </dl>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {ready.mapping.kind === undefined && <label className="grid gap-1.5"><span className={label}>These rows are</span>
          <select value={kind} onChange={event => setKind(event.target.value as Kind)} className={`crm-select ${field}`}>{kinds.map(item => <option key={item.id} value={item.id}>{item.plural}</option>)}</select></label>}
        <label className="grid gap-1.5"><span className={label}>Responsible, when the row has none</span>
          <select value={owner} onChange={event => setOwner(event.target.value)} className={`crm-select ${field}`}><option value="">Unassigned</option>{data.team.map(name => <option key={name}>{name}</option>)}</select></label>
      </div>
    </>}
    {ready && <p role="status" className="mt-5 text-[.9375rem] leading-relaxed">
      {ready.backup
        ? <><strong className="font-medium">{fresh(ready.added)}</strong>, and {ready.updated} already here will be updated.</>
        : <><strong className="font-medium">{fresh(ready.added)}</strong>, {ready.matched} already here{ready.skipped ? `, ${ready.skipped} without a company or contact skipped` : ''}.</>}
    </p>}
    <div className="mt-6 flex flex-wrap justify-end gap-2">
      <button type="button" onClick={onClose} className={secondary}>Cancel</button>
      <button type="button" disabled={!ready} onClick={() => ready && onImport(ready.entries, ready.backup ? `Backup merged: ${ready.added} new, ${ready.updated} updated` : `Imported ${ready.added} new, ${ready.matched} matched`)} className={primary}>{ready?.backup ? 'Merge backup' : 'Import'}</button>
    </div>
  </Modal>
}

/** Who can be responsible for an entry. Removing a name keeps it on the entries that already carry it. */
export function TeamDialog({ data, onSave, onClose }: { data: Data; onSave: (team: string[]) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const add = (event: React.FormEvent) => {
    event.preventDefault()
    const clean = name.trim()
    if (clean && !data.team.some(item => item.toLowerCase() === clean.toLowerCase())) onSave([...data.team, clean])
    setName('')
  }
  return <Modal title="Team" intro="The people who can be responsible for an entry." onClose={onClose}>
    <ul className="border-t border-(--e-line)">
      {data.team.map(member => <li key={member} className="flex items-center justify-between gap-3 border-b border-(--e-line) text-[.9375rem]">
        <span>{member}{member === data.me && <span className="ml-2 text-sm text-(color:--e-muted)">You</span>}</span>
        <button type="button" onClick={() => onSave(data.team.filter(item => item !== member))} aria-label={`Remove ${member}`} className={iconButton}><Icon name="close" size={16} /></button>
      </li>)}
    </ul>
    <form onSubmit={add} className="mt-4 flex gap-2">
      <input aria-label="Name to add" data-autofocus value={name} onChange={event => setName(event.target.value)} placeholder="Add a name" className={field} />
      <button type="submit" disabled={!name.trim()} className={`${secondary} disabled:opacity-50`}>Add</button>
    </form>
    <div className="mt-6 flex justify-end"><button type="button" onClick={onClose} className={primary}>Done</button></div>
  </Modal>
}
