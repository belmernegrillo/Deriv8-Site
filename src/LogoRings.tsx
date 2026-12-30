import { useEffect, useRef } from 'react'

// Proportions of the Play-E mark, with the outer ring's radius as 100.
const outer = 100
const inner = 56.5
const bigDisc = 30.4
const smallDisc = 21.7
// Each solid circle rides just inside its outline.
const gap = 2.6
const bigOrbit = outer - bigDisc - gap
const smallOrbit = inner - smallDisc - gap
const innerOrbit = outer - inner

const turn = Math.PI * 2
const rad = (degrees: number) => degrees * Math.PI / 180
const place = (node: SVGGElement | null, x: number, y: number) => node?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)

/**
 * The Play-E mark drawn in fine lines. It opens in the logo's alignment, then the
 * solid circles glide along the inside of their rings and never touch each other.
 * With `rise`, the motion is mirrored top to bottom: the circles open below their marks
 * and climb, and the first drift carries on upward.
 */
export default function LogoRings({ paused, still, rise = false }: { paused: boolean; still: boolean; rise?: boolean }) {
  const root = useRef<SVGSVGElement>(null)
  const ring = useRef<SVGGElement>(null)
  const big = useRef<SVGGElement>(null)
  const small = useRef<SVGGElement>(null)
  const elapsed = useRef(0)

  useEffect(() => {
    const node = root.current
    if (!node || still || paused) return
    let frame = 0
    let previous = 0
    let visible = true
    const up = rise ? -1 : 1
    const tick = (now: number) => {
      frame = 0
      if (previous) elapsed.current += Math.min(50, now - previous) / 1000
      previous = now
      const time = elapsed.current
      // The circles start a little off their marks and settle as the rings finish drawing.
      const settle = (1 - Math.min(1, time / 6)) ** 3
      // Drift eases in after the opening, so the logo's alignment is seen first.
      const late = Math.max(0, time - 2.5)
      const drift = late - 5 * (1 - Math.exp(-late / 5))
      const world = rad(drift * 1.2 + Math.min(window.scrollY, 900) * 0.03)
      const ringAngle = world + rad(-30 * settle + 26 * Math.sin(turn * drift / 57))
      const bigAngle = Math.PI + world + rad(40 * settle - 32 * Math.sin(turn * drift / 43))
      const smallAngle = ringAngle + rad((rise ? -58 : 150) * settle) + turn * drift / 52
      place(ring.current, Math.cos(ringAngle) * innerOrbit, Math.sin(ringAngle) * innerOrbit * up)
      place(big.current, Math.cos(bigAngle) * bigOrbit, Math.sin(bigAngle) * bigOrbit * up)
      place(small.current, Math.cos(smallAngle) * smallOrbit, Math.sin(smallAngle) * smallOrbit * up)
      if (visible && !document.hidden) frame = requestAnimationFrame(tick)
    }
    const wake = () => {
      previous = 0
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      wake()
    })
    observer.observe(node)
    document.addEventListener('visibilitychange', wake)
    wake()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange', wake)
    }
  }, [paused, still, rise])

  return <svg ref={root} aria-hidden="true" viewBox="-112 -112 224 224" className="logo-rings block w-full overflow-visible" data-paused={paused} data-still={still}>
    <defs>
      <linearGradient id="rings-apricot" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffd6b2" /><stop offset=".38" stopColor="#f9b6bb" /><stop offset=".7" stopColor="#e8b7e9" /><stop offset="1" stopColor="#b49cec" />
      </linearGradient>
      <linearGradient id="rings-tide" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#9e8ce0" /><stop offset=".36" stopColor="#89b1f7" /><stop offset=".72" stopColor="#8cdfdb" /><stop offset="1" stopColor="#daf8ed" />
      </linearGradient>
      <linearGradient id="rings-line" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style={{ stopColor: 'var(--ring-from, #5548c8)' }} /><stop offset="1" style={{ stopColor: 'var(--ring-to, #23639c)' }} />
      </linearGradient>
    </defs>
    <circle r={outer} pathLength="1" className="logo-ring" />
    <g ref={big} transform={`translate(${-bigOrbit} 0)`}>
      <circle r={bigDisc} fill="url(#rings-apricot)" className="logo-disc" />
    </g>
    <g ref={ring} transform={`translate(${innerOrbit} 0)`}>
      <circle r={inner} pathLength="1" className="logo-ring" />
      <g ref={small} transform={`translate(${smallOrbit} 0)`}>
        <circle r={smallDisc} fill="url(#rings-tide)" className="logo-disc" />
      </g>
    </g>
  </svg>
}

/** Two faint rings in the page margins. Each solid circle follows the scroll along its ring. */
export function RingStage({ still }: { still: boolean }) {
  return <div aria-hidden="true" className="ring-stage" data-still={still}>
    <div><span /></div>
    <div><span /></div>
  </div>
}

/** Chapter marker: the dot moves one step around its ring with each chapter. */
export function ChapterRing({ index, total }: { index: number; total: number }) {
  const angle = turn * index / total - Math.PI / 2
  return <svg aria-hidden="true" width="26" height="26" viewBox="-13 -13 26 26" fill="none" className="chapter-ring block">
    <circle r="11.5" pathLength="1" stroke="var(--e-lineAccent)" strokeWidth="1" />
    <circle cx={Math.cos(angle) * 6.6} cy={Math.sin(angle) * 6.6} r="3.4" fill="var(--e-accent)" />
  </svg>
}
