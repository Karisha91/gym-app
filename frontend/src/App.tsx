import { useQuery } from '@tanstack/react-query'
import { getProfile } from './api/client'
import { WorkoutPage } from './pages/WorkoutPage'
import { ProfilePage } from './pages/ProfilePage'

function App() {
  const profile = useQuery({ queryKey: ['profile'], queryFn: getProfile })

  if (profile.isPending) {
    return (
      <main className="mx-auto min-h-dvh max-w-md px-4 pt-10">
        <p className="mt-20 animate-pulse text-center text-muted">Loading...</p>
      </main>
    )
  }

  if (profile.error) {
    return (
      <main className="mx-auto min-h-dvh max-w-md px-4 pt-10">
        <p className="mt-20 text-center text-danger">{profile.error.message}</p>
      </main>
    )
  }

  if (profile.data === null) {
    return <ProfilePage />
  }

  return <WorkoutPage />
}

export default App