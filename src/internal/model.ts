// Deriv8 CRM: the record model and every rule that changes it.
// No React and no storage in this file, so the same code runs in the browser and in `node --test`.

export const kinds = [
  { id: 'vc', label: 'VC', plural: 'VCs' },
  { id: 'investor', label: 'Investor', plural: 'Investors' },
  { id: 'client', label: 'Client', plural: 'Clients' },
] as const
export type Kind = (typeof kinds)[number]['id']

export type Stage = { id: string; label: string; closed?: 'won' | 'lost' }
// VCs and investors move through a funding conversation. Clients follow Deriv8's own path to deployment.
const funding: Stage[] = [
  { id: 'new', label: 'Identified' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'talking', label: 'In conversation' },
  { id: 'diligence', label: 'Diligence' },
  { id: 'won', label: 'Committed', closed: 'won' },
  { id: 'lost', label: 'Passed', closed: 'lost' },
]
const sales: Stage[] = [
  { id: 'new', label: 'Lead' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'discovery', label: 'Discovery' },
  { id: 'poc', label: 'Proof of concept' },
  { id: 'pilot', label: 'Pilot' },
  { id: 'won', label: 'Deployed', closed: 'won' },
  { id: 'lost', label: 'Lost', closed: 'lost' },
]
export const stagesFor = (kind: Kind) => kind === 'client' ? sales : funding
/** The two pipelines the CRM follows, each with the entry types that travel through it. */
export const pipelines = [
  { id: 'funding', label: 'Funding', kinds: ['vc', 'investor'] as Kind[], stages: funding },
  { id: 'sales', label: 'Clients', kinds: ['client'] as Kind[], stages: sales },
] as const
export const stageOf = (entry: Pick<Entry, 'kind' | 'stage'>) => stagesFor(entry.kind).find(stage => stage.id === entry.stage) ?? stagesFor(entry.kind)[0]
export const isOpen = (entry: Pick<Entry, 'kind' | 'stage'>) => !stageOf(entry).closed
/** How far along an entry is, comparable across both pipelines: 0 to 1 while open, then won, then lost. */
export const progressOf = (entry: Pick<Entry, 'kind' | 'stage'>) => {
  const stage = stageOf(entry)
  const open = stagesFor(entry.kind).filter(item => !item.closed)
  return stage.closed === 'won' ? 1 : stage.closed === 'lost' ? 2 : open.indexOf(stage) / open.length
}

export const activityKinds = [
  { id: 'note', label: 'Note' },
  { id: 'call', label: 'Call' },
  { id: 'email', label: 'Email' },
  { id: 'meeting', label: 'Meeting' },
] as const
export type ActivityKind = (typeof activityKinds)[number]['id'] | 'change'

/** One dated line on an entry's timeline. `change` lines are written by the CRM itself. */
export type Activity = { id: string; kind: ActivityKind; on: string; text: string; author: string; createdAt: string; editedAt?: string; deleted?: true }
export type Link = { id: string; label: string; url: string }
export type Entry = {
  id: string
  kind: Kind
  company: string
  contact: string
  role: string
  email: string
  phone: string
  owner: string
  stage: string
  flagged: boolean
  flagReason: string
  nextStep: string
  nextStepDue: string
  links: Link[]
  timeline: Activity[]
  /** Set by a spreadsheet import, cleared the first time someone edits or reviews the entry. */
  unreviewed?: true
  /** Fictional entries from "Load sample data", removable in one step. */
  sample?: true
  deleted?: true
  createdAt: string
  updatedAt: string
}

/** Who is acting, and when. `id` makes new ids, so tests can pass a counter. */
export type Context = { now: Date; author: string; id: () => string }
export const dayOf = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const change = (text: string, { now, author, id }: Context): Activity => ({ id: id(), kind: 'change', on: dayOf(now), text, author, createdAt: now.toISOString() })

export type Draft = Partial<Pick<Entry, 'role' | 'email' | 'phone' | 'stage' | 'nextStep' | 'nextStepDue' | 'flagged' | 'flagReason'>> & Pick<Entry, 'kind' | 'company' | 'contact' | 'owner'> & { note?: string; link?: string }

export function createEntry(draft: Draft, context: Context): Entry {
  const { now, author, id } = context
  const stages = stagesFor(draft.kind)
  const stage = stages.find(item => item.id === draft.stage) ?? stages[0]
  const timeline = [change(`Added as ${stage.label}`, context)]
  if (draft.note?.trim()) timeline.push({ id: id(), kind: 'note', on: dayOf(now), text: draft.note.trim(), author, createdAt: now.toISOString() })
  return {
    id: id(), kind: draft.kind, company: draft.company.trim(), contact: draft.contact.trim(), role: draft.role?.trim() ?? '', email: draft.email?.trim() ?? '', phone: draft.phone?.trim() ?? '',
    owner: draft.owner, stage: stage.id, flagged: draft.flagged ?? false, flagReason: draft.flagReason ?? '', nextStep: draft.nextStep ?? '', nextStepDue: draft.nextStepDue ?? '',
    links: draft.link?.trim() ? [toLink(draft.link, '', id)] : [], timeline, createdAt: now.toISOString(), updatedAt: now.toISOString(),
  }
}

/** Applies an edit. A move of stage, owner or type is also written to the timeline. */
export function editEntry(entry: Entry, patch: Partial<Omit<Entry, 'id' | 'timeline' | 'createdAt'>>, context: Context): Entry {
  const next: Entry = { ...entry, ...patch, updatedAt: context.now.toISOString() }
  delete next.unreviewed
  // A stage that does not exist for the new type starts over at the first stage.
  if (!stagesFor(next.kind).some(stage => stage.id === next.stage)) next.stage = stagesFor(next.kind)[0].id
  const notes: string[] = []
  if (next.kind !== entry.kind) notes.push(`Type: ${labelOf(entry.kind)} → ${labelOf(next.kind)}`)
  if (stageOf(next).label !== stageOf(entry).label) notes.push(`Stage: ${stageOf(entry).label} → ${stageOf(next).label}`)
  if (next.owner !== entry.owner) notes.push(`Owner: ${entry.owner || 'Unassigned'} → ${next.owner || 'Unassigned'}`)
  if (next.flagged !== entry.flagged) notes.push(next.flagged ? 'Flagged for attention' : 'Flag cleared')
  if (notes.length) next.timeline = [...entry.timeline, ...notes.map(text => change(text, context))]
  return next
}
const labelOf = (kind: Kind) => kinds.find(item => item.id === kind)!.label

export function addActivity(entry: Entry, activity: { kind: ActivityKind; text: string; on?: string }, { now, author, id }: Context): Entry {
  const line: Activity = { id: id(), kind: activity.kind, on: activity.on || dayOf(now), text: activity.text.trim(), author, createdAt: now.toISOString() }
  const next: Entry = { ...entry, timeline: [...entry.timeline, line], updatedAt: now.toISOString() }
  delete next.unreviewed
  return next
}
/** Rewrites a note: its words, its kind, or the day it happened. The note keeps its author and is marked as edited. */
export function editActivity(entry: Entry, id: string, patch: { text?: string; kind?: ActivityKind; on?: string }, { now }: Context): Entry {
  const timeline = entry.timeline.map(line => {
    if (line.id !== id || line.kind === 'change') return line
    const next = { ...line, text: patch.text?.trim() || line.text, kind: patch.kind ?? line.kind, on: patch.on || line.on }
    return next.text === line.text && next.kind === line.kind && next.on === line.on ? line : { ...next, editedAt: now.toISOString() }
  })
  return timeline.every((line, index) => line === entry.timeline[index]) ? entry : { ...entry, timeline, updatedAt: now.toISOString() }
}
/** Removed lines stay as tombstones, so a merge with an older copy cannot bring them back. */
export const removeActivity = (entry: Entry, id: string, { now }: Context): Entry =>
  ({ ...entry, timeline: entry.timeline.map(line => line.id === id ? { ...line, text: '', deleted: true, editedAt: now.toISOString() } : line), updatedAt: now.toISOString() })

/** The timeline as it is read: newest day first, and within a day the latest line first. */
export const timelineOf = (entry: Entry) => entry.timeline.filter(line => !line.deleted)
  .sort((a, b) => b.on.localeCompare(a.on) || b.createdAt.localeCompare(a.createdAt))
/** The day someone last spoke with or wrote about this entry. Housekeeping lines do not count. */
export const lastTouch = (entry: Entry) => timelineOf(entry).find(line => line.kind !== 'change')?.on ?? entry.createdAt.slice(0, 10)

export function toLink(url: string, label: string, id: () => string): Link {
  const clean = url.trim()
  const href = /^[a-z][a-z0-9+.-]*:/i.test(clean) ? clean : `https://${clean}`
  let host = clean
  try { host = new URL(href).hostname.replace(/^www\./, '') } catch { /* Keep what was typed. */ }
  return { id: id(), label: label.trim() || host, url: href }
}
/** Only web and mail links are opened. Anything else is shown as text. */
export const safeHref = (url: string) => /^(https?:|mailto:)/i.test(url) ? url : undefined

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
export const quietAfterDays = 21
export type Attention = { flagged: boolean; overdue: boolean; quietDays: number; needed: boolean }
/** What deserves a look today: a raised flag, a next step past its date, or an open conversation gone quiet. */
export function attentionOf(entry: Entry, today: string): Attention {
  const open = isOpen(entry)
  const overdue = open && !!entry.nextStepDue && entry.nextStepDue < today
  const quiet = open ? daysBetween(lastTouch(entry), today) : 0
  return { flagged: entry.flagged, overdue, quietDays: quiet >= quietAfterDays ? quiet : 0, needed: entry.flagged || overdue }
}

const fold = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim()
type Identity = Pick<Entry, 'company' | 'contact' | 'email'>
/**
 * Whether two records describe the same lead. The same email always does. Otherwise the company
 * must match, and the contact too when both name one, so two partners at one firm stay separate.
 */
export function sameLead(a: Identity, b: Identity) {
  const [mailA, mailB] = [a.email.trim().toLowerCase(), b.email.trim().toLowerCase()]
  if (mailA && mailB) return mailA === mailB
  const [companyA, companyB, contactA, contactB] = [fold(a.company), fold(b.company), fold(a.contact), fold(b.contact)]
  if (companyA !== companyB) return false
  return companyA ? !contactA || !contactB || contactA === contactB : !!contactA && contactA === contactB
}
export const findDuplicate = (entries: Entry[], candidate: Identity, exceptId = '') =>
  entries.find(entry => !entry.deleted && entry.id !== exceptId && sameLead(entry, candidate))

/**
 * Joins two copies of the CRM, such as this browser's data and a teammate's backup.
 * The copy of an entry edited last wins its fields, and timelines are combined line by line.
 */
export function mergeEntries(mine: Entry[], theirs: Entry[]): { entries: Entry[]; added: number; updated: number } {
  const byId = new Map(mine.map(entry => [entry.id, entry]))
  let added = 0
  let updated = 0
  for (const other of theirs) {
    const own = byId.get(other.id)
    if (!own) { byId.set(other.id, other); added++; continue }
    const lines = new Map(own.timeline.map(line => [line.id, line]))
    // A deleted note stays deleted. Otherwise the copy of a note that was edited last is kept.
    const stamp = (line: Activity) => line.editedAt ?? line.createdAt
    for (const line of other.timeline) {
      const mine = lines.get(line.id)
      if (!mine || (!mine.deleted && (line.deleted || stamp(line) > stamp(mine)))) lines.set(line.id, line)
    }
    const newer = other.updatedAt > own.updatedAt ? other : own
    const merged: Entry = { ...newer, timeline: [...lines.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) }
    if (own.deleted || other.deleted) merged.deleted = true
    if (JSON.stringify(merged) !== JSON.stringify(own)) updated++
    byId.set(other.id, merged)
  }
  return { entries: [...byId.values()], added, updated }
}

// ---- Spreadsheets ----

/** Reads CSV text into rows. Handles quoted cells, doubled quotes, and line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const source = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { cell += '"'; i++ }
      else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === ',') { row.push(cell); cell = '' }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i++
      row.push(cell); cell = ''
      rows.push(row); row = []
    } else cell += char
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter(cells => cells.some(value => value.trim()))
}

/** Writes rows as CSV. A cell that a spreadsheet would run as a formula is prefixed so it stays text. */
export const toCsv = (rows: string[][]) => rows.map(row => row.map(value => {
  const safe = /^[=+\-@|%\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}).join(',')).join('\r\n')

const columns = ['Type', 'Company', 'Point of contact', 'Role', 'Email', 'Phone', 'Owner', 'Stage', 'Needs attention', 'Attention note', 'Next step', 'Next step due', 'Last contact', 'Links', 'Notes']
export const exportRows = (entries: Entry[]) => [columns, ...entries.filter(entry => !entry.deleted).map(entry => [
  labelOf(entry.kind), entry.company, entry.contact, entry.role, entry.email, entry.phone, entry.owner, stageOf(entry).label,
  entry.flagged ? 'Yes' : '', entry.flagReason, entry.nextStep, entry.nextStepDue, lastTouch(entry),
  entry.links.map(link => link.url).join(' '),
  timelineOf(entry).filter(line => line.kind !== 'change').map(line => `${line.on} ${line.author ? `(${line.author}) ` : ''}${line.text}`).join('\n'),
])]

// Header names a team's spreadsheet is likely to use for each field.
const aliases: Record<string, string[]> = {
  company: ['company', 'organization', 'organisation', 'firm', 'fund', 'account', 'company name'],
  contact: ['point of contact', 'contact', 'contact name', 'name', 'poc', 'person', 'full name'],
  role: ['role', 'title', 'position', 'job title'],
  email: ['email', 'e mail', 'email address', 'contact email'],
  phone: ['phone', 'mobile', 'phone number', 'tel'],
  owner: ['owner', 'responsible', 'main responsible', 'lead', 'assigned to', 'assignee', 'deriv8 lead', 'who'],
  kind: ['type', 'category', 'kind', 'segment'],
  stage: ['stage', 'status', 'pipeline stage', 'state'],
  note: ['notes', 'note', 'comments', 'comment', 'details', 'description'],
  link: ['links', 'link', 'url', 'website', 'linkedin', 'web'],
  nextStep: ['next step', 'next steps', 'next action', 'follow up', 'to do'],
  nextStepDue: ['next step due', 'due', 'due date', 'follow up date', 'next contact'],
}
export type Mapping = Record<string, number>
/** Finds which spreadsheet column feeds each CRM field, from the header row. */
export function mapColumns(header: string[]): Mapping {
  const names = header.map(fold)
  const mapping: Mapping = {}
  for (const [field, options] of Object.entries(aliases)) {
    const at = options.map(option => names.indexOf(option)).find(index => index >= 0)
    if (at !== undefined) mapping[field] = at
  }
  return mapping
}
const kindFrom = (text: string): Kind | undefined => {
  const value = fold(text)
  if (/\b(vc|venture|fund)\b/.test(value)) return 'vc'
  if (/\b(investor|invest|angel|family office|lp)\b/.test(value)) return 'investor'
  if (/\b(client|customer|prospect|lead|enterprise|partner)\b/.test(value)) return 'client'
  return undefined
}
const dayFrom = (text: string) => {
  const value = text.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const time = Date.parse(value)
  return value && !Number.isNaN(time) ? dayOf(new Date(time)) : ''
}

export type ImportResult = { entries: Entry[]; added: number; matched: number; skipped: number }
/**
 * Brings spreadsheet rows in. A row that matches an existing entry never overwrites what the team
 * has typed: it only fills blanks and adds its notes once, however many times the file is imported.
 */
export function importRows(rows: string[][], existing: Entry[], fallbackKind: Kind, fallbackOwner: string, context: Context): ImportResult {
  const [header, ...body] = rows
  const mapping = header ? mapColumns(header) : {}
  const entries = [...existing]
  const day = dayOf(context.now)
  let added = 0
  let matched = 0
  let skipped = 0
  for (const cells of body) {
    const read = (field: string) => (mapping[field] === undefined ? '' : cells[mapping[field]] ?? '').trim()
    const company = read('company')
    const contact = read('contact')
    if (!company && !contact) { skipped++; continue }
    const kind = kindFrom(read('kind')) ?? fallbackKind
    const stageText = fold(read('stage'))
    const stage = stagesFor(kind).find(item => fold(item.label) === stageText || item.id === stageText)?.id
    const note = read('note')
    const noteLine = (): Activity => ({ id: context.id(), kind: 'note', on: day, text: `[List import ${day}] ${note}`, author: context.author, createdAt: context.now.toISOString() })
    const links = read('link').split(/[\s,;]+/).filter(Boolean)
    const twin = findDuplicate(entries, { company, contact, email: read('email') })
    if (twin) {
      matched++
      const next: Entry = { ...twin }
      for (const field of ['contact', 'role', 'email', 'phone', 'owner', 'nextStep'] as const) if (!next[field]) next[field] = read(field)
      if (!next.nextStepDue) next.nextStepDue = dayFrom(read('nextStepDue'))
      const known = new Set(next.links.map(link => link.url))
      next.links = [...next.links, ...links.map(url => toLink(url, '', context.id)).filter(link => !known.has(link.url))]
      // The same note is added once, whatever day the file is imported again.
      const seen = next.timeline.some(line => line.text.replace(/^\[List import [\d-]+\] /, '') === note)
      if (note && !seen) next.timeline = [...next.timeline, noteLine()]
      if (JSON.stringify(next) !== JSON.stringify(twin)) next.updatedAt = context.now.toISOString()
      entries[entries.indexOf(twin)] = next
      continue
    }
    added++
    const entry = createEntry({ kind, company, contact, owner: read('owner') || fallbackOwner, role: read('role'), email: read('email'), phone: read('phone'), stage, nextStep: read('nextStep'), nextStepDue: dayFrom(read('nextStepDue')) }, context)
    entry.links = links.map(url => toLink(url, '', context.id))
    if (note) entry.timeline.push(noteLine())
    entry.unreviewed = true
    entries.push(entry)
  }
  return { entries, added, matched, skipped }
}
