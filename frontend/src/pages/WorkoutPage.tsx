import { useMutation } from '@tanstack/react-query'
import { generateWorkout } from '../api/client'
import { ExerciseCard } from '../components/ExerciseCard'
import { SkippedSlotCard } from '../components/SkippedSlotCard'

export function WorkoutPage() {
  const generate = useMutation({ mutationFn: generateWorkout })

  const workout = generate.data
  const slots = workout?.slots ?? []
  const filledCount = slots.filter((slot) => slot.exercise).length
  const exerciseLabel = filledCount === 1 ? 'exercise' : 'exercises'

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-32 pt-10">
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
              />
            )
          })}
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-bg/80 px-4 pb-6 pt-4 backdrop-blur">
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