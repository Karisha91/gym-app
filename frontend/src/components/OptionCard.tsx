import { Icon } from './Icon'

type OptionCardProps = {
  selected: boolean
  title: string
  description?: string
  // A short fact on the right, for example "8–12 reps".
  detail?: string
  onClick: () => void
}

export function OptionCard({ selected, title, description, detail, onClick }: OptionCardProps) {
  return (
    <button type="button" aria-pressed={selected} className="g-option" onClick={onClick}>
      <span className="g-option-text">
        <span className="g-title">{title}</span>
        {description && <span className="g-option-desc">{description}</span>}
      </span>
      {detail && <span className="g-option-detail">{detail}</span>}
      <span className="g-option-mark">{selected && <Icon name="check" size={16} />}</span>
    </button>
  )
}
