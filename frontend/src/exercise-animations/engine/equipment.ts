import { BONES, SIDES, freeArm, handAxis, signOf } from './skeleton.ts'
import type { Side, Solved } from './skeleton.ts'
import { buildMachine } from './machines.ts'
import { box, cylinder, skin, wire } from './shapes.ts'
import type { Part, Solid } from './shapes.ts'
import type { EquipmentSpec, Exercise } from './types.ts'
import { add, along, scale } from './vec.ts'
import type { Vec3 } from './vec.ts'

/** A place where the body touches something. `body` and `anchor` are worked out separately. */
export type Contact = { key: string; body: Vec3; anchor: Vec3; planted: boolean }
export type Built = { parts: Part[]; contacts: Contact[] }

/** Thickness of a forearm pad plus the forearm, centre to centre. */
const PAD_OFFSET = 5.9
/** Upper end of the pad above the elbow. */
const PAD_TOP = 17
const PAD_BOTTOM = 5
/** How far up the forearm the pad presses. */
const PAD_HEIGHT = 11

export function buildEquipment(spec: EquipmentSpec, exercise: Exercise, solved: Solved): Built {
  const { joints, pose } = solved
  const target = (side: Side) => solved.targets[side]
  const holds = (planted: boolean): Contact[] =>
    SIDES.map((side) => ({
      key: `hand${side}`,
      body: joints[`hand${side}`],
      anchor: target(side),
      planted,
    }))

  switch (spec.kind) {
    case 'barbell':
    case 'fixture':
    case 'handles':
    case 'shin-lever':
    case 'foot-sled':
    case 'back-sled':
    case 'shoulder-carriage':
    case 'thigh-lever':
    case 'cable':
    case 'cross-cables':
    case 'press-lever':
    case 'press-carriage':
    case 'swing-arms':
    case 'assist-station':
    case 'side-mat':
      return buildMachine(spec, exercise, solved, holds)

    case 'goblet-dumbbell': {
      // Hangs straight down from the two hands that cup its top end.
      const top = scale(add(target('R'), target('L')), 0.5)
      return {
        parts: dumbbell('', add(top, [0, -9, 0]), [0, 1, 0]),
        contacts: holds(false),
      }
    }

    case 'hand-dumbbells': {
      const fromFront = exercise.camera.kind === 'orbit'
      return {
        parts: (spec.only ? [spec.only] : SIDES).flatMap((side) => {
          if (spec.along === 'sideways') {
            return dumbbell(side, joints[`hand${side}`], [0, 0, 1], !fromFront)
          }
          if (spec.along !== 'front-back') {
            return dumbbell(side, joints[`hand${side}`], handAxis(exercise, solved, side))
          }
          const axis: Vec3 =
            exercise.arms.kind === 'free'
              ? freeArm(pose, exercise.arms.forearm, side).handle
              : [1, 0, 0]
          return dumbbell(side, joints[`hand${side}`], axis, fromFront)
        }),
        contacts: exercise.arms.kind === 'free' ? [] : holds(false),
      }
    }

    case 'mat':
      return {
        parts: [
          {
            key: 'mat',
            tone: 'floor',
            still: true,
            solids: [box([spec.from, -3, -spec.halfWidth], [spec.to, 0, spec.halfWidth], 1)],
          },
        ],
        contacts: spec.hands ? holds(true) : [],
      }

    case 'floor':
      return {
        parts: [
          {
            key: 'floor',
            tone: 'floor',
            still: true,
            solids: [box([spec.from, -1, -spec.halfWidth], [spec.to, 0, spec.halfWidth], 0.5)],
          },
        ],
        contacts: [],
      }

    case 'pulldown': {
      const center = scale(add(target('R'), target('L')), 0.5)
      const grip = Math.abs(target('R')[2])
      const seatTop = joints.pelvis[1] - 9.6
      const bend = grip + 5
      const end = (s: number): Vec3 => add(center, [0, -5, s * spec.barHalfWidth])
      const [px, py] = spec.pulley
      const [behind, wide] = [-26, 63]
      return {
        parts: [
          {
            // An arch behind the seat, with an arm that carries the pulley over the head.
            key: 'frame',
            tone: 'frame',
            still: true,
            solids: [
              ...[-1, 1].map((s) => box([behind - 3, 0, s * wide - 3], [behind + 3, py + 9, s * wide + 3])),
              box([behind - 3, py + 4, -wide - 3], [behind + 3, py + 10, wide + 3]),
              box([behind, py + 4, -3], [px + 3, py + 9, 3]),
            ],
          },
          { key: 'seatPost', tone: 'frame', still: true, solids: [box([-4, 2, -3], [4, seatTop - 3, 3])] },
          {
            key: 'seat',
            tone: 'cushion',
            still: true,
            solids: [box([-16, seatTop - 6, -15], [20, seatTop, 15], 2.5)],
          },
          {
            key: 'thighPad',
            tone: 'cushion',
            still: true,
            solids: [cylinder([29, seatTop + 22.5, -25], [29, seatTop + 22.5, 25], 5)],
          },
          {
            key: 'padPost',
            tone: 'frame',
            still: true,
            solids: [box([26, 2, -2.5], [31, seatTop + 20, 2.5])],
          },
          { key: 'cable', tone: 'cable', solids: [wire(spec.pulley, center)] },
          { key: 'pulley', tone: 'frame', still: true, solids: [cylinder([px, py, -1.5], [px, py, 1.5], 5)] },
          {
            key: 'bar',
            tone: 'accent',
            solids: [
              skin([add(center, [0, 0, -bend]), 2.2], [add(center, [0, 0, bend]), 2.2]),
              skin([add(center, [0, 0, bend]), 2.2], [end(1), 2.2]),
              skin([add(center, [0, 0, -bend]), 2.2], [end(-1), 2.2]),
            ],
          },
        ],
        contacts: holds(false),
      }
    }

    case 'pec-deck': {
      const seatTop = joints.pelvis[1] - 9.6
      const y = spec.pivotHeight
      const levers = SIDES.map((side) => {
        const s = signOf(side)
        // The machine turns around its own fixed vertical axle, lined up with the shoulder.
        const axle: Vec3 = [shoulderAxle(solved)[0], y, s * BONES.clavicle]
        const swing = ((pose.armSwing ?? 0) * Math.PI) / 180
        const out: Vec3 = [Math.sin(swing), 0, s * Math.cos(swing)]
        const forward: Vec3 = [Math.cos(swing), 0, -s * Math.sin(swing)]
        const raise = ((pose.armRaise ?? 0) * Math.PI) / 180
        const arm = along(axle, out, BONES.upperArm * Math.sin(raise))
        const padTop = along(arm, forward, PAD_OFFSET)
        const elbowHeight = joints[`elbow${side}`][1]
        const at = (height: number): Vec3 => [padTop[0], height, padTop[2]]
        // The lever can come from above or, leaving the face free, from below.
        const join = y > elbowHeight ? elbowHeight + PAD_TOP : elbowHeight + PAD_BOTTOM
        const middle: Vec3 = [arm[0], shoulderAxle(solved)[1] - BONES.upperArm * Math.cos(raise) + PAD_HEIGHT, arm[2]]
        // A flat cushion: broad where the forearm lies, thin in the direction it is pushed.
        const cushion = (height: number, across: number): [Vec3, number] => [along(at(height), out, across), 2]
        const pad = [
          skin(
            cushion(elbowHeight + PAD_BOTTOM, -3.4),
            cushion(elbowHeight + PAD_BOTTOM, 3.4),
            cushion(elbowHeight + PAD_TOP, 3.4),
            cushion(elbowHeight + PAD_TOP, -3.4),
          ),
        ]
        // A stem goes up from the pad and ends in a handle through the fist.
        const hand = joints[`hand${side}`]
        const stem = along(at(hand[1]), forward, 1)
        const handle = [
          skin([at(elbowHeight + PAD_TOP), 1.3], [stem, 1.3]),
          skin([stem, 1.5], [along(hand, forward, -5.5), 1.5]),
        ]
        // The near pad starts in front of the forearm and ends up behind it.
        const yaw = exercise.camera.kind === 'orbit' ? (exercise.camera.yaw * Math.PI) / 180 : 0
        const inFront = forward[0] * Math.sin(yaw) + forward[2] * Math.cos(yaw) > -0.2
        return {
          pads: [
            { key: `padBehind${side}`, tone: 'accent', solids: pad, hidden: inFront },
            { key: `pad${side}`, tone: 'accent', solids: pad, hidden: !inFront },
            { key: `handle${side}`, tone: 'frame', solids: handle },
          ] satisfies Part[],
          lever: {
            key: `lever${side}`,
            // Dark, so arms and pads stand out in a small picture.
            tone: 'cushion',
            solids: [
              skin([axle, 2.6], [at(y), 2.6]),
              skin([at(y), 2.6], [at(join), 2.2]),
            ],
          } satisfies Part,
          contact: {
            key: `forearm${side}`,
            body: along(
              joints[`elbow${side}`],
              freeArm(pose, 'up', side).forearm,
              PAD_HEIGHT,
            ),
            anchor: middle,
            planted: false,
          } satisfies Contact,
        }
      })
      const back = joints.pelvis[0] - 10.5
      return {
        parts: [
          {
            key: 'frame',
            tone: 'frame',
            still: true,
            solids: [
              box([back - 13, 0, -4], [back - 6, y + 5, 4]),
              box([back - 13, y, -BONES.clavicle - 3], [back - 6, y + 5, BONES.clavicle + 3]),
              ...SIDES.map((side) =>
                box(
                  [back - 13, y, signOf(side) * BONES.clavicle - 2.5],
                  [joints.pelvis[0] + 3, y + 5, signOf(side) * BONES.clavicle + 2.5],
                ),
              ),
            ],
          },
          { key: 'seatPost', tone: 'frame', still: true, solids: [box([-4, 0, -3], [4, seatTop - 3, 3])] },
          {
            key: 'seat',
            tone: 'cushion',
            still: true,
            solids: [box([-14, seatTop - 6, -16], [24, seatTop, 16], 2.5)],
          },
          {
            key: 'backPad',
            tone: 'cushion',
            still: true,
            solids: [box([back - 7, seatTop + 4, -15], [back - 1, seatTop + 66, 15], 2.5)],
          },
          ...levers.flatMap(({ pads, lever }) => [lever, ...pads]),
        ],
        contacts: levers.map(({ contact }) => contact),
      }
    }
  }
}

const shoulderAxle = ({ joints }: Solved): Vec3 =>
  scale(add(joints.shoulderR, joints.shoulderL), 0.5)

/**
 * A grip of bare metal between two round heads.
 * `face`: the handle points at the camera, so the end plate is what you see.
 */
function dumbbell(name: string, center: Vec3, axis: Vec3, face = false): Part[] {
  const at = (k: number) => along(center, axis, k)
  const heads: Solid[] = face
    ? [
        // Only the front plate catches the light, so it stands out from the rear one.
        { kind: 'cylinder', from: at(-13), to: at(5), r: 7.5, dim: true },
        cylinder(at(5), at(13), 7.5, true),
      ]
    : [-1, 1].flatMap((end) => [
        cylinder(at(end * 5.2), at(end * 6.8), 5.2),
        cylinder(at(end * 6.8), at(end * 12.6), 7.6),
        cylinder(at(end * 12.6), at(end * 14.2), 5.6),
      ])
  return [
    { key: `bar${name}Grip`, tone: 'metal', solids: face ? [] : [cylinder(at(-6), at(6), 1.9)] },
    { key: `dumbbell${name}`, tone: 'accent', solids: heads },
  ]
}
