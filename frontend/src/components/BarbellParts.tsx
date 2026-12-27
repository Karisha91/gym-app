// Building blocks shared by Barbell and SetupBarbell.
// `id` is a prefix that is unique per barbell. Gradient ids are global on the page,
// so two barbells with the same ids could pick up each other's gradients.

export type PlateColor = 'lime' | 'mid' | 'deep' | 'coal'

// Every metal and plate color is a vertical gradient with a bright band near the top,
// which makes a flat rectangle look round.
const SHADE_OFFSETS = [0, 0.12, 0.34, 0.5, 0.78, 1]

const SHADES: Record<PlateColor | 'steel', string[]> = {
  steel: ['#50504b', '#96978d', '#f4f5ef', '#bdbeb4', '#65655e', '#383835'],
  lime: ['#6f8210', '#a5c01a', '#e2f777', '#c5e320', '#8fa517', '#55650c'],
  mid: ['#56650d', '#849a17', '#c3dc45', '#a3bd1c', '#6c7d12', '#3d4809'],
  deep: ['#3d4809', '#647512', '#9db32e', '#7f9418', '#4e5a0e', '#2a3206'],
  coal: ['#1d1d1b', '#30302d', '#5a5a54', '#3e3e3a', '#242422', '#131312'],
}

export function BarbellDefs({ id }: { id: string }) {
  return (
    <defs>
      {Object.entries(SHADES).map(([name, colors]) => (
        <linearGradient key={name} id={`${id}-${name}`} x1="0" y1="0" x2="0" y2="1">
          {colors.map((color, index) => (
            <stop key={color} offset={SHADE_OFFSETS[index]} stopColor={color} />
          ))}
        </linearGradient>
      ))}

      {/* Dark left and right edges, drawn on top of a color. */}
      <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#000" stopOpacity="0.42" />
        <stop offset="0.1" stopColor="#fff" stopOpacity="0.2" />
        <stop offset="0.22" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.74" stopColor="#000" stopOpacity="0" />
        <stop offset="0.92" stopColor="#000" stopOpacity="0.22" />
        <stop offset="1" stopColor="#000" stopOpacity="0.5" />
      </linearGradient>

      {/* The crosshatch on the grip. */}
      <pattern id={`${id}-knurl`} width="5" height="5" patternUnits="userSpaceOnUse">
        <path
          d="M0 0L5 5M5 0L0 5"
          stroke="#0a0a09"
          strokeOpacity="0.38"
          strokeWidth="0.9"
        />
      </pattern>
    </defs>
  )
}

type SteelProps = {
  id: string
  x: number
  y: number
  width: number
  height: number
  rx?: number
  rim?: boolean
}

export function Steel({ id, rim = false, ...rect }: SteelProps) {
  return (
    <>
      <rect {...rect} fill={`url(#${id}-steel)`} />
      {rim && <rect {...rect} fill={`url(#${id}-rim)`} />}
    </>
  )
}

type PlateProps = {
  id: string
  color: PlateColor
  x: number
  centerY: number
  width: number
  height: number
}

export function Plate({ id, color, x, centerY, width, height }: PlateProps) {
  const radius = width * 0.2
  const y = centerY - height / 2
  const shape = { x, y, width, height, rx: radius }
  const groove = { y: y + radius, height: height - 2 * radius }

  return (
    <>
      <rect {...shape} fill={`url(#${id}-${color})`} />
      <rect {...shape} fill={`url(#${id}-rim)`} />

      {/* Two grooves, each a dark line with a light line next to it. */}
      {[x + width * 0.3, x + width * 0.7].map((grooveX) => (
        <g key={grooveX}>
          <rect {...groove} x={grooveX} width={1.5} rx={0.7} fill="#000" fillOpacity={0.32} />
          <rect {...groove} x={grooveX + 1.5} width={1} rx={0.5} fill="#fff" fillOpacity={0.2} />
        </g>
      ))}
    </>
  )
}
