import { useId } from 'react'
import { BarbellDefs, Plate, Steel } from './BarbellParts'

// The large, decorative barbell on the welcome and sign-in pages.
export function Barbell({ animate }: { animate: boolean }) {
  const id = useId()

  // Each part slides in a little later than the one before it.
  function slideIn(delaySeconds: number) {
    if (!animate) return {}
    return {
      className: 'motion-safe:animate-plate-load',
      style: { animationDelay: `${delaySeconds}s` },
    }
  }

  return (
    // The rest of the sign-in page, with its error message, needs 29.5rem. The barbell gets what
    // is left, between 6rem and 44% of the screen. Only the screen decides, so it has the same
    // size on both pages. xMinYMid keeps the bar attached to the left edge.
    <svg
      aria-hidden="true"
      viewBox="0 0 390 400"
      preserveAspectRatio="xMinYMid"
      className="fade-bar-end pointer-events-none block max-h-[clamp(6rem,100svh-29.5rem,44svh)] w-full shrink-0"
    >
      <BarbellDefs id={id} />

      {/* Grip, sleeve and the collar between them */}
      <Steel id={id} x={0} y={192.5} width={84} height={15} />
      <rect x="0" y="192.5" width="62" height="15" fill={`url(#${id}-knurl)`} />
      <Steel id={id} x={84} y={186} width={262} height={28} rx={4} />
      <rect x="339" y="186" width="2" height="28" fill="#000" fillOpacity="0.35" />
      <Steel id={id} x={78} y={177} width={9} height={46} rx={2} rim />
      <Steel id={id} x={87} y={182} width={13} height={36} rx={2} rim />

      <g {...slideIn(0.1)}>
        <Plate id={id} color="lime" x={102} centerY={200} width={52} height={328} />
      </g>
      <g {...slideIn(0.28)}>
        <Plate id={id} color="deep" x={156} centerY={200} width={44} height={264} />
      </g>
      <g {...slideIn(0.46)}>
        <Plate id={id} color="coal" x={202} centerY={200} width={34} height={196} />
      </g>

      {/* Clamp */}
      <g {...slideIn(0.64)}>
        <Steel id={id} x={249} y={152} width={8} height={24} rx={4} />
        <Steel id={id} x={239} y={171} width={28} height={58} rx={5} rim />
        <rect x="252" y="175" width="2" height="50" fill="#000" fillOpacity="0.35" />
      </g>
    </svg>
  )
}
