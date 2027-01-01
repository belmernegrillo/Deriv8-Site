import { useEffect, useRef } from 'react'

// One pose before the first section, then one per section: center (% of stage), scale, opacity, and gradient angle.
const orbitScenes = [
  [[-9, 57, .85, .11, 0], [100, 28, .90, .20, 0], [94, 31, .22, .12, 0]],
  [[-6, 54, .88, .15, 2], [98, 32, .94, .22, -3], [92, 34, .23, .16, 0]],
  [[-3, 49, .91, .17, 5], [96, 37, .97, .18, -5], [90, 38, .24, .14, 0]],
  [[-5, 44, .88, .12, 7], [99, 41, .93, .15, -7], [92, 42, .22, .12, 0]],
  [[-8, 40, .84, .14, 9], [101, 46, .91, .18, -9], [94, 45, .21, .14, 0]],
  [[-7, 38, .85, .13, 10.5], [99, 47.5, .93, .20, -10.5], [92.5, 46.5, .22, .15, 0]],
  [[-6, 36, .87, .16, 12], [97, 49, .96, .24, -12], [91, 48, .23, .18, 0]],
]

// Keep each gradient on its own margin. The pearl drifts within the cool circle.
const daylightScenes = [
  [[104, 30, .90, .24, 0], [-6, 72, .76, .20, 0], [4, 70, .18, .40, 0]],
  [[101, 34, .94, .28, 3], [-4, 68, .78, .22, -2], [6, 66, .19, .45, 0]],
  [[98, 40, .96, .23, 6], [0, 62, .82, .25, -5], [8, 61, .20, .48, 0]],
  [[101, 46, .92, .20, 9], [-3, 56, .79, .20, -7], [6, 55, .18, .40, 0]],
  [[104, 51, .89, .25, 12], [-6, 51, .75, .23, -9], [4, 51, .17, .43, 0]],
  [[102, 53, .92, .27, 13.5], [-4, 48.5, .78, .24, -10.5], [5.5, 49, .18, .46, 0]],
  [[100, 55, .96, .30, 15], [-2, 46, .81, .26, -12], [7, 47, .20, .50, 0]],
]

export default function OrbitAmbiance({ still, daylight }: { still: boolean; daylight: boolean }) {
  const scenes = daylight ? daylightScenes : orbitScenes
  const stage = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = stage.current
    const main = node?.parentElement
    if (!node || !main || still) return
    const sections = Array.from(main.querySelectorAll<HTMLElement>('section[id]'))
    const circles = Array.from(node.children) as HTMLElement[]
    let stops: number[] = []
    let frame = 0
    function draw() {
      frame = 0
      const y = window.scrollY
      const end = stops.findIndex((offset, i) => i > 0 && offset >= y)
      // A page with more sections than poses holds the last pose.
      const i = Math.min(end < 0 ? stops.length - 1 : end, scenes.length - 1)
      const t = Math.max(0, Math.min(1, (y - stops[i - 1]) / Math.max(1, stops[i] - stops[i - 1])))
      const phase = t * t * (3 - 2 * t)
      circles.forEach((circle, j) => {
        const [x, y, scale, opacity, angle] = scenes[i - 1][j].map((v, k) => v + (scenes[i][j][k] - v) * phase)
        circle.style.transform = `translate3d(${x}vw, ${y}svh, 0) translate(-50%, -50%) scale(${scale}) rotate(${angle}deg)`
        circle.style.opacity = String(opacity)
      })
    }
    const measure = () => {
      const height = node.offsetHeight
      const bounds = sections.map(section => section.getBoundingClientRect())
      stops = [bounds[0].top + scrollY - height, ...bounds.map(rect =>
        rect.top + scrollY + (rect.height - height) / 2)]
      stops[stops.length - 1] = Math.min(stops[stops.length - 1], document.documentElement.scrollHeight - innerHeight)
      draw()
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw) }
    const observer = new ResizeObserver(measure)
    observer.observe(main)
    observer.observe(node)
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      cancelAnimationFrame(frame)
    }
  }, [still, scenes])
  return <div ref={stage} aria-hidden="true" className="orbit-stage">
    <div /><div /><div />
  </div>
}
