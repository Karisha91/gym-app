import { Icon } from './Icon'

type StepperProps = {
  value: number
  onChange: (next: number) => void
  step: number
  min: number
  max?: number
  label: string
  unit?: string
  disabled?: boolean
}

export function Stepper({
  value,
  onChange,
  step,
  min,
  max = Infinity,
  label,
  unit,
  disabled = false,
}: StepperProps) {
  const canDecrement = value > min
  const canIncrement = value < max

  const handleDecrement = () => {
    onChange(Math.max(min, value - step))
  }

  const handleIncrement = () => {
    onChange(Math.min(max, value + step))
  }

  return (
    <div role="group" aria-label={label} className="g-stepper">
      <button
        type="button"
        onClick={handleDecrement}
        disabled={disabled || !canDecrement}
        aria-label={`Decrease ${label}`}
      >
        <Icon name="minus" size={18} />
      </button>
      <div aria-live="polite" className="g-stepper-value">
        <span className="g-num">{value}</span>
        <span className="g-stepper-unit">{unit ?? label.toLowerCase()}</span>
      </div>
      <button
        type="button"
        onClick={handleIncrement}
        disabled={disabled || !canIncrement}
        aria-label={`Increase ${label}`}
      >
        <Icon name="plus" size={18} />
      </button>
    </div>
  )
}
