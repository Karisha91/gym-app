// Lucide icons (ISC licence) on a 24 px grid, drawn in the text colour.
const PATHS = {
  check: 'M20 6 9 17l-5-5',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  'chevron-down': 'm6 9 6 6 6-6',
}

type IconProps = {
  name: keyof typeof PATHS
  size?: number
}

// Hidden from screen readers: the button or text around it says what it means.
export function Icon({ name, size = 20 }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className="block shrink-0"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
