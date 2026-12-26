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
    <div className="mt-[30px] divide-y divide-border rounded-[20px] border border-border bg-surface px-5">
      {rows.map((row) => (
        <div key={row.step} className="flex min-h-[84px] items-center justify-between gap-3 py-4">
          <div className="flex flex-col gap-1">
            <span className="text-sm leading-tight text-soft">{row.name}</span>
            <span className="text-lg font-bold leading-tight">{row.value}</span>
          </div>
          <button
            type="button"
            aria-label={`Edit ${row.name.toLowerCase()}`}
            onClick={() => onEdit(row.step)}
            disabled={disabled}
            className="h-11 min-w-11 shrink-0 rounded-xl px-2 text-[15px] font-semibold text-accent focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
          >
            Edit
          </button>
        </div>
      ))}
    </div>
  )
}
