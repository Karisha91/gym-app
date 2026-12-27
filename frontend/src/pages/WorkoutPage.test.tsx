import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query'
import { generateWorkout, getLatestWorkout, logSets } from '../api/client'
import type { LoggedSet, Workout, WorkoutSlot } from '../api/types'
import { AuthContext } from '../auth/AuthContext'
import { WorkoutPage } from './WorkoutPage'

vi.mock('../api/client', () => ({
  generateWorkout: vi.fn(),
  getLatestWorkout: vi.fn(),
  logSets: vi.fn(),
}))

const NOW = new Date(2026, 11, 27, 13, 0)

function workoutFrom(id: number, createdAt: Date, slots: WorkoutSlot[] = []): Workout {
  const nextWorkoutAt = new Date(createdAt.getTime() + 6 * 60 * 60 * 1000)
  return {
    id,
    createdAt: createdAt.toISOString(),
    nextWorkoutAt: nextWorkoutAt.toISOString(),
    slots,
  }
}

function slot(id: number, name: string, loggedSets: LoggedSet[] = []): WorkoutSlot {
  return {
    id,
    pattern: 'PUSH',
    skipped: false,
    exercise: {
      id,
      name,
      muscleGroup: 'CHEST',
      movementPattern: 'PUSH',
      equipment: 'DUMBBELL',
      compound: true,
      instructions: 'Push.',
    },
    sets: 2,
    minReps: 8,
    maxReps: 12,
    targetWeightKg: 20,
    why: null,
    loggedSets,
  }
}

// The same format as the page, so the tests pass with every system language.
const time = (hours: number, minutes: number) =>
  new Date(2026, 11, 27, hours, minutes).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })

function openPage(latest: Workout | null) {
  vi.mocked(getLatestWorkout).mockResolvedValue(latest)
  renderPage()
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider
        value={{
          email: 'test@example.com',
          signOut: vi.fn(),
          isSigningOut: false,
          signOutError: null,
          showSignedOut: vi.fn(),
        }}
      >
        <WorkoutPage onEditProfile={vi.fn()} />
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

async function tapNewWorkout() {
  const button = screen.getByRole('button', { name: 'New workout' })
  await waitFor(() => expect(button).toBeEnabled())
  await userEvent.click(button)
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  vi.resetAllMocks()
  window.scrollTo = vi.fn()
  vi.mocked(logSets).mockResolvedValue(undefined)
})

afterEach(() => {
  focusManager.setFocused(undefined)
  vi.useRealTimers()
})

describe('WorkoutPage label', () => {
  it('says "Today" for a workout from today', async () => {
    openPage(workoutFrom(1, new Date(2026, 11, 27, 0, 5)))

    expect(await screen.findByText('Today')).toBeInTheDocument()
  })

  it('shows the date for an older workout, even when it is only hours old', async () => {
    const yesterdayEvening = new Date(2026, 11, 26, 23, 55)
    openPage(workoutFrom(1, yesterdayEvening))

    const date = yesterdayEvening.toLocaleDateString(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
    expect(await screen.findByText(date)).toBeInTheDocument()
    expect(screen.queryByText('Today')).toBeNull()
  })

  it('says "Your plan" when there is no workout', async () => {
    openPage(null)

    expect(await screen.findByText(/No workout yet/)).toBeInTheDocument()
    expect(screen.getByText('Your plan')).toBeInTheDocument()
  })
})

describe('When loading the workout fails', () => {
  const ERROR = "The server isn't responding."

  async function failBackgroundRefresh() {
    vi.mocked(getLatestWorkout).mockRejectedValue(new Error(ERROR))
    await act(async () => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })
    await waitFor(() => expect(getLatestWorkout).toHaveBeenCalledTimes(2))
    await act(async () => {}) // let the page show the result
  }

  it('shows the error when no workout has been loaded', async () => {
    vi.mocked(getLatestWorkout).mockRejectedValue(new Error(ERROR))
    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(ERROR)
    expect(screen.queryByText(/No workout yet/)).toBeNull()
  })

  it('shows only the workout when a background refresh fails', async () => {
    openPage(workoutFrom(1, NOW, [slot(1, 'Squat')]))
    await screen.findByRole('heading', { name: 'Squat' })

    await failBackgroundRefresh()

    expect(screen.queryByText(ERROR)).toBeNull()
    expect(screen.getByRole('heading', { name: 'Squat' })).toBeInTheDocument()
  })

  it('keeps "No workout yet" when a background refresh fails', async () => {
    openPage(null)
    await screen.findByText(/No workout yet/)

    await failBackgroundRefresh()

    expect(screen.queryByText(ERROR)).toBeNull()
    expect(screen.getByText(/No workout yet/)).toBeInTheDocument()
  })
})

describe('New workout', () => {
  it('says when a new one is possible if the same workout comes back', async () => {
    const current = workoutFrom(1, new Date(2026, 11, 27, 12, 40))
    vi.mocked(generateWorkout).mockResolvedValue(current)
    openPage(current)

    await tapNewWorkout()

    expect(await screen.findByText(/still your current workout/)).toHaveTextContent(
      `This is still your current workout. You can get a new one from ${time(18, 40)}.`,
    )
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('rounds the time up, so the button works at the time it shows', async () => {
    const current = workoutFrom(1, new Date(2026, 11, 27, 12, 40, 20))
    vi.mocked(generateWorkout).mockResolvedValue(current)
    openPage(current)

    await tapNewWorkout()

    expect(await screen.findByText(/still your current workout/)).toHaveTextContent(time(18, 41))
  })

  it('says "tomorrow" when the time is after midnight', async () => {
    vi.setSystemTime(new Date(2026, 11, 27, 20, 0))
    const current = workoutFrom(1, new Date(2026, 11, 27, 19, 15))
    vi.mocked(generateWorkout).mockResolvedValue(current)
    openPage(current)

    await tapNewWorkout()

    expect(await screen.findByText(/still your current workout/)).toHaveTextContent(
      `from tomorrow at ${time(1, 15)}.`,
    )
  })

  it('scrolls to the top and shows no message when a new workout comes back', async () => {
    vi.mocked(generateWorkout).mockResolvedValue(workoutFrom(2, NOW))
    openPage(workoutFrom(1, new Date(2026, 11, 26, 10, 0)))

    await tapNewWorkout()

    expect(await screen.findByText('Today')).toBeInTheDocument()
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
    expect(screen.queryByText(/still your current workout/)).toBeNull()
  })
})

describe('Exercises', () => {
  const SET = { weightKg: 20, reps: 12 }
  const openCard = () => screen.getByRole('article')
  const openHeading = () => within(openCard()).getByRole('heading')
  const row = (name: string) => screen.getByRole('button', { name: new RegExp(name) })
  const tick = (setNumber: number) =>
    userEvent.click(screen.getByRole('button', { name: `Mark set ${setNumber} done` }))
  const ring = (label: string) => screen.getByRole('img', { name: label })

  it('opens the first unfinished exercise', async () => {
    openPage(
      workoutFrom(1, NOW, [slot(1, 'Squat', [SET, SET]), slot(2, 'Bench', [SET]), slot(3, 'Row')]),
    )

    expect(await screen.findByRole('heading', { name: 'Bench' })).toBeInTheDocument()
    expect(row('Squat')).toHaveTextContent('Done')
    expect(row('Row')).toHaveTextContent('Not started')
  })

  it('opens none when all exercises are finished', async () => {
    openPage(workoutFrom(1, NOW, [slot(1, 'Squat', [SET, SET])]))

    await screen.findByRole('button', { name: /Squat/ })
    expect(screen.queryByRole('article')).toBeNull()
  })

  it('does not jump to the next exercise after the last set', async () => {
    openPage(workoutFrom(1, NOW, [slot(1, 'Squat', [SET]), slot(2, 'Bench')]))
    await screen.findByRole('heading', { name: 'Squat' })

    await tick(2)

    expect(openHeading()).toHaveTextContent('Squat')
  })

  it('opens one exercise at a time and moves focus to its heading', async () => {
    openPage(workoutFrom(1, NOW, [slot(1, 'Squat'), slot(2, 'Bench')]))
    await screen.findByRole('heading', { name: 'Squat' })

    await userEvent.click(row('Bench'))

    expect(openHeading()).toHaveTextContent('Bench')
    expect(openHeading()).toHaveFocus()
    expect(row('Squat')).toBeInTheDocument()
  })

  it('keeps ticked sets and edited weights after closing and opening', async () => {
    openPage(workoutFrom(1, NOW, [slot(1, 'Squat'), slot(2, 'Bench')]))
    await screen.findByRole('heading', { name: 'Squat' })
    await tick(1)
    await userEvent.click(screen.getByRole('button', { name: 'Increase Weight' }))

    await userEvent.click(row('Bench'))
    expect(row('Squat')).toHaveTextContent('1 of 2')
    await userEvent.click(row('Squat'))

    expect(screen.getByText('20 kg × 12')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Weight' })).toHaveTextContent('22.5')
  })

  it('counts every ticked and un-ticked set in the ring', async () => {
    openPage(workoutFrom(1, NOW, [slot(1, 'Squat', [SET]), slot(2, 'Bench')]))
    await screen.findByRole('heading', { name: 'Squat' })
    expect(ring('1 of 4 sets done')).toBeInTheDocument()

    await tick(2)
    expect(ring('2 of 4 sets done')).toBeInTheDocument()

    await tick(2)
    expect(ring('1 of 4 sets done')).toBeInTheDocument()
  })

  it('says "Not saved" on a closed exercise, and keeps "Try again" inside', async () => {
    vi.mocked(logSets).mockRejectedValue(new Error('No signal'))
    openPage(workoutFrom(1, NOW, [slot(1, 'Squat'), slot(2, 'Bench')]))
    await screen.findByRole('heading', { name: 'Squat' })
    await tick(1)
    await screen.findByRole('button', { name: 'Try again' })

    await userEvent.click(row('Bench'))
    expect(row('Squat')).toHaveTextContent('Not saved')

    await userEvent.click(row('Squat'))
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('starts fresh when a new workout arrives', async () => {
    openPage(workoutFrom(1, new Date(2026, 11, 26, 10, 0), [slot(1, 'Squat'), slot(2, 'Bench')]))
    await screen.findByRole('heading', { name: 'Squat' })
    await userEvent.click(row('Bench'))
    await tick(1)
    expect(ring('1 of 4 sets done')).toBeInTheDocument()

    vi.mocked(generateWorkout).mockResolvedValue(
      workoutFrom(2, NOW, [slot(3, 'Lunge'), slot(4, 'Press'), slot(5, 'Row')]),
    )
    await tapNewWorkout()

    expect(await screen.findByRole('heading', { name: 'Lunge' })).toBeInTheDocument()
    expect(openHeading()).toHaveTextContent('Lunge')
    expect(ring('0 of 6 sets done')).toBeInTheDocument()
  })

  it('keeps the open exercise and unsaved weights when the same workout loads again', async () => {
    openPage(workoutFrom(1, NOW, [slot(1, 'Squat'), slot(2, 'Bench')]))
    await screen.findByRole('heading', { name: 'Squat' })
    await userEvent.click(row('Bench'))
    await tick(1)
    await userEvent.click(screen.getByRole('button', { name: 'Increase Weight' }))

    // The server knows the ticked set now, but not the new weight of set 2.
    vi.mocked(getLatestWorkout).mockResolvedValue(
      workoutFrom(1, NOW, [slot(1, 'Squat'), slot(2, 'Bench', [SET])]),
    )
    await act(async () => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })
    await waitFor(() => expect(getLatestWorkout).toHaveBeenCalledTimes(2))

    expect(openHeading()).toHaveTextContent('Bench')
    expect(screen.getByRole('group', { name: 'Weight' })).toHaveTextContent('22.5')
    expect(ring('1 of 4 sets done')).toBeInTheDocument()
  })
})
