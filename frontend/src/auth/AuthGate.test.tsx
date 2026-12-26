import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthGate } from './AuthGate'
import { SignOutButton } from '../components/SignOutButton'
import { getMe, logout } from '../api/client'

vi.mock('../api/client', () => ({
  getMe: vi.fn(),
  logout: vi.fn(),
}))

function renderGate() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthGate>
        <p>The app</p>
        <SignOutButton />
      </AuthGate>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.mocked(getMe).mockReset()
  vi.mocked(logout).mockReset()
})

afterEach(() => {
  cleanup()
  window.history.pushState({}, '', '/')
})

describe('AuthGate', () => {
  it('shows the welcome page first when nobody is signed in', async () => {
    vi.mocked(getMe).mockResolvedValue(null)

    renderGate()

    expect(await screen.findByRole('heading', { name: /walk in knowing/i })).not.toBeNull()
    expect(screen.queryByRole('link', { name: /sign in with google/i })).toBeNull()
    expect(screen.queryByText('The app')).toBeNull()
  })

  it.each(['Get started', 'I already have an account'])(
    'opens sign-in with "%s", and Back returns to welcome',
    async (buttonName) => {
      vi.mocked(getMe).mockResolvedValue(null)

      renderGate()

      fireEvent.click(await screen.findByRole('button', { name: buttonName }))

      const link = screen.getByRole('link', { name: /sign in with google/i })
      expect(link.getAttribute('href')).toBe('/oauth2/authorization/google')
      expect(screen.queryByRole('alert')).toBeNull()

      fireEvent.click(screen.getByRole('button', { name: 'Back to welcome' }))

      expect(screen.getByRole('heading', { name: /walk in knowing/i })).not.toBeNull()
    },
  )

  it('shows the app and the email when someone is signed in', async () => {
    vi.mocked(getMe).mockResolvedValue({ email: 'ivan@example.com' })

    renderGate()

    expect(await screen.findByText('The app')).not.toBeNull()
    expect(screen.getByText('Signed in as ivan@example.com')).not.toBeNull()
  })

  it('skips welcome and explains a failed sign-in when the URL says login=failed', async () => {
    window.history.pushState({}, '', '/?login=failed')
    vi.mocked(getMe).mockResolvedValue(null)

    renderGate()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain("Sign-in didn't work")
    expect(screen.getByRole('link', { name: /sign in with google/i })).not.toBeNull()

    // The message is about the last try, so it is gone after going back.
    fireEvent.click(screen.getByRole('button', { name: 'Back to welcome' }))
    fireEvent.click(screen.getByRole('button', { name: 'Get started' }))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows an error with a retry button when the server cannot be reached', async () => {
    vi.mocked(getMe)
      .mockRejectedValueOnce(new Error("Can't reach the server."))
      .mockResolvedValueOnce({ email: 'ivan@example.com' })

    renderGate()

    expect(await screen.findByText("Can't reach the server.")).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('The app')).not.toBeNull()
  })

  it('shows welcome after signing out, even if the URL still says login=failed', async () => {
    window.history.pushState({}, '', '/?login=failed')
    vi.mocked(getMe).mockResolvedValue({ email: 'ivan@example.com' })
    vi.mocked(logout).mockResolvedValue(undefined)

    renderGate()

    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('heading', { name: /walk in knowing/i })).not.toBeNull()
    expect(logout).toHaveBeenCalledTimes(1)
  })
})