import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'

export const versions = [
  { id: 'home', label: 'Option 1 - lightning' },
  { id: 'enterprise-violet', label: 'Option 3 - new content' },
  { id: 'enterprise-light', label: 'Option 4 - new content light' },
  { id: 'enterprise-shader', label: 'Option 5 - shader ambiance' },
  { id: 'enterprise-orbit', label: 'Option 6 - Orbit Dark' },
  { id: 'enterprise-daylight', label: 'Option 7 - Daylight' },
  { id: 'narrative-paper', label: 'Option 8 - Paper' },
  { id: 'narrative-graphite', label: 'Option 9 - Graphite' },
  { id: 'narrative-daylight', label: 'Option 10 - Paper Daylight' },
  { id: 'narrative-rings', label: 'Option 11 - Daylight Rings' },
  { id: 'path-home', label: 'Option 12 - Pathline' },
  { id: 'path-orbit', label: 'Option 13 - Orbit Trace' },
  { id: 'narrative-rings-dark', label: 'Option 14 - Rings Dark' },
] as const
export type Version = (typeof versions)[number]['id']

const groups = [['top', 'Top Options'], ['other', 'Other Explorations']] as const
type Group = (typeof groups)[number][0]
type Order = Record<Group, Version[]>
type Slot = { group: Group; index: number }

// The menu order before anyone rearranges it. Each browser then keeps its own saved order.
const firstTop: Version[] = ['narrative-rings', 'enterprise-orbit', 'path-home', 'path-orbit']
const firstOther: Version[] = ['narrative-daylight', 'narrative-rings-dark', 'enterprise-daylight', 'enterprise-shader', 'narrative-paper', 'enterprise-violet', 'enterprise-light', 'home', 'narrative-graphite']
// Options added later, and not yet placed in either list, follow at the end.
const firstOrder: Order = { top: firstTop, other: [...firstOther, ...versions.map(({ id }) => id).filter(id => !firstTop.includes(id) && !firstOther.includes(id))] }
/** The first option before anyone rearranges the menu. The published pages are prepared in this design. */
export const defaultOption = firstTop[0]
const orderKey = 'deriv8-option-order'

/** The saved order. Unknown ids are dropped, and options added since it was saved join Other Explorations. */
function readOrder(): Order {
  try {
    const saved = JSON.parse(localStorage.getItem(orderKey) ?? 'null')
    if (!saved) return firstOrder
    const known = new Set<string>(versions.map(({ id }) => id))
    const seen = new Set<string>()
    const keep = (list: unknown) => (Array.isArray(list) ? list : []).filter((id): id is Version => known.has(id) && !seen.has(id) && Boolean(seen.add(id)))
    const top = keep(saved.top)
    const other = keep(saved.other)
    return { top, other: [...other, ...versions.map(({ id }) => id).filter(id => !seen.has(id))] }
  } catch {
    return firstOrder
  }
}

/** The option the site opens on: the first one in the menu, as this browser last arranged it. */
export function firstOption(): Version {
  const { top, other } = readOrder()
  return top[0] ?? other[0] ?? versions[0].id
}

const groupOf = (order: Order, id: Version): Group => order.top.includes(id) ? 'top' : 'other'

/** Moves `id` to sit before the item now at `index` in `group`. */
function moveOption(order: Order, id: Version, { group, index }: Slot): Order {
  const from = groupOf(order, id)
  const at = order[from].indexOf(id)
  const next: Order = { top: order.top.filter(option => option !== id), other: order.other.filter(option => option !== id) }
  next[group].splice(from === group && at < index ? index - 1 : index, 0, id)
  return next
}

const Grip = () => <svg aria-hidden="true" width="8" height="14" viewBox="0 0 8 14" fill="currentColor">
  {[2, 7, 12].map(y => <g key={y}><circle cx="1.5" cy={y} r="1.25" /><circle cx="6.5" cy={y} r="1.25" /></g>)}
</svg>

/** The options menu: two sections, with rows that can be dragged within and between them. */
export default function VersionOptions({ value, onChange, light = false }: { value: Version; onChange: (version: Version) => void; light?: boolean }) {
  const [open, setOpen] = useState(false)
  const [order, setOrder] = useState(readOrder)
  const [drag, setDrag] = useState<Slot & { id: Version; dy: number; height: number } | null>(null)
  const [moved, setMoved] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const press = useRef<{ id: Version; y: number; scroll: number } | null>(null)
  const justDragged = useRef(false)
  const refocus = useRef<Version | null>(null)

  const close = () => {
    setOpen(false)
    trigger.current?.focus()
  }
  const place = (id: Version, slot: Slot) => {
    const next = moveOption(order, id, slot)
    setOrder(next)
    setMoved(`${versions.find(option => option.id === id)?.label} moved to ${groups.find(([group]) => group === slot.group)?.[1]}, position ${next[slot.group].indexOf(id) + 1}.`)
    try { localStorage.setItem(orderKey, JSON.stringify(next)) } catch { /* The order still holds for this visit. */ }
  }
  // Alt + arrow keys move the focused option one place, across the section boundary when it is at an edge.
  const nudge = (id: Version, step: -1 | 1) => {
    const group = groupOf(order, id)
    const at = order[group].indexOf(id)
    const slot: Slot | null = step < 0
      ? at > 0 ? { group, index: at - 1 } : group === 'other' ? { group: 'top', index: order.top.length } : null
      : at < order[group].length - 1 ? { group, index: at + 2 } : group === 'top' ? { group: 'other', index: 0 } : null
    if (!slot) return
    refocus.current = id
    place(id, slot)
  }
  useLayoutEffect(() => {
    if (!refocus.current) return
    menu.current?.querySelector<HTMLElement>(`[data-option="${refocus.current}"] button`)?.focus()
    refocus.current = null
  }, [order])

  /** The slot under the pointer, read from where rows are laid out and not from where they have been nudged to. */
  const slotAt = (clientY: number): Slot => {
    const root = menu.current
    if (root) {
      const y = clientY - root.getBoundingClientRect().top - root.clientTop + root.scrollTop
      for (const [group] of groups) {
        const section = root.querySelector<HTMLElement>(`[data-group="${group}"]`)
        const rows = section?.querySelectorAll<HTMLElement>('[data-option]') ?? []
        for (let i = 0; i < rows.length; i++) if (y < rows[i].offsetTop + rows[i].offsetHeight / 2) return { group, index: i }
        // Past the last row of Top Options, and not yet halfway down the next heading.
        if (group === 'top' && section && y < section.offsetTop + section.offsetHeight + 16) return { group, index: rows.length }
      }
    }
    return { group: 'other', index: order.other.length }
  }
  const onPointerDown = (id: Version) => (event: PointerEvent<HTMLLIElement>) => {
    // A mouse can drag the whole row. Touch drags from the grip, so the menu can still scroll.
    if (event.button !== 0 || event.pointerType !== 'mouse' && !(event.target as Element).closest('[data-grip]')) return
    press.current = { id, y: event.clientY, scroll: menu.current?.scrollTop ?? 0 }
  }
  const onPointerMove = (event: PointerEvent<HTMLLIElement>) => {
    const start = press.current
    const box = menu.current
    if (!start || !box) return
    if (!drag) {
      if (Math.abs(event.clientY - start.y) < 5) return
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    const edge = box.getBoundingClientRect()
    if (event.clientY < edge.top + 28) box.scrollTop -= 10
    else if (event.clientY > edge.bottom - 28) box.scrollTop += 10
    const dy = event.clientY - start.y + box.scrollTop - start.scroll
    setDrag({ id: start.id, dy, height: event.currentTarget.offsetHeight, ...slotAt(event.clientY) })
  }
  const onPointerEnd = (event: PointerEvent<HTMLLIElement>) => {
    press.current = null
    if (!drag) return
    // The click that follows a drag must not choose the option.
    justDragged.current = true
    setTimeout(() => { justDragged.current = false }, 80)
    if (event.type === 'pointerup') place(drag.id, drag)
    setDrag(null)
  }

  const rowTone = (id: Version) => light
    ? `hover:bg-[#eee4fa] ${value === id ? 'bg-[#f0e7fa] text-[#412560]' : 'text-[#534365]'}`
    : `hover:bg-[#2d2044] ${value === id ? 'bg-[#26183e] text-[#f5eaff]' : 'text-[#d0beda]'}`
  const linkTone = `flex min-h-11 items-center rounded-sm px-3 text-sm ${light ? 'text-[#4f3177] hover:bg-[#eee4fa]' : 'text-[#e5d0ff] hover:bg-[#2d2044]'}`
  const rule = light ? 'border-[#d7c7e6]' : 'border-[#574470]'
  // While a row is held, the rest of the menu previews the drop: each heading and row moves by
  // the number of rows that would sit above it afterwards, less the number that sit above it now.
  const preview = drag && moveOption(order, drag.id, drag)
  const rowsAbove = (list: Order, key: string) => {
    let count = 0
    for (const [group] of groups) {
      if (key === group) return count
      // An empty section shows a placeholder the height of a row.
      if (!list[group].length) count++
      for (const id of list[group]) {
        if (id === key) return count
        count++
      }
    }
    return count
  }
  const aside = (key: string) => {
    if (!drag || !preview) return undefined
    const step = (rowsAbove(preview, key) - rowsAbove(order, key)) * drag.height
    return { transform: step ? `translateY(${step}px)` : undefined, transition: 'transform .16s cubic-bezier(.2,.7,.3,1)' }
  }

  return (
    <div className="relative z-10 shrink-0"
      onBlur={(event) => { if (!refocus.current && !event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}>
      <button ref={trigger} type="button" aria-expanded={open} aria-controls="version-options" onClick={() => setOpen(!open)}
        className={`flex min-h-11 max-w-[130px] cursor-pointer items-center gap-2 rounded-md border px-3 text-left text-sm leading-tight font-medium sm:max-w-[170px] xl:max-w-none ${light ? 'border-[#a78fbd] bg-[#faf7ff] text-[#4f3177] hover:border-[#7953ad] hover:bg-[#f0e7fb]' : 'border-[#574470] bg-[#171027] text-[#e5d0ff] hover:border-[#bf99ff] hover:bg-[#26183e]'}`}>
        {versions.find((option) => option.id === value)?.label}
        <svg aria-hidden="true" className={`shrink-0 ${open ? 'rotate-180' : ''}`} width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div ref={menu} id="version-options" hidden={!open} role="group" aria-label="Story versions" data-dragging={drag ? '' : undefined}
        className={`absolute top-full right-0 mt-2 max-h-[calc(100dvh-5.5rem)] w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-md border p-1.5 select-none ${light ? 'border-[#a78fbd] bg-[#fcfaff] text-[#412560] shadow-[0_14px_36px_#371c6928]' : 'border-[#574470] bg-[#171027] shadow-[0_14px_36px_#090611]'}`}>
        <p id="version-options-help" className="sr-only">Drag an option to reorder it or move it between sections. With the keyboard, hold Alt and press the up or down arrow.</p>
        <p aria-live="polite" className="sr-only">{moved}</p>
        {groups.map(([group, title], g) => <section key={group} data-group={group} aria-labelledby={`version-options-${group}`}>
          <h3 id={`version-options-${group}`} style={aside(group)} className={`px-3 pb-1.5 text-xs font-medium motion-reduce:transition-none! ${g ? 'pt-4' : 'pt-2'} ${light ? 'text-[#6d5a85]' : 'text-[#a797c6]'}`}>{title}</h3>
          <ul>
            {order[group].map((id) => {
              const lifted = drag?.id === id
              return <li key={id} data-option={id} data-held={lifted ? '' : undefined} className={`relative motion-reduce:transition-none! ${lifted ? light ? 'bg-[#f0e7fa]' : 'bg-[#26183e]' : ''}`}
                style={lifted ? { transform: `translateY(${drag.dy}px)` } : aside(id)}
                onPointerDown={onPointerDown(id)} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
                <button type="button" aria-pressed={value === id} aria-describedby="version-options-help" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                  onClick={() => { if (!justDragged.current) { onChange(id); close() } }}
                  onKeyDown={(event) => {
                    if (!event.altKey || event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
                    event.preventDefault()
                    nudge(id, event.key === 'ArrowUp' ? -1 : 1)
                  }}
                  className={`flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-sm pr-3 pl-1.5 text-left text-sm ${rowTone(id)}`}>
                  <span data-grip="" className="flex h-11 w-5 shrink-0 cursor-grab touch-none items-center justify-center opacity-35"><Grip /></span>
                  <span className="min-w-0 flex-1">{versions.find(option => option.id === id)?.label}</span>
                  {value === id && <svg aria-hidden="true" className="shrink-0" width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="m3.5 8 3 3 6-6" stroke={light ? '#5d388a' : '#c7abff'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>}
                </button>
              </li>
            })}
            {!order[group].length && <li data-empty="" data-target={drag?.group === group ? '' : undefined} className={`mx-1.5 flex min-h-11 items-center rounded-sm border border-dashed px-3 text-sm opacity-70 ${rule}`}>Drag an option here</li>}
          </ul>
        </section>)}
        <ul className={`mt-2 border-t pt-1 ${rule}`}>
          <li><a href={`${import.meta.env.BASE_URL}hero-lab/`} className={linkTone}>Option 5 Hero Lab</a></li>
        </ul>
      </div>
    </div>
  )
}
