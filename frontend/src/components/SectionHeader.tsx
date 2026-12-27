type SectionHeaderProps = {
  title: string
  description?: string
}

export function SectionHeader({ title, description }: SectionHeaderProps) {
  return (
    <header className="g-section">
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </header>
  )
}
