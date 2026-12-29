import { useEffect, useRef, useState, type RefObject } from 'react'
import { ShaderEffect } from '@figma/expressive-components'
import { supportsAmbianceShaders } from './ShaderAmbiance'
import LiveCircleShader, { hasCircleWebGPU } from './LiveCircleShader'
import { referenceEffects, referenceShimmerOnly, softCircleEffects, softShimmerOnly } from './circle-effects'

const path = `${import.meta.env.BASE_URL}assets/`
const blueRatio = 301.305 / 516.522
const pearlRatio = 150.162 / 301.305
// The center may travel only as far as the difference between the two radii.
const blueRadiusGap = (1 - blueRatio) * 50
const pearlRadiusGap = (1 - pearlRatio) * 50
const jitter = (center: number, radius: number) => center + (Math.random() * 2 - 1) * radius
const sideOffset = (min: number, max: number) => (Math.random() < 0.5 ? -1 : 1) * mix(min, max, Math.random())
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount
const ease = (value: number) => {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}
const easeOut = (value: number) => {
  const t = Math.max(0, Math.min(1, value))
  return 1 - (1 - t) ** 2
}
const heroOpeningDuration = 5800

function CircleSurface({ file, size, live, showLens }: { file: string; size: number; live: boolean; showLens: boolean }) {
  const image = <img src={`${path}${file}`} alt="" width={size} height={size} className="block size-full" />
  return live ? <ShaderEffect className="size-full" shaders={showLens ? referenceEffects : referenceShimmerOnly}>{image}</ShaderEffect> : image
}

export default function PlayEImprint({ motion, visible, showLens, scroll, alignRight = false }: {
  motion: boolean; visible: boolean; showLens: boolean; scroll: RefObject<number>; alignRight?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null)
  const elapsed = useRef(0)
  const [shaderFailed, setShaderFailed] = useState(false)
  const rimInset = alignRight ? 0 : 0.35
  const blueTravel = blueRadiusGap - rimInset
  const pearlTravel = pearlRadiusGap - rimInset
  const pearlRestAngle = alignRight ? 0 : 1.72
  // A new mount (including Replay opening) gets new starts, not new destinations.
  const [start] = useState(() => ({
    red: { x: 50 + sideOffset(3, 7), y: jitter(50, 4), scale: alignRight ? 0.99 : 0.79, opacity: alignRight ? 0.45 : 0.12 },
    blue: { x: 50 + blueTravel + sideOffset(4, 8), y: alignRight ? 50 + sideOffset(10, 17) : jitter(50, 6),
      scale: alignRight ? 0.97 : 0.81, opacity: alignRight ? 0.22 : 0.10 },
    pearl: {
      x: 50 + Math.cos(pearlRestAngle) * pearlTravel + sideOffset(5, 13),
      y: alignRight ? 50 + sideOffset(12, 22) : jitter(50 + Math.sin(pearlRestAngle) * pearlTravel, 9),
      scale: alignRight ? 0.98 : 0.92, opacity: 0.08,
    },
  }))
  const live = motion && visible && supportsAmbianceShaders()
  const canvasAvailable = !alignRight || (!shaderFailed && hasCircleWebGPU())
  const stack = showLens ? softCircleEffects : softShimmerOnly

  useEffect(() => {
    const node = root.current
    if (!node || !motion || !visible || !canvasAvailable) return
    let frame = 0
    let previous = 0
    let scrollFrames = 0
    const schedule = () => {
      scrollFrames = 2
      if (!frame) frame = requestAnimationFrame(tick)
    }
    const tick = (now: number) => {
      frame = 0
      if (previous && !document.hidden) elapsed.current += Math.min(50, now - previous)
      previous = now
      const time = elapsed.current
      const t = ease(time / 3400)
      const grow = ease(time / 3750)
      const redPhase = alignRight ? easeOut(time / heroOpeningDuration) : t
      const bluePhase = alignRight ? easeOut((time - 380) / 5150) : t
      const pearlPhase = alignRight ? easeOut((time - 860) / 4650) : t
      const p = scroll.current
      const angle = p * 0.42
      const innerAngle = pearlRestAngle - p * 0.54
      node.style.setProperty('--red-x', `${mix(start.red.x, 50, redPhase)}%`)
      node.style.setProperty('--red-y', `${mix(start.red.y, 50, redPhase)}%`)
      node.style.setProperty('--red-scale', `${mix(start.red.scale, 1, grow)}`)
      node.style.setProperty('--red-opacity', `${mix(start.red.opacity, 1, ease(time / (alignRight ? 2300 : 2550)))}`)
      node.style.setProperty('--blue-x', `${mix(start.blue.x, 50 + Math.cos(angle) * blueTravel, bluePhase)}%`)
      node.style.setProperty('--blue-y', `${mix(start.blue.y, 50 + Math.sin(angle) * blueTravel, bluePhase)}%`)
      node.style.setProperty('--blue-scale', `${mix(start.blue.scale, 1, alignRight ? bluePhase : grow)}`)
      node.style.setProperty('--blue-opacity', `${mix(start.blue.opacity, 1, alignRight ? ease((time - 380) / 2550) : ease((time - 140) / 2600))}`)
      node.style.setProperty('--pearl-x', `${mix(start.pearl.x, 50 + Math.cos(innerAngle) * pearlTravel, pearlPhase)}%`)
      node.style.setProperty('--pearl-y', `${mix(start.pearl.y, 50 + Math.sin(innerAngle) * pearlTravel, pearlPhase)}%`)
      node.style.setProperty('--pearl-scale', `${mix(start.pearl.scale, 1, alignRight ? pearlPhase : grow)}`)
      node.style.setProperty('--pearl-opacity', `${mix(start.pearl.opacity, 1, alignRight ? ease((time - 790) / 2350) : ease((time - 300) / 2650))}`)
      if (!alignRight || time < heroOpeningDuration || --scrollFrames > 0) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    if (alignRight) {
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', schedule)
    }
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [alignRight, blueTravel, canvasAvailable, motion, pearlRestAngle, pearlTravel, scroll, start, visible])

  if (!canvasAvailable) return <div className="absolute inset-0 grid place-items-center">
    <p role="status" className="max-w-[26ch] text-center text-sm leading-relaxed text-(color:--e-soft)">
      {shaderFailed ? 'The live circle shaders couldn’t start on this device.' : 'The live circle shaders require WebGPU, which is unavailable in this browser.'}
    </p>
  </div>

  return <div ref={root} aria-hidden="true" className="absolute inset-0">
    <div className="absolute size-full -translate-1/2"
      style={{ left: motion ? `var(--red-x, ${start.red.x}%)` : '50%', top: motion ? `var(--red-y, ${start.red.y}%)` : '50%',
        scale: motion ? `var(--red-scale, ${start.red.scale})` : 1, opacity: motion ? `var(--red-opacity, ${start.red.opacity})` : 1 }}>
      {alignRight ? <LiveCircleShader source={`${path}7f14db7fb6660fe2.svg`} shaders={stack} motion={motion} visible={visible} onFailure={setShaderFailed} />
        : <CircleSurface file="66fab1a849d90329.svg" size={516.522} live={live} showLens={showLens} />}
    </div>
    <div className="absolute aspect-square -translate-1/2"
      style={{ width: `${blueRatio * 100}%`, left: motion ? `var(--blue-x, ${start.blue.x}%)` : `${50 + blueTravel}%`, top: motion ? `var(--blue-y, ${start.blue.y}%)` : '50%' }}>
      <div className="absolute inset-0" style={{ scale: motion ? `var(--blue-scale, ${start.blue.scale})` : 1,
        opacity: motion ? `var(--blue-opacity, ${start.blue.opacity})` : 1 }}>
        {alignRight ? <LiveCircleShader source={`${path}a412bca0fb4eec43.svg`} shaders={stack} motion={motion} visible={visible} onFailure={setShaderFailed} />
          : <CircleSurface file="4db790cfe0ff5657.svg" size={301.305} live={live} showLens={showLens} />}
      </div>
      <img src={`${path}1e626d1d71174181.svg`} alt="" width="150.162" height="150.162" className="absolute aspect-square -translate-1/2"
        style={{ width: `${pearlRatio * 100}%`, left: motion ? `var(--pearl-x, ${start.pearl.x}%)` : `${50 + Math.cos(pearlRestAngle) * pearlTravel}%`,
          top: motion ? `var(--pearl-y, ${start.pearl.y}%)` : `${50 + Math.sin(pearlRestAngle) * pearlTravel}%`,
          scale: motion ? `var(--pearl-scale, ${start.pearl.scale})` : 1, opacity: motion ? `var(--pearl-opacity, ${start.pearl.opacity})` : 1 }} />
    </div>
  </div>
}
