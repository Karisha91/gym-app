import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiRequestError,
  getLatestWorkout,
  getProfile,
  logSets,
  updateProfile,
} from './client'
import type { LoggedSet, Profile, Workout } from './types'

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

async function catchError(promise: Promise<unknown>): Promise<ApiRequestError> {
  try {
    await promise
  } catch (error) {
    return error as ApiRequestError
  }
  throw new Error('Expected the promise to reject')
}

const workout: Workout = {
  id: 1,
  createdAt: '2026-12-20T10:00:00Z',
  slots: [],
}

const profile: Profile = {
  goal: 'MUSCLE',
  experienceLevel: 'BEGINNER',
  daysPerWeek: 3,
  sessionMinutes: 45,
  equipment: ['DUMBBELL'],
}

describe('getLatestWorkout', () => {
  it('asks for the latest workout and returns it', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(workout))

    await expect(getLatestWorkout()).resolves.toEqual(workout)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/workouts/latest')
  })

  it('returns null on 404, because "no workout yet" is not an error', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }))

    await expect(getLatestWorkout()).resolves.toBeNull()
  })
})

describe('getProfile', () => {
  it('returns null on 404 (a new user with no profile)', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }))

    await expect(getProfile()).resolves.toBeNull()
  })

  it('returns the profile on 200', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(profile))

    await expect(getProfile()).resolves.toEqual(profile)
  })
})

describe('error handling', () => {
  it('uses the message the backend sent', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ status: 500, error: 'Something broke' }, 500),
    )

    const error = await catchError(getLatestWorkout())

    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error.message).toBe('Something broke')
    expect(error.status).toBe(500)
    expect(error.fieldErrors).toEqual({})
  })

  it('keeps field errors so a form can show them under the right input', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          status: 400,
          error: 'Validation failed',
          fieldErrors: { daysPerWeek: 'must be at most 5' },
        },
        400,
      ),
    )

    const error = await catchError(updateProfile(profile))

    expect(error.status).toBe(400)
    expect(error.fieldErrors).toEqual({ daysPerWeek: 'must be at most 5' })
  })

  it('shows a friendly message when nothing answers at all', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    const error = await catchError(getLatestWorkout())

    expect(error.message).toBe("Can't reach the server. Check your connection and try again.")
    expect(error.status).toBe(0)
  })

  it('shows a friendly message when a proxy answers 5xx without our JSON', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Bad Gateway', { status: 502 }))

    const error = await catchError(getLatestWorkout())

    expect(error.message).toBe("The server isn't responding. Please try again in a moment.")
    expect(error.status).toBe(502)
  })

  it('falls back to the status code for other non-JSON errors', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Forbidden', { status: 403 }))

    const error = await catchError(getLatestWorkout())

    expect(error.message).toBe('Request failed (403)')
  })
})

describe('logSets', () => {
  it('sends the sets wrapped in an object and accepts the 204 with no body', async () => {
    const sets: LoggedSet[] = [
      { weightKg: 20, reps: 12 },
      { weightKg: 20, reps: 10 },
    ]
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))

    await expect(logSets(7, 42, sets)).resolves.toBeUndefined()

    expect(fetchMock).toHaveBeenCalledWith('/api/workouts/7/slots/42/sets', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sets }),
    })
  })
})