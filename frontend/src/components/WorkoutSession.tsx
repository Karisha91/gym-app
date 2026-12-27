import { useCallback, useState } from 'react'
import type { Workout } from '../api/types'
import { ExerciseCard } from './ExerciseCard'
import { SectionHeader } from './SectionHeader'
import { SessionCard } from './SessionCard'
import { SkippedSlotCard } from './SkippedSlotCard'

type WorkoutSessionProps = {
  workout: Workout
  // Must be the same function on every render, or the memo on ExerciseCard does nothing.
  onSetCompleted: () => void
}

// One workout: the ring and the exercises. It remembers which exercise is open and how many
// sets are done. WorkoutPage gives it the workout's id as key, so a new workout starts fresh,
// and loading the same workout again changes nothing here.
export function WorkoutSession({ workout, onSetCompleted }: WorkoutSessionProps) {
  const { slots } = workout

  // Finished sets per slot id. Each card reports its own, so the ring follows every tick.
  const [setsDone, setSetsDone] = useState<Record<number, number>>(() =>
    Object.fromEntries(slots.map((slot) => [slot.id, slot.loggedSets.length])),
  )

  // Chosen once, at the start. Finishing an exercise must not jump to the next one.
  const [openSlotId, setOpenSlotId] = useState<number | null>(() => {
    const unfinished = slots.find((slot) => slot.exercise && slot.loggedSets.length < slot.sets)
    return unfinished?.id ?? null
  })

  const handleSetsDoneChange = useCallback((slotId: number, count: number) => {
    setSetsDone((current) => ({ ...current, [slotId]: count }))
  }, [])

  const exerciseSlots = slots.filter((slot) => slot.exercise)

  return (
    <>
      <SessionCard
        title="Full body"
        description={`${exerciseSlots.length} ${exerciseSlots.length === 1 ? 'exercise' : 'exercises'}`}
        exercises={exerciseSlots.map((slot) => ({
          setsDone: setsDone[slot.id],
          setsTotal: slot.sets,
        }))}
      />

      <div className="mb-3 mt-6">
        <SectionHeader title="Exercises" />
      </div>

      <div className="flex flex-col gap-3">
        {slots.map((slot, index) => {
          if (!slot.exercise) {
            return <SkippedSlotCard key={slot.id} position={index + 1} pattern={slot.pattern} />
          }

          return (
            <ExerciseCard
              key={slot.id}
              workoutId={workout.id}
              slotId={slot.id}
              position={index + 1}
              name={slot.exercise.name}
              muscleGroup={slot.exercise.muscleGroup}
              equipment={slot.exercise.equipment}
              sets={slot.sets}
              minReps={slot.minReps}
              maxReps={slot.maxReps}
              targetWeightKg={slot.targetWeightKg}
              why={slot.why}
              instructions={slot.exercise.instructions}
              loggedSets={slot.loggedSets}
              isOpen={slot.id === openSlotId}
              onOpen={setOpenSlotId}
              onSetsDoneChange={handleSetsDoneChange}
              onSetCompleted={onSetCompleted}
            />
          )
        })}
      </div>
    </>
  )
}
