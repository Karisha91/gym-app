import { useAuth } from '../auth/AuthContext'

type SignOutButtonProps = {
  // The side of the button that the error message lines up with.
  errorAlign?: 'left' | 'right'
}

export function SignOutButton({ errorAlign = 'right' }: SignOutButtonProps) {
  const { email, signOut, isSigningOut, signOutError } = useAuth()

  return (
    <div className="relative">
      <span className="sr-only">Signed in as {email}</span>
      <button
        type="button"
        onClick={signOut}
        disabled={isSigningOut}
        className="flex h-11 shrink-0 items-center rounded-2xl border border-border bg-surface px-4 text-sm font-semibold transition active:scale-95 disabled:opacity-50"
      >
        {isSigningOut ? 'Signing out…' : 'Sign out'}
      </button>
      {signOutError && (
        <p
          role="alert"
          className={`absolute top-full mt-1 w-48 text-xs text-danger ${
            errorAlign === 'left' ? 'left-0 text-left' : 'right-0 text-right'
          }`}
        >
          {signOutError}
        </p>
      )}
    </div>
  )
}