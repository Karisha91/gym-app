import type { ArmRig, ChestPoint, Exercise, Pose } from './types.ts'
import { poseAt } from './timing.ts'
import { add, along, cross, distance, dot, normalize, rad, scale, sub } from './vec.ts'
import type { Vec3 } from './vec.ts'

/** Bone lengths of a figure about 175 cm tall. */
export const BONES = {
  shin: 42,
  thigh: 43,
  hipHalfWidth: 9.5,
  pelvis: 10,
  lumbar: 14,
  thoracic: 26,
  neck: 9,
  head: 8,
  clavicle: 17.5,
  upperArm: 30,
  forearm: 26,
  /** Wrist to the middle of the grip. */
  hand: 7,
} as const

export const ANKLE_HEIGHT = 8
/** A leg that is straight without being locked. */
const STRAIGHT_LEG = BONES.shin + BONES.thigh - 0.05
/** Foot points relative to the ankle, in foot space: [forward, up]. */
export const FOOT = { heel: [-4.5, -4], ball: [12, -5], toe: [18, -5.6] } as const

export type Side = 'R' | 'L'
export const SIDES: readonly Side[] = ['R', 'L']
export const signOf = (side: Side) => (side === 'R' ? 1 : -1)

type SideJoint = 'hip' | 'knee' | 'ankle' | 'heel' | 'ball' | 'toe' | 'shoulder' | 'elbow' | 'wrist' | 'hand'
type CenterJoint = 'pelvis' | 'spine1' | 'spine2' | 'neckBase' | 'skullBase' | 'head'
export type JointName = CenterJoint | `${SideJoint}${Side}`
export type Joints = Record<JointName, Vec3>

/** Local axes of a body part in the sagittal plane. */
export type Frame = { up: Vec3; forward: Vec3 }
export const frameAt = (lean: number): Frame => ({
  up: [Math.sin(rad(lean)), Math.cos(rad(lean)), 0],
  forward: [Math.cos(rad(lean)), -Math.sin(rad(lean)), 0],
})

export type Solved = {
  pose: Pose
  joints: Joints
  hips: Frame
  chest: Frame
  headFrame: Frame
  /** Where the equipment (or the floor) says each hand must be. */
  targets: Record<Side, Vec3>
  /** True if a hand or foot target was too far away to reach. Tests require false. */
  overreach: boolean
}

/**
 * Two-bone IK. The middle joint always bends towards `pole`,
 * so a knee or elbow cannot flip to the other side.
 */
export function bend(root: Vec3, target: Vec3, a: number, b: number, pole: Vec3) {
  const raw = distance(root, target)
  const reach = Math.min(Math.max(raw, Math.abs(a - b) + 1e-6), a + b - 1e-6)
  const direction = normalize(sub(target, root))
  const forward = (a * a + reach * reach - b * b) / (2 * reach)
  const side = normalize(sub(pole, scale(direction, dot(pole, direction))))
  const middle = along(
    along(root, direction, forward),
    side,
    Math.sqrt(Math.max(0, a * a - forward * forward)),
  )
  return { middle, end: along(root, direction, reach), overreach: Math.abs(raw - reach) > 1e-3 }
}

const ARM = BONES.upperArm + BONES.forearm + BONES.hand
/** Hanging arms stay a touch short of locked out. */
const HANG = ARM - 0.35

type Trunk = { points: Record<CenterJoint, Vec3>; hips: Frame; chest: Frame; headFrame: Frame }

/** Forward kinematics up the spine, for a pelvis at the origin. */
function trunkOf(pose: Pose, lean: number): Trunk {
  const hips = frameAt(lean)
  const belly = frameAt(lean + (pose.lumbar ?? 0))
  const chestLean = lean + (pose.lumbar ?? 0) + (pose.thoracic ?? 0)
  const chest = frameAt(chestLean)
  const headFrame = frameAt(chestLean + (pose.neck ?? 0))
  const pelvis: Vec3 = [0, 0, 0]
  const spine1 = along(pelvis, hips.up, BONES.pelvis)
  const spine2 = along(spine1, belly.up, BONES.lumbar)
  const neckBase = along(spine2, chest.up, BONES.thoracic)
  const skullBase = along(neckBase, headFrame.up, BONES.neck)
  const head = along(skullBase, headFrame.up, BONES.head)
  return { points: { pelvis, spine1, spine2, neckBase, skullBase, head }, hips, chest, headFrame }
}

export const chestPoint = (neckBase: Vec3, chest: Frame, { forward, up }: ChestPoint): Vec3 =>
  along(along(neckBase, chest.forward, forward), chest.up, up)

/** Where the ankle is when the foot turns around its ball. */
function ankleOver(ball: Vec3, toes: Vec3, pitch: number) {
  const { forward, up } = footAxes(toes, pitch)
  return along(along(ball, forward, -FOOT.ball[0]), up, -FOOT.ball[1])
}
function footAxes(toes: Vec3, pitch: number): Frame {
  const [s, c] = [Math.sin(rad(pitch)), Math.cos(rad(pitch))]
  return { forward: add(scale(toes, c), [0, -s, 0]), up: add(scale(toes, s), [0, c, 0]) }
}
const FLOOR_BALL = ANKLE_HEIGHT + FOOT.ball[1]

export function solve(exercise: Exercise, seconds: number): Solved {
  const pose = poseAt(exercise, seconds)
  const { base, arms } = exercise
  const joints = {} as Joints
  let overreach = false

  // 1. Root: where the pelvis is, given what holds the body up.
  let trunk = trunkOf(pose, pose.lean ?? 0)
  let pelvis: Vec3
  if (base.kind === 'standing') {
    const floor = (base.floor ?? 0) + FLOOR_BALL
    const ankle = ankleOver([FOOT.ball[0], floor, 0], [1, 0, 0], pose.footPitch ?? 0)
    const legs = (tilt: number): Vec3 => {
      const [shin, thigh] = [rad((pose.shin ?? 0) + tilt), rad((pose.thigh ?? 0) - tilt)]
      return [
        ankle[0] + BONES.shin * Math.sin(shin) - BONES.thigh * Math.sin(thigh),
        ankle[1] + BONES.shin * Math.cos(shin) + BONES.thigh * Math.cos(thigh),
        0,
      ]
    }
    pelvis = legs(0)
    if (base.rail) {
      // Tilt the whole body around the ankles until the guided point is on its rail.
      const guided = sub(add(pelvis, chestPoint(trunk.points.neckBase, trunk.chest, base.rail)), ankle)
      const radius = Math.hypot(guided[0], guided[1])
      const tilt =
        ((Math.asin((base.rail.x - ankle[0]) / radius) - Math.asin(guided[0] / radius)) * 180) / Math.PI
      pelvis = legs(tilt)
      trunk = trunkOf(pose, (pose.lean ?? 0) + tilt)
    }
  } else if (base.kind === 'seated') {
    pelvis = base.hip
  } else if (base.kind === 'toes') {
    // The whole body is one straight piece turning around the balls of the feet.
    const lean = 90 - (pose.bodyAngle ?? 0)
    trunk = trunkOf(pose, lean)
    pelvis = along(ankleOver(base.ball, [1, 0, 0], lean), trunk.hips.up, STRAIGHT_LEG)
  } else {
    pelvis = [pose.rootX ?? 0, pose.rootY ?? 0, 0]
    if (base.anchor) {
      pelvis = sub(pelvis, chestPoint(trunk.points.neckBase, trunk.chest, base.anchor))
    }
  }

  // 2. Trunk and head.
  const { hips, chest, headFrame } = trunk
  for (const name of Object.keys(trunk.points) as CenterJoint[]) {
    joints[name] = add(trunk.points[name], pelvis)
  }

  const targets = {} as Record<Side, Vec3>
  for (const side of SIDES) {
    const s = signOf(side)

    // 3. Legs: IK to feet that stay where they are planted, or a free swing.
    const hip = add(pelvis, [0, 0, s * BONES.hipHalfWidth])
    let knee: Vec3
    let ankle: Vec3
    let toes: Vec3 = [1, 0, 0]
    let pitch = 0
    let flatToes = false
    if (base.kind === 'free' && base.swinging?.includes(side)) {
      const thighAngle = (side === 'L' ? pose.lThighAngle : undefined) ?? pose.thighAngle ?? 0
      const kneeBend = (side === 'L' ? pose.lKneeBend : undefined) ?? pose.kneeBend ?? 0
      const thigh = rad(thighAngle)
      const shin = rad(thighAngle - kneeBend)
      knee = along(hip, [Math.sin(thigh), -Math.cos(thigh), 0], BONES.thigh)
      ankle = along(knee, [Math.sin(shin), -Math.cos(shin), 0], BONES.shin)
      pitch = kneeBend - thighAngle + (pose.toePoint ?? 0)
    } else {
      let target: Vec3
      let kneePole: Vec3
      if (base.kind === 'toes') {
        target = along(hip, hips.up, -STRAIGHT_LEG)
        kneePole = hips.forward
        pitch = 90 - (pose.bodyAngle ?? 0)
        flatToes = true
      } else if (base.kind === 'free') {
        const left = side === 'L'
        const ball: Vec3 = [
          (left ? pose.lBallX : undefined) ?? pose.ballX ?? 0,
          (left ? pose.lBallY : undefined) ?? pose.ballY ?? FLOOR_BALL,
          s * base.footZ,
        ]
        pitch = (left ? pose.lFootPitch : undefined) ?? pose.footPitch ?? 0
        target = ankleOver(ball, toes, pitch)
        kneePole = base.kneePole
        flatToes = pitch > 0
      } else {
        const out = rad(base.toeOut)
        toes = [Math.cos(out), 0, s * Math.sin(out)]
        if (base.kind === 'standing') {
          pitch = pose.footPitch ?? 0
          flatToes = pitch > 0
          const ball = along([0, (base.floor ?? 0) + FLOOR_BALL, s * base.footZ], toes, FOOT.ball[0])
          target = ankleOver(ball, toes, pitch)
          // Knees travel over the toes.
          kneePole = toes
        } else {
          target = [base.ankle[0], base.ankle[1], s * base.ankle[2]]
          kneePole = add(toes, [0, 1, 0])
        }
      }
      const leg = bend(hip, target, BONES.thigh, BONES.shin, kneePole)
      overreach ||= leg.overreach
      knee = leg.middle
      ankle = leg.end
    }
    joints[`hip${side}`] = hip
    joints[`knee${side}`] = knee
    joints[`ankle${side}`] = ankle
    const foot = footAxes(toes, pitch)
    for (const point of ['heel', 'ball', 'toe'] as const) {
      joints[`${point}${side}`] = along(along(ankle, foot.forward, FOOT[point][0]), foot.up, FOOT[point][1])
    }
    if (flatToes) {
      // The toes stay flat on the floor while the rest of the foot stands up.
      joints[`toe${side}`] = add(along(joints[`ball${side}`], toes, FOOT.toe[0] - FOOT.ball[0]), [
        0,
        FOOT.toe[1] - FOOT.ball[1],
        0,
      ])
    }

    if (base.kind === 'free' && base.kneeling) {
      // Tucked toes straighten out as the foot leaves the floor.
      const ball = joints[`ball${side}`]
      const up = Math.min(1, Math.max(0, (ball[1] - FLOOR_BALL) / 30))
      const lifted = up * up * (3 - 2 * up)
      const free = sub(joints[`toe${side}`], ball)
      const flat = add(scale(toes, FOOT.toe[0] - FOOT.ball[0]), [0, FOOT.toe[1] - FOOT.ball[1], 0])
      const way = normalize(add(scale(free, lifted), scale(flat, 1 - lifted)))
      joints[`toe${side}`] = along(ball, way, Math.hypot(flat[0], flat[1]))
    }

    // 4. Shoulder: a fixed-length collarbone that can lift and reach forward.
    const lift = rad(pose.shoulderLift ?? 0)
    const reach = rad(pose.shoulderForward ?? 0)
    const collar = along(joints.neckBase, chest.up, -4)
    const shoulder = add(
      along(
        along(collar, chest.up, BONES.clavicle * Math.sin(lift)),
        chest.forward,
        BONES.clavicle * Math.cos(lift) * Math.sin(reach),
      ),
      [0, 0, s * BONES.clavicle * Math.cos(lift) * Math.cos(reach)],
    )
    joints[`shoulder${side}`] = shoulder

    // 5. Arms.
    let elbow: Vec3
    let wrist: Vec3
    let hand: Vec3
    if (arms.kind === 'free') {
      const { upper, forearm } = freeArm(pose, arms.forearm, side)
      elbow = along(shoulder, upper, BONES.upperArm)
      wrist = along(elbow, forearm, BONES.forearm)
      hand = along(wrist, forearm, BONES.hand)
      targets[side] = hand
    } else {
      const own = side === 'L'
      const x = (own ? pose.lHandX : undefined) ?? pose.handX ?? 0
      const y = (own ? pose.lHandY : undefined) ?? pose.handY ?? 0
      const z = s * ((own ? pose.lHandZ : undefined) ?? pose.handZ ?? 0)
      let target: Vec3
      if (arms.kind === 'hang') {
        const at = arms.from === 'shoulder' ? shoulder[0] + x : x
        const drop = Math.sqrt(HANG ** 2 - (at - shoulder[0]) ** 2 - (z - shoulder[2]) ** 2)
        target = [at, shoulder[1] - drop, z]
      } else if (arms.space === 'world') {
        target = [x, y, z]
      } else {
        const [origin, frame] = arms.space === 'chest' ? [joints.neckBase, chest] : [pelvis, hips]
        const point = along(along(origin, frame.forward, x), frame.up, y)
        target = [point[0], point[1], z]
      }
      targets[side] = target
      let pole: Vec3 = [-1, 0, s * 0.3]
      if (arms.kind === 'reach') {
        const [forward, up, out] = (side === 'L' && arms.leftPole) || arms.pole
        pole = arms.poleOnChest
          ? add(add(scale(chest.forward, forward), scale(chest.up, up)), [0, 0, s * out])
          : [forward, up, s * out]
      }
      if (arms.kind === 'reach' && arms.palm && isFlat(arms, side)) {
        const palm = normalize([arms.palm[0], arms.palm[1], s * arms.palm[2]])
        const arm = bend(shoulder, along(target, palm, -BONES.hand), BONES.upperArm, BONES.forearm, pole)
        overreach ||= arm.overreach
        elbow = arm.middle
        wrist = arm.end
        hand = along(wrist, palm, BONES.hand)
      } else {
        const arm = bend(shoulder, target, BONES.upperArm, BONES.forearm + BONES.hand, pole)
        overreach ||= arm.overreach
        elbow = arm.middle
        hand = arm.end
        wrist = along(elbow, normalize(sub(hand, elbow)), BONES.forearm)
      }
    }
    joints[`elbow${side}`] = elbow
    joints[`wrist${side}`] = wrist
    joints[`hand${side}`] = hand
  }

  return { pose, joints, hips, chest, headFrame, targets, overreach }
}

/** Does this hand lie flat on something? */
export const isFlat = (arms: ArmRig, side: Side) =>
  arms.kind === 'reach' && arms.palm !== undefined && (arms.flatHands ?? SIDES).includes(side)

/** Direction of the handle in the fist, pointing to the thumb side where the palms face each other. */
export function handAxis({ equipment, arms }: Exercise, { pose, joints: j }: Solved, side: Side): Vec3 {
  const s = signOf(side)
  if (equipment.some(({ kind }) => kind === 'pec-deck')) {
    // The handles of a pec deck turn with the arms.
    const swing = rad(pose.armSwing ?? 0)
    return [Math.cos(swing), 0, -s * Math.sin(swing)]
  }
  for (const spec of equipment) {
    if (spec.kind !== 'hand-dumbbells') continue
    // Half way between palms forward and palms facing each other.
    if (spec.along === 'angled') return [Math.sin(rad(50)), 0, s * Math.cos(rad(50))]
    if (spec.along === 'thumb-up') return normalize(cross([0, 0, 1], sub(j[`hand${side}`], j[`elbow${side}`])))
  }
  return arms.gripAxis ?? [0, 0, 1]
}

export function freeArm(pose: Pose, bendTowards: 'up' | 'forward', side: Side) {
  const s = signOf(side)
  const raise = rad(pose.armRaise ?? 0)
  const swing = rad(pose.armSwing ?? 0)
  const flex = rad(pose.elbow ?? 0)
  const out: Vec3 = [Math.sin(swing), 0, s * Math.cos(swing)]
  const upper: Vec3 = add(scale(out, Math.sin(raise)), [0, -Math.cos(raise), 0])
  const forward: Vec3 = [Math.cos(swing), 0, -s * Math.sin(swing)]
  const upwards: Vec3 = add(scale(out, Math.cos(raise)), [0, Math.sin(raise), 0])
  const turn = rad(pose.elbowUp ?? 0)
  const towards: Vec3 =
    bendTowards === 'up' ? upwards : add(scale(forward, Math.cos(turn)), scale(upwards, Math.sin(turn)))
  const forearm = add(scale(upper, Math.cos(flex)), scale(towards, Math.sin(flex)))
  /** Something held in the fist points front to back; the wrist evens out half of the forearm's tilt. */
  const handle = normalize(sub([1, 0, 0], scale(forearm, forearm[0] / 2)))
  return { upper, forearm, handle, out }
}
