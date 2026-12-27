import { useLayoutEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiRequestError, updateProfile } from '../api/client'
import type { Goal, Profile, SelectableEquipment, SessionMinutes } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { BackButton } from '../components/BackButton'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { DeleteAccount } from '../components/DeleteAccount'
import { NumberPicker } from '../components/NumberPicker'
import { OptionCard } from '../components/OptionCard'
import { SectionHeader } from '../components/SectionHeader'
import { DAYS, EQUIPMENT, GOALS, SESSION_MINUTES, formatWeeklyTime } from '../profile/options'
import { PrivacyPage } from './PrivacyPage'

type ProfilePageProps = {
  initialProfile: Profile
  onSaved: () => void
  onCancel: () => void
}

export function ProfilePage({ initialProfile, onSaved, onCancel }: ProfilePageProps) {
  const [goal, setGoal] = useState<Goal>(initialProfile.goal)
  const [daysPerWeek, setDaysPerWeek] = useState(initialProfile.daysPerWeek)
  const [sessionMinutes, setSessionMinutes] = useState<SessionMinutes>(
    initialProfile.sessionMinutes,
  )
  const [equipment, setEquipment] = useState<SelectableEquipment[]>(
    initialProfile.equipment,
  )

  const [showPrivacy, setShowPrivacy] = useState(false)

  // The privacy page opens at its top. Going back returns to where it was opened, so the
  // Account section is on the screen again. App does the same for the workout.
  const profileScrollY = useRef(0)
  useLayoutEffect(() => {
    if (!showPrivacy) window.scrollTo(0, profileScrollY.current)
  }, [showPrivacy])

  function openPrivacy() {
    profileScrollY.current = window.scrollY
    setShowPrivacy(true)
  }

  const { email, signOut, isSigningOut, signOutError } = useAuth()
  const queryClient = useQueryClient()

  const save = useMutation({
    mutationFn: updateProfile,
    onSuccess: (savedProfile) => {
      queryClient.setQueryData(['profile'], savedProfile)
      onSaved()
    },
  })

  function toggleEquipment(item: SelectableEquipment) {
    setEquipment((current) =>
      current.includes(item)
        ? current.filter((existing) => existing !== item)
        : [...current, item],
    )
  }

  function handleSave() {
    save.mutate({
      goal,
      experienceLevel: 'BEGINNER',
      daysPerWeek,
      sessionMinutes,
      equipment,
    })
  }

  const fieldErrors =
    save.error instanceof ApiRequestError ? Object.values(save.error.fieldErrors) : []

  // Shown here instead of loading /privacy, so the rest timer and unsaved changes survive.
  if (showPrivacy) {
    return <PrivacyPage onBack={() => setShowPrivacy(false)} />
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-40 pt-5">
      <BackButton label="Back" onClick={onCancel} />
      <h1 className="g-page-title mt-5">Your plan</h1>
      <p className="mt-2 text-soft">Changes apply to your next new workout.</p>

      <section className="mt-6 grid gap-3">
        <SectionHeader title="Goal" />
        {GOALS.map((option) => (
          <OptionCard
            key={option.value}
            selected={goal === option.value}
            title={option.title}
            description={option.description}
            detail={option.reps}
            onClick={() => setGoal(option.value)}
          />
        ))}
      </section>

      <section className="mt-6 grid gap-3">
        <SectionHeader title="Days per week" />
        <NumberPicker
          label="Days per week"
          options={DAYS}
          value={daysPerWeek}
          optionLabel={(days) => `${days} days per week`}
          onChange={setDaysPerWeek}
        />
      </section>

      <section className="mt-6 grid gap-3">
        <SectionHeader
          title="Session length"
          description={formatWeeklyTime(daysPerWeek, sessionMinutes)}
        />
        <NumberPicker
          label="Session length"
          options={SESSION_MINUTES}
          value={sessionMinutes}
          unit="min"
          optionLabel={(minutes) => `${minutes} minutes`}
          onChange={setSessionMinutes}
        />
      </section>

      <section className="mt-6 grid gap-3">
        <SectionHeader title="Equipment" description="Bodyweight is always included." />
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT.map((option) => (
            <Chip
              key={option.value}
              selected={equipment.includes(option.value)}
              onClick={() => toggleEquipment(option.value)}
            >
              {option.title}
            </Chip>
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-3">
        <SectionHeader title="Account" description={email} />
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={signOut} disabled={isSigningOut}>
            {isSigningOut ? 'Signing out…' : 'Sign out'}
          </Button>
          <Button onClick={openPrivacy}>Privacy</Button>
        </div>
        {/* In the normal page flow, so it moves "Delete my account" down and never covers it. */}
        {signOutError && (
          <p role="alert" className="g-error text-sm">
            {signOutError}
          </p>
        )}
        <DeleteAccount />
      </section>

      <div className="fixed inset-x-0 bottom-0 bg-bg">
        <div className="mx-auto max-w-md px-4 pb-4 pt-3">
          {save.error && (
            <div className="g-error mb-3 text-center text-sm" role="alert">
              <p>{save.error.message}</p>
              {fieldErrors.map((message) => (
                <p key={message}>{message}</p>
              ))}
            </div>
          )}
          <Button variant="primary" onClick={handleSave} disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </div>
    </main>
  )
}
