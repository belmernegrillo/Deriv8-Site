import { useEffect, useRef, useState, type ReactNode } from 'react'
import Deriv8Logo from './Deriv8Logo'
import { mountEnterpriseReveal } from './enterprise-reveal'
import { mountTrace } from './trace'
import { PlayEBrand } from './ShaderAmbiance'
import LiveCircleShader, { hasCircleWebGPU } from './LiveCircleShader'
import { softCircleEffects } from './circle-effects'
import OrbitAmbiance from './OrbitAmbiance'
import LogoRings, { ChapterRing, RingStage } from './LogoRings'
import {
  Arrow, Check, ExecutionDiagram, Portrait,
  differentiators, heroDescription, people, process, promises, results, solutions,
} from './EnterpriseHome'
import Faq from './site/Faq'
import { pageLink, site } from './site/site'

// Options 10 and later: the wider team. Options 3-9 keep the shared three-person list.
export const daylightPeople = [
  ['Ravi Kiran Arikapudi', 'CEO', 'ravi-arikapudi', 'Ravi works at the intersection of AI, engineering, and real-world deployment. His experience spans Meta AI / Meta Superintelligence Labs, Google, Kimberly-Clark, and Abbott, and he is the founder of Arkoz.ai. His background combines AI research, global technology leadership, AI entrepreneurship, and healthcare technology. Mathematics is one of his core strengths, and he uses it with first-principles reasoning to understand complex systems and solve problems. His current focus is AI research and engineering, particularly agentic systems, agent evaluations, post-training, and AI safety and compliance.'],
  ...people,
  ['Belmer Negrillo', 'Chief Design Officer, Founding Team', 'belmer-negrillo', 'A product and design leader with 20+ years of experience at IDEO, Meta, eBay, and Wells Fargo, Belmer specializes in turning emerging technologies into products people understand, trust, and value. As one of Deriv8\u2019s earliest team members, he helps shape the product and identify new applications for Plasticity AI, connecting its technical capabilities to customer needs, market opportunities, and business goals.'],
  ['Shalu Maheshwari', 'Corporate Counsel - IP Litigation Attorney', 'shalu-maheshwari', 'Shalu is a highly experienced legal and business strategist with a demonstrated history of successful outcomes for clients in the Legal Sector. Strong entrepreneurship professional with significant expertise in Complex Agreements and Licensing, Trials, Intellectual Property Strategy, and Patent Litigation. Extensive experience working with start-ups guiding them through their legal, business, and strategic issues.'],
] as const

// Paper and Daylight share the editorial layout. Daylight adds Option 7's palette and circles.
type Tone = 'paper' | 'graphite' | 'daylight'

// The page reads as six chapters. The header and each chapter marker use this order.
const chapters = [
  { id: 'technology', label: 'Technology' },
  { id: 'solutions', label: 'Solutions' },
  { id: 'benchmarks', label: 'Benchmarks' },
  { id: 'company', label: 'Company' },
  { id: 'faq', label: 'Questions' },
  { id: 'demo', label: 'Request a demo' },
] as const
const steps = ['Observe', 'Capture', 'Generalize', 'Execute'] as const
const trace = [
  ['Read at source', 'Owner permissions applied'],
  ['Run captured workflow', 'Deterministic logic'],
  ['Verify and return', 'Source references attached'],
] as const

const shell = 'mx-auto w-full max-w-[1200px] px-5 sm:px-8'
const h2 = 'text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.08] font-medium tracking-[-.03em] text-balance'
const h3 = 'text-xl leading-snug font-medium tracking-[-.015em]'
const lead = 'text-[1.0625rem] leading-relaxed text-(color:--e-muted) sm:text-lg'
const body = 'text-base leading-relaxed text-(color:--e-muted)'
const small = 'font-mono text-[.8125rem] text-(color:--e-muted)'
const primary = 'inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-(--n-radius) bg-(--e-actionFill) px-5 text-sm font-medium text-(color:--e-actionText) hover:bg-(--e-actionHover)'
const quiet = 'inline-flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-(color:--e-text) underline decoration-(--e-lineAccent) underline-offset-[5px] hover:text-(color:--e-accent)'

/** Tracks the chapter in view and writes page progress to `--progress` on the root. */
function useChapter(root: React.RefObject<HTMLDivElement | null>) {
  const [active, setActive] = useState(-1)
  useEffect(() => {
    const node = root.current
    if (!node) return
    const sections = chapters.map(({ id }) => document.getElementById(id))
    let frame = 0
    const update = () => {
      frame = 0
      const line = window.innerHeight * 0.4
      let next = -1
      sections.forEach((section, i) => { if (section && section.getBoundingClientRect().top <= line) next = i })
      setActive(next)
      const extent = document.documentElement.scrollHeight - window.innerHeight
      node.style.setProperty('--progress', String(extent > 0 ? Math.min(1, window.scrollY / extent) : 0))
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
  }, [root])
  return active
}

/** A two-sentence title reads as claim, then consequence. */
function Heading({ children }: { children: string }) {
  const cut = children.indexOf('. ')
  if (cut < 0) return <h2 className={h2}>{children}</h2>
  return <h2 className={h2}>{children.slice(0, cut + 1)} <span className="text-(color:--n-second)">{children.slice(cut + 2)}</span></h2>
}

function Intro({ tone, title, children }: { tone: Tone; title: string; children: ReactNode }) {
  return <div data-scroll-reveal="" className={tone === 'graphite' ? 'grid gap-5 lg:grid-cols-[1.1fr_.9fr] lg:items-end lg:gap-16' : ''}>
    <Heading>{title}</Heading>
    <p className={`${lead} ${tone === 'graphite' ? '' : 'mt-5 max-w-[60ch]'}`}>{children}</p>
  </div>
}

function Chapter({ index, tone, band = false, rings = false, children }: { index: number; tone: Tone; band?: boolean; rings?: boolean; children: ReactNode }) {
  const { id, label } = chapters[index]
  const ticks = rings ? <ChapterRing index={index} total={chapters.length} /> : <span aria-hidden="true" className="flex gap-1">
    {chapters.map((chapter, i) => <span key={chapter.id} className={`h-0.5 w-5 ${i === index ? 'bg-(--e-text)' : 'bg-(--e-lineStrong)'}`} />)}
  </span>
  // Daylight chapters stay clear so the drifting circles show through. The closing band is opaque.
  const frame = `relative scroll-mt-[6.5rem] border-t border-(--e-line) py-16 text-(color:--e-text) sm:py-24 lg:scroll-mt-16 ${band ? 'ink-band' : ''} ${tone === 'daylight' && !band ? '' : 'bg-(--e-base)'}`
  if (tone === 'graphite') return <section id={id} tabIndex={-1} className={`${frame} lg:py-28`}>
    <div className={shell}>
      <p className={`${small} mb-10 flex items-center gap-3 sm:mb-14`}>
        <span className="text-(color:--e-text)">0{index + 1}</span>{label}<span className="ml-auto">{ticks}</span>
      </p>
      {children}
    </div>
  </section>
  return <section id={id} tabIndex={-1} data-trace="" className={`${frame} lg:py-32`}>
    <div className={`${shell} grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16`}>
      <div data-trace="" className="flex items-center gap-4 lg:sticky lg:top-28 lg:block lg:self-start">
        <p className="text-sm text-(color:--e-muted) tabular-nums">0{index + 1} / 0{chapters.length}</p>
        <p className="text-sm font-medium lg:mt-2 lg:text-lg">{label}</p>
        <span className="ml-auto block lg:mt-5">{ticks}</span>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  </section>
}

function PromiseStrip({ flush = false }: { flush?: boolean }) {
  return <div data-trace="strong" className={`${flush ? '' : 'mt-14'} grid border-t border-(--e-lineStrong) text-left sm:grid-cols-3 sm:divide-x sm:divide-(--e-line)`}>
    {promises.map(({ value, label }, i) => <a key={value} href="#benchmarks" data-trace="cell" className={`group border-b border-(--e-line) py-6 sm:border-b-0 sm:pr-7 ${i ? 'sm:pl-7' : ''}`}>
      <strong className="block text-2xl font-medium tracking-[-.02em]">{value}</strong>
      <span className="mt-1.5 block text-base leading-relaxed text-(color:--e-muted) group-hover:text-(color:--e-text)">{label}</span>
    </a>)}
  </div>
}

function TraceStrip() {
  const cell = 'trace-step border-b border-(--e-line) p-4 last:border-b-0 sm:p-5 lg:border-b-0'
  return <figure className="mt-12 overflow-hidden rounded-xl border border-(--e-lineStrong) bg-(--e-panel) shadow-[0_30px_90px_var(--e-panelShadow)]">
    <figcaption className={`${small} flex flex-wrap items-center justify-between gap-2 border-b border-(--e-line) px-4 py-3 sm:px-5`}>
      <span className="text-(color:--e-soft)">Execution trace</span><span>Illustrative workflow</span>
    </figcaption>
    <ol className="grid lg:grid-cols-[1.15fr_repeat(3,1fr)_1.15fr] lg:divide-x lg:divide-(--e-line)">
      <li className={cell}>
        <p className={small}>Business question</p>
        <p className="mt-3 text-base font-medium">Which invoices need review?</p>
      </li>
      {trace.map(([label, note], i) => <li key={label} className={cell} style={{ animationDelay: `${0.5 + i * 0.45}s` }}>
        <p className={`${small} flex items-center justify-between`}>Step 0{i + 1}<span className="text-(color:--e-accent)"><Check /></span></p>
        <p className="mt-3 text-base font-medium">{label}</p>
        <p className="mt-1 text-sm text-(color:--e-muted)">{note}</p>
      </li>)}
      <li className={`${cell} bg-(--e-result)`} style={{ animationDelay: '1.85s' }}>
        <p className="flex items-center justify-between font-mono text-[.8125rem] text-(color:--e-success)">Result<Check /></p>
        <p className="mt-3 text-base font-medium">Recorded and ready to replay</p>
      </li>
    </ol>
  </figure>
}

/** Option 7's hero circles: same assets, shaders, resting positions, and 8-second opening. */
function HeroCircles({ paused, still, onFinish }: { paused: boolean; still: boolean; onFinish: () => void }) {
  const [failed, setFailed] = useState(false)
  const [visible, setVisible] = useState(true)
  const art = useRef<HTMLDivElement>(null)
  const assets = import.meta.env.BASE_URL + 'assets/'
  useEffect(() => {
    if (!art.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(art.current)
    return () => observer.disconnect()
  }, [])
  return <div ref={art} className="prototype-art" aria-hidden="true" data-paused={paused}>
    {['daylight-apricot.svg', 'daylight-tide.svg'].map(file => <div key={file}>
      {!failed && hasCircleWebGPU()
        ? <LiveCircleShader source={assets + file} shaders={softCircleEffects} motion={!paused && !still} visible={visible} onFailure={setFailed} />
        : <img alt="" src={assets + file} className="size-full" />}
    </div>)}
    <img alt="" src={assets + '1e626d1d71174181.svg'} onAnimationEnd={onFinish} />
  </div>
}

function DaylightHero({ still, actions }: { still: boolean; actions: ReactNode }) {
  const [paused, setPaused] = useState(false)
  const [finished, setFinished] = useState(false)
  const [run, setRun] = useState(0)
  const toggle = () => {
    if (!finished) return setPaused(value => !value)
    setFinished(false)
    setPaused(false)
    setRun(value => value + 1)
  }
  return <section className="daylight-hero relative pb-14">
    <div className="prototype-hero">
      <HeroCircles key={run} paused={paused} still={still} onFinish={() => setFinished(true)} />
      <div className={`${shell} pointer-events-none relative`}>
        <div className="pointer-events-auto flex flex-col justify-center pt-12 max-[800px]:pb-[85vw] min-[801px]:min-h-[min(49.445vw,712px)] min-[801px]:w-[52%] min-[801px]:pt-6">
          <PlayEBrand updated />
          <h1 className="mt-7 text-[clamp(2rem,11vw,4.25rem)] leading-none font-medium tracking-[-.045em] min-[801px]:text-[clamp(3rem,5.8vw,4.6rem)]">
            <span className="block">Deterministic AI.</span> <span className="block whitespace-nowrap text-(color:--e-accent)">Built for Enterprise.</span>
          </h1>
          <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-(color:--e-muted) sm:text-xl">{heroDescription}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">{actions}</div>
        </div>
        <div className="flex h-[5.5rem] items-center justify-end">
          {!still && <button type="button" onClick={toggle} className="pointer-events-auto min-h-11 cursor-pointer px-1 text-sm text-(color:--e-muted) hover:text-(color:--e-text)">
            {finished ? 'Replay motion' : paused ? 'Resume motion' : 'Pause motion'}
          </button>}
        </div>
      </div>
    </div>
    <div className={shell}><PromiseStrip flush /></div>
  </section>
}

/** Option 11: the Play-E mark, redrawn in fine lines, takes the place of the shader circles. */
function RingsHero({ still, actions }: { still: boolean; actions: ReactNode }) {
  const [paused, setPaused] = useState(false)
  return <section className="daylight-hero relative pb-14">
    <div className={`${shell} grid items-center gap-x-10 gap-y-10 pt-12 pb-10 min-[801px]:min-h-[min(49.445vw,712px)] min-[801px]:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] min-[801px]:pt-6 min-[801px]:pb-6`}>
      <div className="relative z-10">
        <PlayEBrand updated />
        <h1 className="mt-7 text-[clamp(2rem,11vw,4.25rem)] leading-none font-medium tracking-[-.045em] min-[801px]:text-[clamp(3rem,5.8vw,4.6rem)]">
          <span className="block">Deterministic AI.</span> <span className="block whitespace-nowrap text-(color:--e-accent)">Built for Enterprise.</span>
        </h1>
        <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-(color:--e-muted) sm:text-xl">{heroDescription}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">{actions}</div>
      </div>
      <div className="mx-auto w-[min(76vw,21rem)] min-[801px]:mr-0 min-[801px]:w-full min-[801px]:max-w-[31rem]">
        <LogoRings paused={paused} still={still} />
        {!still && <button type="button" onClick={() => setPaused(value => !value)} className="mx-auto mt-4 block min-h-11 cursor-pointer px-1 text-sm text-(color:--e-muted) hover:text-(color:--e-text) min-[801px]:mr-0">
          {paused ? 'Resume motion' : 'Pause motion'}
        </button>}
      </div>
    </div>
    <div className={shell}><PromiseStrip flush /></div>
  </section>
}

export default function NarrativeHome({ versionControl, tone, rings = false, dark = false, reducedMotion = false }: { versionControl: ReactNode; tone: Tone; rings?: boolean; dark?: boolean; reducedMotion?: boolean }) {
  const paper = tone !== 'graphite'
  const daylight = tone === 'daylight'
  const root = useRef<HTMLDivElement>(null)
  const active = useChapter(root)
  useEffect(() => mountEnterpriseReveal(root.current), [])
  useEffect(() => rings && !reducedMotion ? mountTrace(root.current) : undefined, [rings, reducedMotion])
  // Five links share one row on a phone, so they run a size smaller there.
  const link = (i: number) => `inline-flex min-h-11 shrink-0 items-center text-[.8125rem] hover:text-(color:--e-text) sm:px-1 sm:text-sm lg:px-3 ${active === i ? 'text-(color:--e-text) shadow-[inset_0_-2px_0_var(--e-text)]' : 'text-(color:--e-muted)'}`
  // The first four chapters, then the Research page, which is a page of its own.
  const sections = [...chapters.slice(0, 4).map(({ id, label }, i) =>
    <a key={id} href={`#${id}`} aria-current={active === i ? 'location' : undefined} className={link(i)}>{label}</a>),
    <a key="research" href={pageLink('/research')} className={link(chapters.length)}>Research</a>]
  const actions = <>
    <a href="#demo" className={primary}>Request a demo <Arrow diagonal /></a>
    <a href="#benchmarks" className={quiet}>See the benchmarks <Arrow /></a>
  </>

  return <div id="enterprise-top" ref={root} className={`narrative tone-${tone} ${rings ? 'rings' : ''} ${dark ? 'dusk' : ''} bg-(--e-base) text-(color:--e-text) ${daylight ? 'overflow-x-clip' : ''}`}>
    <header className="sticky top-0 z-30 border-b border-(--e-line) bg-(--n-glass) backdrop-blur-md">
      <div className={`${shell} flex min-h-16 items-center justify-between gap-3`}>
        <a href="#enterprise-top" className="inline-flex min-h-11 shrink-0 items-center" aria-label="Deriv8, back to top"><Deriv8Logo className="h-5" darkInk={paper && !dark} /></a>
        <nav aria-label="Sections" className="hidden items-center gap-1 lg:flex">{sections}</nav>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {versionControl}
          <a href="#demo" className={`${primary} max-sm:hidden`}>Request a demo</a>
        </div>
      </div>
      <nav aria-label="Sections" className={`${shell} flex items-center justify-between gap-x-2 overflow-x-auto border-t border-(--e-line) [scrollbar-width:none] sm:gap-x-3 lg:hidden`}>{sections}</nav>
      <span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-0.5 origin-left bg-(--e-accent)" style={{ transform: 'scaleX(var(--progress))' }} />
    </header>

    <main>
      {rings ? <RingsHero still={reducedMotion} actions={actions} /> : daylight ? <DaylightHero still={reducedMotion} actions={actions} /> : paper ? <section>
        <div className={`${shell} pt-16 pb-14 sm:pt-24 lg:pt-28`}>
          <div className="mx-auto flex max-w-[60rem] flex-col items-center text-center">
            <PlayEBrand updated />
            <h1 className="mt-8 text-[clamp(2rem,11vw,5.75rem)] leading-none font-medium tracking-[-.045em]">
              <span className="block">Deterministic AI.</span> <span className="block text-(color:--e-accent)">Built for Enterprise.</span>
            </h1>
            <p className="mt-7 max-w-[56ch] text-lg leading-relaxed text-balance text-(color:--e-muted) sm:text-xl">{heroDescription}</p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">{actions}</div>
          </div>
          <PromiseStrip />
        </div>
      </section> : <section>
        <div className={`${shell} pt-14 pb-14 sm:pt-20`}>
          <PlayEBrand updated />
          <h1 className="mt-7 text-[clamp(2rem,10.5vw,4.75rem)] leading-[1.02] font-medium tracking-[-.04em]">
            <span className="block">Deterministic AI.</span> <span className="block">Built for Enterprise.</span>
          </h1>
          <div className="mt-7 flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
            <p className="max-w-[54ch] text-lg leading-relaxed text-(color:--e-muted)">{heroDescription}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">{actions}</div>
          </div>
          <TraceStrip />
          <PromiseStrip />
        </div>
      </section>}

      {rings ? <RingStage still={reducedMotion} /> : daylight && <OrbitAmbiance still={reducedMotion} daylight />}
      <Chapter index={0} tone={tone} rings={rings}>
        <Intro tone={tone} title="Learns the workflow. Runs it predictably.">Play-E uses grounded experiential intelligence to turn observed actions into reusable state diagrams. Its execution engine doesn’t require a neural network and can run on a standard workstation.</Intro>
        <ol data-scroll-reveal="" data-trace="strong" className="mt-12 grid grid-cols-2 border-t border-(--e-lineStrong) sm:grid-cols-4">
          {steps.map((step, i) => <li key={step} data-trace="" className="flex items-center gap-3 border-b border-(--e-line) py-4 pr-5">
            <span className={small}>0{i + 1}</span><span className="text-lg font-medium">{step}</span>
            {i !== 3 && <span className="ml-auto hidden text-(color:--e-muted) sm:block"><Arrow /></span>}
          </li>)}
        </ol>
        {paper ? <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-14">
          <div data-scroll-reveal=""><ExecutionDiagram /></div>
          <div data-trace="" className="divide-y divide-(--e-line) border-y border-(--e-line)">
            {differentiators.map(([index, label, text]) => <article key={index} data-scroll-reveal="" data-trace="" className="py-5">
              <h3 className={h3}>{label}</h3><p className={`${body} mt-2`}>{text}</p>
            </article>)}
          </div>
        </div> : <div className="mt-12 grid border-t border-l border-(--e-line) sm:grid-cols-2">
          {differentiators.map(([index, label, text]) => <article key={index} data-scroll-reveal="" className="border-r border-b border-(--e-line) p-6 sm:p-8">
            <h3 className={h3}>{label}</h3><p className={`${body} mt-3 max-w-[52ch]`}>{text}</p>
          </article>)}
        </div>}
      </Chapter>

      <Chapter index={1} tone={tone} rings={rings}>
        <Intro tone={tone} title="Built for the work behind the answer.">Start with one high-value workflow, define how you’ll measure it, and expand once the results are clear.</Intro>
        <div data-trace="strong" className={`mt-12 border-t border-(--e-lineStrong) ${paper ? '' : 'grid md:grid-cols-3 md:divide-x md:divide-(--e-line)'}`}>
          {solutions.map(([label, heading, text]) => <article key={label} data-scroll-reveal="" data-trace=""
            className={paper ? 'grid gap-2 border-b border-(--e-line) py-7 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-8'
              : 'border-b border-(--e-line) py-7 md:border-b-0 md:px-7 md:first:pl-0 md:last:pr-0'}>
            <p className={`text-sm font-medium text-(color:--e-accent) ${paper ? 'md:pt-1.5' : 'mb-4'}`}>{label}</p>
            <div>
              <h3 className="text-[clamp(1.25rem,2.1vw,1.625rem)] leading-snug font-medium tracking-[-.02em]">{heading}</h3>
              <p className={`${body} mt-2 max-w-[62ch]`}>{text}</p>
            </div>
          </article>)}
        </div>
      </Chapter>

      <Chapter index={2} tone={tone} rings={rings}>
        <Intro tone={tone} title="What the tests measured.">These results come from Deriv8’s presentation. Each reflects a specific task, demonstration, or hybrid configuration—not a guarantee for every workload.</Intro>
        <div data-trace="strong" className={`mt-12 border-t border-(--e-lineStrong) ${paper ? '' : 'grid md:grid-cols-3 md:divide-x md:divide-(--e-line)'}`}>
          {results.map(({ value, label, description, context }) => <article key={label} data-scroll-reveal="" data-trace=""
            className={paper ? 'grid gap-x-10 gap-y-4 border-b border-(--e-line) py-8 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]'
              : 'flex flex-col border-b border-(--e-line) py-8 md:border-b-0 md:px-7 md:first:pl-0 md:last:pr-0'}>
            <p className="text-[clamp(2.5rem,4.6vw,3.75rem)] leading-none font-medium tracking-[-.045em] whitespace-nowrap tabular-nums">{value}</p>
            <div className={paper ? '' : 'mt-6 flex grow flex-col'}>
              <h3 className={h3}>{label}</h3>
              <p className={`${body} mt-2 max-w-[58ch]`}>{description}</p>
              <p className={`${small} ${paper ? 'mt-3' : 'mt-auto pt-5'}`}>{context}</p>
            </div>
          </article>)}
        </div>
        <div data-scroll-reveal="" data-trace="card" className="mt-10 grid gap-5 rounded-xl border border-(--e-line) bg-(--e-surface) p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10">
          <div>
            <h3 className={h3}>Scientific context</h3>
            <p className={`${body} mt-2 max-w-[70ch]`}>The deck references Hierarchical Reasoning Models as context for separating deterministic execution from language reasoning. It also uses Amdahl’s Law to illustrate how the remaining sequential work can limit speedup. Neither reference independently validates Play-E’s benchmarks.</p>
          </div>
          <a href="https://arxiv.org/abs/2506.21734" className={quiet}>Read the HRM paper <Arrow diagonal /></a>
        </div>
      </Chapter>

      <Chapter index={3} tone={tone} rings={rings}>
        <Intro tone={tone} title="The team behind Play-E.">Deriv8AGI Inc. brings together AI research, enterprise systems engineering, and finance. Its first focus is enterprise data orchestration: helping teams make fragmented data usable without relying on an LLM to run the workflow.</Intro>
        <div className={`mt-12 grid items-start gap-3 ${daylight ? 'sm:grid-cols-2' : paper ? 'max-w-[44rem]' : 'md:grid-cols-3'}`}>
          {(daylight ? daylightPeople : people).map((photo) => <Portrait key={photo[0]} photo={photo} expandable />)}
        </div>
      </Chapter>

      <Chapter index={4} tone={tone} rings={rings}>
        <Intro tone={tone} title="Common questions. Plain answers.">What teams ask first about Play-E, deterministic AI, and how it works alongside LLMs.</Intro>
        <Faq className="mt-12" />
      </Chapter>

      <Chapter index={5} tone={tone} rings={rings} band>
        <div className="grid gap-12 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
          <div data-scroll-reveal="">
            <Heading>Bring a workflow. See Play-E run it.</Heading>
            <p className={`${lead} mt-5 max-w-[46ch]`}>Tell us which process you’d like to make faster, more repeatable, or easier to audit. We’ll discuss what a pilot could measure.</p>
            <a href={pageLink('/contact', { subject: 'demo' })} data-demo="" className={`${primary} mt-8`}>Request a demo <Arrow diagonal /></a>
            <p className="mt-3 text-sm text-(color:--e-muted)">Or email <a href={`mailto:${site.email}`} className="underline underline-offset-4 hover:text-(color:--e-text)">{site.email}</a></p>
          </div>
          <ol data-trace="strong" className="divide-y divide-(--e-line) border-y border-(--e-lineStrong)">
            {process.map(([label, note], i) => <li key={label} data-scroll-reveal="" data-trace="" className="flex gap-5 py-5">
              <span aria-hidden="true" className={`${small} pt-1.5`}>0{i + 1}</span>
              <div><h3 className={h3}>{label}</h3><p className={`${body} mt-1`}>{note}</p></div>
            </li>)}
          </ol>
        </div>
      </Chapter>
    </main>

    <footer data-trace="" className="relative border-t border-(--e-line) bg-(--e-base) py-6">
      <div className={`${shell} flex flex-wrap items-center justify-between gap-x-5 gap-y-2`}>
        <a href="#enterprise-top" className="flex min-h-11 items-center" aria-label="Deriv8, back to top"><Deriv8Logo className="h-4" darkInk={paper && !dark} /></a>
        <p className="text-sm text-(color:--e-muted)">© {new Date().getFullYear()} Deriv8AGI Inc.</p>
        <a href={pageLink('/contact')} className="inline-flex min-h-11 items-center text-sm font-medium underline decoration-(--e-lineAccent) underline-offset-4 hover:text-(color:--e-accent)">Contact us</a>
      </div>
    </footer>
  </div>
}
