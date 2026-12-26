import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ExerciseAnimation } from './ExerciseAnimation.tsx'

let frames: FrameRequestCallback[] = []
let observe: (visible: boolean) => void = () => {}
let now = 0

const run = (ms: number) => {
  now += ms
  const due = frames
  frames = []
  act(() => due.forEach((frame) => frame(now)))
}
const leg = () => document.querySelector('[data-part="legR"]')!.getAttribute('d')

beforeEach(() => {
  frames = []
  observe = () => {}
  now = 0
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame))
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = []
  })
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        observe = (visible) => callback([{ isIntersecting: visible }])
      }
      observe() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  Reflect.deleteProperty(document, 'hidden')
})

describe('ExerciseAnimation', () => {
  it('has an accessible label', () => {
    render(<ExerciseAnimation name="Goblet Squat" size={96} />)
    expect(screen.getByRole('img', { name: 'Goblet Squat demonstration' })).toBeInTheDocument()
  })

  it('renders nothing for an unknown name', () => {
    const { container } = render(<ExerciseAnimation name="goblet squat" size={96} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('moves only while it is on screen', () => {
    render(<ExerciseAnimation name="Goblet Squat" size={96} />)
    const start = leg()
    expect(frames).toHaveLength(0)
    observe(true)
    run(100)
    run(100)
    run(100)
    const moved = leg()
    expect(moved).not.toBe(start)
    observe(false)
    expect(frames).toHaveLength(0)
    run(100)
    expect(leg()).toBe(moved)
  })

  it('stops while the tab is hidden and continues afterwards', () => {
    render(<ExerciseAnimation name="Goblet Squat" size={96} />)
    observe(true)
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames).toHaveLength(0)
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames).toHaveLength(1)
  })

  it('shows a still pose when the person prefers reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }))
    render(<ExerciseAnimation name="Goblet Squat" size={96} />)
    observe(true)
    expect(frames).toHaveLength(0)
    expect(leg()).toBeTruthy()
  })
})
