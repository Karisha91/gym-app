import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { logSets } from '../api/client'
import type { LoggedSet } from '../api/types'
import { ExerciseAnimation } from '../exercise-animations/ExerciseAnimation'
import { SetRow } from './SetRow'

const ANIMATION_SIZE = 96

type ExerciseCardProps = {
  workoutId: number
  slotId: number
  position: number
  name: string
  muscleGroup: string
  equipment: string
  sets: number
  minReps: number
  maxReps: number
  targetWeightKg: number | null
  why: string | null
  loggedSets: LoggedSet[]
  onSetCompleted: () => void
}

type SetDraft = {
  weightKg: number
  reps: number
  done: boolean
}

function formatLabel(value: string) {
  return value.charAt(0) + value.slice(1).toLowerCase()
}

function formatReps(min: number, max: number) {
  return min === max ? `${min}` : `${min}–${max}`
}

export function ExerciseCard({
  workoutId,
  slotId,
  position,
  name,
  muscleGroup,
  equipment,
  sets,
  minReps,
  maxReps,
  targetWeightKg,
  why,
  loggedSets,
  onSetCompleted,
}: ExerciseCardProps) {
  const showWeight = equipment !== 'BODYWEIGHT'

  const [setDrafts, setSetDrafts] = useState<SetDraft[]>(() => {
    const lastLogged = loggedSets[loggedSets.length - 1]
    const startWeight = lastLogged?.weightKg ?? targetWeightKg ?? 0

    return Array.from({ length: sets }, (_, index) => {
      const logged = loggedSets[index]
      return logged
        ? { weightKg: logged.weightKg, reps: logged.reps, done: true }
        : { weightKg: startWeight, reps: maxReps, done: false }
    })
  })

  const save = useMutation({
    mutationFn: (doneSets: LoggedSet[]) => logSets(workoutId, slotId, doneSets),
  })

  function updateSet(index: number, changes: Partial<SetDraft>) {
    setSetDrafts((current) =>
      current.map((set, i) => (i === index ? { ...set, ...changes } : set)),
    )
  }

  function changeWeight(index: number, next: number) {
    setSetDrafts((current) =>
      current.map((set, i) =>
        i === index || (i > index && !set.done) ? { ...set, weightKg: next } : set,
      ),
    )
  }

  function toggleDone(index: number) {
    const completing = !setDrafts[index].done

    const next = setDrafts.map((set, i) =>
      i === index ? { ...set, done: !set.done } : set,
    )
    setSetDrafts(next)

    const doneSets = next
      .filter((set) => set.done)
      .map(({ weightKg, reps }) => ({ weightKg, reps }))

    if (doneSets.length > 0) {
      save.mutate(doneSets)
    }

    if (completing) {
      onSetCompleted()
    }
  }

  return (
    <article className="rounded-3xl border border-border bg-surface p-5 shadow-lg shadow-black/30">
      <header className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-bold text-accent">
              {position}
            </span>
            <h2 className="text-lg font-semibold leading-tight">{name}</h2>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full border border-border px-3 py-1 text-xs text-muted">
              {formatLabel(muscleGroup)}
            </span>
            <span className="rounded-full border border-border px-3 py-1 text-xs text-muted">
              {formatLabel(equipment)}
            </span>
          </div>
        </div>

        {/* Stays empty, and takes no space, for an exercise without an animation. */}
        <div className="shrink-0 empty:hidden">
          <ExerciseAnimation name={name} size={ANIMATION_SIZE} />
        </div>
      </header>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-bg p-4">
          <p className="text-xs uppercase tracking-wider text-muted">Target</p>
          {!showWeight || targetWeightKg === null ? (
            <p className="mt-2 text-base font-medium text-muted">
              {showWeight ? 'Pick your weight' : 'Bodyweight'}
            </p>
          ) : (
            <p className="mt-1 flex items-baseline gap-1">
              <span className="text-4xl font-bold tabular-nums text-accent">
                {targetWeightKg}
              </span>
              <span className="text-muted">kg</span>
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-bg p-4">
          <p className="text-xs uppercase tracking-wider text-muted">Sets × reps</p>
          <p className="mt-1 flex items-baseline gap-1">
            <span className="text-4xl font-bold tabular-nums">{sets}</span>
            <span className="text-xl text-muted tabular-nums">
              × {formatReps(minReps, maxReps)}
            </span>
          </p>
        </div>
      </div>

      {why && (
        <p className="mt-5 border-l-2 border-accent/60 pl-3 text-sm leading-relaxed text-text/80">
          {why}
        </p>
      )}

      <div className="mt-5 flex flex-col gap-2">
        {setDrafts.map((set, index) => (
          <SetRow
            key={index}
            setNumber={index + 1}
            weightKg={set.weightKg}
            reps={set.reps}
            done={set.done}
            showWeight={showWeight}
            onWeightChange={(next) => changeWeight(index, next)}
            onRepsChange={(next) => updateSet(index, { reps: next })}
            onToggleDone={() => toggleDone(index)}
          />
        ))}
      </div>

      <div aria-live="polite" className="mt-3 min-h-5 text-center text-xs">
        {save.isPending && <p className="text-muted">Saving…</p>}
        {save.error && <p className="text-danger">{save.error.message}</p>}
      </div>
    </article>
  )
}