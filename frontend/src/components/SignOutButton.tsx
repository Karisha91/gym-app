import { useAuth } from '../auth/AuthContext'

export function SignOutButton() {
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
        <p role="alert" className="absolute right-0 top-full mt-1 w-48 text-right text-xs text-danger">
          {signOutError}
        </p>
      )}
    </div>
  )
}