import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiRequestError, updateProfile } from '../api/client'
import type { Goal, Profile, SelectableEquipment, SessionMinutes } from '../api/types'
import { DeleteAccount } from '../components/DeleteAccount'
import { SignOutButton } from '../components/SignOutButton'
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
    <main className="mx-auto min-h-dvh max-w-md px-4 pb-40 pt-10">
      <header className="mb-8">
        <button
          type="button"
          onClick={onCancel}
          className="mb-4 flex h-11 items-center rounded-2xl border border-border bg-surface px-4 text-sm font-semibold transition active:scale-95"
        >
          ← Back
        </button>
        <p className="text-sm font-medium uppercase tracking-widest text-accent">Profile</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Your plan</h1>
        <p className="mt-2 text-muted">Changes apply to your next new workout.</p>
      </header>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-muted">Goal</h2>
        <div className="flex flex-col gap-3">
          {GOALS.map((option) => {
            const selected = goal === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setGoal(option.value)}
                aria-pressed={selected}
                className={`rounded-3xl border-2 p-5 text-left transition active:scale-[0.98] ${
                  selected ? 'border-accent bg-accent/10' : 'border-border bg-surface'
                }`}
              >
                <p className="text-lg font-semibold">{option.title}</p>
                <p className="mt-1 text-sm text-muted">{option.description}</p>
              </button>
            )
          })}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-muted">
          Days per week
        </h2>
        <div className="grid grid-cols-4 gap-3">
          {DAYS.map((days) => {
            const selected = daysPerWeek === days
            return (
              <button
                key={days}
                type="button"
                onClick={() => setDaysPerWeek(days)}
                aria-pressed={selected}
                aria-label={`${days} days per week`}
                className={`rounded-2xl border-2 py-4 text-2xl font-bold tabular-nums transition active:scale-[0.95] ${
                  selected ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface'
                }`}
              >
                {days}
              </button>
            )
          })}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-muted">
          Session length
        </h2>
        <div className="grid grid-cols-5 gap-2">
          {SESSION_MINUTES.map((minutes) => {
            const selected = sessionMinutes === minutes
            return (
              <button
                key={minutes}
                type="button"
                onClick={() => setSessionMinutes(minutes)}
                aria-pressed={selected}
                aria-label={`${minutes} minutes`}
                className={`flex flex-col items-center rounded-2xl border-2 py-3 transition active:scale-[0.95] ${
                  selected ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface'
                }`}
              >
                <span className="text-xl font-bold tabular-nums">{minutes}</span>
                <span className="text-xs text-muted">min</span>
              </button>
            )
          })}
        </div>
        <p className="mt-3 text-center text-sm text-muted">
          {formatWeeklyTime(daysPerWeek, sessionMinutes)}
        </p>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-muted">Equipment</h2>
        <div className="grid grid-cols-2 gap-3">
          {EQUIPMENT.map((option) => {
            const selected = equipment.includes(option.value)
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => toggleEquipment(option.value)}
                aria-pressed={selected}
                className={`rounded-2xl border-2 px-4 py-4 text-left font-semibold transition active:scale-[0.97] ${
                  selected ? 'border-accent bg-accent/10 text-accent' : 'border-border bg-surface'
                }`}
              >
                {option.title}
              </button>
            )
          })}
          <div className="col-span-2 rounded-2xl border-2 border-dashed border-border px-4 py-3 text-sm text-muted">
            Bodyweight · always included
          </div>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-muted">Account</h2>
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setShowPrivacy(true)}
            className="h-11 w-full rounded-2xl border border-border bg-surface text-sm font-semibold transition active:scale-[0.98]"
          >
            Privacy
          </button>
          <SignOutButton errorAlign="left" />
          <DeleteAccount />
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-bg/80 backdrop-blur">
        <div className="mx-auto max-w-md px-4 pb-6 pt-4">
          {save.error && (
            <div className="mb-3 text-center text-sm text-danger" role="alert">
              <p>{save.error.message}</p>
              {fieldErrors.map((message) => (
                <p key={message}>{message}</p>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={save.isPending}
            className="block w-full rounded-2xl bg-accent py-4 text-lg font-semibold text-accent-ink shadow-lg shadow-accent/20 transition active:scale-[0.98] disabled:opacity-60"
          >
            {save.isPending ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </main>
  )
}