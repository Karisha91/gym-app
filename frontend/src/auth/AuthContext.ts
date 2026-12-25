import { createContext, useContext } from 'react'

export type Auth = {
  email: string
  signOut: () => void
  isSigningOut: boolean
  signOutError: string | null
}

export const AuthContext = createContext<Auth | null>(null)

export function useAuth(): Auth {
  const value = useContext(AuthContext)
  if (!value) {
    throw new Error('useAuth must be used inside <AuthGate>')
  }
  return value
}