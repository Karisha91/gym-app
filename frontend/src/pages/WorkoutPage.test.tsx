import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { generateWorkout, getLatestWorkout } from '../api/client'
import type { Workout } from '../api/types'
import { AuthContext } from '../auth/AuthContext'
import { WorkoutPage } from './WorkoutPage'

vi.mock('../api/client', () => ({
  generateWorkout: vi.fn(),
  getLatestWorkout: vi.fn(),
  logout: vi.fn(),
}))

const NOW = new Date(2026, 11, 27, 13, 0)

function workoutFrom(id: number, createdAt: Date): Workout {
  const nextWorkoutAt = new Date(createdAt.getTime() + 6 * 60 * 60 * 1000)
  return {
    id,
    createdAt: createdAt.toISOString(),
    nextWorkoutAt: nextWorkoutAt.toISOString(),
    slots: [],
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
  render(
    <QueryClientProvider client={new QueryClient()}>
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

async function tapGenerate() {
  const button = screen.getByRole('button', { name: 'Generate workout' })
  await waitFor(() => expect(button).toBeEnabled())
  await userEvent.click(button)
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
  vi.resetAllMocks()
  window.scrollTo = vi.fn()
})

afterEach(() => {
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

describe('Generate workout', () => {
  it('says when a new one is possible if the same workout comes back', async () => {
    const current = workoutFrom(1, new Date(2026, 11, 27, 12, 40))
    vi.mocked(generateWorkout).mockResolvedValue(current)
    openPage(current)

    await tapGenerate()

    expect(await screen.findByText(/still your current workout/)).toHaveTextContent(
      `This is still your current workout. You can get a new one from ${time(18, 40)}.`,
    )
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('rounds the time up, so the button works at the time it shows', async () => {
    const current = workoutFrom(1, new Date(2026, 11, 27, 12, 40, 20))
    vi.mocked(generateWorkout).mockResolvedValue(current)
    openPage(current)

    await tapGenerate()

    expect(await screen.findByText(/still your current workout/)).toHaveTextContent(time(18, 41))
  })

  it('says "tomorrow" when the time is after midnight', async () => {
    vi.setSystemTime(new Date(2026, 11, 27, 20, 0))
    const current = workoutFrom(1, new Date(2026, 11, 27, 19, 15))
    vi.mocked(generateWorkout).mockResolvedValue(current)
    openPage(current)

    await tapGenerate()

    expect(await screen.findByText(/still your current workout/)).toHaveTextContent(
      `from tomorrow at ${time(1, 15)}.`,
    )
  })

  it('scrolls to the top and shows no message when a new workout comes back', async () => {
    vi.mocked(generateWorkout).mockResolvedValue(workoutFrom(2, NOW))
    openPage(workoutFrom(1, new Date(2026, 11, 26, 10, 0)))

    await tapGenerate()

    expect(await screen.findByText('Today')).toBeInTheDocument()
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0)
    expect(screen.queryByText(/still your current workout/)).toBeNull()
  })
})
