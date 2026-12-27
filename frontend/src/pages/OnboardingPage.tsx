import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiRequestError, generateWorkout, updateProfile } from '../api/client'
import { LATEST_WORKOUT_KEY } from '../api/queryKeys'
import type { Profile } from '../api/types'
import { BackButton } from '../components/BackButton'
import { SetupBarbell } from '../components/SetupBarbell'
import { SignOutButton } from '../components/SignOutButton'
import { DaysStep, EquipmentStep, GoalStep, LengthStep } from '../onboarding/SetupSteps'
import { SetupSummary } from '../onboarding/SetupSummary'
import type { SetupAnswers } from '../onboarding/SetupSummary'
import { LoadingPlanPage } from './LoadingPlanPage'

const SUMMARY = 5

// Title and text of steps 1 to 4 and the summary.
const HEADINGS = [
  { title: 'What are you training for?', text: 'This sets the reps on your main lifts.' },
  { title: 'How many days a week?', text: 'Pick a number you can keep up on a busy week.' },
  { title: 'How long is one session?', text: 'A longer session adds more exercises.' },
  { title: 'What can you use?', text: 'Pick everything you have. None is fine too.' },
  { title: 'Your plan is loaded.', text: 'Check it over, then save it.' },
]

// Long enough for all plates to slide onto the bar.
const MIN_LOADING_MS = 1300

async function loadFirstWorkout() {
  const [workout] = await Promise.all([
    generateWorkout(),
    new Promise((resolve) => setTimeout(resolve, MIN_LOADING_MS)),
  ])
  return workout
}

export function OnboardingPage() {
  const [answers, setAnswers] = useState<SetupAnswers>({
    goal: null,
    daysPerWeek: 3,
    sessionMinutes: 45,
    equipment: [],
  })
  const [step, setStep] = useState(1)
  // True while changing one answer from the summary.
  const [isEditing, setIsEditing] = useState(false)
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')

  const queryClient = useQueryClient()
  const firstWorkout = useMutation({
    mutationFn: loadFirstWorkout,
    onSuccess: (workout, savedProfile: Profile) => {
      queryClient.setQueryData(LATEST_WORKOUT_KEY, workout)
      // App sees that there is a profile now and shows the workout page.
      queryClient.setQueryData(['profile'], savedProfile)
    },
  })
  const save = useMutation({
    mutationFn: updateProfile,
    onSuccess: (savedProfile) => firstWorkout.mutate(savedProfile),
  })

  // When the step changes, start at the top and move focus to the new heading,
  // so that keyboard and screen reader users land in the right place.
  const headingRef = useRef<HTMLHeadingElement>(null)
  const lastStep = useRef(step)
  useEffect(() => {
    if (lastStep.current === step) return
    lastStep.current = step
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [step])

  const savedProfile = save.data
  if (savedProfile) {
    return (
      <LoadingPlanPage
        errorMessage={firstWorkout.error?.message ?? null}
        onRetry={() => firstWorkout.mutate(savedProfile)}
      />
    )
  }

  const isSummary = step === SUMMARY
  const needsGoal = step === 1 && answers.goal === null
  const heading = HEADINGS[step - 1]

  function change(newAnswer: Partial<SetupAnswers>) {
    setAnswers((current) => ({ ...current, ...newAnswer }))
  }

  function goTo(newStep: number, newDirection: 'forward' | 'back', editing = false) {
    setStep(newStep)
    setDirection(newDirection)
    setIsEditing(editing)
    save.reset() // an old save error is no longer relevant
  }

  function handleBack() {
    if (isEditing) goTo(SUMMARY, 'forward')
    else goTo(step - 1, 'back')
  }

  function handleNext() {
    if (isSummary) handleSave()
    else goTo(isEditing ? SUMMARY : step + 1, 'forward')
  }

  function handleSave() {
    if (answers.goal === null) return
    save.mutate({ ...answers, goal: answers.goal, experienceLevel: 'BEGINNER' })
  }

  let buttonText = 'Continue'
  if (needsGoal) buttonText = 'Pick a goal to continue'
  else if (isEditing) buttonText = 'Done'
  else if (isSummary) buttonText = save.isPending ? 'Saving…' : 'Save my plan'

  const fieldErrors =
    save.error instanceof ApiRequestError ? Object.values(save.error.fieldErrors) : []

  return (
    <div className="bg-bg">
      <main className="mx-auto flex min-h-dvh max-w-md flex-col overflow-x-clip pt-5">
        <header className="flex h-12 shrink-0 items-center justify-between px-5">
          {step === 1 && !isEditing ? (
            <SignOutButton errorAlign="left" />
          ) : (
            <BackButton label="Back" onClick={handleBack} disabled={save.isPending} />
          )}
          {!isSummary && <span className="text-sm font-semibold text-soft">{step} of 4</span>}
        </header>

        <div className="pointer-events-none -mb-1.5 -mt-6 shrink-0">
          <SetupBarbell
            loadedPlates={isEditing ? 4 : step - 1}
            clampOn={isSummary}
            label={isSummary ? 'All 4 steps done' : `Step ${step} of 4`}
          />
        </div>

        {/* The key makes React build a new section per step, which restarts the animation. */}
        <section
          key={step}
          className={`mt-5 px-5 ${
            direction === 'forward'
              ? 'motion-safe:animate-step-forward'
              : 'motion-safe:animate-step-back'
          }`}
        >
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="font-heading text-[32px] font-extrabold font-stretch-[116%] leading-[1.1] tracking-[-0.02em] outline-none"
          >
            {heading.title}
          </h1>
          <p className="mt-3 text-base leading-[1.45] text-soft">{heading.text}</p>

          {step === 1 && <GoalStep goal={answers.goal} onChange={(goal) => change({ goal })} />}
          {step === 2 && (
            <DaysStep
              daysPerWeek={answers.daysPerWeek}
              onChange={(daysPerWeek) => change({ daysPerWeek })}
            />
          )}
          {step === 3 && (
            <LengthStep
              daysPerWeek={answers.daysPerWeek}
              sessionMinutes={answers.sessionMinutes}
              onChange={(sessionMinutes) => change({ sessionMinutes })}
            />
          )}
          {step === 4 && (
            <EquipmentStep
              equipment={answers.equipment}
              onChange={(equipment) => change({ equipment })}
            />
          )}
          {isSummary && (
            <SetupSummary
              answers={answers}
              disabled={save.isPending}
              onEdit={(editStep) => goTo(editStep, 'back', true)}
            />
          )}
        </section>

        {/* Sticky: on a short screen the options scroll and the button stays visible. */}
        <div className="sticky bottom-0 mt-auto bg-bg px-5 pb-7 pt-2.5">
          {save.error && (
            <div role="alert" className="mb-3 text-center text-sm text-danger">
              <p>{save.error.message}</p>
              {fieldErrors.map((message) => (
                <p key={message}>{message}</p>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={handleNext}
            disabled={needsGoal || save.isPending}
            className={`h-[58px] w-full rounded-2xl text-lg font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98] ${
              needsGoal ? 'bg-border text-soft' : 'bg-accent text-accent-ink disabled:opacity-60'
            }`}
          >
            {buttonText}
          </button>
        </div>
      </main>
    </div>
  )
}
