import { useEffect, useRef, useSyncExternalStore } from 'react'
import { ExerciseStage } from './ExerciseStage.tsx'
import type { StageHandle } from './ExerciseStage.tsx'
import { prepare } from './engine/prepare.ts'
import { FULL, SMALL } from './engine/scene.ts'
import { onTick } from './engine/ticker.ts'
import { timeOfPose } from './engine/timing.ts'
import type { Exercise } from './engine/types.ts'
import { findExercise } from './exercises.ts'

type ExerciseAnimationProps = {
  /** Exact exercise name from the catalog. */
  name: string
  size: number
}

export function ExerciseAnimation({ name, size }: ExerciseAnimationProps) {
  const exercise = findExercise(name)
  if (!exercise) return null
  return <LoopingExercise key={name} exercise={exercise} size={size} />
}

function LoopingExercise({ exercise, size }: { exercise: Exercise; size: number }) {
  const stage = useRef<StageHandle>(null)
  const box = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  // Small pictures leave out details that would only turn into noise.
  const look = size < 200 ? SMALL : FULL
  const stillTime = timeOfPose(exercise.timing, exercise.stillPose)

  useEffect(() => {
    if (still) {
      stage.current?.draw(stillTime)
      return
    }
    let time = 0
    let stop: (() => void) | undefined
    let visible = false
    const start = () => {
      if (!visible) return
      stop ??= onTick((elapsed) => {
        time += elapsed
        stage.current?.play(time)
      })
    }
    const play = () => {
      visible = true
      // Shows the first pose until the loop is ready, then never has to stop for drawing.
      const ready = prepare(exercise, look)
      if (ready) void ready.then(start)
      else start()
    }
    const pause = () => {
      visible = false
      stop?.()
      stop = undefined
    }
    if (typeof IntersectionObserver === 'undefined') {
      play()
      return pause
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries[entries.length - 1].isIntersecting) play()
      else pause()
    })
    if (box.current) observer.observe(box.current)
    return () => {
      observer.disconnect()
      pause()
    }
  }, [exercise, still, stillTime, look])

  return (
    <div ref={box} style={{ width: size, height: size }}>
      <ExerciseStage
        ref={stage}
        exercise={exercise}
        size={size}
        look={look}
        initialTime={still ? stillTime : 0}
      />
    </div>
  )
}

const QUERY = '(prefers-reduced-motion: reduce)'
function useReducedMotion() {
  return useSyncExternalStore(
    (changed) => {
      const media = window.matchMedia?.(QUERY)
      media?.addEventListener('change', changed)
      return () => media?.removeEventListener('change', changed)
    },
    () => window.matchMedia?.(QUERY).matches ?? false,
  )
}
