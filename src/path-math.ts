export const turn = Math.PI * 2
export const clamp = (value: number) => Math.max(0, Math.min(1, value))
export const ease = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t) }
/** A hand-made wander: three sine waves that never line up. Returns -1 to 1. */
export const wander = (s: number) => Math.sin(turn * (1.15 * s + .08)) * .54 + Math.sin(turn * (2.7 * s + .31)) * .3 + Math.sin(turn * (5.9 * s + .7)) * .16
