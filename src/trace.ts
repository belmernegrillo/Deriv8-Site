// Elements that draw their own line or outline as they scroll into view (Option 11).
const selector = [
  '[data-trace]',
  'figure', 'figure figcaption > span:last-child', 'figure ol', 'figure ol li > span', 'figure ol li > div', 'figure > p',
  '#company article',
].join(',')

/**
 * Writes `--trace` (0 to 1) on each traced element. A line starts as its element enters
 * the viewport and is complete once the element has risen through the lower third.
 */
export function mountTrace(root: HTMLElement | null) {
  if (!root) return
  const started = performance.now()
  const items = Array.from(root.querySelectorAll<HTMLElement>(selector), node => ({
    node, shown: 0, written: -1,
    // Lines in the hero draw on load, after the rings have begun.
    onLoad: node.closest('.daylight-hero, [data-trace-load]') !== null,
  }))
  // Sections marked `data-span` also report how far they have travelled through the viewport.
  const spans = Array.from(root.querySelectorAll<HTMLElement>('[data-span]'))
  let frame = 0
  let previous = 0
  const tick = (now: number) => {
    frame = 0
    for (const node of spans) {
      const { top, height } = node.getBoundingClientRect()
      node.style.setProperty('--span', (Math.max(0, Math.min(1, (window.innerHeight - top) / (window.innerHeight + height)))).toFixed(3))
    }
    const step = Math.min(64, previous ? now - previous : 16)
    previous = now
    const height = window.innerHeight
    const waiting = now - started < 1400
    let moving = waiting
    for (const item of items) {
      const target = item.onLoad ? Number(!waiting)
        : Math.max(0, Math.min(1, (height - item.node.getBoundingClientRect().top) / (height * 0.3)))
      const gap = target - item.shown
      if (Math.abs(gap) < 0.003) item.shown = target
      else {
        item.shown += gap * (1 - Math.exp(-step / (item.onLoad ? 420 : 170)))
        moving = true
      }
      const value = Math.round(item.shown * 1000) / 1000
      if (value !== item.written) {
        item.written = value
        item.node.style.setProperty('--trace', String(value))
      }
    }
    if (moving) frame = requestAnimationFrame(tick)
    else previous = 0
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(tick) }
  schedule()
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    for (const { node } of items) node.style.removeProperty('--trace')
    for (const node of spans) node.style.removeProperty('--span')
  }
}
