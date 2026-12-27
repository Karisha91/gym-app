import type { ApiError, LoggedSet, Me, Profile, Workout } from './types'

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

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS']


function readCsrfToken(): string | null {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : null
}


async function request(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  const method = (init.method ?? 'GET').toUpperCase()

  if (!SAFE_METHODS.includes(method)) {
    const token = readCsrfToken()
    if (token) {
      headers.set('X-XSRF-TOKEN', token)
    }
  }

  try {
    return await fetch(input, { ...init, headers })
  } catch {
    throw new ApiRequestError("Can't reach the server. Check your connection and try again.", 0)
  }
}

async function throwApiError(response: Response): Promise<never> {
  let body: ApiError | null = null
  try {
    body = (await response.json()) as ApiError
  } catch {
    // body wasn't JSON, keep it null
  }

  const fallbackMessage =
    response.status >= 500
      ? "The server isn't responding. Please try again in a moment."
      : `Request failed (${response.status})`

  throw new ApiRequestError(
    body?.error ?? fallbackMessage,
    response.status,
    body?.fieldErrors ?? {},
  )
}


export async function getMe(): Promise<Me | null> {
  const response = await request('/api/me')

  if (response.status === 401) {
    return null
  }
  if (!response.ok) {
    await throwApiError(response)
  }

  return (await response.json()) as Me
}

export async function logout(): Promise<void> {
  const response = await request('/api/logout', { method: 'POST' })

  if (!response.ok) {
    await throwApiError(response)
  }
}

export async function deleteAccount(): Promise<void> {
  const response = await request('/api/me', { method: 'DELETE' })

  if (!response.ok) {
    await throwApiError(response)
  }
}

export async function generateWorkout(): Promise<Workout> {
  const response = await request('/api/workouts/generate', { method: 'POST' })

  if (!response.ok) {
    await throwApiError(response)
  }

  return (await response.json()) as Workout
}


export async function getLatestWorkout(): Promise<Workout | null> {
  const response = await request('/api/workouts/latest')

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
  const response = await request(`/api/workouts/${workoutId}/slots/${slotId}/sets`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sets }),
  })

  if (!response.ok) {
    await throwApiError(response)
  }
}


export async function getProfile(): Promise<Profile | null> {
  const response = await request('/api/profile')

  if (response.status === 404) {
    return null
  }
  if (!response.ok) {
    await throwApiError(response)
  }

  return (await response.json()) as Profile
}

export async function updateProfile(profile: Profile): Promise<Profile> {
  const response = await request('/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  })

  if (!response.ok) {
    await throwApiError(response)
  }

  return (await response.json()) as Profile
}