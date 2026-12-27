import type { Goal, SelectableEquipment, SessionMinutes } from '../api/types'
import { EQUIPMENT, GOALS, MAX_EXERCISES } from '../profile/options'

// What the user has picked so far. The goal is null until they pick one.
export type SetupAnswers = {
  goal: Goal | null
  daysPerWeek: number
  sessionMinutes: SessionMinutes
  equipment: SelectableEquipment[]
}

type SetupSummaryProps = {
  answers: SetupAnswers
  disabled: boolean
  onEdit: (step: number) => void
}

export function SetupSummary({ answers, disabled, onEdit }: SetupSummaryProps) {
  const goalTitle = GOALS.find((option) => option.value === answers.goal)?.title
  const equipmentTitles = EQUIPMENT.filter((option) =>
    answers.equipment.includes(option.value),
  ).map((option) => option.title)

  const rows = [
    { step: 1, name: 'Goal', value: goalTitle },
    { step: 2, name: 'Days', value: `${answers.daysPerWeek} a week` },
    {
      step: 3,
      name: 'Session',
      value: `${answers.sessionMinutes} min, up to ${MAX_EXERCISES[answers.sessionMinutes]} exercises`,
    },
    // Bodyweight is only shown here. The backend adds it, so it is never sent.
    { step: 4, name: 'Equipment', value: [...equipmentTitles, 'Bodyweight'].join(', ') },
  ]

  return (
    <div className="g-card divide-y divide-border py-0">
      {rows.map((row) => (
        <div key={row.step} className="flex min-h-20 items-center justify-between gap-3 py-3">
          <div className="grid">
            <span className="text-sm text-soft">{row.name}</span>
            <span className="g-title">{row.value}</span>
          </div>
          <button
            type="button"
            aria-label={`Edit ${row.name.toLowerCase()}`}
            onClick={() => onEdit(row.step)}
            disabled={disabled}
            className="h-11 min-w-11 shrink-0 rounded-sm px-2 font-semibold text-accent disabled:text-muted"
          >
            Edit
          </button>
        </div>
      ))}
    </div>
  )
}
