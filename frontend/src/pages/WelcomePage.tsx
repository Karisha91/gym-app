import { BarbellLayout } from '../components/BarbellLayout'

export function WelcomePage({ onSignIn }: { onSignIn: () => void }) {
  return (
    <BarbellLayout animateBarbell>
      <div className="mt-auto px-6 motion-safe:animate-rise">
        <h1 className="font-heading text-[38px] font-extrabold font-stretch-[118%] leading-[1.06] tracking-[-0.02em]">
          Walk in knowing what to do.
        </h1>
        <p className="mt-3.5 text-[17px] leading-[1.45] text-soft">
          Free full-body workouts for gym beginners, built around your time and equipment.
        </p>
      </div>

      {/* Sticky: on a short screen the text scrolls and the buttons stay visible. */}
      <div className="sticky bottom-0 bg-bg px-6 pb-7 pt-[26px] motion-safe:animate-rise">
        <button
          type="button"
          onClick={onSignIn}
          className="h-[58px] w-full rounded-2xl bg-accent text-lg font-bold text-accent-ink transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98]"
        >
          Get started
        </button>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-1.5 h-[46px] w-full rounded-2xl text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-accent"
        >
          I already have an account
        </button>
        <a
          href="/privacy"
          className="mx-auto mt-1 flex h-11 w-fit items-center px-4 text-sm text-soft underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
        >
          Privacy
        </a>
      </div>
    </BarbellLayout>
  )
}
