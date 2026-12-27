import { useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMe, logout } from '../api/client'
import type { Me } from '../api/types'
import { Button } from '../components/Button'
import { FullScreenMessage } from '../components/FullScreenMessage'
import { SignInPage } from '../pages/SignInPage'
import { WelcomePage } from '../pages/WelcomePage'
import { AuthContext } from './AuthContext'

// Which page to show while nobody is signed in.
type SignedOutView = 'welcome' | 'sign-in' | 'sign-in-failed'

// After a failed sign-in the backend sends the browser back to /?login=failed.
function firstSignedOutView(): SignedOutView {
  const login = new URLSearchParams(window.location.search).get('login')
  return login === 'failed' ? 'sign-in-failed' : 'welcome'
}

export function AuthGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [signedOutView, setSignedOutView] = useState<SignedOutView>(firstSignedOutView)
  const meQuery = useQuery({ queryKey: ['me'], queryFn: getMe })

  function showSignedOut() {
    setSignedOutView('welcome')
    queryClient.setQueryData<Me | null>(['me'], null)
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' })
  }

  const signOutMutation = useMutation({ mutationFn: logout, onSuccess: showSignedOut })


  if (meQuery.data === undefined) {
    if (meQuery.isError) {
      return (
        <FullScreenMessage>
          <p role="alert" className="g-error">
            {meQuery.error.message}
          </p>
          <Button variant="primary" onClick={() => meQuery.refetch()}>
            Try again
          </Button>
        </FullScreenMessage>
      )
    }
    return (
      <FullScreenMessage>
        <p>Loading...</p>
      </FullScreenMessage>
    )
  }

  if (meQuery.data === null) {
    if (signedOutView === 'welcome') {
      return <WelcomePage onSignIn={() => setSignedOutView('sign-in')} />
    }
    return (
      <SignInPage
        loginFailed={signedOutView === 'sign-in-failed'}
        onBack={() => setSignedOutView('welcome')}
      />
    )
  }

  return (
    <AuthContext.Provider
      value={{
        email: meQuery.data.email,
        signOut: () => signOutMutation.mutate(),
        isSigningOut: signOutMutation.isPending,
        signOutError: signOutMutation.error?.message ?? null,
        showSignedOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}