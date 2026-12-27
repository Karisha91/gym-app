import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { getMe } from './api/client'
import { Root } from './Root'

vi.mock('./api/client', async (importActual) => ({
  ...(await importActual<typeof import('./api/client')>()),
  getMe: vi.fn(),
}))

function openAddress(path: string) {
  window.history.pushState({}, '', path)
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Root />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.mocked(getMe).mockReset().mockResolvedValue(null)
})

afterEach(() => {
  window.history.pushState({}, '', '/')
})

describe('Root', () => {
  it.each(['/privacy', '/privacy/'])('shows the privacy page at %s without signing in', (path) => {
    openAddress(path)

    expect(screen.getByRole('heading', { name: 'Privacy' })).toBeInTheDocument()
    expect(getMe).not.toHaveBeenCalled()
  })

  it('opens an email from every contact address on the privacy page', () => {
    openAddress('/privacy')

    const links = screen.getAllByRole('link', { name: 'firstrep.help@gmail.com' })
    expect(links).toHaveLength(2)
    links.forEach((link) => expect(link).toHaveAttribute('href', 'mailto:firstrep.help@gmail.com'))
  })

  it('links to the privacy page from the welcome and sign-in pages', async () => {
    openAddress('/')

    expect(await screen.findByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')

    await userEvent.click(screen.getByRole('button', { name: 'Get started' }))
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy')
  })
})
