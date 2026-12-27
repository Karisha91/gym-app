import type { ReactNode } from 'react'

type ButtonProps = {
  // primary: the one main action of a page. danger: deletes something.
  // danger-text: only opens the question before deleting. quiet: only text, no edge.
  variant?: 'primary' | 'secondary' | 'danger' | 'danger-text' | 'quiet'
  disabled?: boolean
  autoFocus?: boolean
  onClick: () => void
  children: ReactNode
}

export function Button({
  variant = 'secondary',
  disabled,
  autoFocus,
  onClick,
  children,
}: ButtonProps) {
  return (
    <button
      type="button"
      className={`g-btn g-btn-${variant}`}
      disabled={disabled}
      autoFocus={autoFocus}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
