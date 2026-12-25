import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMe, logout } from '../api/client'
import type { Me } from '../api/types'
import { SignInPage } from '../pages/SignInPage'
import { AuthContext } from './AuthContext'

function FullScreenMessage({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      {children}
    </main>
  )
}

export function AuthGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const meQuery = useQuery({ queryKey: ['me'], queryFn: getMe })

  const signOutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {

      queryClient.setQueryData<Me | null>(['me'], null)
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' })
    },
  })


  if (meQuery.data === undefined) {
    if (meQuery.isError) {
      return (
        <FullScreenMessage>
          <p>{meQuery.error.message}</p>
          <button
            type="button"
            onClick={() => meQuery.refetch()}
            className="rounded-xl bg-white px-4 py-2 font-medium text-zinc-900"
          >
            Try again
          </button>
        </FullScreenMessage>
      )
    }
    return (
      <FullScreenMessage>
        <p className="opacity-70">Loading...</p>
      </FullScreenMessage>
    )
  }

  if (meQuery.data === null) {
    return <SignInPage />
  }

  return (
    <AuthContext.Provider
      value={{
        email: meQuery.data.email,
        signOut: () => signOutMutation.mutate(),
        isSigningOut: signOutMutation.isPending,
        signOutError: signOutMutation.error?.message ?? null,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}