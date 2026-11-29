type SkippedSlotCardProps = {
  position: number
  pattern: string
}

export function SkippedSlotCard({ position, pattern }: SkippedSlotCardProps) {
  return (
    <article className="rounded-3xl border border-dashed border-border bg-surface/50 p-5">
      <header className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-bg text-sm font-bold text-muted">
          {position}
        </span>
        <h2 className="text-lg font-semibold leading-tight text-muted">
          Skipped
        </h2>
      </header>

      <p className="mt-3 text-sm text-muted">
        No {pattern.toLowerCase()} exercise fits your equipment.
      </p>
    </article>
  )
}