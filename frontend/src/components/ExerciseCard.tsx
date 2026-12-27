import { memo, useEffect, useId, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { logSets } from '../api/client'
import type { LoggedSet } from '../api/types'
import { Button } from './Button'
import { ExerciseRow } from './ExerciseRow'
import { Icon } from './Icon'
import { SetRow } from './SetRow'
import { StatTile } from './StatTile'
import { Tag } from './Tag'

type ExerciseCardProps = {
  workoutId: number
  slotId: number
  position: number
  name: string
  muscleGroup: string
  equipment: string
  sets: number
  minReps: number
  maxReps: number
  targetWeightKg: number | null
  why: string | null
  instructions: string
  loggedSets: LoggedSet[]
  isOpen: boolean
  onOpen: (slotId: number) => void
  onSetsDoneChange: (slotId: number, setsDone: number) => void
  onSetCompleted: () => void
}

type SetDraft = {
  weightKg: number
  reps: number
  done: boolean
}

function formatLabel(value: string) {
  return value.charAt(0) + value.slice(1).toLowerCase()
}

function formatReps(min: number, max: number) {
  return min === max ? `${min}` : `${min}–${max}`
}

// A closed exercise is this same component, drawn as a row. It stays mounted, so its ticked sets,
// edited weights and a failed save are still there when it opens again.
// memo: the rest timer renders the page four times a second, and the cards don't change then.
export const ExerciseCard = memo(function ExerciseCard({
  workoutId,
  slotId,
  position,
  name,
  muscleGroup,
  equipment,
  sets,
  minReps,
  maxReps,
  targetWeightKg,
  why,
  instructions,
  loggedSets,
  isOpen,
  onOpen,
  onSetsDoneChange,
  onSetCompleted,
}: ExerciseCardProps) {
  const showWeight = equipment !== 'BODYWEIGHT'

  const [showInstructions, setShowInstructions] = useState(false)
  const instructionsId = useId()

  const [setDrafts, setSetDrafts] = useState<SetDraft[]>(() => {
    const lastLogged = loggedSets[loggedSets.length - 1]
    const startWeight = lastLogged?.weightKg ?? targetWeightKg ?? 0

    return Array.from({ length: sets }, (_, index) => {
      const logged = loggedSets[index]
      return logged
        ? { weightKg: logged.weightKg, reps: logged.reps, done: true }
        : { weightKg: startWeight, reps: maxReps, done: false }
    })
  })

  // The set the user tried to tick while its weight was still 0.
  const [weightHintIndex, setWeightHintIndex] = useState<number | null>(null)

  const save = useMutation({
    // Saves with the same scope run one after another, in the order they were tapped.
    scope: { id: `log-sets-${slotId}` },
    mutationFn: (doneSets: LoggedSet[]) => logSets(workoutId, slotId, doneSets),
  })

  // After the user opens this exercise, show its top and move focus to its heading.
  // Not on the first render, because then the page opened it.
  const cardRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const wasOpen = useRef(isOpen)
  useEffect(() => {
    if (isOpen && !wasOpen.current) {
      cardRef.current?.scrollIntoView()
      headingRef.current?.focus({ preventScroll: true })
    }
    wasOpen.current = isOpen
  }, [isOpen])

  function updateSet(index: number, changes: Partial<SetDraft>) {
    setSetDrafts((current) =>
      current.map((set, i) => (i === index ? { ...set, ...changes } : set)),
    )
  }

  function changeWeight(index: number, next: number) {
    setSetDrafts((current) =>
      current.map((set, i) =>
        i === index || (i > index && !set.done) ? { ...set, weightKg: next } : set,
      ),
    )
  }

  function toggleDone(index: number) {
    const completing = !setDrafts[index].done

    if (completing && showWeight && setDrafts[index].weightKg === 0) {
      setWeightHintIndex(index)
      return
    }

    const next = setDrafts.map((set, i) =>
      i === index ? { ...set, done: !set.done } : set,
    )
    setSetDrafts(next)

    const doneSets = next
      .filter((set) => set.done)
      .map(({ weightKg, reps }) => ({ weightKg, reps }))

    // Also send an empty list, so the backend removes the last unticked set.
    save.mutate(doneSets)
    onSetsDoneChange(slotId, doneSets.length)

    if (completing) {
      onSetCompleted()
    }
  }

  const reps = formatReps(minReps, maxReps)

  if (!isOpen) {
    return (
      <ExerciseRow
        position={position}
        name={name}
        scheme={`${sets} × ${reps}`}
        setsDone={setDrafts.filter((set) => set.done).length}
        setsTotal={sets}
        saveFailed={save.isError}
        onClick={() => onOpen(slotId)}
      />
    )
  }

  return (
    <article ref={cardRef} className="g-card">
      <header className="g-card-head">
        <span className="g-position">{position}</span>
        <h2 ref={headingRef} tabIndex={-1} className="g-title">
          {name}
        </h2>
      </header>

      <div className="g-tags">
        <Tag>{formatLabel(muscleGroup)}</Tag>
        <Tag>{formatLabel(equipment)}</Tag>
      </div>

      <div className="g-stats">
        {showWeight && targetWeightKg !== null ? (
          <StatTile label="Target" value={targetWeightKg} unit="kg" />
        ) : (
          <StatTile label="Target" value={showWeight ? 'Pick your weight' : 'Bodyweight'} />
        )}
        <StatTile label="Sets × reps" value={sets} unit={`× ${reps}`} />
      </div>

      {why && <p className="g-why">{why}</p>}

      <button
        type="button"
        aria-expanded={showInstructions}
        aria-controls={instructionsId}
        onClick={() => setShowInstructions((open) => !open)}
        className="g-howto"
      >
        How to do it
        <Icon name="chevron-down" />
      </button>
      <p id={instructionsId} hidden={!showInstructions} className="g-instructions">
        {instructions}
      </p>

      <div>
        {setDrafts.map((set, index) => (
          <SetRow
            key={index}
            setNumber={index + 1}
            weightKg={set.weightKg}
            reps={set.reps}
            done={set.done}
            showWeight={showWeight}
            showWeightHint={weightHintIndex === index && set.weightKg === 0}
            onWeightChange={(next) => changeWeight(index, next)}
            onRepsChange={(next) => updateSet(index, { reps: next })}
            onToggleDone={() => toggleDone(index)}
          />
        ))}
      </div>

      <div aria-live="polite">
        {save.isPending && <p className="g-saving">Saving…</p>}
        {save.isError && (
          <div className="g-save-error">
            <p className="g-error">Not saved. {save.error.message}</p>
            {/* The last save has all ticked sets, so it also covers earlier failed ones. */}
            <Button onClick={() => save.mutate(save.variables)}>Try again</Button>
          </div>
        )}
      </div>
    </article>
  )
})
