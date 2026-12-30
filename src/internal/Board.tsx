import { useState } from 'react'
import { attentionOf, kinds, pipelines, type Entry, type Kind } from './model'
import { Icon, nameOf } from './ui'

type Props = { entries: Entry[]; tab: 'all' | Kind; today: string; onOpen: (id: string) => void; onMove: (entry: Entry, stage: string) => void }

/**
 * The pipeline at a glance: one coloured column per stage, and every lead as a dot and a name
 * in the stage where it stands. A lead can be dragged to another stage of its own pipeline.
 */
export default function Board({ entries, tab, today, onOpen, onMove }: Props) {
  const [held, setHeld] = useState<Entry | null>(null)
  const [over, setOver] = useState('')
  const boards = pipelines.filter(board => tab === 'all' || board.kinds.includes(tab))
  const drop = () => { setHeld(null); setOver('') }

  return <div className="mt-5 grid gap-9">
    {boards.map(board => {
      const leads = entries.filter(entry => board.kinds.includes(entry.kind))
      const accepts = !!held && board.kinds.includes(held.kind)
      return <section key={board.id} aria-label={`${board.label} stages`}>
        {boards.length > 1 && <h2 className="mb-3 text-lg font-medium tracking-[-.01em]">{board.label} <span className="ml-1 text-base font-normal text-(color:--e-muted)">{leads.length}</span></h2>}
        <div className="crm-board grid gap-2" style={{ '--columns': board.stages.length } as React.CSSProperties}>
          {board.stages.map(stage => {
            const here = leads.filter(entry => entry.stage === stage.id)
            const target = `${board.id}:${stage.id}`
            return <div key={stage.id} data-stage={stage.id} data-over={over === target || undefined} className="crm-column rounded-2xl p-2 lg:min-h-44"
              onDragOver={event => { if (!accepts) return; event.preventDefault(); event.dataTransfer.dropEffect = 'move'; if (over !== target) setOver(target) }}
              onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver('') }}
              onDrop={event => { event.preventDefault(); if (held && accepts && held.stage !== stage.id) onMove(held, stage.id); drop() }}>
              <h3 className="flex min-h-8 items-center gap-2 px-1.5 text-[.8125rem] font-medium">
                <span aria-hidden="true" className="crm-stage-dot" /><span className="leading-tight">{stage.label}</span><span className="ml-auto text-(color:--e-muted)">{here.length}</span>
              </h3>
              {here.length > 0 && <ul className="mt-1 flex flex-wrap gap-1 lg:grid">
                {here.map(entry => {
                  const state = attentionOf(entry, today)
                  return <li key={entry.id} className="min-w-0 max-w-full">
                    <button type="button" draggable onClick={() => onOpen(entry.id)} onDragStart={event => { event.dataTransfer.setData('text/plain', nameOf(entry)); event.dataTransfer.effectAllowed = 'move'; setHeld(entry) }} onDragEnd={drop}
                      title={[entry.company && entry.contact, entry.owner, entry.flagged ? entry.flagReason || 'Needs attention' : state.overdue ? 'Next step is overdue' : entry.nextStep].filter(Boolean).join(' · ')}
                      className={`flex min-h-10 w-full max-w-full items-center gap-2 rounded-xl bg-(--e-surface) px-2.5 py-1.5 text-left text-sm leading-snug font-medium shadow-[0_1px_2px_var(--e-panelShadow)] hover:text-(color:--e-accent) lg:cursor-grab ${held?.id === entry.id ? 'opacity-50' : ''}`}>
                      <span aria-hidden="true" className="crm-stage-dot" />
                      <span className="min-w-0 max-lg:truncate lg:[overflow-wrap:anywhere]">{nameOf(entry)}{tab === 'all' && board.kinds.length > 1 && <span className="ml-1.5 text-[.8125rem] font-normal whitespace-nowrap text-(color:--e-muted)">{kinds.find(kind => kind.id === entry.kind)!.label}</span>}</span>
                      {state.needed && <span className="ml-auto shrink-0 text-(color:--crm-warn)"><Icon name="flag" size={14} fill={entry.flagged} /><span className="sr-only">Needs attention</span></span>}
                    </button>
                  </li>
                })}
              </ul>}
            </div>
          })}
        </div>
      </section>
    })}
  </div>
}
