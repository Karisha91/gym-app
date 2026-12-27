import type { Goal, SelectableEquipment, SessionMinutes } from '../api/types'
import {
  DAYS,
  EQUIPMENT,
  GOALS,
  MAX_EXERCISES,
  SESSION_MINUTES,
  formatWeeklyTime,
} from '../profile/options'
import { NumberPicker } from '../components/NumberPicker'
import { OptionCard } from '../components/OptionCard'

// The four questions. They keep no answers themselves: OnboardingPage passes in
// the current answer and gets told about a new one.

type GoalStepProps = {
  goal: Goal | null
  onChange: (goal: Goal) => void
}

export function GoalStep({ goal, onChange }: GoalStepProps) {
  return (
    <div className="grid gap-3">
      {GOALS.map((option) => (
        <OptionCard
          key={option.value}
          selected={goal === option.value}
          title={option.title}
          description={option.description}
          detail={option.reps}
          onClick={() => onChange(option.value)}
        />
      ))}
    </div>
  )
}

type DaysStepProps = {
  daysPerWeek: number
  onChange: (days: number) => void
}

export function DaysStep({ daysPerWeek, onChange }: DaysStepProps) {
  return (
    <NumberPicker
      large
      label="Days per week"
      options={DAYS}
      value={daysPerWeek}
      unit="days"
      optionLabel={(days) => `${days} days per week`}
      onChange={onChange}
    />
  )
}

type LengthStepProps = {
  daysPerWeek: number
  sessionMinutes: SessionMinutes
  onChange: (minutes: SessionMinutes) => void
}

export function LengthStep({ daysPerWeek, sessionMinutes, onChange }: LengthStepProps) {
  return (
    <div className="grid gap-2">
      {SESSION_MINUTES.map((minutes) => (
        <OptionCard
          key={minutes}
          selected={sessionMinutes === minutes}
          title={`${minutes} min`}
          detail={`up to ${MAX_EXERCISES[minutes]} exercises`}
          onClick={() => onChange(minutes)}
        />
      ))}
      <p className="text-center text-sm text-soft">
        {formatWeeklyTime(daysPerWeek, sessionMinutes)}
      </p>
    </div>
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
    <div className="grid gap-3">
      {EQUIPMENT.map((option) => (
        <OptionCard
          key={option.value}
          selected={equipment.includes(option.value)}
          title={option.title}
          description={option.description}
          onClick={() => toggle(option.value)}
        />
      ))}
      <p className="text-center text-sm text-soft">Bodyweight is always included.</p>
    </div>
  )
}
