import { useMutation } from '@tanstack/react-query'
import { generateWorkout } from '../api/client'
import { ExerciseCard } from '../components/ExerciseCard'
import { SkippedSlotCard } from '../components/SkippedSlotCard'
import { useRestTimer } from '../hooks/useRestTimer'

const REST_SECONDS = 90

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

export function WorkoutPage() {
  const generate = useMutation({ mutationFn: generateWorkout })
  const restTimer = useRestTimer()

  const workout = generate.data
  const slots = workout?.slots ?? []
  const filledCount = slots.filter((slot) => slot.exercise).length
  const exerciseLabel = filledCount === 1 ? 'exercise' : 'exercises'

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-48 pt-10">
      <header className="mb-8">
        <p className="text-sm font-medium uppercase tracking-widest text-accent">Today</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Full-body workout</h1>
        <p className="mt-2 text-muted">
          {workout ? `${filledCount} ${exerciseLabel}` : 'Built from your profile'}
        </p>
      </header>

      {!workout && !generate.isPending && (
        <div className="rounded-3xl border border-dashed border-border p-8 text-center text-muted">
          No workout yet. Tap the button below to generate one.
        </div>
      )}

      {workout && (
        <div className="flex flex-col gap-4">
          {workout.slots.map((slot, index) => {
            if (!slot.exercise) {
              return (
                <SkippedSlotCard
                  key={slot.id}
                  position={index + 1}
                  pattern={slot.pattern}
                />
              )
            }

            return (
              <ExerciseCard
                key={slot.id}
                workoutId={workout.id}
                slotId={slot.id}
                position={index + 1}
                name={slot.exercise.name}
                muscleGroup={slot.exercise.muscleGroup}
                equipment={slot.exercise.equipment}
                sets={slot.sets}
                minReps={slot.minReps}
                maxReps={slot.maxReps}
                targetWeightKg={slot.targetWeightKg}
                why={slot.why}
                onSetCompleted={() => restTimer.start(REST_SECONDS)}
              />
            )
          })}
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-bg/80 px-4 pb-6 pt-4 backdrop-blur">
        {restTimer.secondsLeft > 0 && (
          <div className="mx-auto mb-3 flex max-w-md items-center justify-between rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted">Rest</p>
              <p aria-live="off" className="text-3xl font-bold tabular-nums text-accent">
                {formatTime(restTimer.secondsLeft)}
              </p>
            </div>
            <button
              type="button"
              onClick={restTimer.stop}
              className="flex h-11 items-center rounded-2xl border border-border bg-surface px-5 font-semibold transition active:scale-95"
            >
              Skip
            </button>
          </div>
        )}

        {generate.error && (
          <p className="mx-auto mb-3 max-w-md text-center text-sm text-danger">
            {generate.error.message}
          </p>
        )}
        <button
          type="button"
          onClick={() => generate.mutate()}
          disabled={generate.isPending}
          className="mx-auto block w-full max-w-md rounded-2xl bg-accent py-4 text-lg font-semibold text-accent-ink shadow-lg shadow-accent/20 transition active:scale-[0.98] disabled:opacity-60"
        >
          {generate.isPending ? 'Generating…' : 'Generate workout'}
        </button>
      </div>
    </main>
  )
}