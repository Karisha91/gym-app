type StatTileProps = {
  label: string
  // A number, or a short phrase when there is no number yet.
  value: number | string
  unit?: string
}

export function StatTile({ label, value, unit }: StatTileProps) {
  return (
    <div className="g-stat">
      <p className="g-stat-label">{label}</p>
      <p className="g-stat-line">
        <span className={typeof value === 'number' ? 'g-num g-stat-value' : 'g-stat-phrase'}>
          {value}
        </span>
        {unit && <span className="g-stat-unit">{unit}</span>}
      </p>
    </div>
  )
}
