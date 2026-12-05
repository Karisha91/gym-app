type StepperProps = {
  value: number
  onChange: (next: number) => void
  step: number
  min: number
  label: string
  unit?: string
  disabled?: boolean
}

export function Stepper({
  value,
  onChange,
  step,
  min,
  label,
  unit,
  disabled = false,
}: StepperProps) {
  const canDecrement = value > min

  const handleDecrement = () => {
    onChange(Math.max(min, value - step))
  }

  return (
    <div role="group" aria-label={label} className="flex flex-col items-center gap-1">
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={handleDecrement}
          disabled={disabled || !canDecrement}
          aria-label={`Decrease ${label}`}
          className="flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-lg font-bold text-text transition active:scale-95 disabled:opacity-40"
        >
          −
        </button>
        <div
          aria-live="polite"
          className="flex min-w-[3.5rem] items-baseline justify-center gap-1"
        >
          <span className="text-2xl font-bold tabular-nums">{value}</span>
          {unit && <span className="text-xs text-muted">{unit}</span>}
        </div>
        <button
          type="button"
          onClick={() => onChange(value + step)}
          disabled={disabled}
          aria-label={`Increase ${label}`}
          className="flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-lg font-bold text-text transition active:scale-95 disabled:opacity-40"
        >
          +
        </button>
      </div>
    </div>
  )
}