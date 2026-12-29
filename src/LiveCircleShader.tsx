/// <reference types="@webgpu/types" />
import { useEffect, useRef, type PointerEvent } from 'react'
import { useWebGPUDevice, type Shader } from '@figma/expressive-components'
import { mountShaderRuntime } from '@figma/expressive-components/runtime'

const neutral = { x: 50, y: 50 }
// The anamorphic split and the shimmer sample beyond the artwork's measured edge.
const bleed = 0.13
const overscan = 1 + bleed * 2
const rasterScale = 0.62
const rasterWidth = overscan * rasterScale

export function hasCircleWebGPU() {
  return typeof window !== 'undefined' && window.isSecureContext && Boolean(navigator.gpu)
}

export default function LiveCircleShader({ source, shaders, visible, motion, onFailure }: {
  source: string; shaders: Shader[]; visible: boolean; motion: boolean; onFailure: (failed: true) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pointer = useRef(neutral)
  const hovering = useRef(false)
  const playback = useRef<(active: boolean) => void>(() => {})
  const idleTimer = useRef<number | undefined>(undefined)
  const { device, error } = useWebGPUDevice()

  useEffect(() => {
    if (error) onFailure(true)
  }, [error, onFailure])

  useEffect(() => {
    const target = canvas.current
    if (!visible || !target || !device) return
    let disposed = false
    let runtime: ReturnType<typeof mountShaderRuntime> | undefined
    let input: GPUTexture | undefined
    let centre = { ...neutral }
    let active: boolean | undefined
    let lastTime = 0
    const resources = new Set<GPUBuffer | GPUTexture>()
    const image = new Image()
    const fail = () => { if (!disposed) onFailure(true) }
    image.src = source

    void image.decode().then(() => {
      if (disposed) return
      // Rasterize only the original Figma input. Figma's runtime executes both GPU effects.
      const staging = document.createElement('canvas')
      const padX = Math.ceil(image.naturalWidth * bleed)
      const padY = Math.ceil(image.naturalHeight * bleed)
      staging.width = image.naturalWidth + padX * 2
      staging.height = image.naturalHeight + padY * 2
      const context = staging.getContext('2d')
      if (!context) throw new Error('Could not rasterize the shader input')
      context.drawImage(image, padX, padY)
      input = device.createTexture({
        size: [staging.width, staging.height],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
      })
      device.queue.copyExternalImageToTexture({ source: staging }, { texture: input, premultipliedAlpha: true }, [staging.width, staging.height])

      runtime = mountShaderRuntime({ canvas: target, device, hasChildren: false, setError: fail })
      if (!runtime.ready) { fail(); return }
      const setPlayback = (requested: boolean) => {
        if (disposed || !runtime) return
        const next = motion && requested
        if (active === next) return
        active = next
        const timeOffset = lastTime
        resources.forEach(resource => resource.destroy())
        resources.clear()
        runtime.setShaders(shaders.map((effect, index): Shader => ({
        ...effect,
        // The export has no mouse uniform. Feed pointer position to its existing lens center.
        manifest: effect.manifest && { ...effect.manifest, isAnimated: next && (index === 0 || effect.manifest.isAnimated) },
        setup(gpu, frame) {
          effect.setup(gpu, frame)
          for (const key of ['quad', 'uniformBuf', 'placeholder']) {
            const resource = frame.state[key] as GPUBuffer | GPUTexture | undefined
            if (resource) resources.add(resource)
          }
        },
        render(gpu, frame) {
          lastTime = timeOffset + frame.time
          const state = { ...frame, time: lastTime }
          if (index !== 0 || !input) {
            effect.render(gpu, state)
            return
          }
          if (next && effect.params.centre) {
            const gain = 1 - Math.exp(-Math.min(frame.deltaTime, 50) / 115)
            centre = {
              x: centre.x + (pointer.current.x - centre.x) * gain,
              y: centre.y + (pointer.current.y - centre.y) * gain,
            }
          }
          effect.render(gpu, {
            ...state,
            input,
            params: effect.params.centre ? {
              ...frame.params,
              centre,
              // The exported anamorphic mode ignores the center at zero distortion.
              // Give the lens a slight bend only while the pointer pulls it off center.
              distortionStrength: Number(frame.params.distortionStrength) + Math.min(0.025, Math.hypot(centre.x - 50, centre.y - 50) * 0.0013),
            } : frame.params,
          })
        },
        })))
      }
      playback.current = setPlayback
      setPlayback(hovering.current)
      runtime.observe()
    }).catch(fail)

    return () => {
      disposed = true
      runtime?.cancel()
      input?.destroy()
      resources.forEach(resource => resource.destroy())
      window.clearTimeout(idleTimer.current)
      pointer.current = neutral
      hovering.current = false
      playback.current = () => {}
    }
  }, [device, motion, onFailure, shaders, source, visible])

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!motion || event.pointerType === 'touch') return
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    if (!width || !height) return
    const x = (event.clientX - left) / width - 0.5
    const y = (event.clientY - top) / height - 0.5
    if (!hovering.current) {
      hovering.current = true
      window.clearTimeout(idleTimer.current)
      playback.current(true)
    }
    pointer.current = Math.hypot(x, y) <= 0.5
      ? { x: neutral.x + x * 60 / overscan, y: neutral.y + y * 60 / overscan }
      : neutral
  }
  const reset = () => {
    pointer.current = neutral
    hovering.current = false
    window.clearTimeout(idleTimer.current)
    idleTimer.current = window.setTimeout(() => playback.current(false), 550)
  }

  return <>
    <div className="pointer-events-none absolute inset-0 [clip-path:circle(50%)]">
      <canvas ref={canvas} aria-hidden="true" className="absolute top-1/2 left-1/2 block -translate-1/2 [contain:size]"
        style={{ width: `${rasterWidth * 100}%`, height: `${rasterWidth * 100}%`, scale: 1 / rasterScale }} />
    </div>
    <div aria-hidden="true" className="pointer-events-auto absolute inset-0 [clip-path:circle(50%)]"
      onPointerEnter={move} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset} />
  </>
}
