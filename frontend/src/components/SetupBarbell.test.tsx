import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SetupBarbell } from './SetupBarbell'

describe('SetupBarbell', () => {
  it('has a label for screen readers', () => {
    render(<SetupBarbell loadedPlates={1} clampOn={false} label="Step 2 of 4" />)

    expect(screen.getByRole('img', { name: 'Step 2 of 4' })).toBeInTheDocument()
  })

  it('shows only the loaded plates, and no clamp while it is off', () => {
    render(<SetupBarbell loadedPlates={2} clampOn={false} label="Step 3 of 4" />)

    // Parts that are off the bar are still in the page, but fully see-through.
    const plates = screen.getAllByTestId('plate')
    const platesOnBar = plates.filter((plate) => !plate.classList.contains('opacity-0'))

    expect(plates).toHaveLength(4)
    expect(platesOnBar).toEqual(plates.slice(0, 2))
    expect(screen.getByTestId('clamp')).toHaveClass('opacity-0')
  })

  it('uses different gradient ids for two barbells on one page', () => {
    const { container } = render(
      <>
        <SetupBarbell loadedPlates={0} clampOn={false} label="First" />
        <SetupBarbell loadedPlates={4} clampOn label="Second" />
      </>,
    )

    const ids = [...container.querySelectorAll('[id]')].map((element) => element.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
