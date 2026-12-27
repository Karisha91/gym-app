import type { ReactNode } from 'react'

// For loading and errors before there is a page to show. AuthGate and App both use it, so
// "Loading..." stays in the same place while one takes over from the other.
export function FullScreenMessage({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 px-4 text-center text-soft">
      {children}
    </main>
  )
}
