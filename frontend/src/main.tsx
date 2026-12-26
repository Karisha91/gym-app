import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
// The wdth version has the width axis, which font-stretch needs.
import '@fontsource-variable/archivo/wdth.css'
import './index.css'
import App from './App'
import { ApiRequestError } from './api/client'
import type { Me } from './api/types'
import { AuthGate } from './auth/AuthGate'

function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiRequestError && error.status === 401
}


function handleUnauthorized(error: unknown) {
  if (isUnauthorized(error)) {
    queryClient.setQueryData<Me | null>(['me'], null)
  }
}

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleUnauthorized }),
  mutationCache: new MutationCache({ onError: handleUnauthorized }),
  defaultOptions: {
    queries: {
      networkMode: 'always',
      
      retry: (failureCount, error) => !isUnauthorized(error) && failureCount < 1,
    },
    mutations: {
      networkMode: 'always',
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthGate>
        <App />
      </AuthGate>
    </QueryClientProvider>
  </StrictMode>,
)