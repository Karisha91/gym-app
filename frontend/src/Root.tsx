import App from './App'
import { AuthGate } from './auth/AuthGate'
import { PrivacyPage } from './pages/PrivacyPage'

// The privacy page has its own address and is outside AuthGate, so it works without signing in.
export function Root() {
  if (/^\/privacy\/?$/.test(window.location.pathname)) {
    return <PrivacyPage onBack={() => window.location.assign('/')} />
  }

  return (
    <AuthGate>
      <App />
    </AuthGate>
  )
}
