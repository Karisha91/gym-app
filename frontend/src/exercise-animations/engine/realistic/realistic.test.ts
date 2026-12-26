import { describe, expect, it } from 'vitest'
import { EXERCISES } from '../../exercises.ts'
import { STEPS, allSpots, cachedFrame, frameOf } from '../frameCache.ts'
import { FULL, SMALL } from '../scene.ts'
import type { Look } from '../scene.ts'
import type { Shape } from './body.ts'
import { buildScene } from '../scene.ts'
import { VIEW, projector } from '../shapes.ts'
import { loopSeconds } from '../timing.ts'

const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
/** Left, right, top and bottom of a drawing. */
function edges({ d, transform }: Shape) {
  const [mx = 0, my = 0] = numbers(/translate\(([^)]*)\)/.exec(transform ?? '')?.[1] ?? '')
  const all = numbers(d)
  const [xs, ys] = [all.filter((_, i) => i % 2 === 0), all.filter((_, i) => i % 2 === 1)]
  if (transform?.includes('scale')) return [mx, my]
  return [Math.min(...xs) + mx, Math.max(...xs) + mx, Math.min(...ys) + my, Math.max(...ys) + my]
}
const looks: Look[] = [FULL, SMALL]

describe.each(EXERCISES.map((exercise) => [exercise.name, exercise] as const))(
  '%s, realistic figure',
  (_, exercise) => {
    const total = loopSeconds(exercise.timing)
    const view = projector(exercise.camera)

    it.each(looks)('no shape pops, flickers or disappears ($detail)', (look) => {
      const count = 180
      const scenes = Array.from({ length: count }, (__, i) => buildScene(exercise, (i / count) * total, view, look))
      scenes.forEach(({ shapes }, i) => {
        const before = scenes[(i + count - 1) % count].shapes
        expect(shapes.map(({ key }) => key)).toEqual(before.map(({ key }) => key))
        shapes.forEach((shape, k) => {
          expect(shape.d, shape.key).not.toMatch(/NaN|Infinity/)
          // Colours never change: light only moves the borders between them.
          expect(shape.fill).toBe(before[k].fill)
          // What the eye would notice: the shape's place and size, 11 ms apart.
          const [now, then] = [edges(shape), edges(before[k])]
          const worst = Math.max(...now.map((edge, n) => Math.abs(edge - then[n])))
          if (worst > VIEW * 0.022) expect.fail(`${shape.key} jumps ${worst.toFixed(0)} at ${i / count}`)
        })
      })
    })

    it('uses different names for all shapes', () => {
      const keys = buildScene(exercise, 0, view, looks[0]).shapes.map(({ key }) => key)
      expect(new Set(keys).size).toBe(keys.length)
    })

    it('plays prepared drawings that match the exact ones', () => {
      // One set of drawings for every move away from the first pose.
      expect(allSpots(exercise)).toHaveLength((exercise.poses.length - 1) * STEPS + 1)
      let start = 0
      for (const { seconds } of exercise.timing) {
        const time = start + seconds / 4
        const [cached, exact] = [cachedFrame(exercise, time, looks[0]), frameOf(exercise, time, looks[0])]
        cached.d.forEach((d, i) => {
          const [a, b] = [numbers(d), numbers(exact.d[i])]
          a.forEach((value, n) => expect(Math.abs(value - b[n])).toBeLessThanOrEqual(2))
        })
        start += seconds
      }
    })
  },
)

describe('hands and pads, realistic figure', () => {
  const drawn = (name: string, share: number) => {
    const exercise = EXERCISES.find((one) => one.name === name)!
    const seconds = share * loopSeconds(exercise.timing)
    return buildScene(exercise, seconds, projector(exercise.camera), looks[0]).shapes
  }
  const moments = Array.from({ length: 48 }, (_, i) => i / 48)

  it.each([
    ['Lat Pulldown', /^bar/],
    ['Pec Deck', /^handle/],
  ])('%s: all fingers stay in front of what they hold, and in sight', (name, held) => {
    for (const share of moments) {
      const shapes = drawn(name, share)
      const lastHeld = shapes.findLastIndex(({ key }) => held.test(key))
      for (const side of ['L', 'R']) {
        for (const finger of [0, 1, 2, 3]) {
          const at = shapes.findIndex(({ key }) => key === `finger${finger}${side}`)
          expect(at, `finger${finger}${side} at ${share}`).toBeGreaterThan(lastHeld)
          const [left, right, top, bottom] = edges(shapes[at])
          expect((right - left) * (bottom - top)).toBeGreaterThan((VIEW * 0.008) ** 2)
        }
      }
    }
  })

  it('Pec Deck: the forearms lie against the pads the whole time', () => {
    for (const share of moments) {
      const shapes = drawn('Pec Deck', share)
      for (const side of ['L', 'R']) {
        const pad = shapes.filter(({ key }) => key.startsWith(`pad${side}`) || key.startsWith(`padBehind${side}`))
        const arm = shapes.find(({ key }) => key === `forearmFront${side}`)
        expect(arm, 'forearm').toBeDefined()
        const [left, right, top, bottom] = edges(arm!)
        const touches = pad.some((shape) => {
          const [l, r, t, b] = edges(shape)
          return l < right && r > left && t < bottom && b > top
        })
        expect(touches, `pad${side} at ${share}`).toBe(true)
      }
    }
  })
})
