import { useCallback, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { generateWorkout, getLatestWorkout } from '../api/client'
import { LATEST_WORKOUT_KEY } from '../api/queryKeys'
import type { Workout } from '../api/types'
import { BottomNav } from '../components/BottomNav'
import { RestTimer } from '../components/RestTimer'
import { WorkoutSession } from '../components/WorkoutSession'
import { useRestTimer } from '../hooks/useRestTimer'

const REST_SECONDS = 90

type WorkoutPageProps = {
  onEditProfile: () => void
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
  const { secondsLeft, start, stop } = useRestTimer()
  const startRest = useCallback(() => start(REST_SECONDS), [start])

  const latest = useQuery({ queryKey: LATEST_WORKOUT_KEY, queryFn: getLatestWorkout })

  // True when the last tap on "New workout" gave back the workout we already had.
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

  let dayLabel = 'Your plan'
  if (workout) {
    dayLabel = isToday(new Date(workout.createdAt)) ? 'Today' : formatWorkoutDate(workout.createdAt)
  }

  return (
    // The space at the bottom fits the bar, the rest timer and a message together.
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-72 pt-8">
      <header className="mb-6">
        <p className="text-soft">{dayLabel}</p>
        <h1 className="g-page-title mt-1">Your workout</h1>
      </header>

      {latest.isPending && (
        <div className="flex flex-col gap-3" role="status">
          <span className="sr-only">Loading workout</span>
          {[0, 1].map((i) => (
            <div
              key={i}
              aria-hidden="true"
              className="h-40 rounded-lg bg-surface motion-safe:animate-pulse"
            />
          ))}
        </div>
      )}

      {/* undefined: nothing was ever loaded. null: we know there is no workout yet.
          If a later refresh fails, keep showing what we have. */}
      {latest.data === undefined && latest.error && (
        <p className="g-card g-error py-5 text-center" role="alert">
          {latest.error.message}
        </p>
      )}

      {latest.data === null && !generate.isPending && (
        <p className="g-card py-5 text-center text-soft">
          No workout yet. Tap “New workout” to get one that fits your profile.
        </p>
      )}

      {/* The key makes React build a new session for a new workout. */}
      {workout && <WorkoutSession key={workout.id} workout={workout} onSetCompleted={startRest} />}

      <div className="fixed inset-x-0 bottom-0 bg-bg">
        <div className="mx-auto max-w-md px-4 pb-4 pt-3">
          {secondsLeft > 0 && (
            <div className="mb-3">
              <RestTimer secondsLeft={secondsLeft} totalSeconds={REST_SECONDS} onSkip={stop} />
            </div>
          )}

          {/* Always in the page, so screen readers notice the message when it appears. */}
          <div role="status" className="text-center text-sm text-soft">
            {gotSameWorkout && workout && (
              <p className="mb-3">
                This is still your current workout. <br />
                You can get a new one from {formatNextWorkoutTime(workout.nextWorkoutAt)}.
              </p>
            )}
          </div>
          {generate.error && (
            <p className="g-error mb-3 text-center text-sm">{generate.error.message}</p>
          )}

          <BottomNav
            onWorkout={() => window.scrollTo(0, 0)}
            onNewWorkout={() => generate.mutate()}
            onProfile={onEditProfile}
            isGenerating={generate.isPending}
            disabled={generate.isPending || latest.isPending}
          />
        </div>
      </div>
    </main>
  )
}
