import { useId } from 'react'
import type { ReactNode } from 'react'
import { BarbellDefs, Plate, Steel } from './BarbellParts'
import type { PlateColor } from './BarbellParts'

const PLATES: { color: PlateColor; x: number; width: number; height: number }[] = [
  { color: 'green', x: 133, width: 40, height: 148 },
  { color: 'mid', x: 175, width: 35, height: 126 },
  { color: 'deep', x: 212, width: 30, height: 104 },
  { color: 'coal', x: 244, width: 26, height: 82 },
]

// A part that is off the bar is still drawn, but invisible and moved to the right.
// That lets a CSS transition slide it on and off.
type SlidingPartProps = {
  name: 'plate' | 'clamp'
  on: boolean
  children: ReactNode
}

function SlidingPart({ name, on, children }: SlidingPartProps) {
  return (
    <g
      data-testid={name}
      className={`[transition:translate_0.5s_cubic-bezier(0.2,0.8,0.2,1),opacity_0.25s_ease-out] motion-reduce:transition-none ${
        on ? '' : 'translate-x-[200px] opacity-0'
      }`}
    >
      {children}
    </g>
  )
}

type SetupBarbellProps = {
  loadedPlates: number
  clampOn: boolean
  label: string
}

// The setup progress bar: one plate per answered question, and the clamp at the end.
export function SetupBarbell({ loadedPlates, clampOn, label }: SetupBarbellProps) {
  const id = useId()

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 390 160"
      className="fade-bar-end pointer-events-none block w-full"
    >
      <BarbellDefs id={id} />
      <ellipse cx="195" cy="80" rx="185" ry="80" fill={`url(#${id}-glow)`} />

      {/* Grip, sleeve and the collar between them */}
      <Steel id={id} x={0} y={75} width={120} height={10} />
      <rect x="0" y="75" width="100" height="10" fill={`url(#${id}-knurl)`} />
      <Steel id={id} x={120} y={70.5} width={230} height={19} rx={3} />
      <rect x="345" y="70.5" width="1.5" height="19" fill="#000" fillOpacity="0.35" />
      <Steel id={id} x={114} y={63} width={7} height={34} rx={2} rim />
      <Steel id={id} x={121} y={67} width={10} height={26} rx={2} rim />

      {PLATES.map((plate, index) => (
        <SlidingPart key={plate.color} name="plate" on={index < loadedPlates}>
          <Plate id={id} centerY={80} {...plate} />
        </SlidingPart>
      ))}

      <SlidingPart name="clamp" on={clampOn}>
        <Steel id={id} x={280} y={50} width={6} height={14} rx={3} />
        <Steel id={id} x={273} y={61} width={20} height={38} rx={4} rim />
        <rect x="282.5" y="64" width="1.5" height="32" fill="#000" fillOpacity="0.35" />
      </SlidingPart>
    </svg>
  )
}
