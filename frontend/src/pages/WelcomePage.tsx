import { BarbellLayout } from '../components/BarbellLayout'
import { Button } from '../components/Button'

export function WelcomePage({ onSignIn }: { onSignIn: () => void }) {
  return (
    <BarbellLayout animateBarbell>
      <div className="mt-auto px-4 motion-safe:animate-rise">
        <h1 className="g-page-title text-[38px] leading-[40px]">Walk in knowing what to do.</h1>
        <p className="mt-3 text-lg leading-7 text-soft">
          Free full-body workouts for gym beginners, built around your time and equipment.
        </p>
      </div>

      {/* Sticky: on a short screen the text scrolls and the buttons stay visible. */}
      <div className="sticky bottom-0 bg-bg px-4 pb-4 pt-6 motion-safe:animate-rise">
        <Button variant="primary" onClick={onSignIn}>
          Get started
        </Button>
        <div className="mt-2">
          <Button variant="quiet" onClick={onSignIn}>
            I already have an account
          </Button>
        </div>
        <a
          href="/privacy"
          className="mx-auto mt-1 flex h-11 w-fit items-center px-4 text-sm text-soft underline underline-offset-2"
        >
          Privacy
        </a>
      </div>
    </BarbellLayout>
  )
}
