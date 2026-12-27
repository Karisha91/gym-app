import type { ComponentProps } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Stepper } from './Stepper'

function renderStepper(props: Partial<ComponentProps<typeof Stepper>> = {}) {
  const onChange = vi.fn()
  render(
    <Stepper
      value={20}
      onChange={onChange}
      step={2.5}
      min={0}
      label="Weight"
      unit="kg"
      {...props}
    />,
  )
  return { onChange }
}

describe('Stepper', () => {
  it('shows the label, the value and the unit', () => {
    renderStepper()

    expect(screen.getByRole('group', { name: 'Weight' })).toBeInTheDocument()
    expect(screen.getByText('20')).toBeInTheDocument()
    expect(screen.getByText('kg')).toBeInTheDocument()
  })

  it('increases by one step', async () => {
    const user = userEvent.setup()
    const { onChange } = renderStepper()

    await user.click(screen.getByRole('button', { name: 'Increase Weight' }))

    expect(onChange).toHaveBeenCalledWith(22.5)
  })

  it('decreases by one step', async () => {
    const user = userEvent.setup()
    const { onChange } = renderStepper()

    await user.click(screen.getByRole('button', { name: 'Decrease Weight' }))

    expect(onChange).toHaveBeenCalledWith(17.5)
  })

  it('clamps at the minimum instead of going below it', async () => {
    const user = userEvent.setup()
    const { onChange } = renderStepper({ value: 1 })

    await user.click(screen.getByRole('button', { name: 'Decrease Weight' }))

    expect(onChange).toHaveBeenCalledWith(0)
  })

  it('disables minus when the value is already at the minimum', () => {
    renderStepper({ value: 0 })

    expect(screen.getByRole('button', { name: 'Decrease Weight' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Increase Weight' })).toBeEnabled()
  })

  it('clamps at the maximum instead of going above it', async () => {
    const user = userEvent.setup()
    const { onChange } = renderStepper({ value: 499, max: 500 })

    await user.click(screen.getByRole('button', { name: 'Increase Weight' }))

    expect(onChange).toHaveBeenCalledWith(500)
  })

  it('disables plus when the value is already at the maximum', () => {
    renderStepper({ value: 500, max: 500 })

    expect(screen.getByRole('button', { name: 'Increase Weight' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Decrease Weight' })).toBeEnabled()
  })

  it('disables both buttons and ignores clicks when disabled', async () => {
    const user = userEvent.setup()
    const { onChange } = renderStepper({ disabled: true })

    await user.click(screen.getByRole('button', { name: 'Increase Weight' }))
    await user.click(screen.getByRole('button', { name: 'Decrease Weight' }))

    expect(screen.getByRole('button', { name: 'Increase Weight' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Decrease Weight' })).toBeDisabled()
    expect(onChange).not.toHaveBeenCalled()
  })
})