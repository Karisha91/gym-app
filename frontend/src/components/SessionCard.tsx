type SessionCardProps = {
  title: string
  description: string
  // One entry per exercise, in workout order. Each one is an arc of the ring.
  exercises: { setsDone: number; setsTotal: number }[]
}

const RADIUS = 42
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const GAP = 14 // degrees between two arcs

// A circle with one dash is an arc: a dash of this length, then a gap of a full circle.
function arc(degrees: number) {
  return `${(degrees / 360) * CIRCUMFERENCE} ${CIRCUMFERENCE}`
}

export function SessionCard({ title, description, exercises }: SessionCardProps) {
  const done = exercises.reduce((sum, exercise) => sum + exercise.setsDone, 0)
  const total = exercises.reduce((sum, exercise) => sum + exercise.setsTotal, 0)

  const step = 360 / exercises.length
  const gap = exercises.length > 1 ? GAP : 0
  const arcLength = step - gap

  return (
    <section className="g-session">
      <div>
        <h2 className="g-title">{title}</h2>
        <p className="g-session-text">{description}</p>
      </div>

      <div className="g-ring" role="img" aria-label={`${done} of ${total} sets done`}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {exercises.map(({ setsDone, setsTotal }, index) => (
            // -90 degrees, because a circle starts on the right and the ring starts at the top.
            <g key={index} transform={`rotate(${index * step + gap / 2 - 90} 50 50)`}>
              <circle
                className="g-ring-track"
                cx="50"
                cy="50"
                r={RADIUS}
                strokeDasharray={arc(arcLength)}
              />
              {setsDone > 0 && (
                <circle
                  className="g-ring-done"
                  cx="50"
                  cy="50"
                  r={RADIUS}
                  strokeDasharray={arc(arcLength * (setsDone / setsTotal))}
                />
              )}
            </g>
          ))}
        </svg>
        <p aria-hidden="true">
          <span className="g-num">{done}</span>
          <span className="g-ring-total">of {total} sets</span>
        </p>
      </div>
    </section>
  )
}
