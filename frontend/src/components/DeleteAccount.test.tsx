import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { deleteAccount, getMe } from '../api/client'
import type { Profile } from '../api/types'
import { AuthGate } from '../auth/AuthGate'
import { ProfilePage } from '../pages/ProfilePage'

vi.mock('../api/client', async (importActual) => ({
  ...(await importActual<typeof import('../api/client')>()),
  getMe: vi.fn(),
  deleteAccount: vi.fn(),
}))

const profile: Profile = {
  goal: 'MUSCLE',
  experienceLevel: 'BEGINNER',
  daysPerWeek: 3,
  sessionMinutes: 45,
  equipment: ['DUMBBELL'],
}

async function openProfile() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthGate>
        <ProfilePage initialProfile={profile} onSaved={vi.fn()} onCancel={vi.fn()} />
      </AuthGate>
    </QueryClientProvider>,
  )
  await screen.findByRole('heading', { name: 'Your plan' })
  return userEvent.setup()
}

const button = (name: string) => screen.getByRole('button', { name })

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.mocked(getMe).mockReset().mockResolvedValue({ email: 'test@example.com' })
  vi.mocked(deleteAccount).mockReset()
})

describe('Delete my account', () => {
  it('asks first, and Cancel deletes nothing', async () => {
    const user = await openProfile()

    await user.click(button('Delete my account'))
    const question = screen.getByRole('group', { name: 'Delete your account?' })
    expect(within(question).getByText('test@example.com')).toBeInTheDocument()
    expect(button('Cancel')).toHaveFocus()

    await user.click(button('Cancel'))
    expect(button('Delete my account')).toBeInTheDocument()
    expect(deleteAccount).not.toHaveBeenCalled()
  })

  it('shows the welcome page after deleting', async () => {
    vi.mocked(deleteAccount).mockResolvedValue(undefined)
    const user = await openProfile()

    await user.click(button('Delete my account'))
    await user.click(button('Yes, delete everything'))

    expect(await screen.findByRole('heading', { name: /walk in knowing/i })).toBeInTheDocument()
    expect(deleteAccount).toHaveBeenCalledTimes(1)
  })

  it('shows an error and stays on the page when deleting fails', async () => {
    vi.mocked(deleteAccount).mockRejectedValue(new Error("Can't reach the server."))
    const user = await openProfile()

    await user.click(button('Delete my account'))
    await user.click(button('Yes, delete everything'))

    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server.")
    expect(button('Yes, delete everything')).toBeEnabled()
  })
})

describe('Privacy page from the profile', () => {
  it('keeps unsaved changes when you come back', async () => {
    const user = await openProfile()

    await user.click(button('5 days per week'))
    await user.click(button('Privacy'))
    expect(screen.getByRole('heading', { name: 'Privacy' })).toBeInTheDocument()

    await user.click(button('Back'))
    expect(button('5 days per week')).toHaveAttribute('aria-pressed', 'true')
  })
})
