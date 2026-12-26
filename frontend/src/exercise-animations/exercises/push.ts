import { LIFT_FIRST, LOWER_FIRST } from '../engine/timing.ts'
import type { EquipmentSpec, Exercise } from '../engine/types.ts'
import { arc, backrest, tower } from './parts.ts'

const SIDE = { stillPose: 1, shadeFarSide: true } as const

const inclinePushUp: Exercise = {
  ...SIDE,
  name: 'Incline Push-Up',
  timing: LOWER_FIRST,
  camera: { kind: 'side', center: [80, 62], span: 206 },
  base: { kind: 'toes', ball: [0, 3, 0] },
  arms: { kind: 'reach', space: 'world', pole: [-1, 0.4, 0.9], palm: [1, 0, 0] },
  poses: [
    { bodyAngle: 38.6, neck: -8, shoulderForward: 6, handX: 130, handY: 45.6, handZ: 25 },
    { bodyAngle: 25, neck: -8, shoulderForward: -14, handX: 130, handY: 45.6, handZ: 25 },
  ],
  equipment: [
    { kind: 'mat', from: -9, to: 172, halfWidth: 32, hands: true },
    { kind: 'fixture', key: 'bench', tone: 'cushion', slabs: [{ from: [126, 38.6], to: [152, 38.6], r: 3.4, halfWidth: 40 }] },
    { kind: 'fixture', key: 'legs', tone: 'frame', slabs: [{ from: [139, 3], to: [139, 34], r: 3, halfWidth: 5 }, { from: [126, 2.4], to: [152, 2.4], r: 2.4, halfWidth: 14 }] },
  ],
  order: ['mat', 'legs', 'bench', 'legL', 'armL', 'torso', 'head', 'legR', 'armR'],
}

/** Lying on a flat bench, head to the left. */
const LYING = { rootX: 0, rootY: 56, ballX: 52, ballY: 3, lean: -90, neck: 4 } as const
const FLAT_BENCH: EquipmentSpec[] = [
  { kind: 'fixture', key: 'bench', tone: 'cushion', slabs: [{ from: [-68, 42], to: [8, 42], r: 3.4, halfWidth: 14 }] },
  {
    kind: 'fixture',
    key: 'legs',
    tone: 'frame',
    slabs: [
      { from: [-56, 3], to: [-56, 39], r: 3, halfWidth: 10 },
      { from: [-2, 3], to: [-2, 39], r: 3, halfWidth: 10 },
      { from: [-66, 2.4], to: [8, 2.4], r: 2.4, halfWidth: 5 },
    ],
  },
]
const benchPress: Exercise = {
  ...SIDE,
  name: 'Barbell Bench Press',
  timing: LOWER_FIRST,
  camera: { kind: 'side', center: [-8, 70], span: 172 },
  base: { kind: 'free', footZ: 17, kneePole: [0, 1, 0.2] },
  arms: { kind: 'reach', space: 'world', pole: [0.5, -1, 0.9], palms: 'over' },
  // The bar comes down to the middle of the chest and goes up in a slight curve, over the shoulders.
  poses: [
    { ...LYING, handX: -45, handY: 116.8, handZ: 31 },
    { ...LYING, handX: -29, handY: 70.5, handZ: 31 },
  ],
  equipment: [...FLAT_BENCH, { kind: 'barbell', at: 'hands', plateRadius: 17 }],
  order: ['legs', 'bench', 'plateFar', 'legL', 'armL', 'torso', 'head', 'legR', 'bar', 'armR', 'plateNear', 'hub'],
}
const dumbbellBenchPress: Exercise = {
  ...benchPress,
  name: 'Dumbbell Bench Press',
  poses: [
    { ...LYING, handX: -45, handY: 117, handZ: 20 },
    { ...LYING, handX: -28, handY: 73, handZ: 36 },
  ],
  equipment: [...FLAT_BENCH, { kind: 'hand-dumbbells', along: 'angled' }],
  order: ['legs', 'bench', 'legL', 'dumbbellL', 'armL', 'torso', 'head', 'legR', 'dumbbellR', 'armR'],
}

const RECLINED = { rootX: 0, rootY: 50, ballX: 54, ballY: 3, lean: -60, neck: 6 } as const
const inclineDumbbellPress: Exercise = {
  ...dumbbellBenchPress,
  name: 'Incline Dumbbell Press',
  camera: { kind: 'side', center: [0, 80], span: 186 },
  poses: [
    { ...RECLINED, handX: -37, handY: 134.2, handZ: 20 },
    { ...RECLINED, handX: -21, handY: 88, handZ: 36 },
  ],
  equipment: [
    { kind: 'fixture', key: 'bench', tone: 'cushion', slabs: [backrest([0, 50], -60, 2, 66, 14), { from: [-8, 36], to: [16, 37], r: 3.4, halfWidth: 14 }] },
    {
      kind: 'fixture',
      key: 'legs',
      tone: 'frame',
      slabs: [
        { from: [-42, 3], to: [-42, 54], r: 3, halfWidth: 9 },
        { from: [4, 3], to: [4, 33], r: 3, halfWidth: 9 },
        { from: [-54, 2.4], to: [16, 2.4], r: 2.4, halfWidth: 5 },
      ],
    },
    { kind: 'hand-dumbbells', along: 'angled' },
  ],
}

const SEAT = { kind: 'seated', hip: [0, 50, 0], ankle: [38, 8, 15], toeOut: 8 } as const
const chestPath = arc([22, 170], [15, 89], 26)
const machineChestPress: Exercise = {
  ...SIDE,
  name: 'Machine Chest Press',
  timing: LIFT_FIRST,
  camera: { kind: 'side', center: [6, 92], span: 196 },
  base: SEAT,
  arms: { kind: 'reach', space: 'world', pole: [-1, -0.5, 0.7], palms: 'over' },
  poses: [
    { lean: -8, neck: 6, handZ: 25, ...chestPath.start },
    { lean: -8, neck: 6, handZ: 25, ...chestPath.end },
  ],
  via: chestPath.via,
  equipment: [
    { kind: 'press-lever', pivot: [22, 170] },
    { kind: 'fixture', key: 'seat', tone: 'cushion', slabs: [{ from: [-10, 37], to: [18, 37], r: 3.4, halfWidth: 16 }, backrest([0, 50], -8, 2, 62)] },
    {
      kind: 'fixture',
      key: 'frame',
      tone: 'frame',
      slabs: [
        { from: [-38, 3], to: [-38, 170], r: 3.4, halfWidth: 6 },
        { from: [-38, 170], to: [22, 170], r: 3.4, halfWidth: 30 },
        { from: [-46, 2.4], to: [26, 2.4], r: 2.4, halfWidth: 14 },
        { from: [2, 3], to: [2, 34], r: 3.4, halfWidth: 5 },
        { from: [-38, 66], to: [-20, 66], r: 2.4, halfWidth: 5 },
      ],
    },
  ],
  order: ['frame', 'leverL', 'handleL', 'seat', 'legL', 'armL', 'torso', 'head', 'legR', 'leverR', 'handleR', 'armR'],
}

/** Seated and seen from the front, with a back pad. */
const FRONT = {
  camera: { kind: 'orbit', yaw: 90, pitch: 5, center: [0, 83], span: 184 },
  stillPose: 1,
  shadeFarSide: false,
  timing: LIFT_FIRST,
} as const
const UPRIGHT_SEAT: EquipmentSpec[] = [
  { kind: 'fixture', key: 'backPad', tone: 'cushion', slabs: [backrest([0, 50], -4, 4, 52, 14)] },
  { kind: 'fixture', key: 'seat', tone: 'cushion', slabs: [{ from: [-12, 37], to: [18, 37], r: 3.4, halfWidth: 16 }] },
  { kind: 'fixture', key: 'seatPost', tone: 'frame', slabs: [{ from: [2, 3], to: [2, 34], r: 3.4, halfWidth: 4 }] },
  { kind: 'floor', from: -34, to: 60, halfWidth: 62 },
]
const machineShoulderPress: Exercise = {
  ...FRONT,
  name: 'Machine Shoulder Press',
  base: SEAT,
  arms: { kind: 'reach', space: 'world', pole: [0.2, -1, 0.7], palms: 'over' },
  poses: [
    { lean: -4, neck: 3, handX: 6, handY: 106, handZ: 33 },
    { lean: -4, neck: 3, shoulderLift: 14, handX: 6, handY: 158, handZ: 33 },
  ],
  equipment: [...UPRIGHT_SEAT, { kind: 'press-carriage', rail: [-10, 0, 56], top: 168 }],
  order: ['floor', 'railL', 'railR', 'backPad', 'seatPost', 'seat', 'torso', 'head', 'legL', 'legR', 'armL', 'armR', 'carriageL', 'carriageR', 'gripL', 'gripR'],
}
const dumbbellShoulderPress: Exercise = {
  ...FRONT,
  name: 'Dumbbell Shoulder Press',
  base: SEAT,
  arms: { kind: 'reach', space: 'world', pole: [0.2, -1, 0.8], palms: 'over' },
  poses: [
    { lean: -4, neck: 3, handX: 5, handY: 105, handZ: 38 },
    { lean: -4, neck: 3, shoulderLift: 14, handX: 2, handY: 161, handZ: 21 },
  ],
  equipment: [...UPRIGHT_SEAT, { kind: 'hand-dumbbells', along: 'sideways' }],
  order: ['floor', 'backPad', 'seatPost', 'seat', 'torso', 'head', 'legL', 'legR', 'armL', 'armR', 'dumbbellL', 'dumbbellR', 'gripL', 'gripR'],
}
const overheadPress: Exercise = {
  ...FRONT,
  name: 'Barbell Overhead Press',
  camera: { kind: 'orbit', yaw: 90, pitch: 4, center: [0, 108], span: 232 },
  base: { kind: 'standing', footZ: 14, toeOut: 10 },
  arms: { kind: 'reach', space: 'world', pole: [0.3, -1, 0.35], palms: 'over' },
  // The head moves back a little to let the bar pass, then comes through under it.
  poses: [
    { shin: 4, thigh: 5, lean: -2, neck: -3, handX: 16, handY: 139, handZ: 25 },
    { shin: 4, thigh: 5, lean: 1, neck: 6, shoulderLift: 14, handX: 4, handY: 202, handZ: 25 },
  ],
  via: [{ at: 0.45, pose: { handX: 18 } }],
  equipment: [{ kind: 'barbell', at: 'hands', plateRadius: 17 }],
  order: ['legL', 'legR', 'torso', 'head', 'plateFar', 'armL', 'armR', 'bar', 'plateNear', 'hub', 'gripL', 'gripR'],
}

const cableFly: Exercise = {
  name: 'Cable Chest Fly',
  camera: { kind: 'orbit', yaw: 66, pitch: 8, center: [0, 92], span: 234 },
  base: { kind: 'standing', footZ: 14, toeOut: 8 },
  // The elbows keep the same soft bend, so the hands draw a wide arc.
  arms: { kind: 'free', forearm: 'forward', gripAxis: [0, 1, 0] },
  poses: [
    { shin: 8, thigh: 10, lean: 12, neck: -6, armRaise: 84, armSwing: 8, elbow: 24 },
    { shin: 8, thigh: 10, lean: 12, neck: -6, armRaise: 66, armSwing: 90, elbow: 24, shoulderForward: 8 },
  ],
  timing: LIFT_FIRST,
  equipment: [{ kind: 'cross-cables', pulley: [-20, 176, 92] }, { kind: 'floor', from: -40, to: 50, halfWidth: 60 }],
  order: ['floor', 'towerL', 'towerR', 'pulleyL', 'pulleyR', 'cableL', 'legL', 'legR', 'torso', 'head', 'cableR', 'armL', 'handleL', 'gripL', 'armR', 'handleR', 'gripR'],
  stillPose: 1,
  shadeFarSide: false,
}

const pushdown: Exercise = {
  ...SIDE,
  name: 'Triceps Pushdown',
  timing: LIFT_FIRST,
  camera: { kind: 'side', center: [18, 100], span: 212 },
  base: { kind: 'standing', footZ: 12, toeOut: 8 },
  // The upper arms do not move at all.
  arms: { kind: 'free', forearm: 'up', palms: 'over' },
  poses: [
    { shin: 7, thigh: 11, lean: 10, neck: -5, armRaise: 8, armSwing: 90, elbow: 108 },
    { shin: 7, thigh: 11, lean: 10, neck: -5, armRaise: 8, armSwing: 90, elbow: 9 },
  ],
  equipment: [
    { kind: 'cable', pulley: [54, 188, 0], to: 'hands', grip: 'bar' },
    { kind: 'fixture', key: 'tower', tone: 'frame', slabs: [...tower(76), { from: [76, 193], to: [54, 193], r: 2.4, halfWidth: 4 }] },
  ],
  order: ['tower', 'legL', 'armL', 'torso', 'head', 'legR', 'cable', 'pulley', 'attachment', 'armR'],
}

const overheadExtension: Exercise = {
  ...SIDE,
  name: 'Overhead Dumbbell Triceps Extension',
  timing: LOWER_FIRST,
  camera: { kind: 'side', center: [0, 108], span: 226 },
  base: { kind: 'standing', footZ: 13, toeOut: 8 },
  arms: { kind: 'reach', space: 'world', pole: [1, 0.55, 0.12] },
  // The elbows stay up beside the head; only the forearms fold back.
  poses: [
    { shin: 5, thigh: 6, lean: 1, neck: 3, shoulderLift: 20, handX: -1, handY: 205, handZ: 7.6 },
    { shin: 5, thigh: 6, lean: 1, neck: 3, shoulderLift: 20, handX: -26, handY: 167, handZ: 7.6 },
  ],
  via: [{ at: 0.5, pose: { handX: -20, handY: 191 } }],
  equipment: [{ kind: 'goblet-dumbbell' }],
  order: ['legL', 'armL', 'dumbbell', 'torso', 'head', 'legR', 'armR'],
}

export const PUSH: readonly Exercise[] = [
  inclinePushUp, benchPress, dumbbellBenchPress, inclineDumbbellPress, machineChestPress, machineShoulderPress,
  dumbbellShoulderPress, overheadPress, cableFly, pushdown, overheadExtension,
]
