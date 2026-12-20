import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useRestTimer } from './useRestTimer'

describe('useRestTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('is idle until it is started', () => {
    const { result } = renderHook(() => useRestTimer())

    expect(result.current.secondsLeft).toBe(0)
  })

  it('counts down from the start value', () => {
    const { result } = renderHook(() => useRestTimer())

    act(() => result.current.start(90))
    expect(result.current.secondsLeft).toBe(90)

    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(result.current.secondsLeft).toBe(60)
  })

  it('stops by itself at zero', () => {
    const { result } = renderHook(() => useRestTimer())

    act(() => result.current.start(90))
    act(() => {
      vi.advanceTimersByTime(90_000)
    })

    expect(result.current.secondsLeft).toBe(0)
  })

  it('can be skipped', () => {
    const { result } = renderHook(() => useRestTimer())

    act(() => result.current.start(90))
    act(() => result.current.stop())

    expect(result.current.secondsLeft).toBe(0)
  })

  it('restarts from the full time when started again', () => {
    const { result } = renderHook(() => useRestTimer())

    act(() => result.current.start(90))
    act(() => {
      vi.advanceTimersByTime(20_000)
    })
    act(() => result.current.start(90))

    expect(result.current.secondsLeft).toBe(90)
  })

  it('reads the clock instead of counting ticks, so a locked phone does not make it drift', () => {
    const { result } = renderHook(() => useRestTimer())

    act(() => result.current.start(90))

    vi.setSystemTime(Date.now() + 40_000)
    act(() => {
      vi.advanceTimersByTime(250)
    })


    expect(result.current.secondsLeft).toBeLessThanOrEqual(50)
    expect(result.current.secondsLeft).toBeGreaterThanOrEqual(49)
  })
})