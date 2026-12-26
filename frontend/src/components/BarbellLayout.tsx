import type { ReactNode } from 'react'
import { Barbell } from './Barbell'

type BarbellLayoutProps = {
  top?: ReactNode
  animateBarbell: boolean
  children: ReactNode
}

// Shared by the welcome and sign-in pages. The top row has a fixed height, even when empty,
// so the barbell stays in the same place when you go from one page to the other.
export function BarbellLayout({ top, animateBarbell, children }: BarbellLayoutProps) {
  return (
    <div className="bg-bg">
      <main className="mx-auto flex min-h-dvh max-w-md flex-col">
        <div className="h-11 shrink-0 px-6 pt-5">{top}</div>
        <Barbell animate={animateBarbell} />
        {children}
      </main>
    </div>
  )
}
