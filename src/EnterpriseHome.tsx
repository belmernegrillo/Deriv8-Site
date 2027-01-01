import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Deriv8Logo from './Deriv8Logo'
import { mountEnterpriseReveal } from './enterprise-reveal'
import { PlayEBrand, ShaderAmbiance } from './ShaderAmbiance'
import LiveCircleShader, { hasCircleWebGPU } from './LiveCircleShader'
import { softCircleEffects } from './circle-effects'
import OrbitAmbiance from './OrbitAmbiance'
import Faq from './site/Faq'
import { pageLink, site } from './site/site'

const navigation = [
  ['Technology', '#technology'], ['Solutions', '#solutions'], ['Benchmarks', '#benchmarks'], ['Company', '#company'],
] as const
export const differentiators = [
  ['01', 'Deterministic execution', 'Run captured workflows as state diagrams rather than asking a language model to reconstruct the logic. The same input and workflow state produce the same result.'],
  ['02', 'Auditable by design', 'Record each step and trace results back to source data. Replay a workflow to see how a decision was made.'],
  ['03', 'Learns by observing', 'Observe an expert at work, capture the sequence, and generalize it to new variations. No labeled training set or manual rule encoding is required for the demonstrated workflow.'],
  ['04', 'Use LLMs where they fit', 'Keep data access, joins, and verification on Play-E. Bring in an LLM for language, summarization, or open-ended reasoning when the workflow calls for it.'],
] as const
export const solutions = [
  ['Data orchestration', 'Answer questions across fragmented data.', 'Connect a repeatable workflow across existing data sources and query them in place under the data owner’s permissions.'],
  ['Workflow capture', 'Keep operational knowledge in the business.', 'Capture how a subject-matter expert handles a task and make the workflow available for others to run on demand.'],
  ['Governed decisions', 'Give reviewers a traceable result.', 'Use recorded steps and source references to review repeatable workflows in functions such as financial reporting and compliance.'],
] as const
export const results = [
  { value: '1 ms', label: 'Data manipulation task', description: 'Deriv8 reports 1 ms for Play-E versus 3–5 minutes for GPT-4, Claude, and Gemini on the same task.', context: 'Deck-reported comparison · Slide 16' },
  { value: '65–92%', label: 'Fewer LLM tokens', description: 'The deck reports 65% fewer tokens when Play-E handles 70% of the data work, rising to 92% when it handles all of it.', context: 'Hybrid configuration examples · Slide 10' },
  { value: '3 → 10K+', label: 'SQL examples to variations', description: 'In the SQL demonstration, Play-E observed three query-handling examples and generalized to more than 10,000 variations.', context: 'Deriv8 demonstration · Slides 13 and 16' },
] as const
// Qualitative lead-in for Options 6 and 7. The measured figures appear once, in Benchmarks.
export const promises = [
  { value: 'Faster', label: 'Milliseconds instead of minutes on a data manipulation task.' },
  { value: 'Leaner', label: 'Far fewer LLM tokens when Play-E handles the data work.' },
  { value: 'Broader', label: 'A few examples generalize to thousands of SQL variations.' },
] as const
export const people = [
  ['Steve Taylor', 'Founder & Chief Scientist', 'steve-taylor', 'Known for his research in Artificial General Intelligence and Computer Design, Steve’s career spans C-level roles, leading system developments and managing multiple >$100M sales channels. He brings deep expertise in Intellectual Property, Data Science, and CPU design.'],
  ['Kartik Gada', 'Co-Founder & CFO', 'kartik-gada', 'A recognized AI thought leader and Stanford instructor, Kartik is a finance executive with 20 years of experience. As CFO, he specializes in financial strategy for tech companies, with deep expertise in capital raising, M&A, and financial modeling to guide AI startups to Unicorn status.'],
  ['Steve Van Natta', 'VP of Engineering & Product', 'steve-van-natta', 'An expert in many areas of software development, "Van" brings architectural expertise with extensive product design in databases, platform structure, memory management, data structure organization and many areas of system design. He has both led teams and been an individual contributor in current and past companies.'],
] as const
export const process = [
  ['Discover', 'See a fixed-price proof of concept using your enterprise data.'],
  ['Evaluate', 'Define pilot success criteria and measure the results.'],
  ['Deploy', 'Roll out to your enterprise with ongoing support.'],
] as const

const palette = {
  base: ['#101613', '#0c0916', '#fbf9ff'],
  footer: ['#0d120f', '#0a0713', '#f3edf9'],
  band: ['#17201b', '#140e25', '#f1eafa'],
  section: ['#151f19', '#100c20', '#f6f0fc'],
  surface: ['#18221d', '#1b1330', '#fffaff'],
  inset: ['#151e19', '#171027', '#f2eafb'],
  panel: ['#131d18', '#130d24', '#fdfaff'],
  panelRow: ['#17221c', '#1a122e', '#fcf9ff'],
  panelInput: ['#1b2822', '#231637', '#f0e7fa'],
  raised: ['#1b2b22', '#25163d', '#f6f0fc'],
  badge: ['#23372d', '#302046', '#f1e7fa'],
  node: ['#192b21', '#26183e', '#eee3fa'],
  result: ['#213a2b', '#19302f', '#e0f7ee'],
  hover: ['#1c2a24', '#2a1b45', '#eee4f9'],
  line: ['#293430', '#29213c', '#dfd4eb'],
  lineSoft: ['#34443b', '#403059', '#d8c9e7'],
  lineStrong: ['#405248', '#514067', '#c8b5da'],
  lineAccent: ['#52635a', '#725499', '#8665a6'],
  trace: ['#5a8370', '#8b6cba', '#9776b7'],
  resultLine: ['#527e64', '#4a8477', '#87b7a7'],
  text: ['#edf6ef', '#f7f3ff', '#241734'],
  muted: ['#b8c8c0', '#d0c3df', '#594968'],
  soft: ['#d1ded5', '#dfceef', '#4d3d5c'],
  accent: ['#b1f3c9', '#d8baff', '#59338c'],
  actionFill: ['#b1f3c9', '#d8baff', '#5e3692'],
  actionText: ['#11231b', '#1c102a', '#ffffff'],
  actionHover: ['#d5ffe3', '#ead8ff', '#4d247f'],
  success: ['#d0f9dd', '#a0f6da', '#185846'],
  heroGlow: ['#223b2e', '#4b2d80', '#e0cff8'],
  heroGlowAlt: ['transparent', '#24164d', '#ece0f8'],
  solutionGlow: ['transparent', '#281740', '#ecdef9'],
  cardGlow: ['transparent', '#392254', '#eee0fc'],
  demoGlow: ['#223d2e', '#402665', '#ead8fa'],
  diagramGrid: ['#bfebce0a', '#d8baff13', '#7552a015'],
  backdropDot: ['transparent', '#b8a0e975', '#7951a65c'],
  panelShadow: ['#07050ba0', '#07050ba0', '#48237025'],
} as const

function enterpriseTheme(violet: boolean, light: boolean): CSSProperties {
  const variant = light ? 2 : violet ? 1 : 0
  return Object.fromEntries(Object.entries(palette).map(([key, colors]) => [`--e-${key}`, colors[variant]]))
}

const layout = 'mx-auto w-full max-w-[1440px] px-5 sm:px-9 lg:px-[5.1vw]'
const section = 'relative isolate scroll-mt-5 border-t border-(--e-line) py-16 sm:py-24 lg:py-28'
const title = 'text-[clamp(32px,5vw,68px)] font-semibold leading-[1.03] tracking-[-.055em] text-balance'
const copy = 'text-base leading-relaxed text-(color:--e-muted) sm:text-lg'
const action = 'inline-flex min-h-11 w-fit items-center justify-center gap-2.5 rounded-lg bg-(--e-actionFill) px-4 text-sm font-semibold text-(color:--e-actionText) hover:bg-(--e-actionHover) focus-visible:outline-(--e-accent) sm:px-5'
const secondary = 'inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-(--e-lineAccent) px-4 text-sm font-semibold text-(color:--e-text) hover:border-(--e-accent) hover:bg-(--e-hover) sm:px-5'
const posterTitle = 'text-[clamp(2.6rem,7vw,6.25rem)] leading-[.9] font-bold tracking-[-.075em] text-balance'
const benchmarkGradient = 'bg-[linear-gradient(145deg,var(--e-cardGlow),transparent_75%)]'
export const heroDescription = 'Play-E learns how your teams work, then runs those workflows on demand. Get repeatable answers you can trace to the source, without using an LLM for the data work.'

function DotBackdrop({ edge = false }: { edge?: boolean }) {
  return <div aria-hidden="true" data-scroll-reveal={edge ? 'dots' : undefined} className={`pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle,var(--e-backdropDot)_1px,transparent_1.45px)] bg-size-[24px_24px] ${edge ? '[mask-image:radial-gradient(ellipse_at_92%_70%,#000c,transparent_68%)]' : '[mask-image:radial-gradient(ellipse_at_65%_45%,#000c,transparent_75%)]'}`} />
}

export function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" className={diagonal ? '-rotate-45' : undefined}>
    <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

export function Check() {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m3.5 8 3 3 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="mb-4 flex items-center gap-2.5 font-mono text-sm tracking-[.12em] text-(color:--e-accent) uppercase">
    <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-(--e-accent)" />{children}
  </p>
}

export function ExecutionDiagram() {
  const nodes = [
    ['01', 'Read at source', 'Owner permissions applied'],
    ['02', 'Run captured workflow', 'Deterministic logic'],
    ['03', 'Verify and return', 'Source references attached'],
  ] as const
  return <figure className="relative isolate overflow-hidden rounded-[18px] border border-(--e-lineStrong) bg-(--e-panel) p-4 shadow-[0_20px_80px_var(--e-panelShadow)] sm:p-6">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(var(--e-diagramGrid)_1px,transparent_1px),linear-gradient(90deg,var(--e-diagramGrid)_1px,transparent_1px)] bg-size-[22px_22px] [mask-image:linear-gradient(to_bottom,transparent_10%,black_55%,transparent)]" />
    <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-(--e-lineSoft) pb-4">
      <span className="font-mono text-sm text-(color:--e-soft)">Execution trace</span>
      <span className="rounded-full border border-(--e-lineAccent) bg-(--e-badge) px-2.5 py-1 font-mono text-xs text-(color:--e-accent)">Illustrative workflow</span>
    </figcaption>
    <div className="my-5 flex items-center gap-3 rounded-lg bg-(--e-panelInput) px-3 py-3.5 sm:px-4">
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-md border border-(--e-lineAccent) font-mono text-sm text-(color:--e-accent)">›</span>
      <div className="min-w-0">
        <p className="font-mono text-xs uppercase tracking-wider text-(color:--e-muted)">Business question</p>
        <p className="mt-1 text-base font-medium text-(color:--e-text)">Which invoices need review?</p>
      </div>
    </div>
    <ol className="relative grid gap-2.5 before:absolute before:inset-y-4 before:left-[1.3rem] before:w-px before:bg-(--e-trace)">
      {nodes.map(([index, label, note]) => <li key={index} className="relative grid grid-cols-[2.65rem_minmax(0,1fr)] items-center gap-2.5">
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-full border border-(--e-trace) bg-(--e-node) font-mono text-xs text-(color:--e-accent)">{index}</span>
        <div className="flex items-center justify-between gap-2 rounded-lg border border-(--e-lineSoft) bg-(--e-panelRow) px-3 py-2.5">
          <div><p className="text-sm font-semibold text-(color:--e-text)">{label}</p><p className="mt-0.5 text-sm text-(color:--e-muted)">{note}</p></div>
          <span className="text-(color:--e-accent)"><Check /></span>
        </div>
      </li>)}
    </ol>
    <p className="mt-5 flex items-center gap-2 rounded-lg border border-(--e-resultLine) bg-(--e-result) px-3 py-2.5 text-sm font-medium text-(color:--e-success)">
      <Check /> Result recorded and ready to replay
    </p>
  </figure>
}

export function Portrait({ photo, expandable = false }: { photo: readonly [string, string, string, string]; expandable?: boolean }) {
  const [failed, setFailed] = useState(false)
  const [name, role, file, bio] = photo
  const identity = <>
    {failed
      ? <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-lg bg-(--e-badge) text-sm text-(color:--e-accent)">{name.split(' ').map((word) => word[0]).slice(0, 2).join('')}</span>
      : <img alt="" src={`/deriv8/${file}.webp`} width="56" height="56" loading="lazy" onError={() => setFailed(true)} className="size-14 shrink-0 rounded-lg object-cover" />}
    <div><h3 className="text-base font-semibold">{name}</h3><p className="mt-0.5 text-sm leading-snug text-(color:--e-muted)">{role}</p></div>
  </>
  if (!expandable) return <article data-scroll-reveal="" className="flex items-center gap-3 rounded-xl border border-(--e-lineSoft) bg-(--e-surface) p-3.5">{identity}</article>
  return <article data-scroll-reveal="" className="rounded-xl border border-(--e-lineSoft) bg-(--e-surface)">
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-3.5 hover:bg-(--e-hover) [&::-webkit-details-marker]:hidden">
        {identity}
        <span className="ml-auto grid size-11 shrink-0 place-items-center text-(color:--e-accent) group-open:rotate-180">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
      </summary>
      <p className="px-3.5 pt-1 pb-4 text-base leading-relaxed text-(color:--e-muted)">{bio}</p>
    </details>
  </article>
}

function PrototypeHero({ reducedMotion, daylight }: { reducedMotion: boolean; daylight: boolean }) {
  const [paused, setPaused] = useState(false)
  const [finished, setFinished] = useState(false)
  const [run, setRun] = useState(0)
  function toggleMotion() {
    if (!finished) return setPaused(value => !value)
    setFinished(false)
    setPaused(false)
    setRun(value => value + 1)
  }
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
  return <section className="relative isolate border-b border-(--e-line) bg-[radial-gradient(ellipse_at_67%_55%,#28183f,#160e26_75%)]">
    <div className="prototype-hero" ref={art}>
      <div key={run} className="prototype-art" aria-hidden="true" data-paused={paused}>
        {(daylight ? ['daylight-apricot.svg', 'daylight-tide.svg'] : ['7f14db7fb6660fe2.svg', 'a412bca0fb4eec43.svg']).map(file =>
          <div key={file}>
            {!failed && hasCircleWebGPU()
              ? <LiveCircleShader source={assets + file} shaders={softCircleEffects} motion={!paused && !reducedMotion} visible={visible} onFailure={setFailed} />
              : <img alt="" src={assets + file} className="size-full" />}
          </div>
        )}
        <img alt="" src={assets + '1e626d1d71174181.svg'} onAnimationEnd={() => setFinished(true)} />
      </div>
      <div className={`${layout} pointer-events-none relative flex min-[801px]:min-h-[calc(min(49.445vw,712px)+6.5rem)] flex-col justify-between pt-10 pb-5 sm:pt-12 md:pt-14 lg:pt-16`}>
        <div className="hero-copy pb-8 max-[800px]:pb-[85vw] min-[801px]:w-1/2 lg:pb-12">
          <div className="pointer-events-auto min-w-0 max-w-[34rem]">
            <PlayEBrand updated />
            <h1 className="mt-5 [container-type:inline-size] text-[clamp(2.1rem,5vw,4.35rem)] leading-[.98] font-semibold tracking-[-.055em]">
              Deterministic AI. <span className="mt-1 block text-[min(1em,11.6cqw)] tracking-[-.055em] whitespace-nowrap text-(color:--e-accent)">Built for Enterprise.</span>
            </h1>
            <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-[#f0e7fa] sm:text-lg">{heroDescription}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href="#demo" className={`${action} rounded-none`}>Request a demo <Arrow diagonal /></a>
              <a href="#benchmarks" className="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-semibold text-white underline decoration-[#d8baff] underline-offset-4 hover:text-(color:--e-accent)">See the benchmarks <Arrow /></a>
            </div>
          </div>
        </div>
        <div className="hero-controls pointer-events-auto flex min-h-11 flex-wrap items-center justify-between gap-3 border-t border-[#d8baff4d] pt-3">
          <a href="#technology" className="inline-flex min-h-11 items-center gap-3 font-mono text-sm text-[#f0e7fa] hover:text-(color:--e-accent)">Explore the technology <span className="rotate-90"><Arrow /></span></a>
          {!reducedMotion && <button type="button" onClick={toggleMotion}
            className="min-h-11 cursor-pointer border border-(--e-lineAccent) bg-(--e-inset) px-3 text-sm text-(color:--e-text) hover:bg-(--e-hover)">
            {finished ? 'Replay motion' : paused ? 'Resume motion' : 'Pause motion'}
          </button>}
        </div>
      </div>
    </div>
  </section>
}

export default function EnterpriseHome({ versionControl, violet = false, light = false, shader = false, orbit = false, reducedMotion = false }: { versionControl: ReactNode; violet?: boolean; light?: boolean; shader?: boolean; orbit?: boolean; reducedMotion?: boolean }) {
  const dotted = violet || light
  const reveal = violet && !light
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (reveal) return mountEnterpriseReveal(root.current)
  }, [reveal, orbit])
  // Options 6 and 7 share one layout. Midnight carries Option 6's dark palette and type.
  const midnight = orbit && !light
  return <div id="enterprise-top" ref={root} style={orbit ? undefined : enterpriseTheme(violet, light)} className={`bg-(--e-base) text-(color:--e-text) ${shader ? 'overflow-x-clip' : ''} ${orbit ? 'orbit' : ''} ${midnight ? 'midnight' : orbit ? 'daylight' : ''}`}>
    <header className={`relative z-10 border-b border-(--e-line) ${shader ? '' : 'bg-(--e-base)'}`}>
      <div className={`${layout} flex min-h-[72px] items-center justify-between gap-3`}>
        <a href="#enterprise-top" className="inline-flex min-h-11 shrink-0 items-center" aria-label="Deriv8, back to top"><Deriv8Logo className="h-5" darkInk={light} /></a>
        <nav aria-label="Enterprise homepage" className="hidden items-center gap-6 lg:flex xl:gap-8">
          {[...navigation, ['Research', pageLink('/research')]].map(([label, href]) => <a key={label} href={href} className="inline-flex min-h-11 items-center text-sm font-medium text-(color:--e-soft) hover:text-(color:--e-accent) hover:underline hover:underline-offset-4">{label}</a>)}
        </nav>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {versionControl}
          <a href="#demo" className={`${action} hidden sm:inline-flex`}>Request a demo <Arrow diagonal /></a>
        </div>
      </div>
      <nav aria-label="Enterprise homepage" className={`${layout} flex items-center justify-between gap-x-2 overflow-x-auto border-t border-(--e-line) [scrollbar-width:none] sm:gap-x-3 lg:hidden`}>
        {[...navigation, ['Research', pageLink('/research')]].map(([label, href]) => <a key={label} href={href} className="inline-flex min-h-11 shrink-0 items-center text-[.8125rem] text-(color:--e-soft) hover:text-(color:--e-accent) hover:underline sm:text-sm">{label}</a>)}
      </nav>
    </header>

    <main>
      {shader ? <PrototypeHero daylight={light} key={light ? 'daylight' : orbit ? 'orbit' : 'shader'} reducedMotion={reducedMotion} /> : <section className={`relative isolate border-b border-(--e-line) ${dotted ? 'bg-[radial-gradient(ellipse_at_79%_30%,var(--e-heroGlow),transparent_63%),radial-gradient(ellipse_at_17%_120%,var(--e-heroGlowAlt),transparent_65%)]' : 'bg-[radial-gradient(ellipse_at_85%_22%,var(--e-heroGlow),transparent_56%)]'}`}>
        {dotted && <DotBackdrop />}
        <div className={`${layout} grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.08fr_.92fr] lg:gap-14 lg:py-[clamp(66px,7.8vw,112px)]`}>
          <div>
            <Eyebrow>Play-E by Deriv8.ai</Eyebrow>
            <h1 className="max-w-[12ch] text-[clamp(42px,6.5vw,96px)] font-semibold leading-[.98] tracking-[-.067em]">
              Deterministic AI. <span className="text-(color:--e-accent)">Built for enterprise.</span>
            </h1>
            <p className={`${copy} mt-6 max-w-[49ch]`}>{heroDescription}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#demo" className={action}>Request a demo <Arrow diagonal /></a>
              <a href="#benchmarks" className={secondary}>See the benchmarks <Arrow /></a>
            </div>
          </div>
          <ExecutionDiagram />
        </div>
      </section>}
      {shader ? <aside aria-label="Highlights from the Deriv8 presentation" className={`bg-(--e-raised) text-(color:--e-text) ${benchmarkGradient}`}>
        <div className={`${layout} pt-4 pb-2 sm:pb-5`}>
          <p className="border-b border-(--e-lineStrong) pb-3 font-mono text-sm font-medium uppercase tracking-wider">{orbit ? 'What changes with Play-E' : 'Field notes / Results'}</p>
          <div className={`grid sm:grid-cols-3 sm:divide-x sm:divide-(--e-lineStrong) ${orbit ? 'promise-strip' : ''}`}>
            {(orbit ? promises : results).map(({ value, label }, i) => <a href="#benchmarks" key={label} className={`flex items-baseline justify-between gap-2 border-b border-(--e-lineStrong) py-4 last:border-b-0 hover:underline focus-visible:outline-(--e-accent) sm:block sm:border-b-0 sm:py-5 ${i ? 'sm:pl-5 lg:pl-8' : ''}`}>
              <strong className="block text-[clamp(1.65rem,5vw,5rem)] leading-none font-bold tracking-[-.075em] text-(color:--e-accent)">{value}</strong>
              <span className="text-right text-sm font-semibold sm:mt-2 sm:block sm:text-left sm:text-base">{label}</span>
            </a>)}
          </div>
        </div>
      </aside> : <aside aria-label="Highlights from the Deriv8 presentation" className="border-b border-(--e-line) bg-(--e-band)">
        <div className={`${layout} grid sm:grid-cols-3 sm:divide-x sm:divide-(--e-lineSoft)`}>
          {results.map(({ value, label }, i) => <a href="#benchmarks" key={label} className={`flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-(--e-lineSoft) py-4 last:border-b-0 hover:text-(color:--e-accent) sm:border-b-0 sm:py-5 ${i ? 'sm:pl-5 lg:pl-7' : ''}`}>
            <strong className="font-mono text-xl font-medium text-(color:--e-accent) sm:text-2xl">{value}</strong><span className="text-sm text-(color:--e-soft)">{label}</span>
          </a>)}
        </div>
      </aside>}

      {orbit && <OrbitAmbiance still={reducedMotion} daylight={light} />}
      <section id="technology" tabIndex={-1} className={`${section} border-t-0`}>
        <div className={layout}>
          {shader ? <div className="grid items-center gap-8 lg:grid-cols-[.9fr_1.1fr] lg:gap-16">
            <div data-scroll-reveal="">
              <Eyebrow>Technology</Eyebrow>
              <h2 className={posterTitle}>Learns the workflow. Runs it predictably.</h2>
              <p className={`${copy} mt-5 max-w-[48ch]`}>Play-E uses grounded experiential intelligence to turn observed actions into reusable state diagrams. Its execution engine doesn’t require a neural network and can run on a standard workstation.</p>
            </div>
            <div data-scroll-reveal=""><ExecutionDiagram /></div>
          </div> : <div data-scroll-reveal="">
            <Eyebrow>Technology</Eyebrow>
            <div className="grid gap-5 lg:grid-cols-[1fr_.8fr] lg:items-end lg:gap-16">
              <h2 className={title}>Learns the workflow. Runs it predictably.</h2>
              <p className={copy}>Play-E uses grounded experiential intelligence to turn observed actions into reusable state diagrams. Its execution engine doesn’t require a neural network and can run on a standard workstation.</p>
            </div>
          </div>}
          <div className={`mt-9 grid sm:grid-cols-2 lg:mt-12 lg:grid-cols-4 ${shader && !midnight ? 'gap-px border border-(--e-lineStrong) bg-(--e-lineStrong)' : 'gap-3'}`}>
            {differentiators.map(([index, label, text]) => <article key={index} data-scroll-reveal="" className={`p-5 sm:p-6 ${midnight ? 'rounded-xl border border-(--e-lineStrong) bg-(--e-raised)' : shader ? 'bg-(--e-base)' : 'rounded-xl border border-(--e-lineSoft) bg-(--e-surface)'}`}>
              <p aria-hidden="true" className="mb-5 font-mono text-sm text-(color:--e-accent)">{index} /</p>
              <h3 className="mb-2 text-xl font-semibold tracking-tight">{label}</h3><p className="text-base leading-relaxed text-(color:--e-muted)">{text}</p>
            </article>)}
          </div>
          <div data-scroll-reveal="" className="mt-4 grid gap-3 rounded-xl border border-(--e-lineSoft) bg-(--e-inset) p-5 sm:grid-cols-4 sm:gap-4">
            {['Observe', 'Capture', 'Generalize', 'Execute'].map((step, i) => <div key={step} className="flex items-center gap-2 text-base font-medium"><span className="font-mono text-sm text-(color:--e-accent)">0{i + 1}</span>{step}{i !== 3 && <span className="ml-auto hidden text-(color:--e-muted) sm:block"><Arrow /></span>}</div>)}
          </div>
        </div>
      </section>

      <section id="solutions" tabIndex={-1} className={`${section} bg-(--e-section) ${dotted ? 'bg-[radial-gradient(ellipse_at_95%_100%,var(--e-solutionGlow),transparent_70%)]' : ''}`}>
        {!orbit && (shader ? <ShaderAmbiance scene="solutions" /> : dotted && <DotBackdrop edge />)}
        <div className={`${layout} grid gap-8 lg:grid-cols-[.78fr_1.22fr] lg:gap-16`}>
          <div data-scroll-reveal="" className="self-start">
            <Eyebrow>Enterprise solutions</Eyebrow>
            <h2 className={shader ? posterTitle : title}>Built for the work behind the answer.</h2>
            <p className={`${copy} mt-5`}>Start with one high-value workflow, define how you’ll measure it, and expand once the results are clear.</p>
          </div>
          <div className="divide-y divide-(--e-lineStrong) border-y border-(--e-lineStrong)">
            {solutions.map(([label, heading, text]) => <article key={label} data-scroll-reveal="" className="py-5 first:pt-5 sm:py-6">
              <p className="font-mono text-sm text-(color:--e-accent)">{label}</p>
              <h3 className="mt-2 text-[clamp(21px,2.6vw,34px)] leading-tight font-semibold tracking-tight">{heading}</h3>
              <p className={`${copy} mt-2`}>{text}</p>
            </article>)}
          </div>
        </div>
      </section>

      <section id="benchmarks" tabIndex={-1} className={section}>
        <div className={layout}>
          <div data-scroll-reveal="">
            <Eyebrow>Benchmarks &amp; research</Eyebrow>
            <h2 className={shader ? posterTitle : title}>What the tests measured.</h2>
            <p className={`${copy} mt-5 max-w-[65ch]`}>These results come from Deriv8’s presentation. Each reflects a specific task, demonstration, or hybrid configuration—not a guarantee for every workload.</p>
          </div>
          <div className="mt-9 grid gap-3 md:grid-cols-3">
            {results.map(({ value, label, description, context }) => <article key={label} data-scroll-reveal="" className={`flex flex-col rounded-xl border border-(--e-lineStrong) bg-(--e-raised) p-5 sm:p-6 ${dotted ? benchmarkGradient : ''}`}>
              <p className="mb-3 font-mono text-[clamp(30px,4vw,58px)] leading-none tracking-[-.05em] text-(color:--e-accent)">{value}</p>
              <h3 className="text-lg font-semibold">{label}</h3><p className="mt-2 mb-4 text-base leading-relaxed text-(color:--e-soft)">{description}</p>
              <p className="mt-auto border-t border-(--e-lineStrong) pt-3 text-sm leading-snug text-(color:--e-muted)">{context}</p>
            </article>)}
          </div>
          <div data-scroll-reveal="" className="mt-4 grid gap-4 rounded-xl border border-(--e-lineSoft) p-5 sm:p-6 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-8">
            <div><h3 className="text-xl font-semibold">Scientific context</h3>
              <p className={`${copy} mt-2 max-w-[73ch]`}>The deck references Hierarchical Reasoning Models as context for separating deterministic execution from language reasoning. It also uses Amdahl’s Law to illustrate how the remaining sequential work can limit speedup. Neither reference independently validates Play-E’s benchmarks.</p>
            </div>
            <a href="https://arxiv.org/abs/2506.21734" className={secondary}>Read the HRM paper <Arrow diagonal /></a>
          </div>
        </div>
      </section>

      <section id="company" tabIndex={-1} className={`${section} bg-(--e-section)`}>
        <div className={`${layout} grid gap-8 lg:grid-cols-[1fr_1fr] ${shader ? 'lg:items-start' : 'lg:items-center'} lg:gap-16`}>
          <div data-scroll-reveal=""><Eyebrow>Team &amp; company</Eyebrow><h2 className={title}>The team behind Play-E.</h2>
            <p className={`${copy} mt-5`}>Deriv8AGI Inc. brings together AI research, enterprise systems engineering, and finance. Its first focus is enterprise data orchestration: helping teams make fragmented data usable without relying on an LLM to run the workflow.</p>
          </div>
          <div className="grid gap-2.5">{people.map((photo) => <Portrait key={photo[0]} photo={photo} expandable={shader} />)}</div>
        </div>
      </section>

      <section id="faq" tabIndex={-1} className={section}>
        <div className={`${layout} grid gap-8 lg:grid-cols-[.8fr_1.2fr] lg:gap-16`}>
          <div data-scroll-reveal=""><Eyebrow>Questions</Eyebrow><h2 className={title}>Common questions. Plain answers.</h2>
            <p className={`${copy} mt-5`}>What teams ask first about Play-E, deterministic AI, and how it works alongside LLMs.</p>
          </div>
          <Faq />
        </div>
      </section>

      <section id="demo" tabIndex={-1} className={`${section} bg-[radial-gradient(ellipse_at_90%_60%,var(--e-demoGlow),transparent_65%)]`}>
        {!orbit && (shader ? <ShaderAmbiance scene="demo" /> : dotted && <DotBackdrop edge />)}
        <div className={`${layout} grid gap-8 lg:grid-cols-[1fr_.87fr] lg:gap-16`}>
          <div data-scroll-reveal="" className="self-start"><Eyebrow>Request a demo</Eyebrow><h2 className={shader ? posterTitle : title}>Bring a workflow. See Play-E run it.</h2>
            <p className={`${copy} mt-5 max-w-[45ch]`}>Tell us which process you’d like to make faster, more repeatable, or easier to audit. We’ll discuss what a pilot could measure.</p>
            <a href={pageLink('/contact', { subject: 'demo' })} data-demo="" className={`${action} mt-6`}>Request a demo <Arrow diagonal /></a>
            <p className="mt-3 text-sm text-(color:--e-muted)">Or email <a href={`mailto:${site.email}`} className="underline underline-offset-4 hover:text-(color:--e-text)">{site.email}</a></p>
          </div>
          <ol className="divide-y divide-(--e-lineStrong) border-y border-(--e-lineStrong)">
            {process.map(([label, note], i) => <li key={label} data-scroll-reveal="" className="flex gap-4 py-4 sm:py-5">
              <span aria-hidden="true" className="pt-1 font-mono text-sm text-(color:--e-accent)">0{i + 1}</span>
              <div><h3 className="text-lg font-semibold">{label}</h3><p className="mt-1 text-base leading-relaxed text-(color:--e-muted)">{note}</p></div>
            </li>)}
          </ol>
        </div>
      </section>
    </main>
    <footer className="border-t border-(--e-line) bg-(--e-footer) py-6">
      <div className={`${layout} flex flex-wrap items-center justify-between gap-x-5 gap-y-2`}>
        <a href="#enterprise-top" className="flex min-h-11 items-center" aria-label="Deriv8, back to top"><Deriv8Logo className="h-4" darkInk={light} /></a>
        <p className="text-sm text-(color:--e-muted)">© {new Date().getFullYear()} Deriv8AGI Inc.</p>
        <a href={pageLink('/contact')} className="inline-flex min-h-11 items-center text-sm font-medium text-(color:--e-accent) underline underline-offset-4">Contact us</a>
      </div>
    </footer>
  </div>
}
