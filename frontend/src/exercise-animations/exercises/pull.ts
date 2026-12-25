import { LIFT_FIRST } from '../engine/timing.ts'
import type { Exercise } from '../engine/types.ts'
import { arc, tower } from './parts.ts'

const SIDE = { timing: LIFT_FIRST, stillPose: 1, shadeFarSide: true } as const
/** Three-quarter view, the same for every exercise that uses it. */
const QUARTER = { timing: LIFT_FIRST, stillPose: 1, shadeFarSide: false } as const

const bentOverRow: Exercise = {
  ...SIDE,
  name: 'Barbell Bent-Over Row',
  camera: { kind: 'side', center: [6, 74], span: 178 },
  base: { kind: 'standing', footZ: 12, toeOut: 8 },
  arms: { kind: 'reach', space: 'world', pole: [-1, 0.7, 0.4], palms: 'over' },
  // Only the arms move; the back stays flat and at the same angle.
  poses: [
    { shin: 11, thigh: 42, lean: 62, neck: -16, handX: 18, handY: 41, handZ: 27 },
    { shin: 11, thigh: 42, lean: 62, neck: -16, handX: 5, handY: 78, handZ: 27 },
  ],
  equipment: [{ kind: 'barbell', at: 'hands', plateRadius: 17 }],
  order: ['plateFar', 'legL', 'armL', 'torso', 'head', 'legR', 'bar', 'armR', 'plateNear', 'hub'],
}

const oneArmRow: Exercise = {
  ...SIDE,
  name: 'One-Arm Dumbbell Row',
  camera: { kind: 'side', center: [22, 66], span: 176 },
  // Left knee and left hand on the bench, right foot on the floor.
  base: { kind: 'free', footZ: 16, kneePole: [1, 0, 0.2], swinging: ['L'] },
  arms: { kind: 'reach', space: 'world', pole: [-1, 0.8, 0.25], leftPole: [-1, 0, 0.4], palm: [1, 0, 0], flatHands: ['L'], gripAxis: [1, 0, 0] },
  poses: [
    { rootX: 0, rootY: 86, ballX: 6, ballY: 3, lThighAngle: 18, lKneeBend: 108, toePoint: 22, lean: 78, neck: -14, handX: 44, handY: 35, handZ: 20, lHandX: 70, lHandY: 43.6, lHandZ: 14 },
    { rootX: 0, rootY: 86, ballX: 6, ballY: 3, lThighAngle: 18, lKneeBend: 108, toePoint: 22, lean: 78, neck: -14, handX: 17, handY: 78, handZ: 20, lHandX: 70, lHandY: 43.6, lHandZ: 14 },
  ],
  equipment: [
    { kind: 'hand-dumbbells', along: 'front-back', only: 'R' },
    { kind: 'fixture', key: 'bench', tone: 'cushion', slabs: [{ from: [-14, 36.6], to: [84, 36.6], r: 3.4, halfWidth: 13, z: -13 }] },
    {
      kind: 'fixture',
      key: 'legs',
      tone: 'frame',
      slabs: [
        { from: [-2, 3], to: [-2, 33], r: 3, halfWidth: 8, z: -13 },
        { from: [72, 3], to: [72, 33], r: 3, halfWidth: 8, z: -13 },
        { from: [-12, 2.4], to: [82, 2.4], r: 2.4, halfWidth: 5, z: -13 },
      ],
    },
  ],
  order: ['legs', 'bench', 'legL', 'armL', 'torso', 'head', 'legR', 'dumbbellR', 'armR'],
}

const seatedCableRow: Exercise = {
  ...SIDE,
  name: 'Seated Cable Row',
  camera: { kind: 'side', center: [54, 72], span: 196 },
  base: { kind: 'free', footZ: 12, kneePole: [0, 1, 0.1] },
  arms: { kind: 'reach', space: 'world', pole: [-1, -0.5, 0.3], gripAxis: [0, 1, 0] },
  // The trunk stays tall and moves only a few degrees.
  poses: [
    { rootX: 0, rootY: 46, ballX: 81, ballY: 45, footPitch: -72, lean: 10, neck: -4, shoulderForward: 12, handX: 66, handY: 74, handZ: 4 },
    { rootX: 0, rootY: 46, ballX: 81, ballY: 45, footPitch: -72, lean: -5, neck: 3, shoulderForward: -14, handX: 15, handY: 68, handZ: 4 },
  ],
  equipment: [
    { kind: 'cable', pulley: [122, 62, 0], to: 'hands', grip: 'handle' },
    { kind: 'fixture', key: 'seat', tone: 'cushion', slabs: [{ from: [-14, 32.6], to: [24, 32.6], r: 3.4, halfWidth: 15 }] },
    {
      kind: 'fixture',
      key: 'frame',
      tone: 'frame',
      slabs: [
        { from: [2, 3], to: [2, 29], r: 3.4, halfWidth: 5 },
        { from: [-14, 2.4], to: [134, 2.4], r: 2.4, halfWidth: 10 },
        { from: [128, 3], to: [128, 100], r: 3.4, halfWidth: 5 },
        { from: [100, 16], to: [128, 16], r: 2.4, halfWidth: 5 },
      ],
    },
    { kind: 'fixture', key: 'footplate', tone: 'cushion', slabs: [{ from: [80.5, 28], to: [91.5, 62], r: 2.2, halfWidth: 22 }] },
  ],
  order: ['frame', 'seat', 'pulley', 'footplate', 'legL', 'armL', 'torso', 'head', 'cable', 'attachment', 'legR', 'armR'],
}

const rowPath = arc([50, 8], [61, 93], 26.5)
const machineRow: Exercise = {
  ...SIDE,
  name: 'Chest-Supported Machine Row',
  camera: { kind: 'side', center: [22, 74], span: 170 },
  base: { kind: 'seated', hip: [0, 50, 0], ankle: [36, 8, 15], toeOut: 8 },
  arms: { kind: 'reach', space: 'world', pole: [-1, -0.45, 0.45], gripAxis: [0, 1, 0] },
  poses: [
    { lean: 6, neck: -4, shoulderForward: 10, handZ: 23, ...rowPath.start },
    { lean: 6, neck: -4, shoulderForward: -14, handZ: 23, ...rowPath.end },
  ],
  via: rowPath.via,
  equipment: [
    { kind: 'press-lever', pivot: [50, 8] },
    { kind: 'fixture', key: 'seat', tone: 'cushion', slabs: [{ from: [-14, 37], to: [14, 37], r: 3.4, halfWidth: 16 }] },
    { kind: 'fixture', key: 'chestPad', tone: 'cushion', slabs: [{ from: [19.5, 74], to: [21.8, 96], r: 3.4, halfWidth: 13 }] },
    {
      kind: 'fixture',
      key: 'frame',
      tone: 'frame',
      slabs: [
        { from: [0, 3], to: [0, 34], r: 3.4, halfWidth: 5 },
        { from: [-14, 2.4], to: [76, 2.4], r: 2.4, halfWidth: 14 },
        { from: [66, 3], to: [66, 84], r: 3.4, halfWidth: 5 },
        { from: [24, 84], to: [66, 84], r: 2.4, halfWidth: 4 },
        { from: [50, 4], to: [50, 9], r: 3.4, halfWidth: 28 },
      ],
    },
  ],
  order: ['frame', 'seat', 'leverL', 'handleL', 'legL', 'armL', 'chestPad', 'torso', 'head', 'legR', 'leverR', 'handleR', 'armR'],
}

const HINGED = { shin: 6, thigh: 20, lean: 26, neck: -14 } as const
const pulldownPath = arc([9.8, 131.5], [67, 154.5], -118)
const straightArmPulldown: Exercise = {
  ...SIDE,
  name: 'Straight-Arm Pulldown',
  camera: { kind: 'side', center: [34, 100], span: 212 },
  base: { kind: 'standing', footZ: 12, toeOut: 8 },
  arms: { kind: 'reach', space: 'world', pole: [-0.2, -0.1, 1], palms: 'over' },
  poses: [
    { ...HINGED, handZ: 17, ...pulldownPath.start },
    { ...HINGED, handZ: 17, ...pulldownPath.end },
  ],
  via: pulldownPath.via,
  equipment: [
    { kind: 'cable', pulley: [88, 188, 0], to: 'hands', grip: 'bar' },
    { kind: 'fixture', key: 'tower', tone: 'frame', slabs: [...tower(108), { from: [108, 193], to: [88, 193], r: 2.4, halfWidth: 4 }] },
  ],
  order: ['tower', 'legL', 'armL', 'torso', 'head', 'legR', 'cable', 'pulley', 'attachment', 'armR'],
}

const assistedPullUp: Exercise = {
  ...QUARTER,
  name: 'Assisted Pull-Up',
  camera: { kind: 'orbit', yaw: 54, pitch: 7, center: [-8, 108], span: 246 },
  base: { kind: 'free', footZ: 9.5, kneePole: [1, 0, 0], swinging: ['R', 'L'] },
  arms: { kind: 'reach', space: 'world', pole: [-0.2, -1, 0.35], palms: 'over' },
  // The hands stay on the bar and the pad follows the knees.
  poses: [
    { rootX: 0, rootY: 92, thighAngle: 2, kneeBend: 92, toePoint: 26, lean: -4, neck: 0, shoulderLift: 16, handX: 9, handY: 200, handZ: 34 },
    { rootX: -4, rootY: 146, thighAngle: 2, kneeBend: 92, toePoint: 26, lean: -12, neck: 2, shoulderLift: -6, handX: 9, handY: 200, handZ: 34 },
  ],
  equipment: [{ kind: 'assist-station', postX: -58 }, { kind: 'floor', from: -92, to: 30, halfWidth: 62 }],
  order: ['floor', 'frame', 'column', 'padArm', 'pad', 'torso', 'head', 'legL', 'legR', 'armL', 'armR', 'bar', 'gripL', 'gripR'],
  forearmsInFront: true,
}

const facePull: Exercise = {
  ...QUARTER,
  name: 'Face Pull',
  camera: { kind: 'orbit', yaw: 50, pitch: 7, center: [28, 90], span: 224 },
  base: { kind: 'standing', footZ: 13, toeOut: 8 },
  arms: { kind: 'reach', space: 'world', pole: [-0.25, 0.25, 1], gripAxis: [0, 1, 0] },
  poses: [
    { shin: 5, thigh: 8, lean: -2, neck: 0, shoulderForward: 8, handX: 57, handY: 143, handZ: 5 },
    { shin: 5, thigh: 8, lean: -4, neck: 0, shoulderForward: -14, handX: 12, handY: 153, handZ: 26 },
  ],
  equipment: [
    { kind: 'cable', pulley: [104, 148, 0], to: 'hands' },
    { kind: 'fixture', key: 'tower', tone: 'frame', slabs: tower(113, 180) },
    { kind: 'floor', from: -30, to: 128, halfWidth: 34 },
  ],
  order: ['floor', 'legL', 'legR', 'torso', 'head', 'armL', 'tower', 'pulley', 'cable', 'attachment', 'gripL', 'armR', 'gripR'],
}

const reversePecDeck: Exercise = {
  ...QUARTER,
  name: 'Reverse Pec Deck',
  camera: { kind: 'orbit', yaw: 54, pitch: 8, center: [6, 75], span: 178 },
  base: { kind: 'seated', hip: [0, 50, 0], ankle: [34, 8, 17], toeOut: 10 },
  arms: { kind: 'free', forearm: 'forward', gripAxis: [0, 1, 0] },
  poses: [
    { lean: 3, armRaise: 86, armSwing: 88, elbow: 14, shoulderForward: 8 },
    { lean: 3, armRaise: 86, armSwing: -4, elbow: 14, shoulderForward: -10 },
  ],
  equipment: [
    { kind: 'swing-arms', height: 142 },
    { kind: 'fixture', key: 'seat', tone: 'cushion', slabs: [{ from: [-14, 37], to: [14, 37], r: 3.4, halfWidth: 15 }] },
    { kind: 'fixture', key: 'seatPost', tone: 'frame', slabs: [{ from: [0, 3], to: [0, 34], r: 3.4, halfWidth: 4 }] },
    { kind: 'fixture', key: 'chestPad', tone: 'cushion', slabs: [{ from: [17.5, 66], to: [19, 94], r: 3.2, halfWidth: 10 }] },
    {
      kind: 'fixture',
      key: 'frame',
      tone: 'frame',
      slabs: [
        { from: [-44, 3], to: [-44, 146], r: 3.4, halfWidth: 5 },
        { from: [-44, 146], to: [4, 146], r: 3.2, halfWidth: 20 },
        { from: [-50, 2.4], to: [30, 2.4], r: 2.4, halfWidth: 8 },
      ],
    },
    { kind: 'fixture', key: 'padPost', tone: 'frame', slabs: [{ from: [24, 3], to: [24, 80], r: 2.6, halfWidth: 3 }] },
    { kind: 'floor', from: -56, to: 58, halfWidth: 40 },
  ],
  order: ['floor', 'frame', 'seatPost', 'seat', 'torso', 'head', 'legL', 'padPost', 'chestPad', 'legR', 'leverL', 'armL', 'handleL', 'gripL', 'leverR', 'armR', 'handleR', 'gripR'],
}

const CURLING = { shin: 5, thigh: 6, lean: 1, neck: 0 } as const
const barbellCurl: Exercise = {
  ...SIDE,
  name: 'Barbell Curl',
  camera: { kind: 'side', center: [8, 88], span: 196 },
  base: { kind: 'standing', footZ: 13, toeOut: 8 },
  // The elbows stay at the sides: only the forearms move.
  arms: { kind: 'free', forearm: 'up', palms: 'under' },
  poses: [
    { ...CURLING, armRaise: 5, armSwing: 90, elbow: 14 },
    { ...CURLING, armRaise: 9, armSwing: 90, elbow: 126 },
  ],
  equipment: [{ kind: 'barbell', at: 'hands', plateRadius: 13 }],
  order: ['plateFar', 'legL', 'armL', 'torso', 'head', 'legR', 'bar', 'armR', 'plateNear', 'hub'],
}
const dumbbellCurl: Exercise = {
  ...QUARTER,
  name: 'Dumbbell Biceps Curl',
  // Turned towards the front, so you see the palms face up.
  camera: { kind: 'orbit', yaw: 54, pitch: 6, center: [2, 86], span: 194 },
  base: { kind: 'standing', footZ: 13, toeOut: 10 },
  arms: { kind: 'free', forearm: 'up', palms: 'under' },
  poses: [
    { ...CURLING, armRaise: 13, armSwing: 40, elbow: 12 },
    { ...CURLING, armRaise: 13, armSwing: 62, elbow: 126 },
  ],
  equipment: [{ kind: 'hand-dumbbells', along: 'sideways' }],
  order: ['legL', 'legR', 'torso', 'head', 'armL', 'dumbbellL', 'gripL', 'armR', 'dumbbellR', 'gripR'],
  forearmsInFront: true,
}
const hammerCurl: Exercise = {
  ...SIDE,
  name: 'Hammer Curl',
  camera: { kind: 'side', center: [8, 88], span: 196 },
  base: { kind: 'standing', footZ: 13, toeOut: 8 },
  // Palms face each other the whole way, thumbs on top.
  arms: { kind: 'free', forearm: 'up' },
  poses: [
    { ...CURLING, armRaise: 5, armSwing: 90, elbow: 10 },
    { ...CURLING, armRaise: 9, armSwing: 90, elbow: 122 },
  ],
  equipment: [{ kind: 'hand-dumbbells', along: 'thumb-up' }],
  order: ['legL', 'dumbbellL', 'armL', 'torso', 'head', 'legR', 'dumbbellR', 'armR'],
}
const cableCurl: Exercise = {
  ...barbellCurl,
  name: 'Cable Biceps Curl',
  camera: { kind: 'side', center: [26, 88], span: 204 },
  poses: [
    { ...CURLING, lean: -1, armRaise: 6, armSwing: 90, elbow: 18 },
    { ...CURLING, lean: -1, armRaise: 9, armSwing: 90, elbow: 124 },
  ],
  equipment: [
    { kind: 'cable', pulley: [68, 14, 0], to: 'hands', grip: 'bar' },
    { kind: 'fixture', key: 'tower', tone: 'frame', slabs: tower(80, 172) },
  ],
  order: ['tower', 'legL', 'armL', 'torso', 'head', 'legR', 'cable', 'pulley', 'attachment', 'armR'],
}

export const PULL: readonly Exercise[] = [
  bentOverRow, oneArmRow, seatedCableRow, machineRow, straightArmPulldown, assistedPullUp,
  facePull, reversePecDeck, barbellCurl, dumbbellCurl, hammerCurl, cableCurl,
]
