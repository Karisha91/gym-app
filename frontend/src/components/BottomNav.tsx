import { Icon } from './Icon'

type BottomNavProps = {
  onWorkout: () => void
  onNewWorkout: () => void
  onProfile: () => void
  isGenerating: boolean
  disabled: boolean
}

// The bar at the bottom of the workout page. The profile has a save button there instead.
export function BottomNav({
  onWorkout,
  onNewWorkout,
  onProfile,
  isGenerating,
  disabled,
}: BottomNavProps) {
  return (
    <nav className="g-nav" aria-label="Main">
      <button type="button" className="g-tab" aria-current="page" onClick={onWorkout}>
        <Icon name="dumbbell" size={22} />
        Workout
      </button>
      <button type="button" className="g-nav-action" onClick={onNewWorkout} disabled={disabled}>
        <Icon name="zap" />
        {isGenerating ? 'Generating…' : 'New workout'}
      </button>
      <button type="button" className="g-tab" onClick={onProfile}>
        <Icon name="user" size={22} />
        Profile
      </button>
    </nav>
  )
}
