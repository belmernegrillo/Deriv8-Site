import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { PlayEBrand, supportsAmbianceShaders } from './ShaderAmbiance'
import PlayEImprint from './PlayEImprint'
import lensMap from './lab-lens.png?inline'

const assets = `${import.meta.env.BASE_URL}assets/`
const orbArt = { lavender: 'a412bca0fb4eec43.svg', dark: '7f14db7fb6660fe2.svg' } as const

const studies = [
  {
    id: 'orbit',
    name: 'Quiet orbit',
    caption: 'A split layout. The circles overlap on the right, leaving the copy on solid violet.',
    layout: 'grid items-center gap-4 px-6 py-8 sm:px-10 md:grid-cols-[1fr_1fr] md:px-12 md:py-12',
    copy: 'max-w-[32rem]',
    art: 'h-[clamp(235px,52vw,390px)] md:h-[clamp(350px,36vw,465px)]',
    circles: [
      ['lavender', 'top-[7%] left-[15%] w-[min(68%,365px)] opacity-[.79]'],
      ['dark', 'top-[46%] left-[48%] w-[min(43%,250px)] opacity-[.64]'],
    ],
    motion: [[-23, 36, 0.12, 0.14], [-42, -30, 0.12, 0.17]],
  },
  {
    id: 'eclipse',
    name: 'Soft eclipse',
    caption: 'A centered headline below a close overlap. Translucent color makes the intersection the focal point.',
    layout: 'grid justify-items-center gap-1 px-6 pt-3 pb-8 sm:px-10 md:pt-5 md:pb-10',
    copy: 'row-start-2 max-w-[44rem] text-center',
    art: 'row-start-1 h-[clamp(195px,44vw,275px)] w-full max-w-[520px]',
    circles: [
      ['lavender', 'top-[7%] left-[25%] w-[min(53%,255px)] opacity-[.69]'],
      ['dark', 'top-[32%] left-[47%] w-[min(37%,172px)] opacity-[.57]'],
    ],
    motion: [[9, 30, 0.12, 0.17], [-55, -12, 0.20, 0.22]],
  },
  {
    id: 'counterweight',
    name: 'Counterweight',
    caption: 'A larger lavender circle anchors the left. A smaller copper accent answers it across the diagonal.',
    layout: 'grid items-center gap-2 px-6 pt-3 pb-8 sm:px-10 md:grid-cols-[1.05fr_1fr] md:gap-8 md:px-12 md:py-12',
    copy: 'row-start-2 max-w-[32rem] md:col-start-2 md:row-start-1',
    art: 'row-start-1 h-[clamp(220px,48vw,355px)] md:col-start-1 md:h-[clamp(350px,36vw,465px)]',
    circles: [
      ['lavender', 'top-[18%] left-[8%] w-[min(59%,340px)] opacity-[.72]'],
      ['dark', 'top-[13%] left-[69%] w-[min(25%,142px)] opacity-[.61]'],
    ],
    motion: [[26, -22, 0.13, 0.16], [-57, 46, 0.06, 0.20]],
  },
  {
    id: 'imprint',
    name: 'Play-E imprint',
    caption: 'Three separate circles assemble into the Play-E imprint. Scroll to move the white circle inside the blue, and the blue and white together inside the red.',
    layout: 'grid items-center gap-4 px-6 py-8 sm:px-10 md:grid-cols-[1fr_1fr] md:px-12 md:py-12',
    copy: 'max-w-[32rem]',
    art: 'mx-auto aspect-square w-full max-w-[370px] md:max-w-[420px]',
    circles: [],
    motion: [],
  },
] as const

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#dfbdff]'

function LabCircle({ tone, position, index, lens }: { tone: keyof typeof orbArt; position: string; index: number; lens: boolean }) {
  const filter = useId()
  return <div className={`absolute aspect-square ${position}`} style={{ transform: `var(--orb-${index}, none)` }}>
    <div className="size-full" style={{ opacity: `var(--orb-alpha-${index}, 1)`, transform: `var(--orb-idle-${index}, none)` }}>
      <svg viewBox="0 0 700 700" className="block size-full overflow-visible">
        {lens && <defs>
          <filter id={filter} x="-100" y="-100" width="900" height="900" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage href={lensMap} x="-100" y="-100" width="900" height="900" result="lens-field" />
            <feDisplacementMap in="SourceGraphic" in2="lens-field" xChannelSelector="R" yChannelSelector="G"
              scale={index === 0 ? 135 : 155} data-lab-lens={index} />
          </filter>
        </defs>}
        <image href={`${assets}${orbArt[tone]}`} width="700" height="700" filter={lens ? `url(#${filter})` : undefined} />
      </svg>
    </div>
  </div>
}

export default function HeroLab() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [lens, setLens] = useState(true)
  const [replay, setReplay] = useState(0)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [visible, setVisible] = useState(true)
  const track = useRef<HTMLElement>(null)
  const artwork = useRef<HTMLDivElement>(null)
  const progress = useRef(0)
  const study = studies[index]
  const moving = !reduced && !paused
  const imprint = study.id === 'imprint'
  const lensAvailable = !imprint || supportsAmbianceShaders()

  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(query.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const element = artwork.current
    if (!element || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(element)
    return () => observer.disconnect()
  }, [index])

  useEffect(() => {
    const element = artwork.current
    const section = track.current
    if (!moving || !element || !section) return
    let frame = 0
    const update = () => {
      frame = 0
      const viewport = window.innerHeight
      const sticky = matchMedia('(min-width: 768px) and (min-height: 780px)').matches
      const top = sticky ? section.getBoundingClientRect().top : element.getBoundingClientRect().top
      const p = Math.min(1, Math.max(0, ((sticky ? 120 : viewport * 0.77) - top) / (viewport * (sticky ? 0.47 : 0.49))))
      const travel = Math.min(1, element.clientWidth / 440)
      progress.current = p
      study.motion.forEach(([x, y, grow, opacity], i) => {
        element.style.setProperty(`--orb-${i}`, `translate(${p * x * travel}px, ${p * y * travel}px) scale(${1 + p * grow})`)
        element.style.setProperty(`--orb-alpha-${i}`, String(1 - p * opacity))
      })
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
      progress.current = 0
      study.motion.forEach((_, i) => {
        element.style.removeProperty(`--orb-${i}`)
        element.style.removeProperty(`--orb-alpha-${i}`)
      })
    }
  }, [moving, study])

  useEffect(() => {
    const element = artwork.current
    if (!moving || !visible || !element || study.id === 'imprint') return
    const filters = [...element.querySelectorAll('[data-lab-lens]')]
    const start = performance.now()
    let frame = 0
    let previous = -Infinity
    const tick = (now: number) => {
      if (now - previous >= 28 && !document.hidden) {
        previous = now
        const time = (now - start) / 1000
        study.circles.forEach((_, i) => {
          const wave = time * (i === 0 ? 0.66 : 0.82) + i * 2
          const x = Math.sin(wave) * (i === 0 ? 10 : -13)
          const y = Math.cos(wave * 0.8) * (i === 0 ? 9 : 11)
          const breath = (Math.sin(wave + 0.4) + 1) / 2
          element.style.setProperty(`--orb-idle-${i}`, `translate(${x}px, ${y}px) scale(${1 + 0.055 * breath})`)
          filters[i]?.setAttribute('scale', String(Math.round(110 + i * 18 + breath * 58 + progress.current * 64)))
        })
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [lens, moving, study, visible])

  useEffect(() => {
    const element = artwork.current
    if (moving || !element) return
    study.circles.forEach((_, i) => element.style.removeProperty(`--orb-idle-${i}`))
  }, [moving, study])

  return <main style={{ '--e-lineStrong': '#786291', '--e-soft': '#e4d3f1' } as CSSProperties}
    className="min-h-dvh bg-[#100b1d] text-[#faf3ff]">
    <div className="mx-auto max-w-7xl px-4 pt-5 pb-20 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#534367] pb-4">
        <p className="font-mono text-sm tracking-wider text-[#e3c7ff] uppercase">Deriv8 / Option 5 Hero Lab</p>
        <a href={import.meta.env.BASE_URL} className={`inline-flex min-h-11 items-center text-sm text-[#f4e4ff] underline underline-offset-4 ${focus}`}>Back to the site</a>
      </header>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Hero variations">
          {studies.map(({ id, name }, i) => <button key={id} type="button" aria-pressed={index === i} onClick={() => setIndex(i)}
            className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm font-medium ${focus} ${index === i ? 'border-[#dfbdff] bg-[#dfbdff] text-[#1b102c]' : 'border-[#786291] text-[#ebdcf6] hover:bg-[#33234a]'}`}>
            0{i + 1} / {name}
          </button>)}
        </div>
        <div className="flex flex-wrap gap-x-2">
          {imprint && moving && <button type="button" onClick={() => setReplay(value => value + 1)}
            className={`min-h-11 cursor-pointer px-2 text-sm text-[#ebdcf6] underline underline-offset-4 ${focus}`}>Replay opening</button>}
          {lensAvailable && (!imprint || moving) && <button type="button" aria-pressed={lens} onClick={() => setLens(value => !value)}
            className={`min-h-11 cursor-pointer rounded-full border border-[#786291] px-3 text-sm text-[#ebdcf6] hover:bg-[#33234a] ${focus}`}>
            Lens distortion: {lens ? 'on' : 'off'}
          </button>}
          {!reduced && <button type="button" onClick={() => setPaused(value => !value)}
            className={`min-h-11 cursor-pointer px-2 text-sm text-[#ebdcf6] underline underline-offset-4 ${focus}`}>
            {paused ? 'Resume motion' : 'Pause motion'}
          </button>}
        </div>
      </div>
      <p aria-live="polite" className="mt-3 mb-5 text-sm text-[#e4d3f1]">{study.caption}</p>

      <section ref={track} aria-label={`${study.name} hero preview`} className={moving ? '[@media(min-width:768px)_and_(min-height:780px)]:pb-[44svh]' : ''}>
        <div className={`${moving ? '[@media(min-width:768px)_and_(min-height:780px)]:sticky [@media(min-width:768px)_and_(min-height:780px)]:top-4' : ''} overflow-hidden rounded-2xl border border-[#604978] bg-[radial-gradient(ellipse_at_60%_55%,#28183f,#160e26_75%)]`}>
          <div className={study.layout}>
            <div className={study.copy}>
              <div className={study.id === 'eclipse' ? 'flex justify-center' : ''}><PlayEBrand /></div>
              <h1 className="mt-5 text-[clamp(2.1rem,5vw,4.35rem)] leading-[.98] font-semibold tracking-[-.055em]">
                Deterministic AI.<br /><span className="text-[#dfbdff]">Built for enterprise.</span>
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#eadbf2]">Play-E learns your workflows and runs them on demand, with results you can repeat, explain, and audit.</p>
              {moving && <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#dfbdff]">
                Scroll to add parallax <span aria-hidden="true">↓</span>
              </p>}
            </div>
            <div ref={artwork} aria-hidden="true" className={`pointer-events-none relative isolate min-w-0 ${study.art}`}>
              {imprint ? <PlayEImprint key={replay} scroll={progress} motion={moving} visible={visible} showLens={lens} />
                : study.circles.map(([tone, position], i) => <LabCircle key={`${study.id}-${tone}`} tone={tone} position={position} index={i} lens={lens} />)}
            </div>
          </div>
        </div>
      </section>
      <footer id="preview-end" className="mt-6 flex min-h-32 flex-wrap items-start justify-between gap-3 border-t border-[#534367] pt-5 text-sm text-[#e4d3f1]">
        <p>{reduced ? 'Reduced Motion is enabled. The artwork is shown without animation.' : imprint
          ? lensAvailable ? 'The opening plays on its own. Scroll moves both inner circles. The red and blue rims use the original Figma shaders.'
            : 'The opening and nested scroll motion work here. The original Figma shader rims require WebGPU and HTML-in-Canvas support.'
          : 'The circles drift on their own. Scroll adds another layer of movement and deepens the lens effect.'}</p>
        <a href="#" className={`inline-flex min-h-11 items-center underline underline-offset-4 ${focus}`}>Back to the variations ↑</a>
      </footer>
    </div>
  </main>
}
