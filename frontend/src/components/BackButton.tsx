import { Icon } from './Icon'

type BackButtonProps = {
  label: string
  onClick: () => void
  disabled?: boolean
}

export function BackButton({ label, onClick, disabled = false }: BackButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="g-back"
    >
      <Icon name="arrow-left" />
    </button>
  )
}
