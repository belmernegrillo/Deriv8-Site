import { useEffect, useRef, useState, type ReactNode } from 'react'
import { daysBetween, type Entry } from './model'

// Shared look of the CRM: Option 11's Daylight tokens, pill actions, hairline rules.
export const shell = 'mx-auto w-full max-w-[1200px] px-5 sm:px-8'
export const label = 'text-[.8125rem] font-medium text-(color:--e-muted)'
export const field = 'min-h-11 w-full rounded-xl border border-(--e-lineStrong) bg-(--e-surface) px-3.5 text-[.9375rem] text-(color:--e-text) placeholder:text-(color:--n-second) hover:border-(--e-lineAccent)'
export const primary = 'crm-primary inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-white disabled:opacity-50'
export const secondary = 'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-(--e-lineStrong) bg-(--e-surface) px-4 text-sm font-medium text-(color:--e-text) hover:border-(--e-lineAccent) hover:bg-(--e-hover)'
export const ghost = 'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium text-(color:--e-muted) hover:bg-(--e-hover) hover:text-(color:--e-text)'
export const iconButton = 'grid size-11 shrink-0 place-items-center rounded-full text-(color:--e-muted) hover:bg-(--e-hover) hover:text-(color:--e-text)'

const paths = {
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4',
  chevron: 'M9 6l6 6-6 6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  out: 'M14 5h5v5M19 5l-8 8M11 7H6v11h11v-5',
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
  flag: 'M6 21V4M6 5h11l-2 4 2 4H6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
  list: 'M4 7h16M4 12h16M4 17h16',
  board: 'M5 5h3.5v14H5zM10.25 5h3.5v9h-3.5zM15.5 5H19v11h-3.5z',
  up: 'M12 19V6M6.5 11.5L12 6l5.5 5.5',
} as const
export function Icon({ name, size = 18, fill = false }: { name: keyof typeof paths; size?: number; fill?: boolean }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={name === 'more' ? 2.6 : 1.6} strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={paths[name]} /></svg>
}

/** A stage's colour as a small dot. The colour comes from `data-stage` on the dot or on any parent. */
export const StageDot = ({ stage }: { stage?: string }) => <span aria-hidden="true" className="crm-stage-dot" data-stage={stage} />

const noon = (day: string) => new Date(`${day}T12:00:00`)
export const fmtDay = (day: string, today: string) => noon(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' }) })
export const ago = (day: string, today: string) => {
  const days = daysBetween(day, today)
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : days > 1 && days < 60 ? `${days}d ago` : fmtDay(day, today)
}
export const dueLabel = (day: string, today: string) => {
  const days = daysBetween(today, day)
  return days < 0 ? `Overdue ${-days}d` : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : fmtDay(day, today)
}
export const nameOf = (entry: Pick<Entry, 'company' | 'contact'>) => entry.company || entry.contact || 'Untitled'

/** Dialog behaviour: focus moves in, Tab stays inside, Escape closes, and focus returns where it was. */
export function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const node = ref.current!
    const before = document.activeElement as HTMLElement | null
    const inside = () => [...node.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select, textarea')].filter(item => item.offsetParent !== null)
    ;(node.querySelector<HTMLElement>('[data-autofocus]') ?? node).focus()
    const onKey = (event: KeyboardEvent) => {
      // A field that is mid-edit takes Escape for itself, to cancel that edit only.
      if (event.key === 'Escape' && (event.target as HTMLElement).closest('[data-escape]')) return
      if (event.key === 'Escape') { event.stopPropagation(); close.current(); return }
      if (event.key !== 'Tab') return
      const items = inside()
      if (!items.length) return
      if (event.shiftKey && (document.activeElement === items[0] || document.activeElement === node)) { event.preventDefault(); items.at(-1)!.focus() }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus() }
    }
    node.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { node.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; before?.focus?.() }
  }, [])
  return ref
}

export function Modal({ title, intro, onClose, children, alert = false }: { title: string; intro?: ReactNode; onClose: () => void; children: ReactNode; alert?: boolean }) {
  const ref = useDialog(onClose)
  return <div className="crm-scrim fixed inset-0 z-50 grid items-end justify-items-center overflow-y-auto bg-[#16234159] sm:items-center sm:p-6" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <div ref={ref} role={alert ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby="crm-modal-title" tabIndex={-1}
      className={`crm-modal w-full ${alert ? 'sm:max-w-md' : 'sm:max-w-xl'} rounded-t-3xl border border-(--e-line) bg-(--e-surface) p-6 shadow-[0_24px_60px_var(--e-panelShadow)] outline-none sm:rounded-3xl sm:p-8`}>
      <div className="flex items-start justify-between gap-4">
        <h2 id="crm-modal-title" className="text-2xl leading-tight font-medium tracking-[-.02em]">{title}</h2>
        {!alert && <button type="button" onClick={onClose} aria-label="Close" className={`${iconButton} -mt-2 -mr-2`}><Icon name="close" /></button>}
      </div>
      {intro && <p className="mt-2 text-[.9375rem] leading-relaxed text-(color:--e-muted)">{intro}</p>}
      <div className="mt-6">{children}</div>
    </div>
  </div>
}

/** A text field that saves when you leave it or press Enter. */
export function Saved({ name, value, onSave, type = 'text', placeholder, className = '', autoFocus = false }: { name: string; value: string; onSave: (value: string) => void; type?: string; placeholder?: string; className?: string; autoFocus?: boolean }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const save = () => { if (draft.trim() !== value) onSave(draft.trim()) }
  return <input aria-label={name} type={type} value={draft} placeholder={placeholder} data-autofocus={autoFocus || undefined} data-escape={draft !== value || undefined} className={`${field} ${className}`}
    onChange={event => { setDraft(event.target.value); if (type === 'date') onSave(event.target.value) }} onBlur={save}
    onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); if (event.key === 'Escape' && draft !== value) setDraft(value) }} />
}

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
