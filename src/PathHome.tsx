import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import Deriv8Logo from './Deriv8Logo'
import { mountEnterpriseReveal } from './enterprise-reveal'
import { mountTrace } from './trace'
import { PlayEBrand } from './ShaderAmbiance'
import { Arrow, Check, differentiators, heroDescription, process, promises, results, solutions } from './EnterpriseHome'
import { daylightPeople as team } from './NarrativeHome'
import LogoRings, { ChapterRing } from './LogoRings'
import { ease, wander } from './path-math'
import Faq from './site/Faq'
import { pageLink, site } from './site/site'

/** True in Option 13, where the Play-E rings and Daylight palette join the path. */
const Hybrid = createContext(false)

// Option 12. One idea runs through the page: observed work is a wandering line,
// and Play-E pulls it taut into a path that runs the same way every time.
const sections = [
  { id: 'technology', label: 'Technology' },
  { id: 'solutions', label: 'Solutions' },
  { id: 'benchmarks', label: 'Benchmarks' },
  { id: 'company', label: 'Company' },
] as const
const steps = ['Observe', 'Capture', 'Generalize', 'Execute'] as const
const trace = [
  ['Read at source', 'Owner permissions applied'],
  ['Run captured workflow', 'Deterministic logic'],
  ['Verify and return', 'Source references attached'],
] as const

const shell = 'mx-auto w-full max-w-[1240px] px-5 sm:px-8'
const h2 = 'text-[clamp(2rem,4.6vw,3.75rem)] leading-[1.02] font-medium tracking-[-.04em] text-balance'
const h3 = 'text-[1.375rem] leading-snug font-medium tracking-[-.02em]'
const lead = 'text-lg leading-relaxed text-(color:--e-muted) sm:text-xl'
const body = 'text-base leading-relaxed text-(color:--e-muted)'
const mono = 'font-mono text-[.8125rem] text-(color:--e-muted)'
const primary = 'inline-flex min-h-12 w-fit items-center justify-center gap-2 rounded-full bg-(--e-actionFill) px-6 text-base font-medium text-(color:--e-actionText) hover:bg-(--e-actionHover)'
const quiet = 'inline-flex min-h-11 w-fit items-center gap-2 text-base font-medium text-(color:--e-text) underline decoration-(--e-lineStrong) underline-offset-[6px] hover:decoration-(--e-accent)'

/**
 * The hero's line. It is drawn as observed, pulled taut from the right, then carries a pulse.
 * Option 13 runs it as a quiet rule over the items in `anchors`, with a node above each one.
 */
function HeroLine({ paused, still, anchors }: { paused: boolean; still: boolean; anchors?: RefObject<HTMLElement | null> }) {
  const hybrid = useContext(Hybrid)
  const box = useRef<HTMLDivElement>(null)
  const line = useRef<SVGPathElement>(null)
  const dot = useRef<SVGCircleElement>(null)
  const elapsed = useRef(0)
  const [size, setSize] = useState({ w: 1280, h: 150 })
  // Where each anchored item starts. Empty when the items stack in one column.
  const [marks, setMarks] = useState<number[]>([])
  useEffect(() => {
    const node = box.current
    if (!node) return
    const observer = new ResizeObserver(() => {
      setSize({ w: node.clientWidth, h: node.clientHeight })
      const origin = node.getBoundingClientRect().left
      const lefts = Array.from(anchors?.current?.children ?? [], item => Math.round(item.getBoundingClientRect().left - origin))
      const next = new Set(lefts).size > 1 ? lefts : []
      setMarks(previous => next.join() === previous.join() ? previous : next)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [anchors])

  const { w, h } = size
  // Left of `edge` the line still wanders. Option 12 leaves the first two fifths as observed.
  // Option 13 lets it wander by a few pixels, and only in the margin before the first item.
  const rest = hybrid ? marks.length ? Math.max(.02, (marks[0] - 8) / w) : .3 : .5
  useEffect(() => {
    const span = hybrid ? Math.max(rest, .14) : .4
    const reach = hybrid ? 7 : h * .34
    const lift = (s: number, edge: number) => h / 2 + wander(s) * reach * ease((edge - s) / span)
    const shape = (edge: number) => {
      let d = ''
      for (let i = 0; i <= 160; i++) d += `${i ? 'L' : 'M'}${(i / 160 * w).toFixed(1)} ${lift(i / 160, edge).toFixed(1)}`
      line.current?.setAttribute('d', d)
    }
    const place = (s: number, opacity: number) => {
      dot.current?.setAttribute('transform', `translate(${(s * w).toFixed(1)} ${lift(s, rest).toFixed(1)})`)
      dot.current?.setAttribute('opacity', opacity.toFixed(2))
    }
    if (still) return shape(rest)
    const edgeAt = (time: number) => 1.5 + (rest - 1.5) * ease((time - 1.7) / 2)
    shape(edgeAt(elapsed.current))
    if (paused) return
    // The pulse gathers speed once the line runs straight. Option 13's is fainter, slower and rarer.
    const [every, crossing, strength] = hybrid ? [11, 4.6, .55] : [4.4, 3, 1]
    let frame = 0
    let previous = 0
    const tick = (now: number) => {
      if (previous) elapsed.current += Math.min(50, now - previous) / 1000
      previous = now
      const time = elapsed.current
      if (time < 3.9) shape(edgeAt(time))
      const lap = (time - 3.8) % every / crossing
      if (time < 3.8 || lap > 1) place(0, 0)
      else place(lap ** 2.1, Math.min(1, lap * 9, (1 - lap) * 9) * strength)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [w, h, rest, hybrid, paused, still])

  return <div ref={box} aria-hidden="true" className={`path-hero-line w-full ${hybrid ? 'h-10' : 'h-24 sm:h-36'}`} data-paused={paused} data-still={still}>
    <svg width={w} height={h} className="block overflow-visible">
      <defs>
        <linearGradient id="path-hero-stroke" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2="0">
          {hybrid
            ? <><stop offset="0" stopColor="#162341" stopOpacity=".1" /><stop offset={rest} stopColor="#162341" stopOpacity=".24" /><stop offset={Math.min(.6, rest + .2)} stopColor="#008c9a" stopOpacity=".5" /><stop offset=".72" stopColor="#23639c" stopOpacity=".5" /><stop offset="1" stopColor="#5548c8" stopOpacity=".55" /></>
            : <><stop offset="0" stopColor="#17131f" stopOpacity=".3" /><stop offset=".3" stopColor="#17131f" stopOpacity=".3" /><stop offset=".5" stopColor="#1fbf9c" /><stop offset=".76" stopColor="#2c7cf6" /><stop offset="1" stopColor="#6c3cf4" /></>}
        </linearGradient>
      </defs>
      <path ref={line} pathLength="1" fill="none" stroke="url(#path-hero-stroke)" strokeWidth={hybrid ? 1.1 : 1.75} strokeLinecap="round" strokeLinejoin="round" />
      {hybrid
        ? marks.map((x, i) => <circle key={i} cx={x + 4.6} cy={h / 2} r="4" style={{ animationDelay: `${3.3 + i * .16}s` }} />)
        : [.58, .72, .86].map((s, i) => <circle key={s} cx={s * w} cy={h / 2} r="5.5" style={{ animationDelay: `${3.3 + i * .16}s` }} />)}
      <circle ref={dot} r={hybrid ? 2.5 : 4} opacity="0" className="path-pulse" />
    </svg>
  </div>
}

const rowHeight = 88
const rail = 28
const nodeAt = (row: number) => rowHeight * row + rowHeight / 2

/** One workflow, shown four ways. `state` follows the differentiator being read. */
function StateDiagram({ state, still, paused }: { state: number; still: boolean; paused: boolean }) {
  const hybrid = useContext(Hybrid)
  const path = useRef<SVGPathElement>(null)
  useEffect(() => {
    const node = path.current
    if (!node) return
    const top = nodeAt(0)
    const span = nodeAt(4) - top
    const draw = (amount: number, drawn: number) => {
      let d = ''
      for (let i = 0; i <= 80; i++) {
        const s = i / 80
        d += `${i ? 'L' : 'M'}${(rail + wander(s + .2) * 15 * amount * Math.sin(Math.PI * s)).toFixed(1)} ${(top + s * span).toFixed(1)}`
      }
      node.setAttribute('d', d)
      node.style.strokeDashoffset = String(1 - drawn)
    }
    // "Learns by observing": the expert's path is drawn first, then pulled straight.
    if (state !== 2 || still) return draw(0, 1)
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const time = (now - start) / 1000
      draw(1 - ease((time - 1.7) / 1.5), ease(time / 1.4))
      if (time < 3.3) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [state, still])

  const rows = [['Business question', 'Which invoices need review?'], ...trace, ['Result', 'Recorded and ready to replay']] as const
  return <div data-trace="" data-outline="" className="path-diagram rounded-[24px] border border-(--e-line) bg-(--e-surface) p-5 shadow-[0_30px_80px_var(--e-panelShadow)] sm:p-7" data-state={state} data-still={still} data-paused={paused}>
    <p className={`${mono} flex flex-wrap items-center justify-between gap-2 border-b border-(--e-line) pb-4`}>
      <span className="text-(color:--e-text)">Execution trace</span><span>Illustrative workflow</span>
    </p>
    <div className="relative mt-3" style={{ height: rowHeight * 5 }}>
      <svg aria-hidden="true" width="100%" height={rowHeight * 5} className="absolute inset-0 overflow-visible">
        <defs>
          <linearGradient id="path-rail-stroke" gradientUnits="userSpaceOnUse" x1="0" y1={nodeAt(0)} x2="0" y2={nodeAt(4)}>
            {hybrid
              ? <><stop offset="0" stopColor="#008c9a" /><stop offset=".55" stopColor="#23639c" /><stop offset="1" stopColor="#5548c8" /></>
              : <><stop offset="0" stopColor="#1fbf9c" /><stop offset=".55" stopColor="#2c7cf6" /><stop offset="1" stopColor="#6c3cf4" /></>}
          </linearGradient>
        </defs>
        <path ref={path} pathLength="1" fill="none" stroke="url(#path-rail-stroke)" strokeWidth="2" strokeLinecap="round" strokeDasharray="1" />
        <circle cx={rail} cy={nodeAt(0)} r="5" className="path-node" />
        {[1, 2, 3].map(row => <circle key={row} cx={rail} cy={nodeAt(row)} r="7" className="path-node" />)}
        <circle cx={rail} cy={nodeAt(4)} r="10" fill="var(--e-text)" />
        <path d={`m${rail - 4.5} ${nodeAt(4)} 3 3 6-6`} fill="none" stroke="var(--e-surface)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle r={hybrid ? 7 : 4.5} className="path-runner" />
        <circle cx={rail} cy={rowHeight * 3} r="3.5" className="path-junction" />
      </svg>
      <span aria-hidden="true" className="path-branch" style={{ top: rowHeight * 3 }} />
      <span aria-hidden="true" className={`${mono} path-branch-chip`} style={{ top: rowHeight * 3 }}>LLM</span>
      <ol className="relative">
        {rows.map(([label, note], row) => <li key={label} data-row={row > 0 && row < 4 ? row : undefined} className="relative flex items-center gap-3 pr-1 pl-16" style={{ height: rowHeight }}>
          <div className="min-w-0">
            {row === 0 || row === 4
              ? <><p className={mono}>{label}</p><p className={`mt-1 text-base font-medium ${row === 4 ? 'text-(color:--e-success)' : ''}`}>{note}</p></>
              : <><p className="text-base font-medium">{label}</p><p className="mt-0.5 text-sm text-(color:--e-muted)">{note}</p></>}
          </div>
          {row > 0 && row < 4 && <span aria-hidden="true" className="path-audit ml-auto text-(color:--e-success)" style={{ transitionDelay: `${row * .14}s` }}><Check /></span>}
          {row === 4 && <span aria-hidden="true" className="ml-auto flex gap-1.5 text-(color:--e-success)">
            {[0, 1, 2].map(run => <span key={run} className="path-repeat" style={{ transitionDelay: `${.5 + run * .45}s` }}><Check /></span>)}
          </span>}
        </li>)}
      </ol>
    </div>
  </div>
}

/** Follows which differentiator sits nearest the middle of the viewport. */
function useNearest(count: number) {
  const list = useRef<HTMLOListElement>(null)
  const [active, setActive] = useState(0)
  useEffect(() => {
    const node = list.current
    if (!node) return
    let frame = 0
    const update = () => {
      frame = 0
      const middle = window.innerHeight * .5
      let best = 0
      let distance = Infinity
      Array.from(node.children).slice(0, count).forEach((child, i) => {
        const { top, height } = child.getBoundingClientRect()
        const gap = Math.abs(top + height / 2 - middle)
        if (gap < distance) { distance = gap; best = i }
      })
      setActive(best)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [count])
  return [list, active] as const
}

function useSection() {
  const [active, setActive] = useState(-1)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      let next = -1
      sections.forEach(({ id }, i) => {
        const node = document.getElementById(id)
        if (node && node.getBoundingClientRect().top <= window.innerHeight * .4) next = i
      })
      const demo = document.getElementById('demo')
      setActive(demo && demo.getBoundingClientRect().top <= window.innerHeight * .4 ? -1 : next)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
    }
  }, [])
  return active
}

/** A two-sentence title reads as claim, then consequence. */
function Title({ children }: { children: string }) {
  const cut = children.indexOf('. ')
  if (cut < 0) return <h2 className={h2}>{children}</h2>
  return <h2 className={h2}>{children.slice(0, cut + 1)} <span className="text-(color:--p-second)">{children.slice(cut + 2)}</span></h2>
}

function Head({ index, label, title, children }: { index: number; label: string; title: string; children: ReactNode }) {
  return <div data-scroll-reveal="" className="max-w-[54rem]">
    <p className={`${mono} mb-6 flex items-center gap-3`}><span className="text-(color:--e-text)">0{index}</span><span aria-hidden="true" className="h-px w-8 bg-(--e-lineStrong)" />{label}</p>
    <Title>{title}</Title>
    <p className={`${lead} mt-6 max-w-[58ch]`}>{children}</p>
  </div>
}

/** A cell on a traced line: the rule draws across, and the node lands at its start. */
function Cell({ index, of, gradient = false, load = false, className = '', children }: { index: number; of: number; gradient?: boolean; load?: boolean; className?: string; children: ReactNode }) {
  const hybrid = useContext(Hybrid)
  return <li data-trace="" data-trace-load={load ? '' : undefined} data-gradient={gradient ? '' : undefined} className={`path-cell ${className}`}
    style={{ '--cell': index, '--cells': of } as React.CSSProperties}>
    {hybrid ? <span aria-hidden="true" className="path-cell-ring"><ChapterRing index={index} total={of} /></span> : <span aria-hidden="true" className="path-cell-node" />}
    {children}
  </li>
}

const glyphs = [
  // Many sources become one path.
  <><path d="M8 10C62 10 70 36 120 36M8 28C52 28 70 36 120 36M8 46C52 46 70 36 120 36M8 64C62 64 70 36 120 36" pathLength="1" className="path-glyph-soft" /><path d="M120 36H232" pathLength="1" className="path-glyph-line" /></>,
  // A wandering path is captured as a straight one.
  <><path d="M8 36C20 6 34 62 50 40S72 12 88 34 106 50 120 36" pathLength="1" className="path-glyph-soft" /><path d="M120 36H232" pathLength="1" className="path-glyph-line" /></>,
  // Every step is recorded, and the result leads back to its source.
  <><path d="M232 36C232 74 8 74 8 36" className="path-glyph-dash" /><path d="M8 36H232" pathLength="1" className="path-glyph-line" /><circle cx="64" cy="36" r="4.5" /><circle cx="176" cy="36" r="4.5" /></>,
]

// Option 13's benchmark figures, drawn in the same lines and rings as the rest of the page.
const measures = [
  // One short step for Play-E; a long run, not to scale, for the language models.
  <><text x="0" y="12">Play-E</text><path d="M11 30H22" pathLength="1" className="path-glyph-line" /><circle cx="6" cy="30" r="4.5" /><circle cx="30" cy="30" r="7" className="path-fig-disc" />
    <text x="0" y="64">GPT-4 · Claude · Gemini</text><path d="M11 82H170M182 82H262" pathLength="1" className="path-glyph-soft" /><path d="M174 75l-5 14M182 75l-5 14" className="path-fig-break" /><circle cx="6" cy="82" r="4.5" /><circle cx="268" cy="82" r="4.5" /></>,
  // The ring fills to 65 percent, then on to 92 percent.
  <><circle cx="140" cy="48" r="38" className="path-fig-track" /><circle cx="140" cy="48" r="38" pathLength="1" className="path-fig-arc path-fig-far" /><circle cx="140" cy="48" r="38" pathLength="1" className="path-fig-arc" />
    <circle cx="109.3" cy="70.3" r="4.5" /><circle cx="121.7" cy="14.7" r="7" className="path-fig-disc" /><text x="98" y="80" textAnchor="end">65%</text><text x="108" y="12" textAnchor="end">92%</text></>,
  // Three examples in, many variations out.
  <><path d="M11 28C56 28 60 48 96 48M11 48H96M11 68C56 68 60 48 96 48" pathLength="1" className="path-glyph-soft" /><path d="M102 48C160 48 190 6 274 6M102 48C160 48 190 13 274 13M102 48C160 48 190 20 274 20M102 48C160 48 190 27 274 27M102 48C160 48 190 34 274 34M102 48C160 48 190 41 274 41M102 48C160 48 190 48 274 48M102 48C160 48 190 55 274 55M102 48C160 48 190 62 274 62M102 48C160 48 190 69 274 69M102 48C160 48 190 76 274 76M102 48C160 48 190 83 274 83M102 48C160 48 190 90 274 90" pathLength="1" className="path-glyph-line path-fig-fan" />
    <circle cx="6" cy="28" r="4.5" /><circle cx="6" cy="48" r="4.5" /><circle cx="6" cy="68" r="4.5" /><circle cx="99" cy="48" r="7" className="path-fig-disc" /></>,
]


/** The roster: six portraits, and one bio panel that follows the selected person. */
function Team() {
  const [chosen, setChosen] = useState(0)
  const [missing, setMissing] = useState<readonly string[]>([])
  const [name, role, , bio] = team[chosen]
  const hybrid = useContext(Hybrid)
  const faces = useRef<HTMLUListElement>(null)
  const [mark, setMark] = useState(0)
  // Option 13: a circle on the line under the portraits sits below the person being read about.
  useLayoutEffect(() => {
    const list = faces.current
    if (!list || !hybrid) return
    const place = () => {
      const face = list.children[chosen] as HTMLElement
      setMark(face.offsetLeft + face.offsetWidth / 2)
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(list)
    return () => observer.disconnect()
  }, [chosen, hybrid])
  return <div data-scroll-reveal="" className="mt-14 sm:mt-20">
    <ul ref={faces} className="relative grid grid-cols-3 gap-x-3 gap-y-8 sm:gap-x-6 lg:grid-cols-6">
      {team.map(([person, title, file], i) => <li key={person}>
        <button type="button" aria-pressed={chosen === i} aria-controls="path-bio" onClick={() => setChosen(i)} className="path-face group block w-full cursor-pointer text-left">
          {missing.includes(file)
            ? <span aria-hidden="true" className="grid aspect-square w-full place-items-center rounded-[18px] bg-(--e-hover) text-2xl font-medium text-(color:--e-muted)">{person.split(' ').map(word => word[0]).slice(0, 2).join('')}</span>
            : <img alt="" src={`/deriv8/${file}.webp`} width="360" height="360" loading="lazy" onError={() => setMissing(files => [...files, file])} className="aspect-square w-full rounded-[18px] object-cover outline-1 -outline-offset-1 outline-(--e-line)" />}
          <span className="mt-4 block text-base leading-snug font-medium">{person}</span>
          <span className="mt-1 block text-sm leading-snug text-(color:--e-muted)">{title}</span>
        </button>
      </li>)}
    </ul>
    <div id="path-bio" aria-live="polite" className={`relative mt-10 grid gap-x-16 gap-y-4 border-t border-(--e-lineStrong) lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] ${hybrid ? 'pt-10' : 'pt-8'}`}>
      {hybrid && <span aria-hidden="true" className="path-team-mark" style={{ '--mark': `${mark}px` } as React.CSSProperties}><span /></span>}
      <div><h3 className={h3}>{name}</h3><p className="mt-1 text-base text-(color:--e-muted)">{role}</p></div>
      <p key={name} className={`${lead} path-bio max-w-[64ch]`}>{bio}</p>
    </div>
  </div>
}

export default function PathHome({ versionControl, hybrid = false, reducedMotion = false }: { versionControl: ReactNode; hybrid?: boolean; reducedMotion?: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const section = useSection()
  const [list, focus] = useNearest(differentiators.length)
  const [paused, setPaused] = useState(false)
  const promiseList = useRef<HTMLUListElement>(null)
  useEffect(() => mountEnterpriseReveal(root.current), [])
  useEffect(() => reducedMotion ? undefined : mountTrace(root.current), [reducedMotion])

  const pause = (className: string) => !reducedMotion && <button type="button" onClick={() => setPaused(value => !value)} className={`min-h-11 cursor-pointer px-1 text-sm text-(color:--e-muted) hover:text-(color:--e-text) ${className}`}>
    {paused ? 'Resume motion' : 'Pause motion'}
  </button>
  const sectionRing = (side: 'left' | 'right') => hybrid && <span aria-hidden="true" className="path-ring" data-side={side}><span /></span>
  return <Hybrid.Provider value={hybrid}><div id="enterprise-top" ref={root} className={`narrative tone-path ${hybrid ? 'path-daylight' : ''} overflow-x-clip bg-(--e-base) text-(color:--e-text)`}>
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-5">
      <div className="mx-auto flex min-h-14 w-full max-w-[1240px] items-center justify-between gap-3 rounded-full border border-(--e-line) bg-(--p-glass) py-1.5 pr-1.5 pl-5 shadow-[0_8px_30px_var(--e-panelShadow)] backdrop-blur-md">
        <a href="#enterprise-top" className="inline-flex min-h-11 shrink-0 items-center" aria-label="Deriv8, back to top"><Deriv8Logo className="h-[1.125rem]" darkInk /></a>
        <nav aria-label="Sections" className="hidden items-center lg:flex">
          {sections.map(({ id, label }, i) => <a key={id} href={`#${id}`} aria-current={section === i ? 'location' : undefined}
            className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm hover:text-(color:--e-text) ${section === i ? 'bg-(--e-hover) text-(color:--e-text)' : 'text-(color:--e-muted)'}`}>{label}</a>)}
          <a href={pageLink('/research')} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm text-(color:--e-muted) hover:text-(color:--e-text)">Research</a>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          {versionControl}
          <a href="#demo" className="inline-flex min-h-11 items-center rounded-full bg-(--e-actionFill) px-5 text-sm font-medium text-(color:--e-actionText) hover:bg-(--e-actionHover) max-sm:hidden">Request a demo</a>
        </div>
      </div>
    </header>

    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <defs>
        <linearGradient id="path-glyph-stroke" gradientUnits="userSpaceOnUse" x1="8" y1="0" x2="232" y2="0">
          {hybrid
            ? <><stop offset="0" stopColor="#008c9a" /><stop offset=".55" stopColor="#23639c" /><stop offset="1" stopColor="#5548c8" /></>
            : <><stop offset="0" stopColor="#1fbf9c" /><stop offset=".55" stopColor="#2c7cf6" /><stop offset="1" stopColor="#6c3cf4" /></>}
        </linearGradient>
        <linearGradient id="path-tide" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#9e8ce0" /><stop offset=".36" stopColor="#89b1f7" /><stop offset=".72" stopColor="#8cdfdb" /><stop offset="1" stopColor="#daf8ed" />
        </linearGradient>
        <linearGradient id="path-apricot" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd6b2" /><stop offset=".38" stopColor="#f9b6bb" /><stop offset=".7" stopColor="#e8b7e9" /><stop offset="1" stopColor="#b49cec" />
        </linearGradient>
      </defs>
    </svg>
    <main>
      <section className="path-hero relative isolate">
        {hybrid ? <>
        <div className={`${shell} grid items-center gap-x-10 gap-y-10 pt-14 min-[801px]:grid-cols-[minmax(0,1fr)_auto] min-[801px]:pt-8`}>
          <div className="relative z-10">
            <PlayEBrand updated />
            <h1 className="mt-8 text-[clamp(2.25rem,11vw,4.25rem)] leading-[.96] font-medium tracking-[-.05em] min-[801px]:text-[clamp(3rem,7vw,6.25rem)]">
              <span className="block">Deterministic AI.</span> <span className="block whitespace-nowrap">Built for Enterprise.</span>
            </h1>
            <p className="mt-7 max-w-[46ch] text-lg leading-relaxed text-(color:--e-muted) sm:text-xl">{heroDescription}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
              <a href="#demo" className={primary}>Request a demo <Arrow diagonal /></a>
              <a href="#benchmarks" className={quiet}>See the benchmarks <Arrow /></a>
            </div>
          </div>
          <div className="path-hero-mark mx-auto w-[min(76vw,21rem)] min-[801px]:mr-0">
            <div><LogoRings paused={paused} still={reducedMotion} rise /></div>
            {pause('mx-auto mt-4 block min-[801px]:mr-0')}
          </div>
        </div>
        <div className="mt-6 min-[801px]:mt-5"><HeroLine paused={paused} still={reducedMotion} anchors={promiseList} /></div>
        </> : <>
        <div className={`${shell} flex flex-col items-center pt-16 text-center sm:pt-24 lg:pt-28`}>
          <PlayEBrand updated />
          <h1 className="mt-9 text-[clamp(2.25rem,10.4vw,7.25rem)] leading-[.94] font-medium tracking-[-.05em]">
            <span className="block">Deterministic AI.</span> <span className="block">Built for Enterprise.</span>
          </h1>
          <p className="mt-8 max-w-[52ch] text-lg leading-relaxed text-balance text-(color:--e-muted) sm:text-xl">{heroDescription}</p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
            <a href="#demo" className={primary}>Request a demo <Arrow diagonal /></a>
            <a href="#benchmarks" className={quiet}>See the benchmarks <Arrow /></a>
          </div>
        </div>
        <div className='mt-12 sm:mt-14'><HeroLine paused={paused} still={reducedMotion} /></div>
        </>}
        <div className={shell}>
          {!hybrid && <div className="flex min-h-11 justify-end">{pause('')}</div>}
          <ul ref={promiseList} className={`grid text-left sm:grid-cols-3 ${hybrid ? 'gap-y-7 pt-1 pb-12 sm:pb-16' : 'pt-6 pb-10 sm:pb-16'}`}>
            {promises.map(({ value, label }, i) => {
              const item = <a href="#benchmarks" className="group block">
                <strong className="block text-2xl font-medium tracking-[-.02em]">{value}</strong>
                <span className="mt-2 block text-base leading-relaxed text-(color:--e-muted) group-hover:text-(color:--e-text)">{label}</span>
              </a>
              // Option 13: the hero line above is the only rule, so the items carry none of their own.
              return hybrid ? <li key={value} className="sm:pr-10">{item}</li> : <Cell key={value} index={i} of={3} load className="pt-7 pb-8 sm:pr-10">{item}</Cell>
            })}
          </ul>
        </div>
      </section>

      <section id="technology" tabIndex={-1} data-span="" className="relative scroll-mt-24 overflow-x-clip py-20 sm:py-28">
        {sectionRing('right')}
        <div className={`${shell} relative`}>
          <Head index={1} label="Technology" title="Learns the workflow. Runs it predictably.">Play-E uses grounded experiential intelligence to turn observed actions into reusable state diagrams. Its execution engine doesn’t require a neural network and can run on a standard workstation.</Head>
          <ol className="mt-14 grid grid-cols-2 gap-y-8 sm:mt-20 sm:grid-cols-4">
            {steps.map((step, i) => <Cell key={step} index={i} of={4} gradient className="pt-6 pr-6">
              <span className={mono}>0{i + 1}</span><span className="mt-1.5 block text-xl font-medium tracking-[-.02em] sm:text-2xl">{step}</span>
            </Cell>)}
          </ol>
          <div className="mt-16 grid gap-x-16 gap-y-10 sm:mt-24 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] xl:gap-x-24">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <StateDiagram state={focus} still={reducedMotion} paused={paused} />
              {!reducedMotion && <button type="button" onClick={() => setPaused(value => !value)} className="mt-2 ml-auto block min-h-11 cursor-pointer px-1 text-sm text-(color:--e-muted) hover:text-(color:--e-text)">
                {paused ? 'Resume motion' : 'Pause motion'}
              </button>}
            </div>
            <ol ref={list}>
              {differentiators.map(([index, label, text], i) => <li key={index} data-active={focus === i} className="path-point flex flex-col justify-center border-t border-(--e-line) py-9 lg:min-h-[44vh]">
                <p className={mono}>{index}</p>
                <h3 className="mt-4 text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-medium tracking-[-.03em]">{label}</h3>
                <p className={`${lead} mt-4 max-w-[46ch]`}>{text}</p>
              </li>)}
            </ol>
          </div>
        </div>
      </section>

      <section id="solutions" tabIndex={-1} className="scroll-mt-24 bg-(--p-tint) py-20 sm:py-28">
        <div className={shell}>
          <Head index={2} label="Solutions" title="Built for the work behind the answer.">Start with one high-value workflow, define how you’ll measure it, and expand once the results are clear.</Head>
          <ul className="mt-14 grid gap-4 sm:mt-20 lg:grid-cols-3">
            {solutions.map(([label, heading, text], i) => <li key={label} data-scroll-reveal="" data-trace="" data-outline="" className="flex flex-col rounded-[24px] bg-(--e-surface) p-7 sm:p-9">
              <svg aria-hidden="true" viewBox="0 0 240 80" className="path-glyph h-20 w-full max-w-[15rem]">{glyphs[i]}<circle cx="120" cy="36" r="4.5" /><circle cx="232" cy="36" r="4.5" className="path-glyph-end" /></svg>
              <p className={`${mono} mt-10`}>{label}</p>
              <h3 className="mt-3 text-[clamp(1.375rem,2vw,1.625rem)] leading-[1.15] font-medium tracking-[-.03em]">{heading}</h3>
              <p className={`${body} mt-4`}>{text}</p>
            </li>)}
          </ul>
        </div>
      </section>

      {hybrid ? <section id="benchmarks" tabIndex={-1} data-span="" className="scroll-mt-24 px-3 py-3 sm:px-5 sm:py-5">
        <div data-trace="" data-outline="inside" className="path-sheet relative overflow-clip rounded-[28px] bg-(--e-surface) py-20 sm:rounded-[40px] sm:py-28">
          {sectionRing('right')}
          <div className={`${shell} relative`}>
            <Head index={3} label="Benchmarks" title="What the tests measured.">These results come from Deriv8’s presentation. Each reflects a specific task, demonstration, or hybrid configuration—not a guarantee for every workload.</Head>
            <ul className="mt-14 sm:mt-20">
              {results.map(({ value, label, description, context }, i) => <Cell key={label} index={i} of={3} className="grid gap-x-12 gap-y-7 pt-10 pb-12 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_280px] lg:items-start">
                <p className="text-[clamp(3rem,5vw,4.25rem)] leading-none font-normal tracking-[-.05em] whitespace-nowrap tabular-nums">{value}</p>
                <div>
                  <h3 className={h3}>{label}</h3>
                  <p className={`${body} mt-3 max-w-[46ch]`}>{description}</p>
                  <p className={`${mono} mt-5`}>{context}</p>
                </div>
                <svg aria-hidden="true" width="280" height="96" viewBox="0 0 280 96" className="path-glyph max-w-full lg:mt-1">{measures[i]}</svg>
              </Cell>)}
            </ul>
            <div data-scroll-reveal="" data-trace="" className="path-cell grid gap-x-12 gap-y-4 pt-10 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_280px] lg:items-start">
              <h3 className={h3}>Scientific context</h3>
              <p className={`${body} max-w-[46ch]`}>The deck references Hierarchical Reasoning Models as context for separating deterministic execution from language reasoning. It also uses Amdahl’s Law to illustrate how the remaining sequential work can limit speedup. Neither reference independently validates Play-E’s benchmarks.</p>
              <a href="https://arxiv.org/abs/2506.21734" className={quiet}>Read the HRM paper <Arrow diagonal /></a>
            </div>
          </div>
        </div>
      </section> : <section id="benchmarks" tabIndex={-1} data-span="" className="scroll-mt-24 px-3 py-3 sm:px-5 sm:py-5">
        <div className="path-ink rounded-[28px] bg-(--e-base) py-20 text-(color:--e-text) sm:rounded-[40px] sm:py-28">
          <div className={shell}>
            <Head index={3} label="Benchmarks" title="What the tests measured.">These results come from Deriv8’s presentation. Each reflects a specific task, demonstration, or hybrid configuration—not a guarantee for every workload.</Head>
            <ul className="mt-14 grid sm:mt-20 lg:grid-cols-3">
              {results.map(({ value, label, description, context }, i) => <Cell key={label} index={i} of={3} gradient className="pt-9 pb-10 lg:pr-10 lg:pb-0">
                <p className="path-figure text-[clamp(3.25rem,5.6vw,5.5rem)] leading-none font-medium tracking-[-.05em] whitespace-nowrap tabular-nums">{value}</p>
                <h3 className={`${h3} mt-8`}>{label}</h3>
                <p className={`${body} mt-3 max-w-[40ch]`}>{description}</p>
                <p className={`${mono} mt-5`}>{context}</p>
              </Cell>)}
            </ul>
            <div data-scroll-reveal="" data-trace="" data-outline="" className="mt-14 grid gap-5 rounded-[20px] border border-(--e-line) p-6 sm:mt-20 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12">
              <div>
                <h3 className={h3}>Scientific context</h3>
                <p className={`${body} mt-2 max-w-[72ch]`}>The deck references Hierarchical Reasoning Models as context for separating deterministic execution from language reasoning. It also uses Amdahl’s Law to illustrate how the remaining sequential work can limit speedup. Neither reference independently validates Play-E’s benchmarks.</p>
              </div>
              <a href="https://arxiv.org/abs/2506.21734" className={quiet}>Read the HRM paper <Arrow diagonal /></a>
            </div>
          </div>
        </div>
      </section>}

      <section id="company" tabIndex={-1} className="scroll-mt-24 py-20 sm:py-28">
        <div className={shell}>
          <Head index={4} label="Company" title="The team behind Play-E.">Deriv8AGI Inc. brings together AI research, enterprise systems engineering, and finance. Its first focus is enterprise data orchestration: helping teams make fragmented data usable without relying on an LLM to run the workflow.</Head>
          <Team />
        </div>
      </section>

      <section id="faq" tabIndex={-1} className="scroll-mt-24 pb-20 sm:pb-28">
        <div className={shell}>
          <Head index={5} label="Questions" title="Common questions. Plain answers.">What teams ask first about Play-E, deterministic AI, and how it works alongside LLMs.</Head>
          <Faq className="mt-12 sm:mt-16" />
        </div>
      </section>

      <section id="demo" tabIndex={-1} data-span="" className="relative scroll-mt-24 overflow-x-clip bg-(--p-tint) py-20 sm:py-28">
        {sectionRing('left')}
        <div className={`${shell} relative`}>
          <div data-scroll-reveal="" className="mx-auto flex max-w-[58rem] flex-col items-center text-center">
            <p className={`${mono} mb-6 flex items-center gap-3`}><span className="text-(color:--e-text)">06</span><span aria-hidden="true" className="h-px w-8 bg-(--e-lineStrong)" />Request a demo</p>
            <h2 className="text-[clamp(2.25rem,6.6vw,5.25rem)] leading-[.98] font-medium tracking-[-.045em] text-balance">Bring a workflow. <span className="text-(color:--p-second)">See Play-E run it.</span></h2>
            <p className={`${lead} mt-7 max-w-[46ch] text-balance`}>Tell us which process you’d like to make faster, more repeatable, or easier to audit. We’ll discuss what a pilot could measure.</p>
          </div>
          <ol className="mt-14 grid text-left sm:mt-20 md:grid-cols-3">
            {process.map(([label, note], i) => <Cell key={label} index={i} of={3} gradient className="pt-7 pb-8 md:pr-10 md:pb-0">
              <span className={mono}>0{i + 1}</span>
              <h3 className={`${h3} mt-2`}>{label}</h3>
              <p className={`${body} mt-2 max-w-[34ch]`}>{note}</p>
            </Cell>)}
          </ol>
          <div className="mt-14 flex flex-col items-center text-center sm:mt-20">
            <a href={pageLink('/contact', { subject: 'demo' })} className={primary}>Request a demo <Arrow diagonal /></a>
            <p className="mt-4 text-sm text-(color:--e-muted)">Or email <a href={`mailto:${site.email}`} className="underline underline-offset-4 hover:text-(color:--e-text)">{site.email}</a></p>
          </div>
        </div>
      </section>
    </main>

    <footer className="py-7">
      <div className={`${shell} flex flex-wrap items-center justify-between gap-x-5 gap-y-2`}>
        <a href="#enterprise-top" className="flex min-h-11 items-center" aria-label="Deriv8, back to top"><Deriv8Logo className="h-4" darkInk /></a>
        <p className="text-sm text-(color:--e-muted)">© {new Date().getFullYear()} Deriv8AGI Inc.</p>
        <a href={pageLink('/contact')} className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-(--e-lineStrong) underline-offset-4 hover:decoration-(--e-accent)">Contact us</a>
      </div>
    </footer>
  </div></Hybrid.Provider>
}
