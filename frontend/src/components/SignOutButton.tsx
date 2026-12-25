import { useAuth } from '../auth/AuthContext'

export function SignOutButton() {
  const { email, signOut, isSigningOut, signOutError } = useAuth()

  return (
    <div className="mt-8 border-t border-white/10 pt-4">
      <p className="text-sm opacity-60">Signed in as {email}</p>
      <button
        type="button"
        onClick={signOut}
        disabled={isSigningOut}
        className="mt-2 rounded-xl border border-white/20 px-4 py-2 text-sm font-medium disabled:opacity-50"
      >
        {isSigningOut ? 'Signing out...' : 'Sign out'}
      </button>
      {signOutError && (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {signOutError}
        </p>
      )}
    </div>
  )
}