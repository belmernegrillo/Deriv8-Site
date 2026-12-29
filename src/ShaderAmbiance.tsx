import { useEffect, useRef, useState } from 'react'
import LiveCircleShader, { hasCircleWebGPU } from './LiveCircleShader'
import { softCircleEffects } from './circle-effects'

const assetPathPrefix = `${import.meta.env.BASE_URL}assets`
const compositions = {
  solutions: { file: 'a412bca0fb4eec43.svg', size: 680, position: '-bottom-[210px] -left-24 w-[365px] opacity-55 lg:-bottom-[310px] lg:-left-32 lg:w-[630px]' },
  demo: { file: '7f14db7fb6660fe2.svg', size: 700, position: '-right-28 -bottom-60 w-[420px] opacity-45 lg:-right-24 lg:-bottom-80 lg:w-[620px]' },
} as const

export function supportsAmbianceShaders() {
  if (typeof window === 'undefined' || !window.isSecureContext || !('gpu' in navigator)) return false
  const canvas = HTMLCanvasElement.prototype
  return 'layoutSubtree' in canvas || 'updateElementGeometry' in canvas
}

export function PlayEBrand({ updated = false }: { updated?: boolean }) {
  const [failed, setFailed] = useState(false)
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
    {updated && !failed ? <img src={`${import.meta.env.BASE_URL}deriv8/play-e-logo.svg`} alt="Play-E" width="1567" height="533"
      onError={() => setFailed(true)} className="block h-10 w-auto max-w-full object-contain sm:h-12" />
      : <span className="inline-flex items-center gap-2.5 font-['Oxygen:Bold',sans-serif] text-2xl leading-none font-bold text-white sm:text-[28px]">
      <span aria-hidden="true" className="size-8 sm:size-9"><img alt="" className="block size-full" src={`${assetPathPrefix}/7d7e3c045c186cae.svg`} /></span>
      Play-E
    </span>}
    <span className="border-l border-(--e-lineStrong) pl-4 font-mono text-sm tracking-wider text-(color:--e-soft) uppercase">By Deriv8.ai</span>
  </div>
}

export function ShaderAmbiance({ scene }: { scene: keyof typeof compositions }) {
  const circle = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined')
  const [failed, setFailed] = useState(false)
  const { file, size, position } = compositions[scene]
  const source = `${assetPathPrefix}/${file}`
  const supported = !failed && hasCircleWebGPU()

  useEffect(() => {
    const element = circle.current
    if (!supported || !element || typeof IntersectionObserver === 'undefined') return
    let intersects = false
    const sync = () => setInView(intersects && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      intersects = entry.isIntersecting
      sync()
    })
    observer.observe(element)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [supported])

  return <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
    <div ref={circle} className={`absolute aspect-square ${position}`}>
      {supported ? <LiveCircleShader source={source} shaders={softCircleEffects} visible={inView} motion={false} onFailure={setFailed} />
        : <img alt="" width={size} height={size} loading="lazy" decoding="async" src={source} className="block size-full object-contain" />}
    </div>
  </div>
}
