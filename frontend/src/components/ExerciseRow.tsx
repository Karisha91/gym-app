import { Icon } from './Icon'

type ExerciseRowProps = {
  position: number
  name: string
  // For example "3 × 8–12".
  scheme: string
  setsDone: number
  setsTotal: number
  saveFailed: boolean
  onClick: () => void
}

function statusText(setsDone: number, setsTotal: number) {
  if (setsDone === 0) return 'Not started'
  if (setsDone < setsTotal) return `${setsDone} of ${setsTotal}`
  return 'Done'
}

// A closed exercise. Tapping it opens the card.
export function ExerciseRow({
  position,
  name,
  scheme,
  setsDone,
  setsTotal,
  saveFailed,
  onClick,
}: ExerciseRowProps) {
  const done = setsDone === setsTotal

  return (
    <button type="button" className={`g-row ${done ? 'g-row-done' : ''}`} onClick={onClick}>
      <span className="g-position">{done ? <Icon name="check" size={18} /> : position}</span>
      <span className="g-row-text">
        <span className="g-row-name">{name}</span>
        <span className="g-row-scheme">{scheme}</span>
      </span>
      <span className={`g-row-status ${saveFailed ? 'g-error' : ''}`}>
        {saveFailed ? 'Not saved' : statusText(setsDone, setsTotal)}
      </span>
      <Icon name="chevron-right" size={18} />
    </button>
  )
}
