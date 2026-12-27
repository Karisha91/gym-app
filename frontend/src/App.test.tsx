import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query'
import { getLatestWorkout, getMe, getProfile, logSets, logout, updateProfile } from './api/client'
import type { Profile, WorkoutSlot } from './api/types'
import App from './App'
import { AuthGate } from './auth/AuthGate'

vi.mock('./api/client', async (importActual) => ({
  ...(await importActual<typeof import('./api/client')>()),
  getLatestWorkout: vi.fn(),
  getMe: vi.fn(),
  getProfile: vi.fn(),
  logSets: vi.fn(),
  logout: vi.fn(),
  updateProfile: vi.fn(),
}))

const profile: Profile = {
  goal: 'MUSCLE',
  experienceLevel: 'BEGINNER',
  daysPerWeek: 3,
  sessionMinutes: 45,
  equipment: ['DUMBBELL'],
}

function slot(id: number, name: string): WorkoutSlot {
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
    loggedSets: [],
  }
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })

function openApp() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <AuthGate>
        <App />
      </AuthGate>
    </QueryClientProvider>,
  )
}

async function openWorkout() {
  openApp()
  await screen.findByRole('heading', { name: 'Squat' })
}

// React Query loads again when the user comes back to the app.
async function comeBackToTheApp() {
  await act(async () => {
    focusManager.setFocused(false)
    focusManager.setFocused(true)
  })
}

beforeEach(() => {
  vi.resetAllMocks()
  // jsdom has no layout, so keep the scroll position by hand.
  vi.stubGlobal('scrollY', 0)
  vi.stubGlobal('scrollTo', (_x: number, y: number) => vi.stubGlobal('scrollY', y))

  vi.mocked(getMe).mockResolvedValue({ email: 'test@example.com' })
  vi.mocked(getProfile).mockResolvedValue(profile)
  vi.mocked(updateProfile).mockResolvedValue(profile)
  vi.mocked(logSets).mockResolvedValue(undefined)
  vi.mocked(getLatestWorkout).mockResolvedValue({
    id: 1,
    createdAt: new Date().toISOString(),
    nextWorkoutAt: new Date().toISOString(),
    slots: [slot(1, 'Squat'), slot(2, 'Bench')],
  })
})

afterEach(() => {
  focusManager.setFocused(undefined)
})

describe('When the profile cannot load', () => {
  it('shows the error, and "Try again" opens the workout', async () => {
    vi.mocked(getProfile).mockRejectedValueOnce(new Error("The server isn't responding."))
    openApp()

    expect(await screen.findByRole('alert')).toHaveTextContent("The server isn't responding.")

    await userEvent.click(button('Try again'))

    expect(await screen.findByRole('heading', { name: 'Squat' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('keeps the workout as it was when a background refresh fails', async () => {
    await openWorkout()
    await userEvent.click(button(/Bench/))
    await userEvent.click(button('Mark set 1 done'))
    await userEvent.click(button('Increase Weight'))

    vi.mocked(getProfile).mockRejectedValue(new Error("The server isn't responding."))
    await comeBackToTheApp()
    await waitFor(() => expect(getProfile).toHaveBeenCalledTimes(2))
    await act(async () => {}) // let the page show the result

    expect(screen.queryByText("The server isn't responding.")).toBeNull()
    expect(screen.getByRole('heading', { name: 'Bench' })).toBeInTheDocument()
    expect(screen.getByText('20 kg × 12')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Weight' })).toHaveTextContent('22.5')
    expect(button('Skip')).toBeInTheDocument()
  })
})

describe('Opening the profile and going back', () => {
  it.each(['Back', 'Save changes'])(
    'opens at the top, and "%s" returns to the same place in the workout',
    async (goBack) => {
      await openWorkout()
      await userEvent.click(button(/Bench/))
      await userEvent.click(button('Mark set 1 done'))
      window.scrollTo(0, 900)

      await userEvent.click(button('Profile'))
      expect(screen.getByRole('heading', { name: 'Your plan' })).toBeInTheDocument()
      expect(window.scrollY).toBe(0)

      window.scrollTo(0, 300)
      await userEvent.click(button(goBack))

      expect(await screen.findByRole('heading', { name: 'Bench' })).toBeInTheDocument()
      expect(window.scrollY).toBe(900)
      expect(screen.getByText('20 kg × 12')).toBeInTheDocument()
      expect(button('Skip')).toBeInTheDocument()
    },
  )
})

describe('Opening Privacy from the profile', () => {
  it('opens at the top, and Back returns to the Account section', async () => {
    await openWorkout()
    await userEvent.click(button('Profile'))
    window.scrollTo(0, 500)

    await userEvent.click(button('Privacy'))
    expect(screen.getByRole('heading', { name: 'Privacy' })).toBeInTheDocument()
    expect(window.scrollY).toBe(0)

    window.scrollTo(0, 800)
    await userEvent.click(button('Back'))

    expect(screen.getByRole('heading', { name: 'Account' })).toBeInTheDocument()
    expect(window.scrollY).toBe(500)
  })
})

describe('Sign out on the profile', () => {
  it('shows the error between the buttons when signing out fails', async () => {
    vi.mocked(logout).mockRejectedValue(new Error("Can't reach the server."))
    await openWorkout()
    await userEvent.click(button('Profile'))

    await userEvent.click(button('Sign out'))

    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server.")
    expect(button('Sign out')).toBeEnabled()
    expect(button('Delete my account')).toBeInTheDocument()
  })
})
