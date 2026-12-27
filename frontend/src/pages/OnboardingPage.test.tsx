import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from '../App'
import {
  ApiRequestError,
  generateWorkout,
  getLatestWorkout,
  getProfile,
  updateProfile,
} from '../api/client'
import type { Profile, Workout } from '../api/types'
import { AuthContext } from '../auth/AuthContext'

// Keep the real ApiRequestError, replace only the calls to the server.
vi.mock('../api/client', async (importActual) => ({
  ...(await importActual<typeof import('../api/client')>()),
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
  getLatestWorkout: vi.fn(),
  generateWorkout: vi.fn(),
}))

const signOut = vi.fn()

// Renders the whole App, so the tests also cover the switch to the workout page.
async function openSetup(signOutError: string | null = null) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider
        value={{
          email: 'test@example.com',
          signOut,
          isSigningOut: false,
          signOutError,
          showSignedOut: vi.fn(),
        }}
      >
        <App />
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
  await screen.findByRole('heading', { name: 'What are you training for?' })
  return userEvent.setup()
}

type User = Awaited<ReturnType<typeof openSetup>>

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const heading = (name: string) => screen.getByRole('heading', { name })

async function goToSummary(user: User) {
  await user.click(button(/^Muscle/))
  await user.click(button('Continue'))
  await user.click(button('4 days per week'))
  await user.click(button('Continue'))
  await user.click(button(/^60 min/))
  await user.click(button('Continue'))
  await user.click(button(/^Dumbbell/))
  await user.click(button('Continue'))
}

const expectedProfile: Profile = {
  goal: 'MUSCLE',
  experienceLevel: 'BEGINNER',
  daysPerWeek: 4,
  sessionMinutes: 60,
  equipment: ['DUMBBELL'],
}

const firstWorkout: Workout = {
  id: 1,
  createdAt: new Date().toISOString(),
  nextWorkoutAt: new Date().toISOString(),
  slots: [],
}

// The loading screen stays for at least 1.3 seconds, longer than waitFor waits by default.
async function expectWorkoutPage() {
  await waitFor(() => expect(button('Profile')).toBeInTheDocument(), { timeout: 3000 })
  expect(screen.queryByText(/No workout yet/)).toBeNull()
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getProfile).mockResolvedValue(null)
  vi.mocked(getLatestWorkout).mockResolvedValue(firstWorkout)
  vi.mocked(generateWorkout).mockResolvedValue(firstWorkout)
  window.scrollTo = vi.fn() // jsdom has no scrolling
})

describe('OnboardingPage', () => {
  it('needs a goal before it continues', async () => {
    const user = await openSetup()

    expect(button('Pick a goal to continue')).toBeDisabled()
    for (const goal of [/^Strength/, /^Muscle/, /^Fat loss/]) {
      expect(button(goal)).toHaveAttribute('aria-pressed', 'false')
    }

    await user.click(button(/^Strength/))
    await user.click(button('Continue'))

    expect(heading('How many days a week?')).toHaveFocus()
  })

  it('has a sign-out button on step 1, and Back on the other steps', async () => {
    const user = await openSetup()

    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()
    await user.click(button('Sign out'))
    expect(signOut).toHaveBeenCalledTimes(1)

    await user.click(button(/^Muscle/))
    await user.click(button('Continue'))
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull()
    expect(button('Back')).toBeInTheDocument()
  })

  it('says on step 1 that signing out failed', async () => {
    const user = await openSetup("Can't reach the server.")
    expect(screen.getByRole('alert')).toHaveTextContent("Can't reach the server.")

    await user.click(button(/^Muscle/))
    await user.click(button('Continue'))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('keeps the answers when going back', async () => {
    const user = await openSetup()
    await user.click(button(/^Fat loss/))
    await user.click(button('Continue'))
    await user.click(button('5 days per week'))

    await user.click(button('Back'))
    expect(button(/^Fat loss/)).toHaveAttribute('aria-pressed', 'true')

    await user.click(button('Continue'))
    expect(button('5 days per week')).toHaveAttribute('aria-pressed', 'true')
  })

  it.each(['Done', 'Back'])('returns from Edit to the summary with "%s"', async (exit) => {
    const user = await openSetup()
    await goToSummary(user)
    expect(screen.getByTestId('clamp')).not.toHaveClass('opacity-0')

    await user.click(button('Edit goal'))

    // All four plates stay on, only the clamp comes off.
    for (const plate of screen.getAllByTestId('plate')) {
      expect(plate).not.toHaveClass('opacity-0')
    }
    expect(screen.getByTestId('clamp')).toHaveClass('opacity-0')
    expect(screen.getByRole('img', { name: 'Step 1 of 4' })).toBeInTheDocument()

    expect(button('Done')).toBeEnabled()
    await user.click(button(/^Strength/))
    await user.click(button(exit))

    expect(heading('Your plan is loaded.')).toBeInTheDocument()
    expect(screen.getByText('Strength')).toBeInTheDocument()
    expect(screen.getByText('4 a week')).toBeInTheDocument()
  })

  it('saves once, at the end, and then shows the workout page', async () => {
    let finishSave = () => {}
    vi.mocked(updateProfile).mockImplementation(
      (profile) => new Promise((resolve) => (finishSave = () => resolve(profile))),
    )
    const user = await openSetup()
    await goToSummary(user)

    expect(screen.getByText('Dumbbell, Bodyweight')).toBeInTheDocument()
    expect(updateProfile).not.toHaveBeenCalled()

    await user.click(button('Save my plan'))
    expect(button('Saving…')).toBeDisabled()
    await user.click(button('Saving…'))
    expect(generateWorkout).not.toHaveBeenCalled()
    finishSave()

    await screen.findByRole('heading', { name: 'Loading your plan' })
    await expectWorkoutPage()
    expect(generateWorkout).toHaveBeenCalledTimes(1)
    expect(updateProfile).toHaveBeenCalledTimes(1)
    // Exactly this, so BODYWEIGHT is not sent.
    expect(vi.mocked(updateProfile).mock.calls[0][0]).toEqual(expectedProfile)
  })

  it('keeps the answers and explains why when saving fails', async () => {
    vi.mocked(updateProfile)
      .mockRejectedValueOnce(
        new ApiRequestError('Validation failed', 400, { daysPerWeek: 'must be at most 5' }),
      )
      .mockImplementationOnce(async (profile) => profile)
    const user = await openSetup()
    await goToSummary(user)

    await user.click(button('Save my plan'))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Validation failed')
    expect(alert).toHaveTextContent('must be at most 5')
    expect(screen.getByText('60 min, up to 6 exercises')).toBeInTheDocument()

    await user.click(button('Save my plan'))

    await expectWorkoutPage()
    expect(vi.mocked(updateProfile).mock.calls[1][0]).toEqual(expectedProfile)
  })

  it('asks only for the workout again when loading it fails', async () => {
    vi.mocked(updateProfile).mockImplementation(async (profile) => profile)
    vi.mocked(generateWorkout).mockRejectedValueOnce(new Error('No signal'))
    const user = await openSetup()
    await goToSummary(user)

    await user.click(button('Save my plan'))
    expect(await screen.findByRole('alert')).toHaveTextContent('No signal')
    expect(heading('Your plan is saved.')).toBeInTheDocument()

    await user.click(button('Try again'))

    expect(heading('Loading your plan')).toBeInTheDocument()
    await expectWorkoutPage()
    expect(generateWorkout).toHaveBeenCalledTimes(2)
    expect(updateProfile).toHaveBeenCalledTimes(1)
  })

  it('animates the loading screen only without "reduce motion"', async () => {
    vi.mocked(updateProfile).mockImplementation(async (profile) => profile)
    const user = await openSetup()
    await goToSummary(user)
    await user.click(button('Save my plan'))
    await screen.findByRole('heading', { name: 'Loading your plan' })

    // The motion-safe classes do nothing when "reduce motion" is on.
    const animated = document.querySelectorAll('[class*="animate-"]')
    expect(animated.length).toBeGreaterThan(0)
    for (const element of animated) {
      expect(element.getAttribute('class')).not.toMatch(/(^|\s)animate-/)
    }
  })
})
