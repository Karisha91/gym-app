import { expect, it } from 'vitest'
import { EXERCISES } from '../exercises.ts'
import { cachedFrame, frameOf } from './frameCache.ts'
import { FULL } from './scene.ts'

/** All coordinates of a path, so two drawings can be compared number by number. */
const numbers = (paths: string[]) => paths.join(' ').match(/-?\d+(\.\d+)?/g)!.map(Number)

it.each(EXERCISES.map((exercise) => [exercise.name, exercise] as const))(
  '%s: the cached drawing matches the exact one in both directions',
  (_, exercise) => {
    // 25% and 75% of each move, plus both pauses. All fall exactly on a cached step.
    let start = 0
    for (const { seconds } of exercise.timing) {
      for (const part of [0.25, 0.75]) {
        const time = start + seconds * part
        const cached = numbers(cachedFrame(exercise, time, FULL).d)
        const exact = numbers(frameOf(exercise, time, FULL).d)
        expect(cached).toHaveLength(exact.length)
        const worst = Math.max(...cached.map((value, i) => Math.abs(value - exact[i])))
        expect(worst).toBeLessThanOrEqual(1)
      }
      start += seconds
    }
  },
)
