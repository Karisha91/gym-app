import type { Pose, Slab, Waypoint } from '../engine/types.ts'
import { rad } from '../engine/vec.ts'

type Flat = readonly [number, number]

/** Hands on a circle around `center`, from `start` to the point `turn` degrees further. */
export function arc(center: Flat, start: Flat, turn: number) {
  const at = (k: number): Pose => {
    const [s, c] = [Math.sin(rad(turn * k)), Math.cos(rad(turn * k))]
    const [x, y] = [start[0] - center[0], start[1] - center[1]]
    return { handX: center[0] + x * c - y * s, handY: center[1] + x * s + y * c }
  }
  const via: Waypoint[] = [0.25, 0.5, 0.75].map((k) => ({ at: k, pose: at(k) }))
  return { start: at(0), end: at(1), via }
}

/** Cushion behind the back of someone who sits or lies with the pelvis at `hip`. */
export function backrest(hip: Flat, lean: number, from: number, to: number, halfWidth = 15, off = -14): Slab {
  const [s, c] = [Math.sin(rad(lean)), Math.cos(rad(lean))]
  const at = (up: number): Flat => [hip[0] + up * s + off * c, hip[1] + up * c - off * s]
  return { from: at(from), to: at(to), r: 3.4, halfWidth }
}

/** Upright cable tower with its foot. */
export const tower = (x: number, top = 196): Slab[] => [
  { from: [x, 3], to: [x, top], r: 3.4, halfWidth: 5 },
  { from: [x - 12, 2], to: [x + 12, 2], r: 2.4, halfWidth: 14 },
]
