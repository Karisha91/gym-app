import { Button } from './Button'

type RestTimerProps = {
  secondsLeft: number
  totalSeconds: number
  onSkip: () => void
}

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

export function RestTimer({ secondsLeft, totalSeconds, onSkip }: RestTimerProps) {
  return (
    <div className="g-rest">
      <div className="g-rest-line">
        <div>
          <p className="g-rest-label">Rest</p>
          <p aria-live="off" className="g-num g-rest-time">
            {formatTime(secondsLeft)}
          </p>
        </div>
        <Button onClick={onSkip}>Skip</Button>
      </div>
      <div className="g-rest-track">
        <div style={{ width: `${(secondsLeft / totalSeconds) * 100}%` }} />
      </div>
    </div>
  )
}
