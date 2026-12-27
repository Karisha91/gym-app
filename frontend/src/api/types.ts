export type Exercise = {
  id: number
  name: string
  muscleGroup: string
  movementPattern: string
  equipment: string
  compound: boolean
  instructions: string
}

// One set the user has logged. Same shape the backend stores and returns.
export type LoggedSet = {
  weightKg: number
  reps: number
}

export type WorkoutSlot = {
  id: number
  pattern: string
  skipped: boolean
  exercise: Exercise | null
  sets: number
  minReps: number
  maxReps: number
  targetWeightKg: number | null
  why: string | null
  loggedSets: LoggedSet[]
}

export type Workout = {
  id: number
  createdAt: string
  // From this time on, "Generate workout" makes a new workout.
  nextWorkoutAt: string
  slots: WorkoutSlot[]
}

export type ApiError = {
  status: number
  error: string
  fieldErrors?: Record<string, string> | null
}

export type Goal = 'STRENGTH' | 'MUSCLE' | 'FAT_LOSS'


export type ExperienceLevel = 'BEGINNER'

export type SelectableEquipment = 'BARBELL' | 'DUMBBELL' | 'MACHINE' | 'CABLE'

export type SessionMinutes = 30 | 45 | 60 | 75 | 90

export type Profile = {
  goal: Goal
  experienceLevel: ExperienceLevel
  daysPerWeek: number
  sessionMinutes: SessionMinutes
  equipment: SelectableEquipment[]
}

export type Me = {
  email: string
}