import type { ComponentProps } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { logSets } from '../api/client'
import { ExerciseCard } from './ExerciseCard'


vi.mock('../api/client', () => ({
  logSets: vi.fn(),
}))

beforeEach(() => {
  vi.mocked(logSets).mockReset()
  vi.mocked(logSets).mockResolvedValue(undefined)
})

function renderCard(overrides: Partial<ComponentProps<typeof ExerciseCard>> = {}) {
  const onSetCompleted = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <ExerciseCard
        workoutId={7}
        slotId={42}
        position={1}
        name="Goblet Squat"
        muscleGroup="QUADS"
        equipment="DUMBBELL"
        sets={3}
        minReps={8}
        maxReps={12}
        targetWeightKg={20}
        why="A good fit for your goal."
        instructions="Hold one dumbbell close to your chest."
        loggedSets={[]}
        isOpen
        onOpen={vi.fn()}
        onSetsDoneChange={vi.fn()}
        onSetCompleted={onSetCompleted}
        {...overrides}
      />
    </QueryClientProvider>,
  )

  return { onSetCompleted }
}

const weightGroups = () => screen.getAllByRole('group', { name: 'Weight' })
const repsGroups = () => screen.getAllByRole('group', { name: 'Reps' })
const tickButton = (setNumber: number) =>
  screen.getByRole('button', { name: `Mark set ${setNumber} done` })
const increaseWeightButton = (index: number) =>
  screen.getAllByRole('button', { name: 'Increase Weight' })[index]

describe('ExerciseCard set logging', () => {
  it('starts with one row per set, prefilled from the target weight and the top of the rep range', () => {
    renderCard()

    expect(weightGroups()).toHaveLength(3)
    for (const group of weightGroups()) expect(group).toHaveTextContent('20')
    for (const group of repsGroups()) expect(group).toHaveTextContent('12')
  })

  it('carries a weight change down to the later sets that are not done', async () => {
    const user = userEvent.setup()
    renderCard()

    await user.click(increaseWeightButton(0))

    for (const group of weightGroups()) expect(group).toHaveTextContent('22.5')
  })

  it('never changes the weight of a set that is already done', async () => {
    const user = userEvent.setup()
    renderCard()

    await user.click(tickButton(2))
    await user.click(increaseWeightButton(0))

    // Set 2 is done, so it is one line, and only sets 1 and 3 still have steppers.
    expect(screen.getByText('20 kg × 12')).toBeInTheDocument()
    expect(weightGroups()).toHaveLength(2)
    for (const group of weightGroups()) expect(group).toHaveTextContent('22.5')
  })

  it('shows a done set as one line, and the steppers again after un-ticking it', async () => {
    const user = userEvent.setup()
    renderCard()

    await user.click(tickButton(1))
    expect(screen.getByText('20 kg × 12')).toBeInTheDocument()
    expect(weightGroups()).toHaveLength(2)

    await user.click(tickButton(1))
    expect(screen.queryByText('20 kg × 12')).toBeNull()
    expect(weightGroups()).toHaveLength(3)
  })

  it('saves only the done sets when a set is ticked', async () => {
    const user = userEvent.setup()
    renderCard()

    await user.click(tickButton(1))

    await waitFor(() =>
      expect(logSets).toHaveBeenCalledWith(7, 42, [{ weightKg: 20, reps: 12 }]),
    )
  })

  it('saves every done set, in order, when a second set is ticked', async () => {
    const user = userEvent.setup()
    renderCard()

    await user.click(tickButton(1))
    await user.click(tickButton(2))

    await waitFor(() =>
      expect(logSets).toHaveBeenLastCalledWith(7, 42, [
        { weightKg: 20, reps: 12 },
        { weightKg: 20, reps: 12 },
      ]),
    )
  })

  it('starts the rest timer when a set is ticked on, not when it is ticked off', async () => {
    const user = userEvent.setup()
    const { onSetCompleted } = renderCard()

    await user.click(tickButton(1))
    expect(onSetCompleted).toHaveBeenCalledTimes(1)

    await user.click(tickButton(1))
    expect(onSetCompleted).toHaveBeenCalledTimes(1)
  })

  it('saves an empty list when the last done set is un-ticked', async () => {
    const user = userEvent.setup()
    renderCard()

    await user.click(tickButton(1))
    await waitFor(() => expect(logSets).toHaveBeenCalledTimes(1))

    await user.click(tickButton(1))

    await waitFor(() => expect(logSets).toHaveBeenCalledTimes(2))
    expect(logSets).toHaveBeenLastCalledWith(7, 42, [])
  })

  it('waits for a slow save before it sends the next one', async () => {
    const user = userEvent.setup()
    let finishFirstSave = () => {}
    vi.mocked(logSets).mockImplementationOnce(
      () => new Promise<void>((resolve) => (finishFirstSave = resolve)),
    )
    renderCard()

    await user.click(tickButton(1))
    await user.click(tickButton(1))
    expect(logSets).toHaveBeenCalledTimes(1)

    finishFirstSave()

    await waitFor(() => expect(logSets).toHaveBeenCalledTimes(2))
    expect(logSets).toHaveBeenLastCalledWith(7, 42, [])
  })

  it('still sends the next save when the one before it fails', async () => {
    const user = userEvent.setup()
    let failFirstSave = () => {}
    vi.mocked(logSets).mockImplementationOnce(
      () => new Promise<void>((_, reject) => (failFirstSave = () => reject(new Error('No signal')))),
    )
    renderCard()

    await user.click(tickButton(1))
    await user.click(tickButton(1))
    failFirstSave()

    await waitFor(() => expect(logSets).toHaveBeenCalledTimes(2))
    expect(logSets).toHaveBeenLastCalledWith(7, 42, [])
  })

  it('sends all ticked sets again with "Try again" after a failed save', async () => {
    const user = userEvent.setup()
    vi.mocked(logSets)
      .mockRejectedValueOnce(new Error('No signal'))
      .mockRejectedValueOnce(new Error('No signal'))
    renderCard()

    await user.click(tickButton(1))
    await screen.findByText(/No signal/)
    await user.click(tickButton(2))
    await waitFor(() => expect(logSets).toHaveBeenCalledTimes(2))
    await user.click(await screen.findByRole('button', { name: 'Try again' }))

    await waitFor(() => expect(logSets).toHaveBeenCalledTimes(3))
    expect(logSets).toHaveBeenLastCalledWith(7, 42, [
      { weightKg: 20, reps: 12 },
      { weightKg: 20, reps: 12 },
    ])
    await waitFor(() => expect(screen.queryByText(/No signal/)).toBeNull())
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
    expect(tickButton(1)).toHaveAttribute('aria-pressed', 'true')
  })

  it('does not tick a weighted set at 0 kg and asks for a weight first', async () => {
    const user = userEvent.setup()
    const { onSetCompleted } = renderCard({ targetWeightKg: null })

    await user.click(tickButton(1))

    expect(tickButton(1)).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('Pick a weight first')).toBeInTheDocument()
    expect(logSets).not.toHaveBeenCalled()
    expect(onSetCompleted).not.toHaveBeenCalled()

    await user.click(increaseWeightButton(0))
    expect(screen.queryByText('Pick a weight first')).not.toBeInTheDocument()

    await user.click(tickButton(1))
    await waitFor(() =>
      expect(logSets).toHaveBeenCalledWith(7, 42, [{ weightKg: 2.5, reps: 12 }]),
    )
  })

  it('can still un-tick an old set that was saved with 0 kg', async () => {
    const user = userEvent.setup()
    renderCard({ loggedSets: [{ weightKg: 0, reps: 10 }] })

    await user.click(tickButton(1))

    expect(tickButton(1)).toHaveAttribute('aria-pressed', 'false')
    await waitFor(() => expect(logSets).toHaveBeenCalledWith(7, 42, []))
  })

  it('saves bodyweight sets with 0 kg', async () => {
    const user = userEvent.setup()
    renderCard({ equipment: 'BODYWEIGHT', targetWeightKg: null })

    await user.click(tickButton(1))

    await waitFor(() =>
      expect(logSets).toHaveBeenCalledWith(7, 42, [{ weightKg: 0, reps: 12 }]),
    )
  })

  it('shows already-logged sets as done after a reload', () => {
    const { onSetCompleted } = renderCard({
      loggedSets: [{ weightKg: 25, reps: 10 }],
    })

    expect(tickButton(1)).toHaveAttribute('aria-pressed', 'true')
    expect(tickButton(2)).toHaveAttribute('aria-pressed', 'false')

    expect(screen.getByText('25 kg × 10')).toBeInTheDocument()

    // The steppers left are for sets 2 and 3. They start with the last logged weight.
    expect(weightGroups()).toHaveLength(2)
    expect(weightGroups()[0]).toHaveTextContent('25')
    expect(repsGroups()[0]).toHaveTextContent('12')

    expect(onSetCompleted).not.toHaveBeenCalled()
  })

  it('shows no weight stepper for bodyweight exercises', () => {
    renderCard({ equipment: 'BODYWEIGHT', targetWeightKg: null })

    expect(screen.queryAllByRole('group', { name: 'Weight' })).toHaveLength(0)
    expect(repsGroups()).toHaveLength(3)
  })


    it('says "Bodyweight" instead of asking for a weight on bodyweight exercises', () => {
    renderCard({ equipment: 'BODYWEIGHT', targetWeightKg: null })

    const targetBox = screen.getByText('Target').parentElement
    expect(targetBox).toHaveTextContent('Bodyweight')
    expect(targetBox).not.toHaveTextContent('Pick your weight')
  })

  it('still asks for a weight on weighted exercises with no history', () => {
    renderCard({ targetWeightKg: null })

    const targetBox = screen.getByText('Target').parentElement
    expect(targetBox).toHaveTextContent('Pick your weight')
  })
})

describe('ExerciseCard instructions', () => {
  const howToButton = () => screen.getByRole('button', { name: 'How to do it' })
  const instructions = () => screen.getByText('Hold one dumbbell close to your chest.')

  function expectClosed() {
    expect(howToButton()).toHaveAttribute('aria-expanded', 'false')
    expect(instructions()).not.toBeVisible()
  }

  function expectOpen() {
    expect(howToButton()).toHaveAttribute('aria-expanded', 'true')
    expect(instructions()).toBeVisible()
  }

  it('starts closed, then opens and closes on click', async () => {
    const user = userEvent.setup()
    renderCard()
    expectClosed()

    await user.click(howToButton())
    expectOpen()

    await user.click(howToButton())
    expectClosed()
  })

  it('opens and closes with the keyboard', async () => {
    const user = userEvent.setup()
    renderCard()

    howToButton().focus()
    await user.keyboard('{Enter}')
    expectOpen()

    await user.keyboard(' ')
    expectClosed()
  })
})
