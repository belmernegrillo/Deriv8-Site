import { useCallback, useEffect, useRef, useState } from 'react'
import { addActivity, createEntry, dayOf, editEntry, type Context, type Entry } from './model'

// Everything the CRM keeps. Today it lives in this browser; a shared backend would replace `read` and `write` only.
export type Data = { entries: Entry[]; team: string[]; me: string }
const key = 'deriv8-crm-v1'
const empty = (): Data => ({ entries: [], team: ['Ravi', 'Steve T.', 'Kartik', 'Steve V.', 'Belmer', 'Shalu'], me: '' })

function read(): { data: Data; problem: string } {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return { data: empty(), problem: '' }
    const saved = JSON.parse(raw) as Partial<Data>
    if (!Array.isArray(saved.entries)) throw new Error('No entries')
    return { data: { ...empty(), ...saved, entries: saved.entries.filter(entry => entry?.id && entry.kind && Array.isArray(entry.timeline)) }, problem: '' }
  } catch {
    // Keep the unreadable copy aside so a later save cannot erase it.
    try { const raw = localStorage.getItem(key); if (raw) localStorage.setItem(`${key}-unreadable`, raw) } catch { /* Storage is unavailable. */ }
    return { data: empty(), problem: 'The saved CRM data in this browser could not be read. A copy was kept aside. Restore a backup to continue from where the team left off.' }
  }
}
function write(data: Data) {
  try { localStorage.setItem(key, JSON.stringify(data)); return '' }
  catch { return "This change could not be saved in this browser. Download a backup now so nothing is lost." }
}

export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export function useCrm() {
  const [first] = useState(read)
  const [data, setData] = useState(first.data)
  const [problem, setProblem] = useState(first.problem)
  const latest = useRef(data)
  const previous = useRef<Data | null>(null)

  const commit = useCallback((change: (data: Data) => Data) => {
    previous.current = latest.current
    latest.current = change(latest.current)
    setData(latest.current)
    setProblem(write(latest.current))
  }, [])
  /** Puts back the data as it was before the last change. */
  const undo = useCallback(() => {
    if (!previous.current) return
    latest.current = previous.current
    previous.current = null
    setData(latest.current)
    setProblem(write(latest.current))
  }, [])
  // Another tab of the CRM saved: show its data here too.
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== key) return
      latest.current = read().data
      setData(latest.current)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const context = useCallback((): Context => ({ now: new Date(), author: latest.current.me, id: newId }), [])
  return { data, problem, commit, undo, context }
}

/** Fictional entries that show how the CRM reads when it is in use. None of these are real people or firms. */
export function sampleEntries(today: Date): Entry[] {
  const at = (daysAgo: number, author: string): Context => ({ now: new Date(today.getTime() - daysAgo * 86_400_000), author, id: newId })
  const due = (days: number) => dayOf(new Date(today.getTime() + days * 86_400_000))
  const rows: [Parameters<typeof createEntry>[0], number, [number, 'note' | 'call' | 'email' | 'meeting', string][], Partial<Entry>][] = [
    [{ kind: 'vc', company: 'Example Ridge Ventures', contact: 'Avery Sample', role: 'Partner', email: 'avery@ridge.example', owner: 'Ravi', link: 'ridge.example' }, 34, [[30, 'email', 'Sent the investor deck and the Play-E benchmark summary.'], [16, 'meeting', 'Partner meeting. Strong interest in the accuracy benchmark. Asked for two customer references.'], [3, 'call', 'Walked through the data room. They want the reference calls before the next partner meeting.']], { stage: 'diligence', nextStep: 'Set up two reference calls', nextStepDue: due(-2), flagged: true, flagReason: 'References promised last week' }],
    [{ kind: 'vc', company: 'Sample Harbor Capital', contact: 'Jordan Placeholder', role: 'Principal', email: 'jordan@harbor.example', owner: 'Kartik' }, 20, [[19, 'email', 'Warm intro from an advisor. Shared the one-page overview.'], [6, 'call', 'First call. Focused on enterprise data workflows. Wants a product demo.']], { stage: 'talking', nextStep: 'Product demo with Steve V.', nextStepDue: due(4) }],
    [{ kind: 'vc', company: 'Demo Peak Partners', contact: 'Riley Test', role: 'Associate', email: 'riley@peak.example', owner: 'Ravi' }, 41, [[40, 'email', 'Cold outreach with the deck. No reply yet.']], { stage: 'contacted', nextStep: 'Follow up with the benchmark update' }],
    [{ kind: 'investor', company: 'Example Family Office', contact: 'Morgan Sample', role: 'Managing Director', email: 'morgan@familyoffice.example', owner: 'Kartik' }, 27, [[25, 'meeting', 'Coffee in Palo Alto. Invests alongside lead VCs, typical check is small.'], [9, 'email', 'Sent the terms summary. Wants to see who leads the round.']], { stage: 'talking', nextStep: 'Update once a lead is confirmed', nextStepDue: due(12) }],
    [{ kind: 'investor', company: '', contact: 'Casey Placeholder', role: 'Angel investor', email: 'casey@angel.example', owner: 'Steve T.' }, 50, [[48, 'call', 'Committed verbally after the technical deep dive.'], [45, 'email', 'Signed documents received.']], { stage: 'won' }],
    [{ kind: 'client', company: 'Sample Freight Co.', contact: 'Taylor Example', role: 'VP Data', email: 'taylor@freight.example', owner: 'Steve V.', link: 'freight.example' }, 30, [[28, 'meeting', 'Discovery session. Analysts spend most of the week on repeated report queries.'], [12, 'meeting', 'Agreed the proof of concept scope: three recurring reports, owner permissions kept.'], [2, 'note', 'Proof of concept is running. First two reports match the analyst output.']], { stage: 'poc', nextStep: 'Review results with their data team', nextStepDue: due(1) }],
    [{ kind: 'client', company: 'Demo Health Systems', contact: 'Jamie Test', role: 'Director of Analytics', email: 'jamie@health.example', owner: 'Belmer' }, 18, [[17, 'email', 'Inbound demo request from the website.'], [10, 'call', 'Intro call. Security review is required before any pilot.']], { stage: 'discovery', nextStep: 'Send the security overview', nextStepDue: due(-5) }],
    [{ kind: 'client', company: 'Example Insurance Group', contact: 'Quinn Sample', role: 'Head of Operations', email: 'quinn@insurance.example', owner: 'Ravi' }, 8, [[7, 'note', 'Met at a conference. Interested in claims reporting.']], { stage: 'new', nextStep: 'Book an intro call', nextStepDue: due(6) }],
    [{ kind: 'client', company: 'Sample Retail Labs', contact: 'Drew Placeholder', role: 'CTO', email: 'drew@retail.example', owner: 'Steve V.' }, 60, [[58, 'call', 'Good fit on paper, but budget is frozen until next fiscal year.']], { stage: 'lost' }],
  ]
  return rows.map(([draft, age, lines, later]) => {
    let entry = createEntry(draft, at(age, draft.owner))
    for (const [daysAgo, kind, text] of [...lines].sort((a, b) => b[0] - a[0])) entry = addActivity(entry, { kind, text }, at(daysAgo, draft.owner))
    entry = editEntry(entry, later, at(Math.max(0, Math.min(...lines.map(line => line[0])) - 1), draft.owner))
    return { ...entry, sample: true }
  })
}
