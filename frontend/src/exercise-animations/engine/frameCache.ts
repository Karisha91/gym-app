import { buildScene } from './scene.ts'
import type { Look } from './scene.ts'
import { projector } from './shapes.ts'
import type { Projector } from './shapes.ts'
import { loopSeconds } from './timing.ts'
import type { Exercise } from './types.ts'

/** Drawings per move. A move lasts 0.8 to 1 s, so this is finer than a 60 Hz screen. */
export const STEPS = 72
/** What changes from moment to moment: path data, places of rigid drawings, light on the head. */
export type Frame = { d: string[]; transform: (string | undefined)[]; light: number }

export const frameOf = (exercise: Exercise, seconds: number, look: Look, view?: Projector): Frame => {
  const { shapes, lightAngle } = buildScene(exercise, seconds, view ?? projector(exercise.camera), look)
  return { d: shapes.map(({ d }) => d), transform: shapes.map(({ transform }) => transform), light: lightAngle }
}

type Reel = Map<string, Frame>
const reels = new Map<string, Reel>()
/** A finished loop takes a few megabytes, so only the most recent ones are kept. */
const MOST_REELS = 14

const reelName = (exercise: Exercise, { detail }: Look) => `${exercise.name}|${detail}`
export function reelOf(exercise: Exercise, look: Look): Reel {
  const name = reelName(exercise, look)
  const reel = reels.get(name) ?? new Map<string, Frame>()
  reels.delete(name)
  reels.set(name, reel)
  if (reels.size > MOST_REELS) reels.delete(reels.keys().next().value!)
  return reel
}

type Spot = { key: string; seconds: number }

/**
 * Lifting and lowering pass through the same poses, only in opposite directions.
 * So each pose is worked out once and reused: on the way back, in every later loop,
 * and by other copies of the same exercise on the page.
 */
export function spotAt({ timing }: Exercise, seconds: number): Spot {
  let left = seconds % loopSeconds(timing)
  let start = 0
  let from = 0
  for (const { to, seconds: long } of timing) {
    if (left < long) {
      const step = from === to ? 0 : Math.round((left / long) * STEPS)
      return { key: keyOf(from, to, step), seconds: start + (step / STEPS) * long }
    }
    left -= long
    start += long
    from = to
  }
  return { key: keyOf(0, 0, 0), seconds: 0 }
}

function keyOf(from: number, to: number, step: number) {
  if (step === 0) return `pose ${from}`
  if (step === STEPS) return `pose ${to}`
  return from > to ? `${to}>${from}:${STEPS - step}` : `${from}>${to}:${step}`
}

/** Every different drawing of a loop, once. */
export function allSpots(exercise: Exercise): Spot[] {
  const spots = new Map<string, Spot>()
  let start = 0
  for (const { seconds } of exercise.timing) {
    for (let step = 0; step < STEPS; step++) {
      const spot = spotAt(exercise, start + ((step + 0.001) / STEPS) * seconds)
      if (!spots.has(spot.key)) spots.set(spot.key, spot)
    }
    start += seconds
  }
  return [...spots.values()]
}

export function cachedFrame(exercise: Exercise, seconds: number, look: Look): Frame {
  const reel = reelOf(exercise, look)
  const spot = spotAt(exercise, seconds)
  let frame = reel.get(spot.key)
  if (!frame) {
    frame = frameOf(exercise, spot.seconds, look)
    reel.set(spot.key, frame)
  }
  return frame
}
