import type { Exercise } from './types.ts'
import { allSpots, reelOf } from './frameCache.ts'
import type { Frame } from './frameCache.ts'
import type { Look } from './scene.ts'

export type Order = { id: number; name: string; look: Look }
export type Delivery = { id: number; frames: [string, Frame][] }

let worker: Worker | undefined
let nextId = 0
const waiting = new Map<number, (frames: [string, Frame][]) => void>()
const running = new Map<string, Promise<void>>()

function startWorker(): Worker | undefined {
  if (worker) return worker
  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  } catch {
    return undefined
  }
  worker.onmessage = ({ data }: MessageEvent<Delivery>) => {
    waiting.get(data.id)?.(data.frames)
    waiting.delete(data.id)
  }
  worker.onerror = () => {
    for (const release of waiting.values()) release([])
    waiting.clear()
  }
  return worker
}

/**
 * Draws a whole loop in a background thread, so the page itself stays free.
 * Afterwards playing it only means handing finished text to the browser.
 */
export function prepare(exercise: Exercise, look: Look): Promise<void> | undefined {
  const reel = reelOf(exercise, look)
  if (typeof Worker === 'undefined' || reel.size >= allSpots(exercise).length) return undefined
  const name = `${exercise.name}|${look.detail}`
  const busy = running.get(name)
  if (busy) return busy

  const helper = startWorker()
  // Without the background thread each drawing is simply made when it is needed.
  if (!helper) return undefined
  const done = new Promise<void>((resolve) => {
    const id = nextId++
    waiting.set(id, (frames) => {
      for (const [key, frame] of frames) reel.set(key, frame)
      running.delete(name)
      resolve()
    })
    helper.postMessage({ id, name: exercise.name, look } satisfies Order)
  })
  running.set(name, done)
  return done
}
