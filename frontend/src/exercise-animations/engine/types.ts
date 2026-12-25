import type { Vec3 } from './vec.ts'

/** Every number a key pose may set. Angles are degrees, distances are centimetres. */
export type PoseValues = {
  /** Standing base. Shin tilt (knee forward) and thigh tilt (hip back) from vertical. */
  shin: number
  thigh: number
  /** Toes base: angle of the straight body above the floor. */
  bodyAngle: number

  /** Free base: position of the pelvis, or of the base's `anchor` point. */
  rootX: number
  rootY: number
  /** Ball of the foot. The left foot follows the right one unless its own values are set. */
  ballX: number
  ballY: number
  lBallX: number
  lBallY: number
  /** Heel lift around the ball of the foot. Also used by the standing base. */
  footPitch: number
  lFootPitch: number
  /** Free leg: thigh direction (0 = down, 90 = ahead), knee bend, pointed toes. */
  thighAngle: number
  kneeBend: number
  toePoint: number
  /** The left leg follows the right one unless these are set. */
  lThighAngle: number
  lKneeBend: number

  /** Trunk lean from vertical, forward is positive. */
  lean: number
  /** Extra bend at the two spine joints and the neck, forward is positive. */
  lumbar: number
  thoracic: number
  neck: number
  /** Shoulder-blade movement: up/down and forward/back. */
  shoulderLift: number
  shoulderForward: number
  /** Hand target of the right hand; the left hand mirrors it. */
  handX: number
  handY: number
  handZ: number
  /** Only when the left hand does something else. */
  lHandX: number
  lHandY: number
  lHandZ: number
  /** Free arm: 0 = hanging, 90 = horizontal. */
  armRaise: number
  /** Free arm plane: 0 = straight out to the side, 90 = straight ahead. */
  armSwing: number
  elbow: number
  /** Turns the elbow bend from the rig's direction (0) towards bending upwards (90). */
  elbowUp: number
  /** 0 = breathed out, 1 = a calm breath in. */
  breath: number
}
export type Pose = Partial<PoseValues>

/** A point on the body: from the base of the neck, in chest directions. */
export type ChestPoint = { forward: number; up: number }

/** What holds the body up. Everything else is solved outwards from here. */
export type Base =
  | {
      kind: 'standing'
      footZ: number
      toeOut: number
      /** Keeps one point of the trunk on a vertical rail (Smith machine, calf machine). */
      rail?: ChestPoint & { x: number }
      /** Height the balls of the feet stand on. */
      floor?: number
    }
  | { kind: 'seated'; hip: Vec3; ankle: Vec3; toeOut: number }
  | { kind: 'toes'; ball: Vec3 }
  | {
      kind: 'free'
      footZ: number
      /** Trunk point that rootX/rootY describe. Omit for the pelvis. */
      anchor?: ChestPoint
      /** Where the knees point. */
      kneePole: Vec3
      /** Legs that swing freely instead of reaching for a foot position. */
      swinging?: readonly ('R' | 'L')[]
      /** Swinging legs kneel on the floor: the toes are tucked under while the foot is down. */
      kneeling?: boolean
    }

/** Overhand or underhand on a sideways bar. */
export type Palms = 'over' | 'under'
export type ArmRig =
  /** Two-bone IK to a hand target. `pole` is where the elbow points (right arm). */
  | {
      kind: 'reach'
      space: 'world' | 'chest' | 'hips'
      pole: Vec3
      /** Relaxed open hand with nothing in it: the direction the back of the hand faces. */
      openHand?: Vec3
      /** The pole turns with the chest instead of staying put. */
      poleOnChest?: boolean
      /** Fixed direction of a flat palm. Omit to keep the wrist in line with the forearm. */
      palm?: Vec3
      /** Direction of the handle in the fist. Default: sideways. */
      gripAxis?: Vec3
      palms?: Palms
      /** Where the left elbow points, when that differs. */
      leftPole?: Vec3
      /** Hands that lie flat (`palm`) while the other one grips. Default: both. */
      flatHands?: readonly ('R' | 'L')[]
    }
  /** Nearly straight arms with a weight. handX is where the hands hang; height follows. */
  | { kind: 'hang'; from: 'world' | 'shoulder'; gripAxis?: Vec3; palms?: Palms }
  /** Forward kinematics from armRaise / armSwing / elbow. */
  | { kind: 'free'; forearm: 'up' | 'forward'; gripAxis?: Vec3; openHand?: Vec3; palms?: Palms }

export type Camera =
  /** Side view. Limbs keep their exact length; the far side is only shifted a little. */
  | {
      kind: 'side'
      center: readonly [number, number]
      span: number
      /** Which way the far side is shifted, per cm of depth. Default: right and a little up. */
      farShift?: readonly [number, number]
    }
  /** Orthographic. yaw 90 = from the front, 0 = from the figure's right. */
  | {
      kind: 'orbit'
      yaw: number
      pitch: number
      /** Lays the figure on its side: degrees it is tipped over, head towards the right of the picture. */
      roll?: number
      center: readonly [number, number]
      span: number
    }

type Flat = readonly [number, number]
/** A cushion, plate or beam between two points of the side view. */
export type Slab = {
  from: Flat
  to: Flat
  /** Half its thickness. */
  r: number
  halfWidth: number
  /** Sideways position of its middle. */
  z?: number
  /** Makes it a solid block that reaches this much further down. */
  drop?: number
}

export type EquipmentSpec =
  | { kind: 'goblet-dumbbell' }
  /** `along`: handle runs front to back (arms at the sides) or sideways (in front of the thighs). */
  | { kind: 'hand-dumbbells'; along: 'front-back' | 'sideways' | 'angled' | 'thumb-up'; only?: 'R' }
  | { kind: 'barbell'; at: 'back' | 'hands' | 'hips'; plateRadius: number }
  /** Anything that stands still. One drawn part per key. */
  | { kind: 'fixture'; key: string; tone: 'frame' | 'cushion' | 'floor'; slabs: readonly Slab[] }
  /** Fixed handles to hold on to. */
  | { kind: 'handles'; key: string }
  /** Pad on a lever that turns around the knee. */
  | { kind: 'shin-lever'; side: 'front' | 'back'; at: number }
  /** Platform on straight rails that the feet push away. */
  | { kind: 'foot-sled' }
  /** Back pad on straight rails that the body leans on. */
  | { kind: 'back-sled' }
  /** Pads on the shoulders, on a carriage that slides up and down a post. */
  | { kind: 'shoulder-carriage'; postX: number }
  /** Pad on the thighs at the end of a lever with a fixed pivot. */
  | { kind: 'thigh-lever'; pivot: Flat; at: number }
  /** `grip`: a rope (default), a straight bar, or one handle for both hands. */
  | { kind: 'cable'; pulley: Vec3; to: 'hands' | 'ankle'; grip?: 'rope' | 'bar' | 'handle' }
  /** One cable per hand, from pulleys on both sides. */
  | { kind: 'cross-cables'; pulley: Vec3 }
  /** Handles on rigid arms that turn around a fixed point. */
  | { kind: 'press-lever'; pivot: Flat }
  /** Handles on carriages that slide on upright rails beside the seat. */
  | { kind: 'press-carriage'; rail: Vec3; top: number }
  /** Handles on arms that swing around upright axles above the shoulders. */
  | { kind: 'swing-arms'; height: number }
  /** Pull-up bar with a pad that pushes the knees up. */
  | { kind: 'assist-station'; postX: number }
  /** Exercise mat under a figure that lies on its side. */
  | { kind: 'side-mat'; level: number; from: number; to: number; halfWidth: number }
  /** Exercise mat with the hands planted on it. */
  | { kind: 'mat'; from: number; to: number; halfWidth: number; hands: boolean }
  /** Plain patch of floor, for views from above where a line would not read. */
  | { kind: 'floor'; from: number; to: number; halfWidth: number }
  | { kind: 'pulldown'; pulley: Vec3; barHalfWidth: number }
  | { kind: 'pec-deck'; pivotHeight: number }

export type Phase = { to: number; seconds: number }
/** A pose the movement passes through without stopping, part of the way from pose 0 to pose 1. */
export type Waypoint = { at: number; pose: Pose }

export type Exercise = {
  /** Must equal the name in the database. */
  name: string
  camera: Camera
  base: Base
  arms: ArmRig
  /** Key poses. Playback starts at pose 0. */
  poses: readonly Pose[]
  /** Optional points on the way between pose 0 and pose 1, used in both directions. */
  via?: readonly Waypoint[]
  /** Moves and holds (a phase that stays on its pose is a hold). Must end on pose 0. */
  timing: readonly Phase[]
  equipment: readonly EquipmentSpec[]
  /** Part keys, back to front. */
  order: readonly string[]
  /** Pose shown when the person prefers reduced motion. */
  stillPose: number
  /** The camera looks at the legs only; the rest may be outside the picture. */
  closeUp?: boolean
  /** The forearms come towards the camera, in front of the sleeves. */
  forearmsInFront?: boolean
  /** Front views have no far side. */
  shadeFarSide: boolean
}
