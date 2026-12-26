import { BAR_ON_HIPS } from '../engine/machines.ts'
import { LIFT_FIRST, LOWER_FIRST } from '../engine/timing.ts'
import type { Exercise } from '../engine/types.ts'

const SIDE = { timing: LOWER_FIRST, stillPose: 1, shadeFarSide: true } as const

const deadlift: Exercise = {
  ...SIDE,
  name: 'Barbell Deadlift',
  timing: LIFT_FIRST,
  stillPose: 0,
  camera: { kind: 'side', center: [0, 86], span: 196 },
  base: { kind: 'standing', footZ: 12, toeOut: 8 },
  arms: { kind: 'hang', from: 'world' },
  // The bar goes straight up over the middle of the foot; plates start on the floor.
  poses: [
    { shin: 13, thigh: 74, lean: 58, neck: -14, handX: 10.5, handZ: 25 },
    { shin: 4, thigh: 4, lean: 0, neck: 0, handX: 10.5, handZ: 25 },
  ],
  // Knees move out of the way first, then the hips come through.
  via: [{ at: 0.45, pose: { shin: 2.5, thigh: 42, lean: 49, neck: -12 } }],
  equipment: [{ kind: 'barbell', at: 'hands', plateRadius: 22.5 }],
  order: ['plateFar', 'legL', 'armL', 'torso', 'head', 'legR', 'bar', 'armR', 'plateNear', 'hub'],
}

const romanianDeadlift: Exercise = {
  ...SIDE,
  name: 'Romanian Deadlift',
  camera: { kind: 'side', center: [0, 86], span: 196 },
  base: { kind: 'standing', footZ: 11, toeOut: 5 },
  arms: { kind: 'hang', from: 'world' },
  poses: [
    { shin: 6, thigh: 7, lean: 3, neck: -2, handX: 11, handZ: 25 },
    { shin: 4, thigh: 37, lean: 72, neck: -10, handX: 10, handZ: 25 },
  ],
  equipment: [{ kind: 'barbell', at: 'hands', plateRadius: 17 }],
  order: ['plateFar', 'legL', 'armL', 'torso', 'head', 'legR', 'bar', 'armR', 'plateNear', 'hub'],
}

const dumbbellRomanianDeadlift: Exercise = {
  ...SIDE,
  name: 'Dumbbell Romanian Deadlift',
  camera: { kind: 'side', center: [0, 86], span: 196 },
  base: { kind: 'standing', footZ: 11, toeOut: 5 },
  arms: { kind: 'hang', from: 'world' },
  poses: [
    { shin: 6, thigh: 7, lean: 3, neck: -2, handX: 18, handZ: 15 },
    { shin: 4, thigh: 37, lean: 70, neck: -10, handX: 16, handZ: 15 },
  ],
  equipment: [{ kind: 'hand-dumbbells', along: 'sideways' }],
  order: ['legL', 'dumbbellL', 'armL', 'torso', 'head', 'legR', 'armR', 'dumbbellR'],
}

const hipThrust: Exercise = {
  ...SIDE,
  name: 'Barbell Hip Thrust',
  timing: LIFT_FIRST,
  camera: { kind: 'side', center: [-2, 50], span: 180 },
  // The upper back rests on the edge of the bench and turns there.
  base: { kind: 'free', footZ: 13, anchor: { forward: -10.5, up: -19 }, kneePole: [0.6, 1, 0.1] },
  arms: { kind: 'reach', space: 'hips', pole: [-0.5, -0.3, 0.8] },
  poses: [
    { rootX: -38, rootY: 43, ballX: 53, ballY: 3, lean: -48, neck: 20, handX: BAR_ON_HIPS.forward, handY: BAR_ON_HIPS.up, handZ: 26 },
    { rootX: -38, rootY: 43, ballX: 53, ballY: 3, lean: -91, neck: 40, handX: BAR_ON_HIPS.forward, handY: BAR_ON_HIPS.up, handZ: 26 },
  ],
  equipment: [
    { kind: 'barbell', at: 'hips', plateRadius: 17 },
    { kind: 'fixture', key: 'bench', tone: 'cushion', slabs: [{ from: [-68, 38.5], to: [-41, 38.5], r: 4, halfWidth: 30 }] },
    {
      kind: 'fixture',
      key: 'legs',
      tone: 'frame',
      slabs: [
        { from: [-54, 34], to: [-54, 2], r: 2.4, halfWidth: 3 },
        { from: [-66, 2], to: [-42, 2], r: 2, halfWidth: 12 },
      ],
    },
  ],
  order: ['legs', 'bench', 'plateFar', 'legL', 'armL', 'torso', 'head', 'legR', 'bar', 'armR', 'plateNear', 'hub'],
}

const gluteBridge: Exercise = {
  ...SIDE,
  name: 'Glute Bridge',
  timing: LIFT_FIRST,
  camera: { kind: 'side', center: [-12, 38], span: 182 },
  // Shoulders stay on the floor.
  base: { kind: 'free', footZ: 12, anchor: { forward: -10.4, up: -4 }, kneePole: [0.4, 1, 0] },
  arms: { kind: 'reach', space: 'world', pole: [0, -0.3, 1], palm: [1, 0, 0] },
  poses: [
    { rootX: -49, rootY: 0.4, ballX: 53, ballY: 3, lean: -90, neck: 4, handX: -1, handY: 3.4, handZ: 27 },
    { rootX: -49, rootY: 0.4, ballX: 53, ballY: 3, lean: -121, neck: 32, handX: -1, handY: 3.4, handZ: 27 },
  ],
  equipment: [{ kind: 'mat', from: -90, to: 66, halfWidth: 32, hands: true }],
  order: ['mat', 'legL', 'armL', 'torso', 'head', 'legR', 'armR'],
}

const backExtension: Exercise = {
  ...SIDE,
  name: 'Back Extension',
  timing: LOWER_FIRST,
  camera: { kind: 'side', center: [-2, 78], span: 188 },
  // Legs are fixed on a 45 degree bench; only the hips move.
  base: { kind: 'free', footZ: 9.5, kneePole: [1, -1, 0] },
  // Arms crossed over the chest.
  arms: { kind: 'reach', space: 'chest', pole: [0.5, -1, 0.7], poleOnChest: true, openHand: [1, 0.3, 0] },
  poses: [
    { rootX: 0, rootY: 78, ballX: -55, ballY: 6.2, footPitch: 45, lean: 46, neck: -2, handX: 14, handY: -13, handZ: -9 },
    { rootX: 0, rootY: 78, ballX: -55, ballY: 6.2, footPitch: 45, lean: 116, neck: -4, handX: 14, handY: -13, handZ: -9 },
  ],
  equipment: [
    { kind: 'fixture', key: 'pads', tone: 'cushion', slabs: [{ from: [4, 63], to: [-14, 45], r: 4.4, halfWidth: 17 }] },
    {
      kind: 'fixture',
      key: 'frame',
      tone: 'frame',
      slabs: [
        { from: [-3, 52], to: [20, 2], r: 2.6, halfWidth: 4 },
        { from: [-5, 50], to: [-52, 2], r: 2.6, halfWidth: 4 },
        { from: [-74, 3], to: [-66, 30], r: 2, halfWidth: 3 },
        { from: [-76, 2], to: [28, 2], r: 2.2, halfWidth: 5 },
      ],
    },
    { kind: 'fixture', key: 'heelPad', tone: 'cushion', slabs: [{ from: [-64, 30], to: [-64, 30], r: 4.2, halfWidth: 17 }] },
    { kind: 'fixture', key: 'footplate', tone: 'frame', slabs: [{ from: [-71, 17], to: [-54, 0], r: 1.8, halfWidth: 17 }] },
  ],
  order: ['frame', 'footplate', 'pads', 'legL', 'armL', 'torso', 'head', 'legR', 'heelPad', 'armR'],
}

const pullThrough: Exercise = {
  ...SIDE,
  name: 'Cable Pull-Through',
  camera: { kind: 'side', center: [-22, 84], span: 196 },
  base: { kind: 'standing', footZ: 19, toeOut: 10 },
  arms: { kind: 'hang', from: 'world' },
  poses: [
    { shin: 6, thigh: 7, lean: 2, neck: -1, handX: 13, handZ: 3 },
    { shin: 8, thigh: 48, lean: 83, neck: -16, handX: -22, handZ: 3 },
  ],
  equipment: [
    { kind: 'cable', pulley: [-98, 22, 0], to: 'hands' },
    {
      kind: 'fixture',
      key: 'tower',
      tone: 'frame',
      slabs: [
        { from: [-106, 3], to: [-106, 172], r: 3.4, halfWidth: 5 },
        { from: [-112, 2], to: [-88, 2], r: 2.4, halfWidth: 14 },
      ],
    },
  ],
  order: ['tower', 'legL', 'armL', 'cable', 'pulley', 'torso', 'head', 'attachment', 'armR', 'legR'],
}

const gluteKickback: Exercise = {
  ...SIDE,
  name: 'Cable Glute Kickback',
  timing: LIFT_FIRST,
  camera: { kind: 'side', center: [4, 86], span: 196 },
  base: { kind: 'free', footZ: 9.5, kneePole: [1, 0, 0], swinging: ['R'] },
  arms: { kind: 'reach', space: 'world', pole: [-0.2, -1, 0.3] },
  poses: [
    { rootX: 0, rootY: 92, ballX: 12, ballY: 3, thighAngle: 14, kneeBend: 33, toePoint: -14, lean: 37, neck: -20, handX: 64, handY: 106, handZ: 16 },
    { rootX: 0, rootY: 92, ballX: 12, ballY: 3, thighAngle: -50, kneeBend: 10, toePoint: -6, lean: 42, neck: -25, handX: 64, handY: 106, handZ: 16 },
  ],
  // The foot clears the floor on its way past the standing leg.
  via: [{ at: 0.35, pose: { kneeBend: 38 } }],
  equipment: [
    { kind: 'cable', pulley: [70, 12, 9.5], to: 'ankle' },
    { kind: 'handles', key: 'handles' },
    {
      kind: 'fixture',
      key: 'tower',
      tone: 'frame',
      slabs: [
        { from: [78, 3], to: [78, 172], r: 3.4, halfWidth: 5 },
        { from: [62, 2], to: [88, 2], r: 2.4, halfWidth: 14 },
        { from: [78, 106], to: [64, 106], r: 1.8, halfWidth: 16 },
      ],
    },
  ],
  order: ['tower', 'legL', 'armL', 'torso', 'head', 'legR', 'cable', 'attachment', 'pulley', 'handles', 'armR'],
}

const lyingLegCurl: Exercise = {
  ...SIDE,
  name: 'Lying Leg Curl',
  timing: LIFT_FIRST,
  camera: { kind: 'side', center: [-10, 60], span: 204 },
  base: { kind: 'free', footZ: 9.5, kneePole: [0, -1, 0], swinging: ['R', 'L'] },
  arms: { kind: 'reach', space: 'world', pole: [0.2, -1, 0.6] },
  poses: [
    { rootX: 0, rootY: 66, thighAngle: -90, kneeBend: 6, toePoint: 0, lean: 90, neck: -14, handX: 60, handY: 44, handZ: 17 },
    { rootX: 0, rootY: 66, thighAngle: -90, kneeBend: 108, toePoint: 0, lean: 90, neck: -14, handX: 60, handY: 44, handZ: 17 },
  ],
  equipment: [
    { kind: 'shin-lever', side: 'back', at: 34 },
    { kind: 'handles', key: 'handles' },
    { kind: 'fixture', key: 'bench', tone: 'cushion', slabs: [{ from: [-32, 52], to: [58, 52], r: 3.4, halfWidth: 17 }] },
    {
      kind: 'fixture',
      key: 'frame',
      tone: 'frame',
      slabs: [
        { from: [-26, 48], to: [-26, 3], r: 2.8, halfWidth: 4 },
        { from: [44, 48], to: [44, 3], r: 2.8, halfWidth: 4 },
        { from: [-38, 3], to: [56, 3], r: 2.6, halfWidth: 4 },
        { from: [46, 44], to: [60, 44], r: 1.8, halfWidth: 17 },
      ],
    },
  ],
  order: ['frame', 'bench', 'legL', 'armL', 'torso', 'head', 'legR', 'lever', 'pad', 'handles', 'armR'],
}

const seatedLegCurl: Exercise = {
  ...SIDE,
  name: 'Seated Leg Curl',
  timing: LIFT_FIRST,
  camera: { kind: 'side', center: [28, 74], span: 184 },
  base: { kind: 'free', footZ: 9.5, kneePole: [1, 1, 0], swinging: ['R', 'L'] },
  arms: { kind: 'reach', space: 'world', pole: [-0.6, -1, 0.5] },
  poses: [
    { rootX: 0, rootY: 62, thighAngle: 90, kneeBend: 10, toePoint: -4, lean: -14, neck: 12, handX: 32, handY: 84, handZ: 15 },
    { rootX: 0, rootY: 62, thighAngle: 90, kneeBend: 104, toePoint: -4, lean: -14, neck: 12, handX: 32, handY: 84, handZ: 15 },
  ],
  equipment: [
    { kind: 'shin-lever', side: 'back', at: 32 },
    { kind: 'handles', key: 'handles' },
    { kind: 'fixture', key: 'thighPad', tone: 'cushion', slabs: [{ from: [32, 74], to: [32, 74], r: 4.4, halfWidth: 18 }] },
    {
      kind: 'fixture',
      key: 'seat',
      tone: 'cushion',
      slabs: [
        { from: [-8, 49], to: [28, 49], r: 3.6, halfWidth: 16 },
        { from: [-16, 60], to: [-29, 112], r: 3.4, halfWidth: 15 },
      ],
    },
    {
      kind: 'fixture',
      key: 'frame',
      tone: 'frame',
      slabs: [
        { from: [8, 45], to: [8, 3], r: 3, halfWidth: 4 },
        { from: [-24, 3], to: [40, 3], r: 2.6, halfWidth: 4 },
        { from: [-13, 48], to: [-25, 92], r: 2.4, halfWidth: 3 },
        { from: [32, 74], to: [32, 84], r: 1.8, halfWidth: 15 },
      ],
    },
  ],
  order: ['frame', 'seat', 'legL', 'armL', 'torso', 'head', 'legR', 'lever', 'pad', 'thighPad', 'handles', 'armR'],
}

export const HINGE: readonly Exercise[] = [
  deadlift, romanianDeadlift, dumbbellRomanianDeadlift, hipThrust, gluteBridge, backExtension,
  pullThrough, gluteKickback, lyingLegCurl, seatedLegCurl,
]
