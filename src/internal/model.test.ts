import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addActivity, attentionOf, createEntry, editActivity, editEntry, findDuplicate, importRows, lastTouch, mergeEntries, parseCsv, progressOf, removeActivity, stageOf, timelineOf, toCsv, toLink, type Context } from './model.ts'

let counter = 0
const at = (iso: string, author = 'Belmer'): Context => ({ now: new Date(iso), author, id: () => `id-${++counter}` })
const lead = (context = at('2026-12-01T10:00:00')) => createEntry({ kind: 'client', company: 'Acme Robotics', contact: 'Dana Lee', owner: 'Ravi', email: 'dana@acme.example' }, context)

test('a new entry starts at the first stage of its pipeline and records when it was added', () => {
  assert.equal(stageOf(lead()).label, 'Lead')
  assert.equal(stageOf(createEntry({ kind: 'vc', company: 'Northwind Capital', contact: 'Sam', owner: 'Kartik' }, at('2026-12-01T10:00:00'))).label, 'Identified')
  assert.equal(lead().timeline[0].text, 'Added as Lead')
})

test('moving stage or owner writes a dated line to the timeline', () => {
  const moved = editEntry(lead(), { stage: 'discovery', owner: 'Kartik' }, at('2026-12-05T09:00:00'))
  assert.deepEqual(timelineOf(moved).filter(line => line.on === '2026-12-05').map(line => line.text).sort(), ['Owner: Ravi → Kartik', 'Stage: Lead → Discovery'])
})

test('changing type resets a stage the new pipeline does not have', () => {
  const pilot = editEntry(lead(), { stage: 'pilot' }, at('2026-12-02T09:00:00'))
  assert.equal(stageOf(editEntry(pilot, { kind: 'investor' }, at('2026-12-03T09:00:00'))).label, 'Identified')
})

test('attention: a flag, an overdue next step, and a conversation gone quiet', () => {
  const entry = editEntry(lead(), { nextStep: 'Send deck', nextStepDue: '2026-12-10' }, at('2026-12-02T09:00:00'))
  assert.equal(attentionOf(entry, '2026-12-09').needed, false)
  assert.equal(attentionOf(entry, '2026-12-11').overdue, true)
  assert.equal(attentionOf(entry, '2026-12-30').quietDays, 29)
  assert.equal(attentionOf(editEntry(entry, { stage: 'lost' }, at('2026-12-12T09:00:00')), '2026-12-30').needed, false)
  assert.equal(attentionOf(editEntry(lead(), { flagged: true }, at('2026-12-02T09:00:00')), '2026-12-02').needed, true)
})

test('notes are dated, and last contact ignores housekeeping lines', () => {
  const noted = addActivity(lead(), { kind: 'call', text: 'Intro call', on: '2026-12-08' }, at('2026-12-09T09:00:00'))
  const moved = editEntry(noted, { stage: 'contacted' }, at('2026-12-20T09:00:00'))
  assert.equal(lastTouch(moved), '2026-12-08')
  assert.equal(timelineOf(moved)[0].text, 'Stage: Lead → Contacted')
})

test('a note can be rewritten and redated, and a merge keeps the latest wording', () => {
  const noted = addActivity(lead(), { kind: 'note', text: 'Intro cal', on: '2026-12-08' }, at('2026-12-08T09:00:00'))
  const id = noted.timeline[1].id
  const fixed = editActivity(noted, id, { text: 'Intro call with the CTO', kind: 'call', on: '2026-12-07' }, at('2026-12-09T09:00:00', 'Ravi'))
  const line = timelineOf(fixed).find(item => item.id === id)!
  assert.deepEqual([line.text, line.kind, line.on, line.author, !!line.editedAt], ['Intro call with the CTO', 'call', '2026-12-07', 'Belmer', true])
  assert.equal(lastTouch(fixed), '2026-12-07')
  assert.equal(editActivity(fixed, id, { text: 'Intro call with the CTO' }, at('2026-12-10T09:00:00')), fixed)
  assert.equal(editActivity(fixed, fixed.timeline[0].id, { text: 'Rewritten history' }, at('2026-12-10T09:00:00')), fixed)
  for (const [mine, theirs] of [[noted, fixed], [fixed, noted]]) assert.equal(timelineOf(mergeEntries([mine], [theirs]).entries[0]).find(item => item.id === id)!.text, 'Intro call with the CTO')
})

test('progress compares stages across both pipelines', () => {
  const funding = createEntry({ kind: 'vc', company: 'Northwind Capital', contact: 'Sam', owner: 'Kartik', stage: 'diligence' }, at('2026-12-01T10:00:00'))
  assert.ok(progressOf(lead()) < progressOf(funding) && progressOf(funding) < progressOf({ kind: 'client', stage: 'won' }) && progressOf({ kind: 'client', stage: 'won' }) < progressOf({ kind: 'vc', stage: 'lost' }))
})

test('duplicates: the same email, or the same company unless a different contact is named', () => {
  const entries = [lead()]
  assert.ok(findDuplicate(entries, { company: 'ACME', contact: 'D. Lee', email: 'Dana@Acme.example ' }))
  assert.ok(findDuplicate(entries, { company: 'acme  robotics', contact: '', email: '' }))
  assert.ok(findDuplicate(entries, { company: 'Acme Robotics', contact: 'dana lee', email: '' }))
  assert.equal(findDuplicate(entries, { company: 'Acme Robotics', contact: 'Lou Park', email: '' }), undefined)
  assert.equal(findDuplicate(entries, { company: 'Acme Robotics', contact: 'Dana Lee', email: 'other@acme.example' }), undefined)
  assert.equal(findDuplicate(entries, { company: 'Other Co', contact: 'Dana Lee', email: '' }), undefined)
  assert.equal(findDuplicate(entries, { company: '', contact: '', email: '' }), undefined)
  const angel = [createEntry({ kind: 'investor', company: '', contact: 'Sam Ortiz', owner: 'Ravi' }, at('2026-12-01T10:00:00'))]
  assert.ok(findDuplicate(angel, { company: '', contact: 'sam ortiz', email: '' }))
})

test('merging two copies keeps the later edit and every note, and deleted notes stay deleted', () => {
  const base = addActivity(lead(), { kind: 'note', text: 'Shared note' }, at('2026-12-02T09:00:00'))
  const mine = addActivity(base, { kind: 'note', text: 'My note' }, at('2026-12-03T09:00:00'))
  const theirs = removeActivity(editEntry(addActivity(base, { kind: 'note', text: 'Their note' }, at('2026-12-04T09:00:00', 'Ravi')), { stage: 'discovery' }, at('2026-12-05T09:00:00', 'Ravi')), base.timeline[1].id, at('2026-12-06T09:00:00', 'Ravi'))
  const { entries, added, updated } = mergeEntries([mine], [theirs, lead(at('2026-12-07T09:00:00'))])
  assert.deepEqual([added, updated], [1, 1])
  const merged = entries.find(entry => entry.id === base.id)!
  assert.equal(stageOf(merged).label, 'Discovery')
  assert.deepEqual(timelineOf(merged).filter(line => line.kind === 'note').map(line => line.text).sort(), ['My note', 'Their note'])
  assert.equal(mergeEntries(entries, [theirs]).updated, 0)
})

test('CSV: quoted cells survive a round trip, and formulas are defused on export', () => {
  const rows = [['Company', 'Notes'], ['Acme, Inc.', 'Said "yes"\nthen paused'], ['=HYPERLINK("x")', '+1 555']]
  const csv = toCsv(rows)
  assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`) && csv.includes(`"'+1 555"`))
  assert.deepEqual(parseCsv(csv)[1], rows[1])
})

test('importing a spreadsheet adds rows, never overwrites typed fields, and is safe to repeat', () => {
  const sheet = parseCsv('Firm,Contact,Email,Type,Status,Notes,Website\nAcme Robotics,Dana Lee,dana@acme.example,Customer,Pilot,Met at summit,acme.example\nNorthwind Capital,Sam Ortiz,,VC,Diligence,Asked for deck,\n,,,,,,')
  const existing = [editEntry(lead(), { role: 'CTO' }, at('2026-12-02T09:00:00'))]
  const first = importRows(sheet, existing, 'client', 'Belmer', at('2026-12-10T09:00:00'))
  assert.deepEqual([first.added, first.matched, first.skipped], [1, 1, 0])
  const acme = first.entries[0]
  assert.equal(stageOf(acme).label, 'Lead')
  assert.equal(acme.role, 'CTO')
  assert.equal(acme.links[0].url, 'https://acme.example')
  assert.equal(timelineOf(acme)[0].text, '[List import 2026-12-10] Met at summit')
  const northwind = first.entries[1]
  assert.deepEqual([northwind.kind, stageOf(northwind).label, northwind.owner, northwind.unreviewed], ['vc', 'Diligence', 'Belmer', true])
  const again = importRows(sheet, first.entries, 'client', 'Belmer', at('2026-12-20T09:00:00'))
  assert.deepEqual([again.added, again.matched], [0, 2])
  assert.equal(again.entries[0].timeline.length, acme.timeline.length)
  assert.equal(again.entries[0].updatedAt, acme.updatedAt)
})

test('links get a scheme and a readable label', () => {
  assert.deepEqual(toLink('www.linkedin.com/in/someone', '', () => 'x'), { id: 'x', label: 'linkedin.com', url: 'https://www.linkedin.com/in/someone' })
})
