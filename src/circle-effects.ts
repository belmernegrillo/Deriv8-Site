import type { Shader } from '@figma/expressive-components'
import * as lens from './lib/custom-effects/CodeComponentId_505065ffcd2ca330e2c78951d58d5c7d9d78a08d_607'
import * as shimmer from './lib/custom-effects/CodeComponentId_05d3f12a0de6e6a5c634e8eb1631e4aaade457ef_326f76d67d131ecc70ee257f512f0ff8c146e445'

const lensShader: Shader = {
  setup: lens.setup, render: lens.render, manifest: lens.manifest,
  params: { chromaticMode: 2, distortionStrength: 0, aberrationStrength: 0.3499999940395355, centre: { x: 50, y: 50 }, quality: 0 },
}
const shimmerShader: Shader = {
  setup: shimmer.setup, render: shimmer.render, manifest: shimmer.manifest,
  params: { blurOn: true, shiftRange: 0.019999999552965164, opacityVar: 8, blurAmount: 20, speed: 0.029999999329447746 },
}
const softShimmer: Shader = { ...shimmerShader, params: { ...shimmerShader.params, shiftRange: 0.012, blurAmount: 11 } }

export const referenceEffects = [lensShader, shimmerShader]
export const referenceShimmerOnly = [shimmerShader]
export const softCircleEffects: Shader[] = [
  { ...lensShader, params: { ...lensShader.params, aberrationStrength: 0.20, quality: 1 } },
  softShimmer,
]
export const softShimmerOnly = [softShimmer]
