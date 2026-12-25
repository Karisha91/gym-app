import type { Exercise, Phase, Pose, PoseValues, Waypoint } from './types.ts'

/** Quintic ease: speed AND acceleration are zero at both ends, so turnarounds are soft. */
export const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

export const loopSeconds = (timing: readonly Phase[]) =>
  timing.reduce((total, phase) => total + phase.seconds, 0)

export function poseAt({ poses, timing, via }: Pick<Exercise, 'poses' | 'timing' | 'via'>, seconds: number): Pose {
  const total = loopSeconds(timing)
  let left = ((seconds % total) + total) % total
  let from = 0
  for (const phase of timing) {
    if (left < phase.seconds) {
      const progress = ease(left / phase.seconds)
      const { to } = phase
      if (via && from + to === 1) {
        // Same curve in both directions.
        return curve(poses[0], via, poses[1], to === 1 ? progress : 1 - progress)
      }
      return blend(poses[from], poses[to], progress)
    }
    left -= phase.seconds
    from = phase.to
  }
  return poses[0]
}

/** Time at which a key pose is first reached. */
export function timeOfPose(timing: readonly Phase[], pose: number) {
  let time = 0
  if (pose === 0) return 0
  for (const phase of timing) {
    time += phase.seconds
    if (phase.to === pose) return time
  }
  return 0
}

const keysOf = (...poses: Pose[]) =>
  [...new Set(poses.flatMap((pose) => Object.keys(pose)))] as (keyof PoseValues)[]

function blend(a: Pose, b: Pose, k: number): Pose {
  if (a === b) return a
  const result: Pose = {}
  for (const key of keysOf(a, b)) {
    const start = a[key] ?? 0
    result[key] = start + ((b[key] ?? 0) - start) * k
  }
  return result
}

/** Smooth curve (cubic Hermite) through the waypoints, so there is no kink at any of them. */
function curve(a: Pose, via: readonly Waypoint[], b: Pose, k: number): Pose {
  const result: Pose = {}
  for (const key of keysOf(a, b)) {
    const knots = [
      { at: 0, value: a[key] ?? 0 },
      ...via.flatMap(({ at, pose }) => (pose[key] === undefined ? [] : [{ at, value: pose[key] }])),
      { at: 1, value: b[key] ?? 0 },
    ]
    if (knots.every(({ value }) => value === knots[0].value)) {
      result[key] = knots[0].value
      continue
    }
    const slope = (i: number) => {
      const [before, after] = [knots[Math.max(0, i - 1)], knots[Math.min(knots.length - 1, i + 1)]]
      return (after.value - before.value) / (after.at - before.at)
    }
    let i = 0
    while (i < knots.length - 2 && k > knots[i + 1].at) i++
    const [p, q] = [knots[i], knots[i + 1]]
    const width = q.at - p.at
    const t = (k - p.at) / width
    const [t2, t3] = [t * t, t * t * t]
    result[key] =
      p.value * (2 * t3 - 3 * t2 + 1) +
      slope(i) * width * (t3 - 2 * t2 + t) +
      q.value * (3 * t2 - 2 * t3) +
      slope(i + 1) * width * (t3 - t2)
  }
  return result
}

export const REP = { lift: 0.8, lower: 1, pause: 0.1 }
/** Starts at the top: lower, pause, lift, pause. */
export const LOWER_FIRST: readonly Phase[] = [
  { to: 1, seconds: REP.lower },
  { to: 1, seconds: REP.pause },
  { to: 0, seconds: REP.lift },
  { to: 0, seconds: REP.pause },
]
/** Starts at rest: lift (or pull), pause, lower, pause. */
export const LIFT_FIRST: readonly Phase[] = [
  { to: 1, seconds: REP.lift },
  { to: 1, seconds: REP.pause },
  { to: 0, seconds: REP.lower },
  { to: 0, seconds: REP.pause },
]
