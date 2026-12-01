import { Stepper } from './Stepper'

type SetRowProps = {
  setNumber: number
  weightKg: number
  reps: number
  done: boolean
  showWeight: boolean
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
      {/* Top row: Set label + checkmark */}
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

      {/* Bottom row: Steppers */}
      <div
        className={`grid gap-1 ${showWeight ? 'grid-cols-2' : 'grid-cols-1'} ${
          done ? 'opacity-50' : ''
        }`}
      >
        {showWeight && (
          <Stepper
            value={weightKg}
            onChange={onWeightChange}
            step={2.5}
            min={0}
            label="Weight"
            unit="kg"
          />
        )}
        <Stepper
          value={reps}
          onChange={onRepsChange}
          step={1}
          min={1}
          label="Reps"
        />
      </div>
    </div>
  )
}