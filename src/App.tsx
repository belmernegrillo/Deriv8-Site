import { memo, useEffect, useRef, useState } from 'react'
import HomeContent, { homeLinks } from './HomeContent'
import Deriv8Logo from './Deriv8Logo'
import EnterpriseHome from './EnterpriseHome'

const chapters = [
  ['Lightning never strikes the same ', 'place twice.'],
  ['Today’s AI can feel the same way: ', 'brilliant, but hard to repeat.'],
  ['PLAY-E learns the workflow, then executes it on demand, ', 'adapting to new conditions.'],
  ['Same question, same answer, ', 'with every step traceable.'],
  ['Stop bracing. ', 'Start harvesting.'],
] as const

const newCopy = [
  ["Today's AI can be brilliant, ", 'but unpredictable.'],
  ['Play-E learns your workflows, makes them reusable, and delivers ', 'deterministic, traceable results, even as conditions change.'],
  ['Stop bracing. ', 'Start harvesting.'],
] as const
const newTitle = 'What if lightning could strike the same place every time?'
const versions = [
  { id: 'home', label: 'Option 1 - lightning' },
  { id: 'original', label: 'Option 2 - txt variation' },
  { id: 'enterprise-violet', label: 'Option 3 - new content' },
  { id: 'enterprise-light', label: 'Option 4 - new content light' },
  { id: 'enterprise-shader', label: 'Option 5 - shader ambiance' },
] as const
type Version = (typeof versions)[number]['id']
const copyBeat = (chapter: number) => chapter < 2 ? 0 : chapter < 4 ? 1 : 2

type Point = [number, number]
type Strike = { points: Point[]; born: number; tint: number }
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const count = (i: number) => String(i + 1).padStart(2, '0')
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const randomAt = (n: number) => ((Math.sin(n * 127.1 + 74.7) * 43758.5453) % 1 + 1) % 1

function bolt([ax, ay]: Point, [bx, by]: Point, segments: number, jitter: number, random = Math.random): Point[] {
  return range(segments + 1).map((i) => {
    const t = i / segments
    return [ax + (bx - ax) * t + (i && i < segments ? (random() - 0.5) * jitter : 0), ay + (by - ay) * t]
  })
}

function trace(points: Point[], fraction = 1) {
  const end = (points.length - 1) * clamp(fraction)
  let d = `M${points[0].join(' ')}`
  for (let i = 1; i <= Math.ceil(end); i++) {
    const a = points[i - 1], b = points[i], t = Math.min(1, end - i + 1)
    d += `L${a[0] + (b[0] - a[0]) * t} ${a[1] + (b[1] - a[1]) * t}`
  }
  return d
}

const main = bolt([344, 64], [344, 395], 11, 105, (() => {
  let i = 6
  return () => randomAt(i++)
})())
const branches = ([[3, 155, 284], [5, 535, 310], [7, 209, 371], [8, 485, 389]] as const)
  .map(([i, x, y], k) => {
    let seed = 12 + k * 6
    return bolt(main[i], [x, y], 6, 53, () => randomAt(seed++))
  })
const firstStrike: Point[] = [[344, 64], [314, 118], [357, 138], [283, 190], [318, 201], [251, 259], [277, 269], [234, 326], [253, 333], [223, 392]]
const secondStrike: Point[] = [[470, 105], [449, 153], [475, 165], [421, 223], [456, 232], [421, 279], [435, 294], [387, 351], [403, 362], [388, 411]]
const forks = [
  [[283, 190], [227, 192], [246, 209], [177, 244], [193, 254], [148, 286]],
  [[251, 259], [225, 280], [201, 288], [208, 306], [176, 342]],
  [[421, 223], [493, 240], [470, 255], [526, 279], [506, 291], [549, 321]],
  [[357, 138], [392, 147], [367, 167], [386, 177], [358, 217]],
] as Point[][]

function Signal({ d, opacity, width = 2, tint = 0 }: { d: string; opacity: number; width?: number; tint?: number }) {
  const bright = ['#e5d8ff', '#c7adff', '#d7fff4'][tint]
  const color = ['#8653ff', '#7144ed', '#63f5ce'][tint]
  if (opacity <= 0) return null
  return (
    <g opacity={opacity} fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} stroke={color} strokeWidth={width * 7} opacity=".65" filter="url(#neon)" />
      <path d={d} stroke={color} strokeWidth={width * 2.5} opacity=".55" />
      <path d={d} stroke={bright} strokeWidth={width} />
    </g>
  )
}

function Node({ point: [x, y], opacity = 1, r = 4, color = '#a98bff' }: { point: Point; opacity?: number; r?: number; color?: string }) {
  if (opacity <= 0) return null
  return <g opacity={opacity}>
    <circle cx={x} cy={y} r={r * 2.25} fill="none" stroke={color} strokeOpacity=".42" />
    <circle cx={x} cy={y} r={r} fill={color} />
    <circle cx={x} cy={y} r={r * .46} fill="#fff" />
  </g>
}

const Field = memo(function Field() {
  return (
    <>
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#a08bef" strokeOpacity=".135" /></pattern>
        <radialGradient id="gridFade"><stop stopColor="white" /><stop offset="1" stopColor="white" stopOpacity=".12" /></radialGradient>
        <mask id="gridMask"><rect width="680" height="530" fill="url(#gridFade)" /></mask>
        <radialGradient id="haze"><stop stopColor="#5826b6" stopOpacity=".45" /><stop offset=".58" stopColor="#3b1b81" stopOpacity=".2" /><stop offset="1" stopColor="#24124a" stopOpacity="0" /></radialGradient>
        <radialGradient id="charge"><stop stopColor="#edfff9" /><stop offset=".23" stopColor="#92f8dc" stopOpacity=".64" /><stop offset="1" stopColor="#65eaca" stopOpacity="0" /></radialGradient>
        <linearGradient id="orbit" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#7146df" stopOpacity=".16" /><stop offset=".53" stopColor="#9d74ff" stopOpacity=".8" /><stop offset="1" stopColor="#6349be" stopOpacity=".16" /></linearGradient>
        <filter id="neon" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7" /></filter>
      </defs>
      <ellipse cx="342" cy="269" rx="317" ry="253" fill="url(#haze)" />
      <rect width="680" height="530" fill="url(#grid)" mask="url(#gridMask)" />
      <g fill="none" stroke="#8468d0" strokeOpacity=".27">
        <path d="M40 52V30h22m556 0h22v22m0 426v22h-22m-556 0H40v-22" />
        <path d="M340 31v466M41 265h598" strokeDasharray="2 8" />
        <circle cx="340" cy="249" r="211" strokeDasharray="2 6" />
        <circle cx="340" cy="249" r="169" strokeOpacity=".13" />
      </g>
      <g fill="none" stroke="url(#orbit)">
        <ellipse cx="340" cy="254" rx="261" ry="96" transform="rotate(-24 340 254)" />
        <ellipse cx="340" cy="254" rx="249" ry="81" transform="rotate(26 340 254)" />
        <ellipse cx="340" cy="254" rx="196" ry="150" transform="rotate(-31 340 254)" strokeOpacity=".56" />
        {[42, 66, 90].map((r, i) => <ellipse key={r} cx="344" cy="395" rx={r * 1.85} ry={r * .37} strokeOpacity={.9 - i * .19} />)}
        <path d="M172 395h344m-172-34v68" strokeDasharray="2 5" />
      </g>
      {range(92).map((i) => {
        const x = 48 + randomAt(i + 31) * 584, y = 37 + randomAt(i + 151) * 455
        return <circle key={i} cx={x} cy={y} r={i % 17 === 0 ? 1.8 : .75} fill={i % 7 ? '#a681ff' : '#d9cfff'} opacity={.18 + randomAt(i + 103) * .55} />
      })}
      {([[115, 336], [532, 164], [164, 116], [503, 357], [344, 64], [344, 395]] as Point[])
        .map((point, i) => <Node key={i} point={point} r={i === 4 ? 3.4 : 2.6} opacity={i > 3 ? .72 : .53} />)}
      <g stroke="#c4acff" strokeOpacity=".57">
        <path d="M110 163h12m-6-6v12M554 367h12m-6-6v12M512 95h8m-4-4v8M127 410h8m-4-4v8" />
      </g>
    </>
  )
})

function Storm({ s, still }: { s: number; still: boolean }) {
  const chaos = clamp(1.7 - s)
  const opening = clamp((.5 - s) / .12)
  const strikeLifetime = 600
  const active = chaos > 0 && !still
  const [frame, setFrame] = useState<{ time: number; strikes: Strike[] }>({ time: 0, strikes: [] })
  useEffect(() => {
    if (!active) return
    let id = 0, start = -1, last = 0
    let strikes: Strike[] = []
    const tick = (now: number) => {
      if (start < 0) start = now
      const t = now - start
      if (t - last > 260) {
        last = t
        const x = 105 + Math.random() * 470
        strikes = [...strikes, { points: bolt([x, 78 + Math.random() * 38], [x * .49 + 145 + Math.random() * 66, 240 + Math.random() * 152], 9, 100), born: t, tint: Math.random() < .5 ? 0 : 1 }]
      }
      strikes = strikes.filter((strike) => t - strike.born < strikeLifetime)
      setFrame({ time: t, strikes })
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [active])

  if (chaos <= 0) return null
  const backgroundOpacity = still ? 1 : 1 - opening * .92 * clamp(frame.time / 320)
  return <g opacity={chaos}>
    <g opacity={backgroundOpacity}>
      <g fill="none" stroke="#8960ed" strokeWidth="1" opacity=".31" strokeDasharray="2 5">
        <path d={trace(firstStrike)} /><path d={trace(secondStrike)} />
        {forks.map((fork, i) => <path key={i} d={trace(fork)} />)}
      </g>
      <Signal d={trace(firstStrike)} opacity={still ? 1 : Math.max(.55, 1 - frame.time / 600)} width={2.25} />
      <Signal d={trace(secondStrike)} opacity={still ? .67 : Math.max(.41, .79 - frame.time / 650)} width={1.75} tint={1} />
      {forks.map((fork, i) => <Signal key={i} d={trace(fork)} opacity={i % 2 ? .33 : .51} width={1.05} tint={1} />)}
    </g>
    {active && frame.strikes.map(({ born, points, tint }) =>
      <Signal key={born} d={trace(points)} opacity={clamp(1 - (frame.time - born) / strikeLifetime)} width={1.7} tint={tint} />)}
  </g>
}

function Art({ s, still }: { s: number; still: boolean }) {
  const path = clamp((s - 1.3) / .7), grow = clamp((s - 2) / .8)
  const proof = clamp((s - 2.7) / .4), harvest = clamp((s - 3.4) / .6)
  return (
    <div className="relative flex h-full min-h-0 items-center justify-center overflow-hidden rounded-[5px] border border-[#29213f] bg-[#100c20]">
      <svg viewBox="0 0 680 530" aria-hidden="true" className="block h-full w-full">
        <Field />
        <Storm s={s} still={still} />
        <Signal d={trace(main, path)} opacity={path ? .95 : 0} width={2.4 + harvest * 1.8} />
        <Signal d={trace(main, path)} opacity={harvest} width={3.8} tint={2} />
        {branches.map((branch, i) => <g key={i}>
          <Signal d={trace(branch, grow)} opacity={grow * .8} width={1.8} />
          <Signal d={trace(branch, grow)} opacity={harvest * .8} width={1.8} tint={2} />
          <Node point={branch[branch.length - 1]} opacity={clamp(grow * 3 - 2)} r={4 + harvest * 4} color={harvest > .5 ? '#76f4d2' : '#c3a8ff'} />
        </g>)}
        {[1, 3, 5, 7, 9].map((i, n) => <g key={i}>
          <Node point={main[i]} opacity={proof * (1 - harvest)} r={4} color="#84f6db" />
          {proof > 0 && harvest === 0 && <text x={main[i][0] + 17} y={main[i][1] + 5} fill="#d6c9ff" fontSize="19" opacity={proof} paintOrder="stroke" stroke="#100c20" strokeWidth="5" strokeLinejoin="round">Step {n + 1}</text>}
        </g>)}
        {harvest > 0 && <g opacity={harvest}>
          <g className={still ? undefined : 'origin-[344px_395px] animate-[charge-pulse_1256.637ms_ease-in-out_infinite]'}>
            <circle cx="344" cy="395" r={72 * harvest} fill="url(#charge)" />
            <circle cx="344" cy="395" r={30 + 13 * harvest} fill="none" stroke="#7cf8d4" strokeOpacity=".55" strokeDasharray="2 5" />
            <circle cx="344" cy="395" r={21 * harvest} fill="none" stroke="#9bffe4" strokeOpacity=".68" />
          </g>
          <ellipse cx="344" cy="395" rx={168} ry={35} stroke="#7cf8d4" strokeOpacity=".42" fill="none" />
        </g>}
        <Node point={main[main.length - 1]} opacity={clamp(path * 4 - 3)} r={6 + harvest * 7} color={harvest > .5 ? '#80f5d5' : '#c3a8ff'} />
      </svg>
      <div aria-hidden="true" className="pointer-events-none absolute top-4 left-4 flex items-center gap-1.5 sm:top-5 sm:left-5">
        <span className="size-1.5 rounded-full bg-[#b394ff] shadow-[0_0_10px_#a982ff]" /><span className="size-1.5 rounded-full bg-[#463675]" /><span className="size-1.5 rounded-full bg-[#342751]" />
      </div>
      <span aria-hidden="true" className="pointer-events-none absolute right-4 bottom-3 font-mono text-xs tracking-[.18em] text-[#a797c6] sm:right-5 sm:bottom-4">{count(Math.round(s))} / 05</span>
    </div>
  )
}

function Arrow({ up }: { up: boolean }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" className={up ? 'rotate-180' : undefined}>
    <path d="M10 3.5v12m-4.25-4.25L10 15.5l4.25-4.25" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

function VersionOptions({ value, onChange, light = false }: { value: Version; onChange: (version: Version) => void; light?: boolean }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = () => {
    setOpen(false)
    trigger.current?.focus()
  }
  return (
    <div className="relative z-10 shrink-0"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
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
      <ul id="version-options" hidden={!open} aria-label="Story versions" className={`absolute top-full right-0 mt-2 w-64 rounded-md border p-1.5 ${light ? 'border-[#a78fbd] bg-[#fcfaff] text-[#412560] shadow-[0_14px_36px_#371c6928]' : 'border-[#574470] bg-[#171027] shadow-[0_14px_36px_#090611]'}`}>
        {versions.map(({ id, label }) => <li key={id}>
          <button type="button" aria-pressed={value === id} onClick={() => { onChange(id); close() }}
            className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-sm px-3 text-left text-sm ${light ? `hover:bg-[#eee4fa] ${value === id ? 'bg-[#f0e7fa] text-[#412560]' : 'text-[#534365]'}` : `hover:bg-[#2d2044] ${value === id ? 'bg-[#26183e] text-[#f5eaff]' : 'text-[#d0beda]'}`}`}>
            {label}
            {value === id && <svg aria-hidden="true" className="shrink-0" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="m3.5 8 3 3 6-6" stroke={light ? '#5d388a' : '#c7abff'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>}
          </button>
        </li>)}
        <li className={`mt-1 border-t pt-1 ${light ? 'border-[#d7c7e6]' : 'border-[#574470]'}`}>
          <a href={`${import.meta.env.BASE_URL}hero-lab/`}
            className={`flex min-h-11 items-center rounded-sm px-3 text-sm ${light ? 'text-[#4f3177] hover:bg-[#eee4fa]' : 'text-[#e5d0ff] hover:bg-[#2d2044]'}`}>
            Option 5 Hero Lab
          </a>
        </li>
        <li>
          <a href={`${import.meta.env.BASE_URL}share/deriv8-play-e-option-4.html`} download="deriv8-play-e-option-3.html"
            className={`flex min-h-11 items-center rounded-sm px-3 text-sm ${light ? 'text-[#4f3177] hover:bg-[#eee4fa]' : 'text-[#e5d0ff] hover:bg-[#2d2044]'}`}>
            Download Option 3 HTML
          </a>
        </li>
      </ul>
    </div>
  )
}

const dotColumns = 43
const dotRows = 28
const dotCells = range(dotRows * dotColumns).map((i): Point => [i % dotColumns, Math.floor(i / dotColumns)])
const dotRoute: Point[] = [[6, 4], [9, 6], [8, 8], [13, 10], [12, 12], [17, 13], [16, 16], [21, 17], [20, 20], [25, 21], [27, 24]]
const dotBranches: Point[][] = [
  [dotRoute[3], [16, 8], [20, 9], [22, 6], [27, 5], [29, 2]],
  [dotRoute[5], [22, 12], [25, 14], [29, 11], [33, 12], [37, 8]],
  [dotRoute[7], [26, 16], [28, 19], [32, 17], [36, 20], [39, 18]],
  [dotRoute[8], [16, 22], [13, 21], [10, 24], [6, 23], [3, 25]],
]
const openingRoutes: Point[][] = [
  [[4, 3], [9, 5], [7, 8], [13, 11], [10, 14], [16, 16], [12, 20], [15, 23], [10, 26]],
  [[31, 1], [27, 5], [33, 7], [29, 10], [35, 13], [31, 16], [36, 18], [30, 22], [34, 25]],
]
type Projection = (p: Point) => Point

function DotTrail({ points, reveal = 1, opacity = 1, width = 1.65, tint = 0 }: {
  points: Point[]; reveal?: number; opacity?: number; width?: number; tint?: number
}) {
  if (reveal <= 0 || opacity <= 0) return null
  const color = ['#ba9aff', '#d685f5', '#87f7df'][tint]
  return <g opacity={opacity}>
    <Signal d={trace(points, reveal)} opacity={1} width={width} tint={tint} />
    {points.slice(0, Math.floor((points.length - 1) * reveal) + 1).map(([x, y], i) =>
      <g key={i}>
        <circle cx={x} cy={y} r={i === 0 || i === points.length - 1 ? 12 : 7} fill={color} opacity=".45" filter="url(#neon)" />
        <circle cx={x} cy={y} r={i === 0 || i === points.length - 1 ? 3.5 : 2.1} fill={color} />
        <circle cx={x} cy={y} r="1.15" fill="#fff6ff" />
      </g>)}
  </g>
}

function DotStorm({ project, opacity, still }: { project: Projection; opacity: number; still: boolean }) {
  const [strike, setStrike] = useState<{ index: number; points: Point[] }>({ index: 0, points: openingRoutes[0] })
  useEffect(() => {
    if (still) return
    const id = window.setInterval(() => {
      const lane = Math.round(8 + Math.random() * 26)
      const points: Point[] = range(9).map((i) => [
        Math.min(41, Math.max(1, Math.round(lane + (i % 2 ? -5 : 3) + Math.random() * 7 - 4))),
        2 + i * 3,
      ])
      setStrike((previous) => ({ index: previous.index + 1, points }))
    }, 850)
    return () => window.clearInterval(id)
  }, [still])

  return <g opacity={opacity}>
    {openingRoutes.map((points, i) =>
      <DotTrail key={i} points={points.map(project)} opacity={still ? .72 - i * .22 : .25 - i * .07} tint={i} />)}
    {!still && <g key={strike.index} className="animate-[dot-strike_1050ms_ease-out_both]">
      <clipPath id="dot-strike-reveal" clipPathUnits="userSpaceOnUse">
        <rect x="-4000" width="8000" height="720" className="origin-top animate-[dot-reveal_245ms_ease-out_both]" />
      </clipPath>
      <g clipPath="url(#dot-strike-reveal)">
        <DotTrail points={strike.points.map(project)} opacity={.88} tint={strike.index % 2} />
      </g>
    </g>}
  </g>
}

const DotMesh = memo(function DotMesh({ width, tilt, curved }: { width: number; tilt: number; curved: boolean }) {
  return <g>{dotCells.map((cell, i) => {
    const [x, y] = projectDot(cell, width, tilt, curved)
    const depth = cell[1] / (dotRows - 1)
    const varied = randomAt(i + 550)
    const nearness = curved ? dotDepth(cell[0] / (dotColumns - 1) - .5, depth) : 0
    const radius = (.72 + varied * .9) * (1 - tilt + tilt * (.45 + depth ** 2 * 1.52)) * (1 + nearness * .43)
    return <circle key={i} cx={x} cy={y} r={radius}
      fill={cell[0] < 16 ? '#e3b8ff' : cell[0] > 26 ? '#bbd3ff' : '#e3ddff'}
      opacity={(.21 + varied * .49 + nearness * .13) * (1 - tilt * .32 + tilt * depth * .32)} />
  })}</g>
})

const dotDepth = (u: number, v: number) => Math.cos(u * Math.PI) * Math.sin(Math.PI * (.1 + .8 * v))

function projectDot([column, row]: Point, width: number, tilt: number, curved: boolean): Point {
  const u = column / (dotColumns - 1) - .5
  const v = row / (dotRows - 1)
  const z = curved ? dotDepth(u, v) : 0
  const wave = Math.sin(column * .45 + row * .41)
  const planeY = 311 + 429 * v ** 2.12 + wave * (4 + v * 13)
  const flatY = 12 + 696 * v + wave * 5
  return [
    width * (.5 + u * (1.08 + tilt * (.94 * v - .47) + .19 * z)) + Math.sin(row * .43 + column * .36) * 3.5,
    flatY + (planeY - flatY) * tilt + z * ((v - .38) * 126 - 49) + z * u * 24,
  ]
}

function DotStory({ s, still, curved }: { s: number; still: boolean; curved: boolean }) {
  const stage = useRef<HTMLElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [width, setWidth] = useState(1200)
  const [titleHeight, setTitleHeight] = useState(156)
  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      for (const { target, contentRect: box } of entries) {
        if (target === stage.current && box.height > 0) setWidth(Math.round(box.width * 720 / box.height))
        if (target === title.current) setTitleHeight(box.height)
      }
    })
    if (stage.current) observer.observe(stage.current)
    if (title.current) observer.observe(title.current)
    return () => observer.disconnect()
  }, [])

  const planeProgress = clamp(s / (curved ? 1.45 : 1.25))
  const tilt = still ? 0 : 1 - (curved ? planeProgress ** 2 * (3 - 2 * planeProgress) : planeProgress)
  const project = (p: Point) => projectDot(p, width, tilt, curved)
  const path = clamp((s - 1.3) / .7), growth = clamp((s - 2) / .8)
  const proof = clamp((s - 2.7) / .4), harvest = clamp((s - 3.4) / .6)
  const chaos = clamp(1.7 - s)
  const learned = dotRoute.map(project)
  const [endX, endY] = learned[learned.length - 1]
  const chapter = Math.round(s)
  const handoff = clamp((s - .05) / .95)
  const titleLift = still ? 0 : curved ? 1 - (1 - handoff) ** 3 : 1 - (1 - clamp(s / .5)) ** 2
  const titleFade = still ? Number(chapter === 0) : curved ? 1 - clamp((handoff - .1) / .4) : clamp((.5 - s) / .38)
  const shift = curved ? handoff : clamp((s - .5) / .5)
  const morph = still ? Number(chapter > 0) : shift * shift * (3 - 2 * shift)

  return <section ref={stage} aria-label="Deriv8 Play-E dot-field story"
    onPointerMove={curved && !still ? (event) => {
      if (event.pointerType !== 'mouse') return
      const bounds = event.currentTarget.getBoundingClientRect()
      const pan = 2 * clamp((event.clientX - bounds.left) / bounds.width) - 1
      event.currentTarget.style.setProperty('--field-pan', pan.toFixed(3))
    } : undefined}
    onPointerLeave={curved ? (event) => event.currentTarget.style.removeProperty('--field-pan') : undefined}
    className="relative isolate -mx-5 grid min-h-0 place-items-center overflow-hidden bg-[#0d0b20] sm:-mx-9 lg:-mx-[5.15vw]">
    {curved && <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className={`absolute -inset-x-10 inset-y-0 bg-[radial-gradient(ellipse_at_34%_67%,#71247e94,transparent_58%)] ${still ? '' : 'translate-x-[calc(var(--field-pan,0)*-12px)] transition-transform duration-800 ease-in-out'}`} />
      <div className={`absolute -inset-x-10 inset-y-0 bg-[radial-gradient(ellipse_at_66%_69%,#4b49a3a6,transparent_61%)] ${still ? '' : 'translate-x-[calc(var(--field-pan,0)*-7px)] transition-transform duration-800 ease-in-out'}`} />
    </div>}
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${curved && !still ? 'translate-x-[calc(var(--field-pan,0)*3px)] transition-transform duration-800 ease-in-out' : ''}`}>
    <svg className={`block size-full ${curved && !still ? 'animate-[mesh-float_19s_ease-in-out_infinite]' : ''}`} viewBox={`0 0 ${width} 720`}>
      <defs>
        <radialGradient id="dot-magenta"><stop stopColor="#822f9a" stopOpacity=".64" /><stop offset=".48" stopColor="#6c36a8" stopOpacity=".38" /><stop offset="1" stopColor="#242043" stopOpacity="0" /></radialGradient>
        <radialGradient id="dot-indigo"><stop stopColor="#595ed8" stopOpacity=".64" /><stop offset=".53" stopColor="#444baa" stopOpacity=".43" /><stop offset="1" stopColor="#242043" stopOpacity="0" /></radialGradient>
        <radialGradient id="dot-energy"><stop stopColor="#a8ffea" stopOpacity=".76" /><stop offset=".42" stopColor="#6be4e1" stopOpacity=".31" /><stop offset="1" stopColor="#69d1ee" stopOpacity="0" /></radialGradient>
        <filter id="neon" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      {!curved && <>
        <ellipse cx={width * .36} cy={400 + tilt * 87} rx={width * .53} ry={310 + tilt * 40} fill="url(#dot-magenta)" />
        <ellipse cx={width * .65} cy={375 + tilt * 126} rx={width * .48} ry={335} fill="url(#dot-indigo)" />
      </>}
      <DotMesh width={width} tilt={tilt} curved={curved} />
      {chaos > 0 && <DotStorm project={project} opacity={chaos} still={still} />}
      <DotTrail points={learned} reveal={path} opacity={1 - harvest * .82} width={2} />
      {dotBranches.map((branch, i) => <DotTrail key={i} points={branch.map(project)} reveal={growth} opacity={.72 - harvest * .26} tint={i % 2} width={1.5} />)}
      {[1, 3, 5, 7, 9].map((index, i) => {
        const [x, y] = learned[index]
        return <g key={index} opacity={proof * (1 - harvest)}>
          <circle cx={x} cy={y} r="7.5" fill="#191031" stroke="#e2c2ff" />
          <text x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fill="#fff5ff" fontFamily="monospace">{i + 1}</text>
        </g>
      })}
      {harvest > 0 && <>
        <circle cx={endX} cy={endY} r={110 * harvest} fill="url(#dot-energy)" opacity={harvest} />
        <DotTrail points={learned} opacity={harvest} width={2.25} tint={2} />
        {range(28).map((i) => {
          const angle = i * (Math.PI * 2 / 28)
          return <circle key={i} cx={endX + Math.cos(angle) * 51} cy={endY + Math.sin(angle) * 51} r={i % 4 ? 1 : 2} fill="#a0ffea" opacity={harvest * .58} />
        })}
        {curved && s > 3.5 && <g transform={`translate(${endX} ${endY})`} opacity={clamp((s - 3.5) / .22)}>
          <g className={still ? 'opacity-70' : 'animate-[endpoint-spark_3.2s_ease-in-out_infinite,endpoint-spin_12.8s_linear_infinite]'}>
            <path d="M0-14C.35-1.4.8-.35 9 0C.8.35.35 1.4 0 14C-.35 1.4-.8.35-9 0C-.8-.35-.35-1.4 0-14Z" fill="#f4fffc" />
            <circle r="1.6" fill="#fff" />
            <circle cx="8" cy="-8" r="1" fill="#98ffdc" />
            <circle cx="-7" cy="7" r=".8" fill="#98ffdc" />
          </g>
        </g>}
      </>}
    </svg>
    </div>
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_47%,#0c091b_0%,#0c091bcc_23%,#0c091b28_58%,transparent_78%)] opacity-70" />
    <div className="z-0 grid w-full max-w-[1120px] px-6 text-center sm:px-10 [text-shadow:0_2px_22px_#0a071b,0_1px_4px_#0a071b]">
      <div aria-hidden={curved ? titleFade === 0 : chapter !== 0}
        style={{
          opacity: titleFade,
          transform: `perspective(850px) translate3d(0, calc(-20% - ${titleLift} * ${curved ? 'clamp(56px, 16dvh, 145px)' : 'clamp(44px, 12dvh, 110px)'}), ${titleLift * -170}px) rotateX(${titleLift * 25}deg)`,
        }}
        className="pointer-events-none col-start-1 row-start-1 self-center">
        <h1 ref={title} className="text-[clamp(36px,7.05vw,102px)] leading-[.99] font-semibold tracking-[-.064em] text-balance [@media(max-height:520px)]:text-[clamp(27px,9vh,56px)]">
          {newTitle}
        </h1>
      </div>
      <p aria-hidden={chapter > 1}
        className="pointer-events-none col-start-1 row-start-1 mx-auto self-center whitespace-nowrap [--small:clamp(16px,2vw,24px)] [--large:clamp(22px,6.9vw,92px)] [@media(max-height:520px)]:[--large:min(6.9vw,clamp(24px,8.5vh,52px))]"
        style={{
          opacity: still ? Number(chapter <= 1) : clamp((1.5 - s) * 5),
          transform: `translateY(calc(${titleHeight * .3 * (1 - morph)}px + ${1 - morph} * clamp(34px, 8dvh, 66px)))`,
          fontSize: `calc(var(--small) * ${1 - morph} + var(--large) * ${morph})`,
          lineHeight: 1.35 - morph * .28,
          fontWeight: 400 + morph * 200,
          letterSpacing: `${-.05 * morph}em`,
          color: `color-mix(in srgb, #e0d2f3, #f7f3ff ${morph * 100}%)`,
        }}>
        {newCopy[0][0]}<br /><span style={{ color: `color-mix(in srgb, #e0d2f3, #d5bbff ${morph * 100}%)` }}>{newCopy[0][1]}</span>
      </p>
      {newCopy.map(([line, accent], i) => {
        if (i === 0) return null
        const selected = copyBeat(chapter) === i
        const distance = i === 1 ? Math.max(0, 2 - s, s - 3) : 4 - s
        const opacity = still ? Number(selected) : clamp((.5 - distance) * 5)
        return <p key={line} aria-hidden={!selected} style={{ opacity }}
          className={`pointer-events-none col-start-1 row-start-1 mx-auto self-center leading-[1.07] font-semibold tracking-[-.05em] text-balance ${i === 1
            ? 'max-w-[27ch] text-[clamp(25px,4.7vw,67px)] [@media(max-height:520px)]:text-[clamp(19px,6.2vh,40px)]'
            : 'max-w-[19ch] text-[clamp(32px,6.9vw,92px)] [@media(max-height:520px)]:text-[clamp(24px,8.5vh,52px)]'}`}>
          {line}<span className={i === 2 ? `text-[#92f5df]${curved ? ' tracking-[-.025em]' : ''}` : 'text-[#d5bbff]'}>{accent}</span>
        </p>
      })}
    </div>
  </section>
}

export default function App() {
  const [version, setVersion] = useState<Version>('enterprise-violet')
  const isEnterprise = version === 'enterprise-violet' || version === 'enterprise-light' || version === 'enterprise-shader'
  const [s, setScroll] = useState(0)
  const [showHeroControls, setShowHeroControls] = useState(true)
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const homeTrack = useRef<HTMLDivElement>(null)
  const stickyStage = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const syncPreference = () => setStill(query.matches)
    query.addEventListener('change', syncPreference)
    if (isEnterprise) return () => query.removeEventListener('change', syncPreference)
    let id = 0
    const readScroll = () => {
      id = 0
      const extent = homeTrack.current && stickyStage.current
        ? homeTrack.current.offsetHeight - stickyStage.current.offsetHeight
        : document.documentElement.scrollHeight - innerHeight
      setScroll(extent > 0 ? clamp(scrollY / extent) * 4 : 0)
      setShowHeroControls(!homeTrack.current || scrollY <= extent + 1)
    }
    const schedule = () => { if (!id) id = requestAnimationFrame(readScroll) }
    readScroll()
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    return () => {
      query.removeEventListener('change', syncPreference)
      removeEventListener('scroll', schedule)
      removeEventListener('resize', schedule)
      cancelAnimationFrame(id)
    }
  }, [version, isEnterprise])

  const active = Math.round(s)
  const isHome = version === 'home'
  const isDots = isHome
  const go = (chapter: number) => {
    const extent = homeTrack.current && stickyStage.current
      ? homeTrack.current.offsetHeight - stickyStage.current.offsetHeight
      : document.documentElement.scrollHeight - innerHeight
    window.scrollTo({ top: extent * chapter / 4, behavior: still ? 'instant' : 'smooth' })
  }
  const changeVersion = (next: Version) => {
    if (next === version) return
    setVersion(next)
    setScroll(0)
    setShowHeroControls(true)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  if (isEnterprise) {
    const light = version === 'enterprise-light'
    return <EnterpriseHome violet light={light} shader={version === 'enterprise-shader'} reducedMotion={still} versionControl={<VersionOptions value={version} onChange={changeVersion} light={light} />} />
  }

  return (
    <main className="bg-[#0c0916] text-[#f7f3ff]">
      <div id="home" ref={isHome ? homeTrack : null} className={isHome ? 'min-h-[350svh]' : 'min-h-[480vh]'}>
      <div ref={stickyStage} className="sticky top-0 mx-auto grid h-[100dvh] max-w-[1720px] grid-rows-[auto_minmax(0,1fr)_auto] px-5 sm:px-9 lg:px-[5.15vw]">
        <header>
          <div className="flex h-16 items-center justify-between gap-2 border-b border-[#29213c] sm:h-[86px] [@media(max-height:520px)]:h-[54px]">
            <div className="flex items-center gap-2 sm:gap-3.5">
              <Deriv8Logo className="h-5" />
              <span className="mx-1 h-4 w-px bg-[#443556]" aria-hidden="true" />
              <span className="font-mono text-xs tracking-[.13em] text-[#c1acd9] sm:text-sm sm:tracking-[.2em]">Play-E</span>
            </div>
            {isHome && <nav aria-label="Homepage" className="hidden items-center gap-5 md:flex lg:gap-7">
              {homeLinks.map(([label, target], i) => <a key={target} href={target}
                className={`inline-flex min-h-11 items-center text-sm font-medium ${i === 3 ? 'rounded-full border border-[#a582da] bg-[#d8baff] px-4 font-semibold text-[#1c102a] hover:bg-[#ead8ff] focus-visible:outline-[#e9d6ff]' : 'text-[#e4d5f2] hover:text-white hover:underline hover:underline-offset-4'}`}>{label}</a>)}
            </nav>}
            <VersionOptions value={version} onChange={changeVersion} />
          </div>
          {isHome && <nav aria-label="Homepage" className="flex flex-wrap items-center justify-between gap-x-3 border-b border-[#29213c] md:hidden">
            {homeLinks.map(([label, target]) => <a key={target} href={target} className="inline-flex min-h-11 items-center text-sm text-[#e4d5f2] hover:underline">{label}</a>)}
          </nav>}
        </header>

        {isDots ? <DotStory key={version} s={s} still={still} curved /> : <div className="grid min-h-0 grid-rows-[minmax(0,1fr)_minmax(0,1.22fr)] gap-3 py-4 sm:gap-5 sm:py-6 [@media(min-width:540px)_and_(max-height:520px)]:grid-cols-[.88fr_1.12fr] [@media(min-width:540px)_and_(max-height:520px)]:grid-rows-1 md:grid-cols-[.88fr_1.12fr] md:grid-rows-1 md:items-stretch md:gap-8 md:py-[clamp(18px,6.8vh,76px)] lg:gap-[4vw]">
          <section aria-label="Deriv8 Play-E: Strikes twice" className="flex min-h-0 items-center">
            <div className="w-full">
              <div aria-hidden="true" className="mb-3 flex items-center gap-3 font-mono text-sm tracking-[.17em] text-[#c4abff] sm:mb-5 md:mb-7 [@media(max-height:520px)]:mb-1">
                <span className="h-px w-7 bg-[#a77cfb] sm:w-9" />
                {count(active)} <span className="text-[#ad9cbe]">/ 05</span>
              </div>
              <div className="grid max-w-[640px]">
                {chapters.map(([line, accent], i) => {
                  const opacity = clamp(1.6 - Math.abs(s - i) * 2.6)
                  return <div key={line} aria-hidden={active !== i} style={{ opacity }} className="pointer-events-none col-start-1 row-start-1">
                    <h1 className="text-[clamp(27px,7.5vw,53px)] leading-[1.035] font-semibold tracking-[-.055em] md:text-[clamp(35px,4.5vw,77px)] [@media(min-width:540px)_and_(max-height:520px)]:text-[clamp(24px,6.6vh,48px)]">
                      {line}<span className={i === 4 ? 'text-[#8bf4d6]' : 'text-[#c7abff]'}>{accent}</span>
                    </h1>
                    {i === 4 && <p className="mt-3 text-[clamp(14px,2vw,23px)] leading-snug text-[#d0beda] sm:mt-5">Reliable AI that keeps learning.</p>}
                  </div>
                })}
              </div>
            </div>
          </section>
          <Art key={version} s={s} still={still} />
        </div>}

        <footer className="flex items-center justify-between gap-4 border-t border-[#29213c] py-2 sm:gap-8 sm:py-4">
          <nav aria-label="Story chapters" className="grid w-full max-w-[470px] grid-cols-5 gap-1.5 sm:gap-3">
            {chapters.map(([line, accent], i) => (
              <button type="button" key={line} onClick={() => go(i)} aria-label={`Chapter ${i + 1}: ${isDots && i === 0 ? newTitle : isDots ? newCopy[copyBeat(i)].join('') : line + accent}`} aria-current={active === i ? 'step' : undefined}
                className={`group relative flex min-h-11 cursor-pointer items-center pt-1.5 text-left font-mono text-xs tracking-[.16em] hover:text-[#f5eaff] sm:text-sm ${i === active ? 'text-[#eadcff]' : 'text-[#ad9cbf]'}`}>
                <span className="absolute inset-x-0 top-0 h-px bg-[#392e4b] group-hover:bg-[#7c62a8]">
                  <span className="absolute inset-y-0 left-0 bg-[#b489ff]" style={{ width: `${clamp(s - i + 1) * 100}%` }} />
                </span>
                {count(i)}
              </button>
            ))}
          </nav>
          {isHome && <a href="#our-difference" className={`ml-auto inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-[#dfc9f7] hover:underline hover:underline-offset-4 ${showHeroControls ? '' : 'invisible'}`}>
            <span className="hidden sm:inline">Explore the site</span><span className="sm:hidden">Explore</span>
          </a>}
          <button type="button" onClick={() => go(active === 4 ? 0 : active + 1)} aria-label={active === 4 ? 'Back to the beginning' : 'Next chapter'}
            className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-[#574470] bg-[#171027] text-[#e5d0ff] hover:border-[#bf99ff] hover:bg-[#26183e] ${isHome && !showHeroControls ? 'invisible' : ''}`}>
            <Arrow up={active === 4} />
          </button>
        </footer>
      </div>
      </div>
      {isHome && <HomeContent />}
    </main>
  )
}
