import { useLayoutEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getProfile } from './api/client'
import { FullScreenError } from './components/FullScreenError'
import { FullScreenMessage } from './components/FullScreenMessage'
import { OnboardingPage } from './pages/OnboardingPage'
import { ProfilePage } from './pages/ProfilePage'
import { WorkoutPage } from './pages/WorkoutPage'

type View = 'workout' | 'profile'

function App() {
  const profile = useQuery({
    queryKey: ['profile'],
    queryFn: getProfile,
    // During setup, coming back to the app must not end the loading screen early.
    refetchOnWindowFocus: (query) => query.state.data !== null,
  })
  const [view, setView] = useState<View>('workout')

  // Both pages share the browser's one scroll position. So remember where the workout was,
  // open the profile at its top, and go back to the same place afterwards.
  // A layout effect runs before the browser paints, so the page doesn't jump in sight.
  const workoutScrollY = useRef(0)
  useLayoutEffect(() => {
    window.scrollTo(0, view === 'profile' ? 0 : workoutScrollY.current)
  }, [view])

  function openProfile() {
    workoutScrollY.current = window.scrollY
    setView('profile')
  }

  if (profile.isPending) {
    return (
      <FullScreenMessage>
        <p>Loading...</p>
      </FullScreenMessage>
    )
  }

  // Only when there is no profile at all. If a later refresh fails, the profile we have is still
  // good, and the workout must stay on the screen with its unsaved weights and rest timer.
  if (profile.data === undefined) {
    return <FullScreenError message={profile.error.message} onRetry={() => profile.refetch()} />
  }

  // First run: no profile yet.
  if (profile.data === null) {
    return <OnboardingPage />
  }

  return (
    <>
      {/* The workout stays mounted while the profile is open, only hidden.
          That keeps ticked sets, edited weights and the rest timer alive. */}
      <div hidden={view !== 'workout'}>
        <WorkoutPage onEditProfile={openProfile} />
      </div>

      {view === 'profile' && (
        <ProfilePage
          initialProfile={profile.data}
          onSaved={() => setView('workout')}
          onCancel={() => setView('workout')}
        />
      )}
    </>
  )
}

export default App