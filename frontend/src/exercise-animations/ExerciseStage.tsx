import { useId, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react'
import type { Ref } from 'react'
import { cachedFrame } from './engine/frameCache.ts'
import type { Frame } from './engine/frameCache.ts'
import { FULL, buildScene } from './engine/scene.ts'
import type { Look } from './engine/scene.ts'
import { COLORS, UNIT, VIEW, projector } from './engine/shapes.ts'
import type { Exercise } from './engine/types.ts'

export type StageHandle = {
  /** Exact moment, for the preview's slow motion and slider. */
  draw: (seconds: number) => void
  /** Nearest prepared moment, for normal playback. */
  play: (seconds: number) => void
}

type ExerciseStageProps = {
  exercise: Exercise
  size: number
  /** Moment of the loop drawn first; later moments go through `ref`. */
  initialTime: number
  look?: Look
  showJoints?: boolean
  ref?: Ref<StageHandle>
}

/** Draws one moment. React renders it once; after that only path data and places change. */
export function ExerciseStage({
  exercise,
  size,
  initialTime,
  look = FULL,
  showJoints = false,
  ref,
}: ExerciseStageProps) {
  const svg = useRef<SVGSVGElement>(null)
  const lightId = useId()
  const { detail } = look
  const view = useMemo(() => projector(exercise.camera), [exercise])
  const first = useMemo(
    () => buildScene(exercise, initialTime, view, { detail }),
    [exercise, initialTime, view, detail],
  )
  const lastTime = useRef(initialTime)

  const draw = useMemo(() => {
    const shown: Frame = { d: [], transform: [], light: NaN }
    const show = (root: SVGSVGElement, { d, transform, light }: Frame) => {
      const nodes = root.querySelectorAll<SVGPathElement>('[data-part]')
      d.forEach((path, i) => {
        if (shown.d[i] !== path) nodes[i].setAttribute('d', path)
        const place = transform[i]
        if (place !== undefined && shown.transform[i] !== place) nodes[i].setAttribute('transform', place)
      })
      if (shown.light !== light) {
        root.querySelector('[data-light]')?.setAttribute('gradientTransform', `rotate(${light})`)
      }
      Object.assign(shown, { d, transform, light })
    }
    const play = (root: SVGSVGElement, seconds: number) =>
      show(root, cachedFrame(exercise, seconds, { detail }))
    const exact = (root: SVGSVGElement, seconds: number) => {
      const scene = buildScene(exercise, seconds, view, { detail })
      show(root, {
        d: scene.shapes.map((shape) => shape.d),
        transform: scene.shapes.map((shape) => shape.transform),
        light: scene.lightAngle,
      })
      const dots = root.querySelectorAll<SVGCircleElement>('[data-dot]')
      if (dots.length === 0) return
      const points = [
        ...Object.values(scene.solved.joints),
        ...scene.contacts.map((contact) => contact.anchor),
      ]
      dots.forEach((dot, i) => {
        const [x, y] = view.project(points[i])
        dot.setAttribute('cx', x.toFixed(2))
        dot.setAttribute('cy', y.toFixed(2))
      })
    }
    return { exact, play }
  }, [exercise, view, detail])

  // Also redraws when the joint overlay is switched on while paused.
  useLayoutEffect(() => {
    if (svg.current) draw.exact(svg.current, lastTime.current)
  }, [draw, showJoints])

  useImperativeHandle(
    ref,
    () => ({
      draw: (seconds) => {
        lastTime.current = seconds
        if (svg.current) draw.exact(svg.current, seconds)
      },
      play: (seconds) => {
        lastTime.current = seconds
        if (svg.current) draw.play(svg.current, seconds)
      },
    }),
    [draw],
  )

  const jointCount = Object.keys(first.solved.joints).length
  return (
    <svg
      ref={svg}
      width={size}
      height={size}
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={`${exercise.name} demonstration`}
      style={{ display: 'block', borderRadius: '8%' }}
    >
      <defs>
        <linearGradient
          id={lightId}
          data-light=""
          gradientUnits="userSpaceOnUse"
          x1={-7}
          y1={-9}
          x2={8}
          y2={9}
          gradientTransform={`rotate(${first.lightAngle})`}
        >
          <stop offset="0" stopColor="#ffe2cc" stopOpacity={0.5} />
          <stop offset="0.45" stopColor="#dba684" stopOpacity={0} />
          <stop offset="1" stopColor="#7d4a36" stopOpacity={0.62} />
        </linearGradient>
      </defs>
      <rect width={VIEW} height={VIEW} rx={16 * UNIT} fill={COLORS.background} />
      {!exercise.order.includes('floor') && <FloorLine exercise={exercise} />}
      {first.shapes.map(({ key, d, fill, opacity, stroke, strokeWidth, transform }) => (
        <path
          key={key}
          data-part={key}
          d={d}
          transform={transform}
          fill={fill === 'url(#light)' ? `url(#${lightId})` : fill}
          fillOpacity={opacity}
          stroke={stroke}
          strokeWidth={stroke && strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          paintOrder="stroke"
        />
      ))}
      {showJoints &&
        Array.from({ length: jointCount + first.contacts.length }, (_, i) => (
          <circle
            key={i}
            data-dot=""
            r={(i < jointCount ? 1.5 : 3.2) * UNIT}
            fill={i < jointCount ? '#f87171' : 'none'}
            stroke={i < jointCount ? 'none' : '#fbbf24'}
            strokeWidth={1.2 * UNIT}
          />
        ))}
    </svg>
  )
}

function FloorLine({ exercise }: { exercise: Exercise }) {
  const [, y] = projector(exercise.camera).project([0, 0, 0])
  return (
    <line
      x1={12 * UNIT}
      x2={VIEW - 12 * UNIT}
      y1={y}
      y2={y}
      stroke={COLORS.line}
      strokeWidth={2 * UNIT}
      strokeLinecap="round"
    />
  )
}
