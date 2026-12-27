import type { ReactNode } from 'react'

type ButtonProps = {
  onClick: () => void
  children: ReactNode
}

export function Button({ onClick, children }: ButtonProps) {
  return (
    <button type="button" className="g-btn g-btn-secondary" onClick={onClick}>
      {children}
    </button>
  )
}
