// T keeps the exact type of the options, so 30 | 45 | 60 doesn't become any number.
type NumberPickerProps<T extends number> = {
  // Names the group for screen readers.
  label: string
  options: T[]
  value: T
  unit?: string
  // Two by two with large numbers, for a page that asks only this.
  large?: boolean
  // The full label of one button for screen readers, for example "3 days per week".
  optionLabel: (option: T) => string
  onChange: (next: T) => void
}

export function NumberPicker<T extends number>({
  label,
  options,
  value,
  unit,
  large = false,
  optionLabel,
  onChange,
}: NumberPickerProps<T>) {
  return (
    <div role="group" aria-label={label} className={large ? 'g-numbers g-numbers-large' : 'g-numbers'}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          aria-label={optionLabel(option)}
          className="g-number"
          onClick={() => onChange(option)}
        >
          <span className="g-num">{option}</span>
          {unit && <span className="g-number-unit">{unit}</span>}
        </button>
      ))}
    </div>
  )
}
