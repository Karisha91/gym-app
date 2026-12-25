import { findExercise } from '../exercises.ts'
import { allSpots, frameOf } from './frameCache.ts'
import type { Frame } from './frameCache.ts'
import type { Delivery, Order } from './prepare.ts'
import { projector } from './shapes.ts'

self.onmessage = ({ data: { id, name, look } }: MessageEvent<Order>) => {
  const exercise = findExercise(name)
  const view = exercise && projector(exercise.camera)
  const frames = exercise
    ? allSpots(exercise).map(({ key, seconds }): [string, Frame] => [key, frameOf(exercise, seconds, look, view)])
    : []
  self.postMessage({ id, frames } satisfies Delivery)
}
