import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { generateWorkout, getLatestWorkout } from '../api/client'
import { LATEST_WORKOUT_KEY } from '../api/queryKeys'
import type { Workout } from '../api/types'
import { ExerciseCard } from '../components/ExerciseCard'
import { SignOutButton } from '../components/SignOutButton'
import { SkippedSlotCard } from '../components/SkippedSlotCard'
import { useRestTimer } from '../hooks/useRestTimer'

const REST_SECONDS = 90

type WorkoutPageProps = {
  onEditProfile: () => void
}

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

function formatWorkoutDate(createdAt: string) {
  return new Date(createdAt).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function isToday(date: Date) {
  return date.toDateString() === new Date().toDateString()
}

// "18:40" or "tomorrow at 01:15". The wait is at most 6 hours, so never later than tomorrow.
function formatNextWorkoutTime(nextWorkoutAt: string) {
  // Round up to a full minute, so the button really works at the time we show.
  const minute = 60_000
  const next = new Date(Math.ceil(new Date(nextWorkoutAt).getTime() / minute) * minute)
  const time = next.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return isToday(next) ? time : `tomorrow at ${time}`
}

export function WorkoutPage({ onEditProfile }: WorkoutPageProps) {
  const queryClient = useQueryClient()
  const restTimer = useRestTimer()

  const latest = useQuery({ queryKey: LATEST_WORKOUT_KEY, queryFn: getLatestWorkout })

  // True when the last tap on "Generate workout" gave back the workout we already had.
  const [gotSameWorkout, setGotSameWorkout] = useState(false)

  const generate = useMutation({
    mutationFn: generateWorkout,
    onMutate: () => setGotSameWorkout(false),
    onSuccess: (newWorkout) => {
      const current = queryClient.getQueryData<Workout | null>(LATEST_WORKOUT_KEY)
      queryClient.setQueryData(LATEST_WORKOUT_KEY, newWorkout)

      if (current?.id === newWorkout.id) setGotSameWorkout(true)
      else window.scrollTo(0, 0)
    },
  })

  const workout = latest.data ?? null
  const slots = workout?.slots ?? []
  const filledCount = slots.filter((slot) => slot.exercise).length
  const exerciseLabel = filledCount === 1 ? 'exercise' : 'exercises'

  let dayLabel = 'Your plan'
  if (workout) {
    dayLabel = isToday(new Date(workout.createdAt)) ? 'Today' : formatWorkoutDate(workout.createdAt)
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-64 pt-10">
      <header className="mb-8">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-medium uppercase tracking-widest text-accent">{dayLabel}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onEditProfile}
              className="flex h-11 shrink-0 items-center rounded-2xl border border-border bg-surface px-4 text-sm font-semibold transition active:scale-95"
            >
              Profile
            </button>
            <SignOutButton />
          </div>
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Full-body workout</h1>
        <p className="mt-2 text-muted">
          {workout ? `${filledCount} ${exerciseLabel}` : 'Built from your profile'}
        </p>
      </header>

      {latest.isPending && (
        <div className="flex flex-col gap-4" role="status">
          <span className="sr-only">Loading workout</span>
          {[0, 1].map((i) => (
            <div key={i} aria-hidden="true" className="h-72 animate-pulse rounded-3xl bg-surface" />
          ))}
        </div>
      )}

      {latest.error && (
        <p className="rounded-3xl border border-border p-8 text-center text-danger" role="alert">
          {latest.error.message}
        </p>
      )}

      {!workout && !latest.isPending && !latest.error && !generate.isPending && (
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
                instructions={slot.exercise.instructions}
                loggedSets={slot.loggedSets}
                onSetCompleted={() => restTimer.start(REST_SECONDS)}
              />
            )
          })}
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-bg/80 backdrop-blur">
        <div className="mx-auto max-w-md px-4 pb-6 pt-4">
          {restTimer.secondsLeft > 0 && (
            <div className="mb-3 flex items-center justify-between rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3">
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

          <div role="status">
            {gotSameWorkout && workout && (
              <p className="mb-3 text-center text-sm text-soft">
                This is still your current workout. <br />
                You can get a new one from{' '}
                {formatNextWorkoutTime(workout.nextWorkoutAt)}.
              </p>
            )}
          </div>
          {generate.error && (
            <p className="mb-3 text-center text-sm text-danger">{generate.error.message}</p>
          )}
          <button
            type="button"
            onClick={() => generate.mutate()}
            disabled={generate.isPending || latest.isPending}
            className="block w-full rounded-2xl bg-accent py-4 text-lg font-semibold text-accent-ink shadow-lg shadow-accent/20 transition active:scale-[0.98] disabled:opacity-60"
          >
            {generate.isPending ? 'Generating…' : 'Generate workout'}
          </button>
        </div>
      </div>
    </main>
  )
}