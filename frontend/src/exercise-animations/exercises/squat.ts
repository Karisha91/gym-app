import { BAR_ON_BACK, SHOULDER_PAD } from '../engine/machines.ts'
import { LIFT_FIRST, LOWER_FIRST } from '../engine/timing.ts'
import type { ArmRig, Exercise } from '../engine/types.ts'

const SIDE = { timing: LOWER_FIRST, stillPose: 1, shadeFarSide: true } as const
const FIGURE = ['legL', 'armL', 'torso', 'head', 'legR', 'armR'] as const

/** Hands on a bar across the upper back. */
const barOnBack: ArmRig = { kind: 'reach', space: 'chest', pole: [-0.3, -1, 0.3] }
const backGrip = { handX: BAR_ON_BACK.forward, handY: BAR_ON_BACK.up, handZ: 43 }

const gobletSquat: Exercise = {
  ...SIDE,
  name: 'Goblet Squat',
  camera: { kind: 'side', center: [4, 86], span: 196 },
  base: { kind: 'standing', footZ: 16, toeOut: 15 },
  arms: { kind: 'reach', space: 'chest', pole: [0.1, -1, 0.25] },
  poses: [
    { shin: 7, thigh: 6, lean: 5, neck: -4, handX: 18, handY: -10, handZ: 5 },
    { shin: 37, thigh: 88, lean: 34, lumbar: -2, neck: -22, handX: 18, handY: -10, handZ: 5 },
  ],
  equipment: [{ kind: 'goblet-dumbbell' }],
  order: ['legL', 'armL', 'torso', 'head', 'dumbbell', 'armR', 'legR'],
}

const bodyweightSquat: Exercise = {
  ...SIDE,
  name: 'Bodyweight Squat',
  camera: { kind: 'side', center: [12, 86], span: 196 },
  base: { kind: 'standing', footZ: 16, toeOut: 15 },
  arms: { kind: 'free', forearm: 'up', openHand: [0, 1, 0] },
  poses: [
    { shin: 6, thigh: 6, lean: 4, neck: -3, armRaise: 84, armSwing: 90, elbow: 6 },
    { shin: 34, thigh: 88, lean: 40, neck: -26, armRaise: 88, armSwing: 90, elbow: 6 },
  ],
  equipment: [],
  order: FIGURE,
}

const backSquat: Exercise = {
  ...SIDE,
  name: 'Barbell Back Squat',
  camera: { kind: 'side', center: [0, 86], span: 196 },
  base: { kind: 'standing', footZ: 16, toeOut: 15 },
  arms: barOnBack,
  poses: [
    { shin: 8, thigh: 7, lean: 8, neck: -5, ...backGrip },
    { shin: 36, thigh: 87, lean: 45, neck: -28, ...backGrip },
  ],
  equipment: [{ kind: 'barbell', at: 'back', plateRadius: 17 }],
  order: ['plateFar', 'legL', 'armL', 'bar', 'torso', 'head', 'legR', 'armR', 'plateNear', 'hub'],
}

const smithSquat: Exercise = {
  ...SIDE,
  name: 'Smith Machine Squat',
  camera: { kind: 'side', center: [0, 92], span: 208 },
  base: { kind: 'standing', footZ: 16, toeOut: 15, rail: { ...BAR_ON_BACK, x: -14 } },
  arms: barOnBack,
  poses: [
    { shin: 3, thigh: 9, lean: 3, neck: -3, ...backGrip },
    { shin: 24, thigh: 88, lean: 26, neck: -18, ...backGrip },
  ],
  equipment: [
    { kind: 'barbell', at: 'back', plateRadius: 15 },
    {
      kind: 'fixture',
      key: 'rails',
      tone: 'frame',
      slabs: [
        { from: [-14, 2], to: [-14, 182], r: 1.8, halfWidth: 1, z: -46 },
        { from: [-36, 2], to: [10, 2], r: 2, halfWidth: 2, z: -46 },
        { from: [-14, 182], to: [-30, 182], r: 2, halfWidth: 2, z: -46 },
        { from: [-30, 182], to: [-34, 2], r: 2, halfWidth: 2, z: -46 },
      ],
    },
  ],
  order: ['rails', 'plateFar', 'legL', 'armL', 'bar', 'torso', 'head', 'legR', 'armR', 'plateNear', 'hub'],
}

const HACK_LEAN = -28
const hackSquat: Exercise = {
  ...SIDE,
  name: 'Hack Squat',
  camera: { kind: 'side', center: [4, 88], span: 204 },
  base: { kind: 'free', footZ: 15, kneePole: [1, 0.3, 0.1] },
  arms: { kind: 'reach', space: 'chest', pole: [0.4, -1, 0.3], gripAxis: [-0.47, 0.88, 0] },
  // The pelvis slides along a straight rail, parallel to the back pad.
  poses: [
    { rootX: -6, rootY: 100, ballX: 38, ballY: 24, footPitch: -24, lean: HACK_LEAN, neck: 12, handX: 19, handY: 1, handZ: 25 },
    { rootX: 9.4, rootY: 71, ballX: 38, ballY: 24, footPitch: -24, lean: HACK_LEAN, neck: 12, handX: 19, handY: 1, handZ: 25 },
  ],
  equipment: [
    { kind: 'back-sled' },
    {
      kind: 'fixture',
      key: 'rails',
      tone: 'frame',
      slabs: [
        { from: [-62, 176], to: [30, 3], r: 2.4, halfWidth: 3, z: -20 },
        { from: [-58, 168], to: [-58, 3], r: 2.4, halfWidth: 3, z: -20 },
        { from: [-62, 3], to: [62, 3], r: 2.2, halfWidth: 3, z: -20 },
      ],
    },
    {
      kind: 'fixture',
      key: 'footplate',
      tone: 'frame',
      slabs: [{ from: [16, 7.5], to: [52, 23.5], r: 2.4, halfWidth: 24 }],
    },
  ],
  order: ['rails', 'footplate', 'backPad', 'legL', 'sledHandleFar', 'armL', 'torso', 'head', 'legR', 'shoulderPads', 'sledHandles', 'armR'],
}

const D = Math.SQRT1_2
const pressAt = (reach: number) => {
  // The platform slides on 45 degree rails; the feet stay flat on it.
  const [ankleX, ankleY] = [reach * D + 0.5, 34 + reach * D - 0.5]
  return { ballX: ankleX - 12 * D + 5 * D, ballY: ankleY + 12 * D + 5 * D }
}
const legPress: Exercise = {
  ...SIDE,
  name: 'Leg Press',
  // The far side goes back and up here, so the camera sees the side of the platform the feet stand on.
  camera: { kind: 'side', center: [10, 58], span: 176, farShift: [-0.26, 0.14] },
  base: { kind: 'free', footZ: 13, kneePole: [-1, 0.8, 0.1] },
  arms: { kind: 'reach', space: 'world', pole: [-0.4, -1, 0.4] },
  poses: [
    { rootX: 0, rootY: 34, ...pressAt(82.5), footPitch: -135, lean: -58, neck: 18, handX: 4, handY: 22, handZ: 23 },
    { rootX: 0, rootY: 34, ...pressAt(60), footPitch: -135, lean: -58, neck: 18, handX: 4, handY: 22, handZ: 23 },
  ],
  equipment: [
    { kind: 'foot-sled' },
    { kind: 'handles', key: 'handles' },
    {
      kind: 'fixture',
      key: 'seat',
      tone: 'cushion',
      slabs: [
        { from: [-9, 22], to: [-61, 55], r: 3.4, halfWidth: 16 },
        { from: [-7, 21], to: [14, 25], r: 3.4, halfWidth: 16 },
      ],
    },
    {
      kind: 'fixture',
      key: 'rails',
      tone: 'frame',
      slabs: [
        { from: [16, 28], to: [84, 96], r: 2.4, halfWidth: 3, z: -22 },
        { from: [80, 92], to: [80, 3], r: 2.4, halfWidth: 3, z: -22 },
        { from: [-52, 3], to: [84, 3], r: 2.4, halfWidth: 3, z: -22 },
        { from: [-46, 42], to: [-46, 3], r: 2.4, halfWidth: 3, z: -10 },
      ],
    },
  ],
  order: ['rails', 'seat', 'carriage', 'platform', 'legL', 'armL', 'torso', 'head', 'legR', 'handles', 'armR'],
}

const legExtension: Exercise = {
  ...SIDE,
  name: 'Leg Extension',
  timing: LIFT_FIRST,
  camera: { kind: 'side', center: [24, 72], span: 176 },
  base: { kind: 'free', footZ: 9.5, kneePole: [1, 1, 0], swinging: ['R', 'L'] },
  arms: { kind: 'reach', space: 'world', pole: [-1, -0.2, 0.4] },
  poses: [
    { rootX: 0, rootY: 60, thighAngle: 90, kneeBend: 92, toePoint: 8, lean: -10, neck: 8, handX: 8, handY: 49, handZ: 22 },
    { rootX: 0, rootY: 60, thighAngle: 90, kneeBend: 9, toePoint: 4, lean: -10, neck: 8, handX: 8, handY: 49, handZ: 22 },
  ],
  equipment: [
    { kind: 'shin-lever', side: 'front', at: 33 },
    { kind: 'handles', key: 'handles' },
    {
      kind: 'fixture',
      key: 'seat',
      tone: 'cushion',
      slabs: [
        { from: [-8, 47], to: [31, 47], r: 3.6, halfWidth: 16 },
        { from: [-15, 58], to: [-24.5, 110], r: 3.4, halfWidth: 15 },
      ],
    },
    {
      kind: 'fixture',
      key: 'frame',
      tone: 'frame',
      slabs: [
        { from: [10, 43], to: [10, 3], r: 3, halfWidth: 4 },
        { from: [-20, 3], to: [46, 3], r: 2.6, halfWidth: 4 },
        { from: [-13, 46], to: [-22, 88], r: 2.4, halfWidth: 3 },
      ],
    },
  ],
  order: ['frame', 'seat', 'legL', 'armL', 'torso', 'head', 'legR', 'lever', 'pad', 'handles', 'armR'],
}

const reverseLunge: Exercise = {
  ...SIDE,
  name: 'Dumbbell Reverse Lunge',
  camera: { kind: 'side', center: [-22, 86], span: 200 },
  base: { kind: 'free', footZ: 9.5, kneePole: [1, 0, 0] },
  arms: { kind: 'hang', from: 'shoulder', gripAxis: [1, 0, 0] },
  poses: [
    { rootX: 1, rootY: 92.6, ballX: 12, ballY: 3, lBallX: 12, lBallY: 3, lFootPitch: 0, lean: 3, neck: -2, handX: 1, handZ: 27 },
    { rootX: -33, rootY: 56, ballX: 12, ballY: 3, lBallX: -68, lBallY: 3, lFootPitch: 62, lean: 10, neck: -6, handX: 1, handZ: 27 },
  ],
  // The foot is carried back, not dragged.
  via: [{ at: 0.5, pose: { lBallX: -42, lBallY: 9, lFootPitch: 44, rootX: -12, rootY: 82 } }],
  equipment: [{ kind: 'hand-dumbbells', along: 'front-back' }],
  order: ['dumbbellL', 'legL', 'armL', 'torso', 'head', 'legR', 'dumbbellR', 'armR'],
}

const stepUp: Exercise = {
  ...SIDE,
  name: 'Dumbbell Step-Up',
  timing: LIFT_FIRST,
  camera: { kind: 'side', center: [18, 102], span: 232 },
  base: { kind: 'free', footZ: 9.5, kneePole: [1, 0.2, 0] },
  arms: { kind: 'hang', from: 'shoulder', gripAxis: [1, 0, 0] },
  poses: [
    { rootX: 3, rootY: 91, ballX: 48, ballY: 38, lBallX: 12, lBallY: 3, lFootPitch: 6, lean: 13, neck: -6, handX: 0, handZ: 27 },
    { rootX: 38, rootY: 127.4, ballX: 48, ballY: 38, lBallX: 46, lBallY: 38, lFootPitch: 0, lean: 4, neck: -2, handX: 1, handZ: 27 },
  ],
  // Weight shifts over the box first; the trailing foot then lifts clear of its edge.
  via: [{ at: 0.5, pose: { rootX: 24, rootY: 104, lBallX: 17, lBallY: 34, lFootPitch: 36, lean: 19 } }],
  equipment: [
    { kind: 'hand-dumbbells', along: 'front-back' },
    { kind: 'fixture', key: 'box', tone: 'cushion', slabs: [{ from: [33, 32.5], to: [64, 32.5], r: 2, halfWidth: 24, drop: 30 }] },
  ],
  order: ['box', 'dumbbellL', 'legL', 'armL', 'torso', 'head', 'legR', 'dumbbellR', 'armR'],
}

const calfRaise: Exercise = {
  ...SIDE,
  name: 'Bodyweight Calf Raise',
  timing: LIFT_FIRST,
  closeUp: true,
  camera: { kind: 'side', center: [14, 52], span: 122 },
  base: { kind: 'standing', footZ: 10, toeOut: 5 },
  arms: { kind: 'reach', space: 'world', pole: [-0.2, -1, 0.2] },
  poses: [
    { shin: 6, thigh: 0, lean: 2, footPitch: 0, handX: 45, handY: 112, handZ: 15 },
    { shin: 7, thigh: -3, lean: 2, footPitch: 42, handX: 45, handY: 112, handZ: 15 },
  ],
  equipment: [
    { kind: 'handles', key: 'handles' },
    {
      kind: 'fixture',
      key: 'rail',
      tone: 'frame',
      slabs: [
        { from: [45, 112], to: [45, 112], r: 2.2, halfWidth: 26 },
        { from: [45, 112], to: [45, 2], r: 2, halfWidth: 1, z: -26 },
      ],
    },
  ],
  order: ['rail', 'legL', 'armL', 'torso', 'head', 'legR', 'handles', 'armR'],
}

const standingCalfRaise: Exercise = {
  ...SIDE,
  name: 'Standing Calf Raise',
  timing: LIFT_FIRST,
  closeUp: true,
  camera: { kind: 'side', center: [22, 62], span: 140 },
  base: { kind: 'standing', footZ: 10, toeOut: 3, floor: 16, rail: { ...SHOULDER_PAD, x: 11 } },
  arms: { kind: 'reach', space: 'world', pole: [-0.4, -1, 0.4] },
  poses: [
    { shin: 6, thigh: 0, lean: 2, footPitch: -20, handX: 41, handY: 141, handZ: 19 },
    { shin: 6, thigh: 0, lean: 2, footPitch: 38, handX: 41, handY: 141, handZ: 19 },
  ],
  equipment: [
    { kind: 'shoulder-carriage', postX: 62 },
    { kind: 'handles', key: 'handles' },
    { kind: 'fixture', key: 'block', tone: 'cushion', slabs: [{ from: [12, 13], to: [40, 13], r: 2.2, halfWidth: 20, drop: 10.5 }] },
    {
      kind: 'fixture',
      key: 'frame',
      tone: 'frame',
      slabs: [
        { from: [62, 2], to: [62, 200], r: 2.6, halfWidth: 3 },
        { from: [-10, 2], to: [74, 2], r: 2.2, halfWidth: 3 },
        { from: [62, 141], to: [41, 141], r: 1.8, halfWidth: 2, z: 19 },
      ],
    },
  ],
  order: ['frame', 'block', 'legL', 'armL', 'torso', 'head', 'legR', 'carriage', 'shoulderPads', 'handles', 'armR'],
}

const seatedCalfRaise: Exercise = {
  ...SIDE,
  name: 'Seated Calf Raise',
  timing: LIFT_FIRST,
  closeUp: true,
  camera: { kind: 'side', center: [37, 43], span: 106 },
  base: { kind: 'free', footZ: 10, kneePole: [1, 1, 0] },
  arms: { kind: 'reach', space: 'world', pole: [-0.6, -1, 0.5] },
  poses: [
    { rootX: 0, rootY: 60, ballX: 50, ballY: 16, footPitch: -18, lean: 4, neck: -2, handX: 52, handY: 99, handZ: 14 },
    { rootX: 0, rootY: 60, ballX: 50, ballY: 16, footPitch: 34, lean: 4, neck: -2, handX: 52, handY: 99, handZ: 14 },
  ],
  equipment: [
    { kind: 'thigh-lever', pivot: [84, 66], at: 33 },
    { kind: 'handles', key: 'handles' },
    { kind: 'fixture', key: 'seat', tone: 'cushion', slabs: [{ from: [-12, 47], to: [16, 47], r: 3.6, halfWidth: 16 }] },
    { kind: 'fixture', key: 'block', tone: 'cushion', slabs: [{ from: [49, 10.3], to: [66, 10.3], r: 2.2, halfWidth: 20, drop: 5 }] },
    {
      kind: 'fixture',
      key: 'frame',
      tone: 'frame',
      slabs: [
        { from: [2, 43], to: [2, 3], r: 3, halfWidth: 4 },
        { from: [-14, 3], to: [88, 3], r: 2.6, halfWidth: 4 },
        { from: [84, 66], to: [84, 3], r: 2.6, halfWidth: 4 },
        { from: [84, 66], to: [52, 99], r: 1.8, halfWidth: 2, z: -14 },
      ],
    },
  ],
  order: ['frame', 'block', 'seat', 'legL', 'armL', 'torso', 'head', 'legR', 'lever', 'pad', 'handles', 'armR'],
}

export const SQUAT: readonly Exercise[] = [
  gobletSquat, bodyweightSquat, backSquat, smithSquat, hackSquat, legPress,
  legExtension, reverseLunge, stepUp, calfRaise, standingCalfRaise, seatedCalfRaise,
]
