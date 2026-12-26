import { buildEquipment } from './equipment.ts'
import type { Contact } from './equipment.ts'
import { realisticFigure } from './realistic/body.ts'
import type { Detail, Shape } from './realistic/body.ts'
import { drawEquipment } from './realistic/props.ts'
import { projector } from './shapes.ts'
import type { Part, Projector } from './shapes.ts'
import { SIDES, solve } from './skeleton.ts'
import type { Side, Solved } from './skeleton.ts'
import type { Exercise } from './types.ts'
import type { Vec3 } from './vec.ts'

export type Scene = {
  solved: Solved
  contacts: Contact[]
  /** Back to front. Same keys in the same order for every moment of the loop. */
  shapes: Shape[]
  /** Turns the light on the head drawing back to its fixed direction. */
  lightAngle: number
}
/** `small` leaves out details that nobody can see in a small picture. */
export type Look = { detail: Detail }
export const FULL: Look = { detail: 'full' }
export const SMALL: Look = { detail: 'small' }

/** Equipment names used in an exercise's `order` that stand for several drawn pieces. */
const GROUPS: Record<string, readonly string[]> = {
  dumbbell: ['barGrip', 'dumbbell'],
  dumbbellL: ['barLGrip', 'dumbbellL'],
  dumbbellR: ['barRGrip', 'dumbbellR'],
}

/** Where the ball of the foot should be, worked out without the solver's leg. */
function footSpot({ base }: Exercise, { joints, pose }: Solved, side: Side): Vec3 {
  const z = side === 'R' ? 1 : -1
  if (base.kind === 'toes') return [base.ball[0], base.ball[1], joints[`hip${side}`][2]]
  if (base.kind === 'free') {
    const left = side === 'L'
    return [
      (left ? pose.lBallX : undefined) ?? pose.ballX ?? 0,
      (left ? pose.lBallY : undefined) ?? pose.ballY ?? 3,
      z * base.footZ,
    ]
  }
  const out = (base.toeOut * Math.PI) / 180
  const [forward, sideways] = [12 * Math.cos(out), z * 12 * Math.sin(out)]
  return base.kind === 'standing'
    ? [forward, (base.floor ?? 0) + 3, z * base.footZ + sideways]
    : [base.ankle[0] + forward, base.ankle[1] - 5, z * base.ankle[2] + sideways]
}

const stillShapes = new WeakMap<Exercise, Map<string, Shape[]>>()
function drawOnce(exercise: Exercise, key: string, draw: () => Shape[]) {
  let drawn = stillShapes.get(exercise)
  if (!drawn) {
    drawn = new Map()
    stillShapes.set(exercise, drawn)
  }
  let shapes = drawn.get(key)
  if (!shapes) {
    shapes = draw()
    drawn.set(key, shapes)
  }
  return shapes
}

export function buildScene(
  exercise: Exercise,
  seconds: number,
  view: Projector = projector(exercise.camera),
  look: Look = FULL,
): Scene {
  const solved = solve(exercise, seconds)
  const built = exercise.equipment.map((spec) => buildEquipment(spec, exercise, solved))
  // Feet: planted ones must not move; a stepping foot must follow its own target.
  const feet = SIDES.flatMap((side): Contact[] => {
    const { base, poses } = exercise
    const ball = solved.joints[`ball${side}`]
    if (base.kind !== 'free') {
      return [{ key: `foot${side}`, body: ball, anchor: footSpot(exercise, solved, side), planted: true }]
    }
    if (base.swinging?.includes(side)) return []
    const stays = poses.every((pose) =>
      side === 'L' && pose.lBallX !== undefined
        ? pose.lBallX === poses[0].lBallX && pose.lBallY === poses[0].lBallY
        : pose.ballX === poses[0].ballX && pose.ballY === poses[0].ballY,
    )
    return [{ key: `foot${side}`, body: ball, anchor: footSpot(exercise, solved, side), planted: stays }]
  })

  const equipment = built.flatMap((item) => item.parts)
  const contacts = [...feet, ...built.flatMap((item) => item.contacts)]

  const { groups, lightAngle } = realisticFigure(solved, exercise, view, look.detail)
  const drawn = new Map(equipment.map((part) => [part.key, part]))
  const shapes = exercise.order.flatMap((name) => {
    const figure = groups.get(name)
    if (figure) return figure
    return (GROUPS[name] ?? [name]).flatMap((key) => {
      const part = drawn.get(key)
      if (!part) throw new Error(`${exercise.name}: unknown part "${key}" in order`)
      const draw = () => shown(part, drawEquipment(part, view, look.detail))
      return part.still ? drawOnce(exercise, `${key} ${look.detail}`, draw) : draw()
    })
  })
  return { solved, contacts, shapes, lightAngle }
}

const shown = ({ hidden }: Part, shapes: Shape[]) => (hidden ? shapes.map((shape) => ({ ...shape, d: '' })) : shapes)
