import { Icon } from './Icon'
import { Stepper } from './Stepper'

// Same limits as SetEntry in the backend.
const MAX_WEIGHT_KG = 500
const MAX_REPS = 100

type SetRowProps = {
  setNumber: number
  weightKg: number
  reps: number
  done: boolean
  showWeight: boolean
  showWeightHint: boolean
  onWeightChange: (next: number) => void
  onRepsChange: (next: number) => void
  onToggleDone: () => void
}

export function SetRow({
  setNumber,
  weightKg,
  reps,
  done,
  showWeight,
  showWeightHint,
  onWeightChange,
  onRepsChange,
  onToggleDone,
}: SetRowProps) {
  return (
    <div className="g-set">
      <div className="g-set-head">
        <p className="g-set-name">Set {setNumber}</p>
        {done && (
          <p className="g-set-result">{showWeight ? `${weightKg} kg × ${reps}` : `${reps} reps`}</p>
        )}
        <button
          type="button"
          onClick={onToggleDone}
          aria-pressed={done}
          aria-label={`Mark set ${setNumber} done`}
          className="g-tick"
        >
          <Icon name="check" />
        </button>
      </div>

      {/* A done set can't be edited, so it is one line. Untick it to edit it again. */}
      {!done && (
        <div className="g-set-inputs">
          {showWeight && (
            <Stepper
              value={weightKg}
              onChange={onWeightChange}
              step={2.5}
              min={0}
              max={MAX_WEIGHT_KG}
              label="Weight"
              unit="kg"
            />
          )}
          <Stepper
            value={reps}
            onChange={onRepsChange}
            step={1}
            min={1}
            max={MAX_REPS}
            label="Reps"
          />
        </div>
      )}

      <div aria-live="polite">
        {showWeightHint && <p className="g-set-hint">Pick a weight first</p>}
      </div>
    </div>
  )
}
