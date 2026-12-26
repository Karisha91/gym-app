import type { Goal, SelectableEquipment, SessionMinutes } from '../api/types'
import {
  DAYS,
  EQUIPMENT,
  GOALS,
  MAX_EXERCISES,
  SESSION_MINUTES,
  formatWeeklyTime,
} from '../profile/options'
import { OptionButton } from './OptionButton'

// The four questions. They keep no answers themselves: OnboardingPage passes in
// the current answer and gets told about a new one.

type GoalStepProps = {
  goal: Goal | null
  onChange: (goal: Goal) => void
}

export function GoalStep({ goal, onChange }: GoalStepProps) {
  return (
    <div className="mt-[30px] flex flex-col gap-3">
      {GOALS.map((option) => {
        const selected = goal === option.value
        return (
          <OptionButton
            key={option.value}
            selected={selected}
            onClick={() => onChange(option.value)}
            className="justify-between gap-3 rounded-[20px] p-[18px] text-left"
          >
            <span className="flex flex-col gap-1">
              <span className="text-xl font-bold leading-tight">{option.title}</span>
              <span className="text-[15px] leading-tight text-soft">{option.description}</span>
            </span>
            <span className={`shrink-0 text-[17px] font-bold ${selected ? 'text-accent' : ''}`}>
              {option.reps}
            </span>
          </OptionButton>
        )
      })}
    </div>
  )
}

type DaysStepProps = {
  daysPerWeek: number
  onChange: (days: number) => void
}

export function DaysStep({ daysPerWeek, onChange }: DaysStepProps) {
  return (
    <div className="mt-[30px] grid grid-cols-2 gap-3">
      {DAYS.map((days) => {
        const selected = daysPerWeek === days
        return (
          <OptionButton
            key={days}
            selected={selected}
            onClick={() => onChange(days)}
            label={`${days} days per week`}
            className="h-[152px] flex-col justify-center gap-0.5 rounded-[20px]"
          >
            <span
              className={`font-heading text-[64px] font-extrabold leading-none font-stretch-[118%] ${selected ? 'text-accent' : ''}`}
            >
              {days}
            </span>
            <span className="text-[15px] text-soft">days</span>
          </OptionButton>
        )
      })}
    </div>
  )
}

type LengthStepProps = {
  daysPerWeek: number
  sessionMinutes: SessionMinutes
  onChange: (minutes: SessionMinutes) => void
}

export function LengthStep({ daysPerWeek, sessionMinutes, onChange }: LengthStepProps) {
  return (
    <>
      <div className="mt-[26px] flex flex-col gap-2.5">
        {SESSION_MINUTES.map((minutes) => {
          const selected = sessionMinutes === minutes
          return (
            <OptionButton
              key={minutes}
              selected={selected}
              onClick={() => onChange(minutes)}
              className="h-16 justify-between rounded-[18px] px-[18px]"
            >
              <span className={`text-[22px] font-bold ${selected ? 'text-accent' : ''}`}>
                {minutes} min
              </span>
              <span className="text-[15px] text-soft">up to {MAX_EXERCISES[minutes]} exercises</span>
            </OptionButton>
          )
        })}
      </div>
      <p className="mt-[18px] text-center text-[15px] leading-tight text-soft">
        {formatWeeklyTime(daysPerWeek, sessionMinutes)}
      </p>
    </>
  )
}

type EquipmentStepProps = {
  equipment: SelectableEquipment[]
  onChange: (equipment: SelectableEquipment[]) => void
}

export function EquipmentStep({ equipment, onChange }: EquipmentStepProps) {
  function toggle(item: SelectableEquipment) {
    onChange(
      equipment.includes(item)
        ? equipment.filter((existing) => existing !== item)
        : [...equipment, item],
    )
  }

  return (
    <>
      <div className="mt-[26px] flex flex-col gap-2.5">
        {EQUIPMENT.map((option) => {
          const selected = equipment.includes(option.value)
          return (
            <OptionButton
              key={option.value}
              selected={selected}
              onClick={() => toggle(option.value)}
              className="min-h-[76px] justify-between gap-3 rounded-[18px] px-[18px] py-2.5 text-left"
            >
              <span className="flex flex-col gap-[3px]">
                <span className="text-lg font-bold leading-tight">{option.title}</span>
                <span className="text-sm leading-tight text-soft">{option.description}</span>
              </span>
              <Checkbox checked={selected} />
            </OptionButton>
          )
        })}
      </div>
      <p className="mt-4 text-center text-[15px] text-soft">
        Bodyweight exercises are always included.
      </p>
    </>
  )
}

// Only a drawing: the button around it already says whether it is pressed.
function Checkbox({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-[26px] shrink-0 items-center justify-center rounded-lg border-2 text-accent-ink ${
        checked ? 'border-accent bg-accent' : 'border-muted'
      }`}
    >
      {checked && (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
    </span>
  )
}
