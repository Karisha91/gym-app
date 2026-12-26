import type { Goal, SelectableEquipment, SessionMinutes } from '../api/types'

// The choices for a profile, shared by the setup steps and the profile page.

// `reps` mirrors COMPOUND_SCHEMES in the backend's WorkoutRules. Keep them in sync.
export const GOALS: { value: Goal; title: string; description: string; reps: string }[] = [
  {
    value: 'STRENGTH',
    title: 'Strength',
    description: 'Heavier weights, fewer reps',
    reps: '5 reps',
  },
  {
    value: 'MUSCLE',
    title: 'Muscle',
    description: 'Build size with moderate reps',
    reps: '8–12 reps',
  },
  {
    value: 'FAT_LOSS',
    title: 'Fat loss',
    description: 'Higher reps, keep moving',
    reps: '12–15 reps',
  },
]

export const DAYS = [2, 3, 4, 5]

export const SESSION_MINUTES: SessionMinutes[] = [30, 45, 60, 75, 90]

// Mirrors WORKOUT_MINUTES_TO_EXERCISE_COUNT in the backend's WorkoutRules. Keep them in sync.
// Always show it as "up to", because the backend can skip a slot.
export const MAX_EXERCISES: Record<SessionMinutes, number> = {
  30: 4,
  45: 5,
  60: 6,
  75: 7,
  90: 8,
}

// Bodyweight is not in this list: the backend always adds it.
export const EQUIPMENT: { value: SelectableEquipment; title: string; description: string }[] = [
  { value: 'DUMBBELL', title: 'Dumbbell', description: 'A short weight for one hand' },
  { value: 'BARBELL', title: 'Barbell', description: 'A long bar you load with plates' },
  { value: 'MACHINE', title: 'Machine', description: 'A seat and a guided movement' },
  { value: 'CABLE', title: 'Cable', description: 'A handle on a pulley' },
]

// For example "3 × 45 min = 2 h 15 min per week".
export function formatWeeklyTime(daysPerWeek: number, sessionMinutes: number): string {
  const total = daysPerWeek * sessionMinutes
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  const duration = minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`
  return `${daysPerWeek} × ${sessionMinutes} min = ${duration} per week`
}
