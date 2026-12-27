type SkippedSlotCardProps = {
  position: number
  pattern: string
}

export function SkippedSlotCard({ position, pattern }: SkippedSlotCardProps) {
  return (
    <article className="g-skipped">
      <span className="g-position">{position}</span>
      <div>
        <h2 className="g-title">Skipped</h2>
        <p>No {pattern.toLowerCase()} exercise fits your equipment.</p>
      </div>
    </article>
  )
}
