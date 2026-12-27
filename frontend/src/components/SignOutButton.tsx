import { useAuth } from '../auth/AuthContext'
import { Button } from './Button'

// For a page that doesn't show the email itself. The page shows signOutError where it has room.
export function SignOutButton() {
  const { email, signOut, isSigningOut } = useAuth()

  return (
    <>
      <span className="sr-only">Signed in as {email}</span>
      <Button onClick={signOut} disabled={isSigningOut}>
        {isSigningOut ? 'Signing out…' : 'Sign out'}
      </Button>
    </>
  )
}
