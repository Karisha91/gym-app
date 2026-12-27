import { createContext, useContext } from 'react'

export type Auth = {
  email: string
  signOut: () => void
  isSigningOut: boolean
  signOutError: string | null
  // Forgets the user's data in the browser and shows the welcome page.
  showSignedOut: () => void
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('useAuth must be used inside <AuthGate>')
  }
  return value
}