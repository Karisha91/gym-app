import { LIFT_FIRST } from '../engine/timing.ts'
import type { Exercise, Phase } from '../engine/types.ts'
import { tower } from './parts.ts'

const SIDE = { stillPose: 1, shadeFarSide: true } as const
/** One arm and the opposite leg, then the other pair. */
const BOTH_SIDES: readonly Phase[] = [
  { to: 1, seconds: 0.9 },
  { to: 1, seconds: 0.2 },
  { to: 0, seconds: 0.8 },
  { to: 0, seconds: 0.1 },
  { to: 2, seconds: 0.9 },
  { to: 2, seconds: 0.2 },
  { to: 0, seconds: 0.8 },
  { to: 0, seconds: 0.1 },
]
/** A hold: nothing moves but the breath. */
const BREATHING: readonly Phase[] = [
  { to: 1, seconds: 1 },
  { to: 0, seconds: 1 },
]

const PLANK = { bodyAngle: 7.9, neck: -4, handX: 165.6, handY: 3.6, handZ: 17.5 } as const
const plank: Exercise = {
  ...SIDE,
  name: 'Plank',
  timing: BREATHING,
  camera: { kind: 'side', center: [88, 40], span: 216 },
  base: { kind: 'toes', ball: [0, 3, 0] },
  arms: { kind: 'reach', space: 'world', pole: [-1, -1, 0], palm: [1, 0, 0] },
  poses: [{ ...PLANK, breath: 0 }, { ...PLANK, breath: 1 }],
  equipment: [{ kind: 'mat', from: -10, to: 186, halfWidth: 32, hands: true }],
  order: ['mat', 'legL', 'armL', 'torso', 'head', 'legR', 'armR'],
}

const PROPPED = { shin: 5, thigh: 5, handX: 5, handY: 98, handZ: 20, lHandX: 33, lHandY: 138.4, lHandZ: 47.5 } as const
const sidePlank: Exercise = {
  name: 'Side Plank',
  timing: BREATHING,
  // Solved standing up; the camera and the floor are tipped over instead of the body.
  camera: { kind: 'orbit', yaw: 90, pitch: 9, roll: 72.5, center: [92, 28], span: 204 },
  base: { kind: 'standing', footZ: 4, toeOut: 0 },
  arms: { kind: 'reach', space: 'world', pole: [-0.2, 0, 1], leftPole: [0, 0, 1], openHand: [0, 0, 1] },
  poses: [{ ...PROPPED, breath: 0 }, { ...PROPPED, breath: 1 }],
  equipment: [{ kind: 'side-mat', level: -7, from: -180, to: 6, halfWidth: 34 }],
  order: ['floor', 'armL', 'legL', 'legR', 'torso', 'head', 'armR'],
  stillPose: 1,
  shadeFarSide: false,
}

const LYING = { rootX: 0, rootY: 11, lean: -90, neck: 6, toePoint: 0 } as const
const UP = { thighAngle: 180, kneeBend: 90, handX: -45, handY: 72 }
const LEFT_UP = { lThighAngle: 180, lKneeBend: 90, lHandX: -45, lHandY: 72, lHandZ: 17 }
const deadBug: Exercise = {
  ...SIDE,
  name: 'Dead Bug',
  timing: BOTH_SIDES,
  camera: { kind: 'side', center: [-8, 46], span: 216 },
  base: { kind: 'free', footZ: 9.5, kneePole: [0, 1, 0], swinging: ['R', 'L'] },
  arms: { kind: 'reach', space: 'world', pole: [0, 0, 1], openHand: [0, 0, 1] },
  poses: [
    { ...LYING, ...UP, ...LEFT_UP, handZ: 17 },
    { ...LYING, ...UP, ...LEFT_UP, handZ: 17, thighAngle: 97, kneeBend: 5, lHandX: -104, lHandY: 23 },
    { ...LYING, ...UP, ...LEFT_UP, handZ: 17, lThighAngle: 97, lKneeBend: 5, handX: -104, handY: 23 },
  ],
  equipment: [{ kind: 'mat', from: -104, to: 90, halfWidth: 30, hands: false }],
  order: ['mat', 'legL', 'armL', 'torso', 'head', 'legR', 'armR'],
}

const KNEELING = { rootX: 0, rootY: 48, lean: 80, neck: -4, toePoint: 0 } as const
const DOWN = { thighAngle: 0, kneeBend: 102, handX: 52, handY: 3.6, handZ: 18 }
const LEFT_DOWN = { lThighAngle: 0, lKneeBend: 102, lHandX: 52, lHandY: 3.6, lHandZ: 18 }
const birdDog: Exercise = {
  ...SIDE,
  name: 'Bird Dog',
  timing: BOTH_SIDES,
  camera: { kind: 'side', center: [13, 48], span: 230 },
  base: { kind: 'free', footZ: 9.5, kneePole: [1, 0, 0], swinging: ['R', 'L'], kneeling: true },
  arms: { kind: 'reach', space: 'world', pole: [-0.4, 0, 1], palm: [1, 0, 0] },
  poses: [
    { ...KNEELING, ...DOWN, ...LEFT_DOWN },
    { ...KNEELING, ...DOWN, ...LEFT_DOWN, lThighAngle: -84, lKneeBend: 5, handX: 107, handY: 60 },
    { ...KNEELING, ...DOWN, ...LEFT_DOWN, thighAngle: -84, kneeBend: 5, lHandX: 107, lHandY: 60 },
  ],
  equipment: [{ kind: 'mat', from: -88, to: 112, halfWidth: 30, hands: false }],
  order: ['mat', 'legL', 'armL', 'torso', 'head', 'legR', 'armR'],
}

const cableCrunch: Exercise = {
  ...SIDE,
  name: 'Cable Crunch',
  timing: LIFT_FIRST,
  camera: { kind: 'side', center: [14, 96], span: 206 },
  base: { kind: 'free', footZ: 9.5, kneePole: [1, 0, 0], swinging: ['R', 'L'], kneeling: true },
  arms: { kind: 'reach', space: 'chest', pole: [1, -0.9, 0.35], poleOnChest: true, gripAxis: [0, 1, 0] },
  // The hips stay where they are; the spine curls.
  poses: [
    { rootX: 0, rootY: 48, thighAngle: 0, kneeBend: 102, toePoint: 0, lean: 8, lumbar: 4, thoracic: 6, neck: 4, handX: 17, handY: 14, handZ: 10 },
    { rootX: 0, rootY: 48, thighAngle: 0, kneeBend: 102, toePoint: 0, lean: 20, lumbar: 26, thoracic: 34, neck: 14, handX: 17, handY: 14, handZ: 10 },
  ],
  equipment: [
    { kind: 'cable', pulley: [66, 184, 0], to: 'hands' },
    { kind: 'fixture', key: 'tower', tone: 'frame', slabs: [...tower(88, 192), { from: [88, 189], to: [66, 189], r: 2.4, halfWidth: 4 }] },
  ],
  order: ['tower', 'legL', 'armL', 'cable', 'pulley', 'torso', 'head', 'legR', 'attachment', 'armR'],
}

const pallofPress: Exercise = {
  name: 'Pallof Press',
  timing: LIFT_FIRST,
  camera: { kind: 'orbit', yaw: 56, pitch: 7, center: [26, 94], span: 218 },
  base: { kind: 'standing', footZ: 17, toeOut: 10 },
  arms: { kind: 'reach', space: 'world', pole: [-0.3, -1, 0.8], gripAxis: [0, 1, 0] },
  poses: [
    { shin: 9, thigh: 13, lean: 4, neck: -2, handX: 21, handY: 121, handZ: 3.4 },
    { shin: 9, thigh: 13, lean: 4, neck: -2, handX: 60, handY: 124, handZ: 3.4 },
  ],
  equipment: [
    { kind: 'cable', pulley: [22, 122, -92], to: 'hands', grip: 'handle' },
    { kind: 'fixture', key: 'tower', tone: 'frame', slabs: [{ from: [22, 3], to: [22, 176], r: 3.4, halfWidth: 4, z: -101 }, { from: [10, 2], to: [34, 2], r: 2.4, halfWidth: 10, z: -101 }] },
    { kind: 'floor', from: -34, to: 60, halfWidth: 44 },
  ],
  order: ['floor', 'tower', 'pulley', 'legL', 'legR', 'torso', 'head', 'cable', 'armL', 'attachment', 'gripL', 'armR', 'gripR'],
  stillPose: 1,
  shadeFarSide: false,
}

export const CORE: readonly Exercise[] = [plank, sidePlank, deadBug, birdDog, cableCrunch, pallofPress]
