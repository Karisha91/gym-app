import { BackButton } from '../components/BackButton'
import { BarbellLayout } from '../components/BarbellLayout'

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.87 8.87 4.76 12 4.76z"
      />
    </svg>
  )
}

type SignInPageProps = {
  loginFailed: boolean
  onBack: () => void
}

export function SignInPage({ loginFailed, onBack }: SignInPageProps) {
  return (
    <BarbellLayout
      animateBarbell={false}
      top={<BackButton label="Back to welcome" onClick={onBack} />}
    >
      <div className="mt-4 px-6">
        <h1 className="font-heading text-[34px] font-extrabold font-stretch-[118%] leading-[1.08] tracking-[-0.02em]">
          Keep every set you log.
        </h1>
        <p className="mt-3.5 text-[17px] leading-[1.45] text-soft">
          Sign in so your next workout can build on your last one.
        </p>
      </div>

      {/* Sticky: on a short screen the text scrolls and the button stays visible. */}
      <div className="sticky bottom-0 mt-auto bg-bg px-6 pb-7 pt-3.5">
        {loginFailed && (
          <p
            role="alert"
            className="mb-3.5 rounded-[14px] border border-red-500/40 bg-red-500/10 px-4 py-3.5 text-[15px] leading-[1.4] text-red-200"
          >
            Sign-in didn't work. Please try again.
          </p>
        )}

        <a
          href="/oauth2/authorization/google"
          className="flex h-[58px] items-center justify-center gap-3 rounded-2xl bg-white text-[17px] font-semibold text-zinc-900 transition hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <GoogleLogo />
          Sign in with Google
        </a>

        <p className="mt-4 text-center text-sm leading-[1.45] text-soft">
          We only use your Google email to keep your workouts on your account.
        </p>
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
