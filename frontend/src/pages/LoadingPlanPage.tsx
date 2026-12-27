import { useEffect, useRef } from 'react'
import { BarbellLayout } from '../components/BarbellLayout'
import { Button } from '../components/Button'

type LoadingPlanPageProps = {
  // Set when the first workout could not be loaded.
  errorMessage: string | null
  onRetry: () => void
}

// Shown after setup, until the first workout is ready.
// With "reduce motion" turned on, the barbell is there from the start and nothing moves.
export function LoadingPlanPage({ errorMessage, onRetry }: LoadingPlanPageProps) {
  // Start at the top, and let screen readers read the new heading.
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <BarbellLayout animateBarbell>
      <div className="mt-4 px-4 pb-4 text-center">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className={`g-page-title outline-none ${
            errorMessage ? '' : 'motion-safe:animate-pulse'
          }`}
        >
          {errorMessage ? 'Your plan is saved.' : 'Loading your plan'}
        </h1>

        {errorMessage && (
          <>
            <div role="alert" className="mb-6 mt-2 text-soft">
              <p>We couldn't load your first workout.</p>
              <p>{errorMessage}</p>
            </div>
            <Button variant="primary" onClick={onRetry}>
              Try again
            </Button>
          </>
        )}
      </div>
    </BarbellLayout>
  )
}
