import type { ApiError, LoggedSet, Profile, Workout } from './types'

export class ApiRequestError extends Error {
  status: number
  fieldErrors: Record<string, string>

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}


async function throwApiError(response: Response): Promise<never> {
  let body: ApiError | null = null
  try {
    body = (await response.json()) as ApiError
  } catch {
    
  }

  throw new ApiRequestError(
    body?.error ?? `Request failed (${response.status})`,
    response.status,
    body?.fieldErrors ?? {},
  )
}

export async function generateWorkout(): Promise<Workout> {
  const response = await fetch('/api/workouts/generate', { method: 'POST' })

  if (!response.ok) {
    await throwApiError(response)
  }

  return (await response.json()) as Workout
}


export async function getLatestWorkout(): Promise<Workout | null> {
  const response = await fetch('/api/workouts/latest')

  if (response.status === 404) {
    return null
  }
  if (!response.ok) {
    await throwApiError(response)
  }

  return (await response.json()) as Workout
}


export async function logSets(
  workoutId: number,
  slotId: number,
  sets: LoggedSet[],
): Promise<void> {
  const response = await fetch(`/api/workouts/${workoutId}/slots/${slotId}/sets`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sets }),
  })

  if (!response.ok) {
    await throwApiError(response)
  }
}

export async function getProfile(): Promise<Profile | null> {
  const response = await fetch('/api/profile')

  if (response.status === 404) {
    return null
  }
  if (!response.ok) {
    await throwApiError(response)
  }

  return (await response.json()) as Profile
}

export async function updateProfile(profile: Profile): Promise<Profile> {
  const response = await fetch('/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  })

  if (!response.ok) {
    await throwApiError(response)
  }

  return (await response.json()) as Profile
}