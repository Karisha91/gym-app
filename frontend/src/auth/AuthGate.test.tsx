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
  it('shows the sign-in link when nobody is signed in', async () => {
    vi.mocked(getMe).mockResolvedValue(null)

    renderGate()

    const link = await screen.findByRole('link', { name: /sign in with google/i })
    expect(link.getAttribute('href')).toBe('/oauth2/authorization/google')
    expect(screen.queryByText('The app')).toBeNull()
  })

  it('shows the app and the email when someone is signed in', async () => {
    vi.mocked(getMe).mockResolvedValue({ email: 'ivan@example.com' })

    renderGate()

    expect(await screen.findByText('The app')).not.toBeNull()
    expect(screen.getByText('Signed in as ivan@example.com')).not.toBeNull()
  })

  it('explains a failed sign-in when the URL says login=failed', async () => {
    window.history.pushState({}, '', '/?login=failed')
    vi.mocked(getMe).mockResolvedValue(null)

    renderGate()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain("Sign-in didn't work")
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

  it('signs out and goes back to the sign-in screen', async () => {
    vi.mocked(getMe).mockResolvedValue({ email: 'ivan@example.com' })
    vi.mocked(logout).mockResolvedValue(undefined)

    renderGate()

    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('link', { name: /sign in with google/i })).not.toBeNull()
    expect(logout).toHaveBeenCalledTimes(1)
  })
})