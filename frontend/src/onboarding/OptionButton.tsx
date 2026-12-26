import type { ReactNode } from 'react'

type OptionButtonProps = {
  selected: boolean
  onClick: () => void
  label?: string
  className: string
  children: ReactNode
}

// One answer in a setup step. It is green while selected.
export function OptionButton({ selected, onClick, label, className, children }: OptionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={label}
      className={`flex items-center border-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] ${
        selected ? 'border-accent bg-accent/10' : 'border-border bg-surface'
      } ${className}`}
    >
      {children}
    </button>
  )
}
