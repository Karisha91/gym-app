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
    <div
      className={`rounded-2xl border p-2 transition ${
        done ? 'border-accent/40 bg-accent/5' : 'border-border bg-bg'
      }`}
    >

      <div className="mb-3 flex items-center justify-between px-1">
        <p className="text-sm font-medium text-muted">Set {setNumber}</p>
        <button
          type="button"
          onClick={onToggleDone}
          aria-pressed={done}
          aria-label={`Mark set ${setNumber} done`}
          className={`flex size-11 items-center justify-center rounded-full border-2 text-base font-bold transition active:scale-95 ${
            done
              ? 'border-accent bg-accent text-accent-ink'
              : 'border-border bg-surface text-muted'
          }`}
        >
          ✓
        </button>
      </div>


      <div className={`grid gap-1 ${showWeight ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {showWeight && (
          <Stepper
            value={weightKg}
            onChange={onWeightChange}
            step={2.5}
            min={0}
            max={MAX_WEIGHT_KG}
            label="Weight"
            unit="kg"
            disabled={done}
          />
        )}
        <Stepper
          value={reps}
          onChange={onRepsChange}
          step={1}
          min={1}
          max={MAX_REPS}
          label="Reps"
          disabled={done}
        />
      </div>

      <div aria-live="polite">
        {showWeightHint && (
          <p className="mt-2 text-center text-sm text-accent">Pick a weight first</p>
        )}
      </div>
    </div>
  )
}