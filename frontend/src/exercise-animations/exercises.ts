import { LIFT_FIRST, LOWER_FIRST } from './engine/timing.ts'
import type { Exercise } from './engine/types.ts'
import { HINGE } from './exercises/hinge.ts'
import { CORE } from './exercises/core.ts'
import { PULL } from './exercises/pull.ts'
import { PUSH } from './exercises/push.ts'
import { SQUAT } from './exercises/squat.ts'

const pushUp: Exercise = {
  name: 'Push-Up',
  camera: { kind: 'side', center: [84, 40], span: 208 },
  base: { kind: 'toes', ball: [0, 3, 0] },
  arms: { kind: 'reach', space: 'world', pole: [-1, 0.4, 0.9], palm: [1, 0, 0] },
  poses: [
    { bodyAngle: 19.5, neck: -8, shoulderForward: 6, handX: 137, handY: 3.6, handZ: 27 },
    { bodyAngle: 3.8, neck: -8, shoulderForward: -14, handX: 137, handY: 3.6, handZ: 27 },
  ],
  timing: LOWER_FIRST,
  equipment: [{ kind: 'mat', from: -9, to: 172, halfWidth: 32, hands: true }],
  order: ['mat', 'legL', 'armL', 'torso', 'head', 'legR', 'armR'],
  stillPose: 1,
  shadeFarSide: true,
}

/** The elbow keeps the same soft bend all the way; the dumbbell hangs just below it. */
const lateralRaise: Exercise = {
  name: 'Dumbbell Lateral Raise',
  camera: { kind: 'orbit', yaw: 90, pitch: 4, center: [0, 86], span: 200 },
  base: { kind: 'standing', footZ: 13, toeOut: 12 },
  arms: { kind: 'free', forearm: 'forward', gripAxis: [1, 0, 0] },
  poses: [
    { shin: 5, thigh: 6, lean: 2, armRaise: 16, armSwing: 12, elbow: 22, elbowUp: -36 },
    { shin: 5, thigh: 6, lean: 2, armRaise: 90, armSwing: 12, elbow: 22, elbowUp: -36, shoulderLift: 4 },
  ],
  timing: LIFT_FIRST,
  equipment: [{ kind: 'hand-dumbbells', along: 'front-back' }],
  order: ['legL', 'legR', 'torso', 'head', 'armL', 'armR', 'dumbbellL', 'dumbbellR'],
  stillPose: 1,
  shadeFarSide: false,
}

const latPulldown: Exercise = {
  name: 'Lat Pulldown',
  // Three-quarter: far enough round to see the gap between bar and face, not so far that an arm covers it.
  camera: { kind: 'orbit', yaw: 54, pitch: 7, center: [4, 95], span: 226 },
  base: { kind: 'seated', hip: [0, 50, 0], ankle: [40, 8, 15], toeOut: 8 },
  arms: { kind: 'reach', space: 'world', pole: [-0.25, -1, 0.35] },
  poses: [
    { lean: -14, neck: 9, shoulderLift: 18, handX: 13, handY: 150, handZ: 42 },
    { lean: -16, neck: 10, shoulderLift: -5, handX: 9, handY: 90, handZ: 42 },
  ],
  // The bar swings a little forward to pass the face with a clear gap.
  via: [{ at: 0.5, pose: { handX: 20 } }],
  timing: LIFT_FIRST,
  equipment: [
    { kind: 'pulldown', pulley: [14, 188, 0], barHalfWidth: 57 },
    { kind: 'floor', from: -34, to: 66, halfWidth: 72 },
  ],
  order: ['floor', 'frame', 'seatPost', 'seat', 'torso', 'head', 'padPost', 'legL', 'legR', 'thighPad', 'pulley', 'cable', 'armL', 'armR', 'bar', 'gripL', 'gripR'],
  stillPose: 1,
  forearmsInFront: true,
  shadeFarSide: false,
}

const pecDeck: Exercise = {
  name: 'Pec Deck',
  // Almost level, so the seated figure is short and can fill the picture.
  camera: { kind: 'orbit', yaw: 90, pitch: 5, center: [0, 64], span: 146 },
  base: { kind: 'seated', hip: [0, 50, 0], ankle: [42, 8, 15], toeOut: 8 },
  arms: { kind: 'free', forearm: 'up' },
  poses: [
    { armRaise: 74, armSwing: 6, elbow: 106 },
    { armRaise: 74, armSwing: 94, elbow: 106 },
  ],
  timing: LIFT_FIRST,
  equipment: [{ kind: 'pec-deck', pivotHeight: 77 }, { kind: 'floor', from: -34, to: 64, halfWidth: 32 }],
  order: ['floor', 'frame', 'backPad', 'seatPost', 'seat', 'torso', 'head', 'legL', 'legR', 'leverL', 'leverR', 'padBehindL', 'padBehindR', 'armL', 'armR', 'handleL', 'handleR', 'gripL', 'gripR', 'padL', 'padR'],
  stillPose: 1,
  forearmsInFront: true,
  shadeFarSide: false,
}

export const EXERCISES: readonly Exercise[] = [
  ...SQUAT,
  ...HINGE,
  pushUp,
  lateralRaise,
  latPulldown,
  pecDeck,
  ...PUSH,
  ...PULL,
  ...CORE,
]

const byName = new Map(EXERCISES.map((exercise) => [exercise.name, exercise]))
export const findExercise = (name: string) => byName.get(name)
