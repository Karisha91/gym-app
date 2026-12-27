import { useEffect, useRef } from 'react'
import { BarbellLayout } from '../components/BarbellLayout'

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
      <div className="mt-4 px-6 pb-7 text-center">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className={`font-heading text-[28px] font-extrabold font-stretch-[116%] leading-[1.1] tracking-[-0.02em] outline-none ${
            errorMessage ? '' : 'motion-safe:animate-pulse'
          }`}
        >
          {errorMessage ? 'Your plan is saved.' : 'Loading your plan'}
        </h1>

        {errorMessage && (
          <>
            <div role="alert" className="mt-3 text-base leading-[1.45] text-soft">
              <p>We couldn't load your first workout.</p>
              <p>{errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="mt-6 h-[58px] w-full rounded-2xl bg-accent text-lg font-bold text-accent-ink transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98]"
            >
              Try again
            </button>
          </>
        )}
      </div>
    </BarbellLayout>
  )
}
