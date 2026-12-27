import type { ReactNode } from 'react'
import { Icon } from './Icon'

type ChipProps = {
  selected: boolean
  onClick: () => void
  children: ReactNode
}

export function Chip({ selected, onClick, children }: ChipProps) {
  return (
    <button type="button" aria-pressed={selected} className="g-chip" onClick={onClick}>
      {selected && <Icon name="check" size={18} />}
      {children}
    </button>
  )
}
