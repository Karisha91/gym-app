/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildEquipment } from './engine/equipment.ts'
import { buildScene } from './engine/scene.ts'
import { VIEW, projector } from './engine/shapes.ts'
import { BONES, SIDES, signOf, solve } from './engine/skeleton.ts'
import type { JointName, Joints } from './engine/skeleton.ts'
import { loopSeconds } from './engine/timing.ts'
import { angleBetween, cross, distance, dot, normalize, sub } from './engine/vec.ts'
import { EXERCISES, findExercise } from './exercises.ts'

const SAMPLES = 120
const SEED_FILES = ['V2__seed_exercises.sql', 'V5__seed_more_exercises.sql']

const boneList: [JointName, JointName, number][] = [
  ['pelvis', 'spine1', BONES.pelvis],
  ['spine1', 'spine2', BONES.lumbar],
  ['spine2', 'neckBase', BONES.thoracic],
  ['neckBase', 'skullBase', BONES.neck],
  ['skullBase', 'head', BONES.head],
  ...SIDES.flatMap((s): [JointName, JointName, number][] => [
    [`hip${s}`, `knee${s}`, BONES.thigh],
    [`knee${s}`, `ankle${s}`, BONES.shin],
    [`shoulder${s}`, `elbow${s}`, BONES.upperArm],
    [`elbow${s}`, `wrist${s}`, BONES.forearm],
    [`wrist${s}`, `hand${s}`, BONES.hand],
  ]),
]

const flexion = (j: Joints, a: JointName, b: JointName, c: JointName) =>
  angleBetween(sub(j[b], j[a]), sub(j[c], j[b]))

it('uses names that exist in the database migrations', () => {
  // Tests run from frontend/; the migrations live in the backend next to it.
  const seeds = SEED_FILES.map((file) =>
    readFileSync(resolve('../src/main/resources/db/migration', file), 'utf8'),
  ).join('\n')
  const names = [...seeds.matchAll(/^\s*\('((?:[^']|'')+)',/gm)].map((match) => match[1])
  expect(names).toHaveLength(55)
  for (const { name } of EXERCISES) expect(names).toContain(name)
  expect(new Set(EXERCISES.map(({ name }) => name)).size).toBe(EXERCISES.length)
})

describe.each(EXERCISES.map((exercise) => [exercise.name, exercise] as const))('%s', (_, exercise) => {
  const total = loopSeconds(exercise.timing)
  const at = (time: number) => buildScene(exercise, time)
  const frames = Array.from({ length: SAMPLES }, (__, i) => at((i / SAMPLES) * total))

  it('lasts 2 seconds and ends on its first pose', () => {
    // These two show the left and the right side in one loop.
    expect(total).toBeCloseTo(['Dead Bug', 'Bird Dog'].includes(exercise.name) ? 4 : 2)
    expect(exercise.timing[exercise.timing.length - 1].to).toBe(0)
  })

  it('keeps every bone the same length', () => {
    for (const { solved } of frames) {
      for (const [a, b, size] of boneList) {
        expect(distance(solved.joints[a], solved.joints[b])).toBeCloseTo(size, 5)
      }
      for (const side of SIDES) {
        const shoulder = solved.joints[`shoulder${side}`]
        const { neckBase } = solved.joints
        const collar = sub(neckBase, [solved.chest.up[0] * 4, solved.chest.up[1] * 4, 0])
        expect(distance(shoulder, collar)).toBeCloseTo(BONES.clavicle, 5)
      }
    }
  })

  it('never asks a hand or foot to reach too far', () => {
    expect(frames.some(({ solved }) => solved.overreach)).toBe(false)
  })

  it('keeps contacts together and planted points still', () => {
    for (const { contacts } of frames) {
      contacts.forEach((contact, i) => {
        expect(distance(contact.body, contact.anchor), contact.key).toBeLessThan(0.05)
        if (contact.planted) {
          expect(distance(contact.body, frames[0].contacts[i].body), contact.key).toBeLessThan(0.05)
        }
      })
    }
  })

  it('stays within human joint range, and knees and elbows never flip', () => {
    for (const { solved } of frames) {
      const j = solved.joints
      for (const side of SIDES) {
        expect(flexion(j, `shoulder${side}`, `elbow${side}`, `wrist${side}`)).toBeLessThan(145)
        expect(flexion(j, `hip${side}`, `knee${side}`, `ankle${side}`)).toBeLessThan(140)
        const hipFlexion = angleBetween(sub(j[`knee${side}`], j[`hip${side}`]), sub(j.pelvis, j.spine1))
        // Clinical range with a bent knee goes to about 135 degrees.
        expect(hipFlexion).toBeLessThan(135)
        // The knee must sit on the toe side of the hip-ankle line.
        const [hip, knee, ankle] = [j[`hip${side}`], j[`knee${side}`], j[`ankle${side}`]]
        const middle = sub(knee, [(hip[0] + ankle[0]) / 2, (hip[1] + ankle[1]) / 2, (hip[2] + ankle[2]) / 2])
        expect(dot(middle, sub(j[`toe${side}`], j[`heel${side}`]))).toBeGreaterThan(0)
      }
    }
    for (let i = 1; i < frames.length; i++) {
      for (const side of SIDES) {
        const plane = ({ solved: { joints: j } }: (typeof frames)[number]) =>
          cross(sub(j[`elbow${side}`], j[`shoulder${side}`]), sub(j[`hand${side}`], j[`elbow${side}`]))
        expect(dot(plane(frames[i - 1]), plane(frames[i]))).toBeGreaterThan(0)
      }
    }
  })

  it('closes the loop in position and speed, without jerks', () => {
    const step = 0.001
    const around = (time: number) =>
      [solve(exercise, time - step).joints, solve(exercise, time + step).joints] as const
    const speed = ([a, b]: ReturnType<typeof around>, joint: JointName) =>
      sub(b[joint], a[joint]).map((v) => v / (2 * step)) as [number, number, number]
    const moments = frames.map((__, i) => around((i / SAMPLES) * total))
    const names = Object.keys(frames[0].solved.joints) as JointName[]
    const [start, end] = [solve(exercise, 0).joints, solve(exercise, total - 1e-6).joints]
    const [first, last] = [around(2 * step), around(total - 2 * step)]
    for (const name of names) {
      expect(distance(start[name], end[name]), name).toBeLessThan(0.01)
      expect(distance(speed(first, name), speed(last, name)), name).toBeLessThan(1)
      // No joint may change speed abruptly between two neighbouring samples.
      for (let i = 1; i < SAMPLES; i++) {
        const change = distance(speed(moments[i - 1], name), speed(moments[i], name))
        if (change >= 45) expect.fail(`${name} jerks at sample ${i}: ${change.toFixed(1)} cm/s`)
      }
    }
  })

  it('only marks equipment as still when it really never moves', () => {
    const stillParts = ({ solved }: (typeof frames)[number]) =>
      exercise.equipment
        .flatMap((spec) => buildEquipment(spec, exercise, solved).parts)
        .filter((part) => part.still)
    const first = stillParts(frames[0])
    for (const frame of frames) expect(stillParts(frame)).toEqual(first)
  })

  it('stays inside the frame', () => {
    for (const { shapes } of frames) {
      for (const { key, d, transform } of shapes) {
        // A close-up shows everything from the knees down; the upper body may leave the picture.
        if (exercise.closeUp && !/^(leg|shoe|sole|laces|block)/.test(key)) continue
        // Arc radii and flags are not coordinates, nor are relative arcs; every other number is.
        const values = (d.replace(/a[^MLQZa]*/g, ' ').replace(/A\S+ \S+ \S+ \S+ \S+ /g, 'L').match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
        if (values.length === 0) continue
        if (transform?.includes('scale')) {
          // The head and front-view shoes are drawn around their own origin, then placed and turned.
          if (exercise.closeUp && !/^(shoe|sole|toeCap|laces)/.test(key)) continue
          const [x, y] = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(transform)!.slice(1).map(Number)
          const size = Math.abs(Number(/scale\(([-\d.]+) /.exec(transform)![1]))
          const reach = Math.max(...values.map(Math.abs)) * size
          expect(Math.min(x, y) - reach, key).toBeGreaterThan(VIEW * 0.01)
          expect(Math.max(x, y) + reach, key).toBeLessThan(VIEW * 0.99)
          continue
        }
        expect(Math.min(...values), key).toBeGreaterThan(VIEW * 0.01)
        expect(Math.max(...values), key).toBeLessThan(VIEW * 0.99)
      }
    }
  })
})

const sample = (name: string) => {
  const exercise = findExercise(name)!
  const total = loopSeconds(exercise.timing)
  return Array.from({ length: SAMPLES }, (_, i) => solve(exercise, (i / SAMPLES) * total).joints)
}

describe('form', () => {
  it('Goblet Squat reaches parallel thighs and stays balanced over the feet', () => {
    const frames = sample('Goblet Squat')
    const lowest = frames.reduce((a, b) => (b.pelvis[1] < a.pelvis[1] ? b : a))
    expect(Math.abs(lowest.hipR[1] - lowest.kneeR[1])).toBeLessThan(3)
    for (const j of frames) {
      const mid = (a: JointName, b: JointName) => (j[a][0] + j[b][0]) / 2
      // Rough body-segment weights, plus a dumbbell of about 12% bodyweight.
      const center =
        (0.5 * mid('pelvis', 'neckBase') + 0.08 * j.head[0] + 0.1 * j.elbowR[0] +
          0.2 * mid('hipR', 'kneeR') + 0.12 * mid('kneeR', 'ankleR') + 0.12 * j.handR[0]) / 1.12
      expect(center).toBeGreaterThan(-3)
      expect(center).toBeLessThan(j.ballR[0])
    }
  })

  it('Barbell and Smith bars stay on their paths', () => {
    // Deadlift: straight up over the middle of the foot, from plates on the floor.
    const pull = sample('Barbell Deadlift')
    const heights = pull.map((j) => j.handR[1])
    for (const j of pull) expect(j.handR[0]).toBeCloseTo(10.5, 1)
    expect(Math.min(...heights)).toBeGreaterThan(22)
    expect(Math.min(...heights)).toBeLessThan(24)
    // The knees are out of the way whenever the bar is at knee height.
    for (const j of pull) {
      if (Math.abs(j.handR[1] - j.kneeR[1]) < 6) expect(j.handR[0] - j.kneeR[0]).toBeGreaterThan(5)
    }
    // Romanian: never goes back to the floor, knees stay softly bent.
    for (const j of sample('Romanian Deadlift')) {
      expect(j.handR[1]).toBeGreaterThan(30)
      expect(flexion(j, 'hipR', 'kneeR', 'ankleR')).toBeLessThan(45)
    }
    for (const j of sample('Smith Machine Squat')) expect(j.handR[0]).toBeCloseTo(-14, 1)
  })

  it('Dumbbell Step-Up lifts the foot over the edge of the box', () => {
    for (const j of sample('Dumbbell Step-Up')) {
      // The box starts at x = 31 and its top is 34.5 cm high.
      if (j.toeL[0] > 29) expect(Math.min(j.toeL[1], j.ballL[1])).toBeGreaterThan(36)
    }
  })

  it('Lat Pulldown leaves a clear gap in front of the face', () => {
    for (const j of sample('Lat Pulldown')) {
      const beside = Math.abs(j.handR[1] - j.head[1]) < 12
      // The nose is about 11 cm in front of the middle of the head.
      if (beside) expect(j.handR[0] - j.head[0] - 11).toBeGreaterThan(12)
    }
  })

  it('no foot goes through the floor', () => {
    for (const { name } of EXERCISES) {
      const heights = sample(name).flatMap((j) =>
        SIDES.flatMap((side) => (['heel', 'ball', 'toe'] as const).map((point) => j[`${point}${side}`][1])),
      )
      expect(Math.min(...heights), name).toBeGreaterThan(1.5)
    }
  })

  it.each(['Bodyweight Squat', 'Barbell Back Squat', 'Smith Machine Squat'])('%s reaches parallel thighs', (name) => {
    const lowest = sample(name).reduce((a, b) => (b.pelvis[1] < a.pelvis[1] ? b : a))
    expect(Math.abs(lowest.hipR[1] - lowest.kneeR[1])).toBeLessThan(4)
  })

  it('Leg Press and Reverse Lunge stop at about 90 degrees of knee bend', () => {
    for (const name of ['Leg Press', 'Dumbbell Reverse Lunge']) {
      const bend = Math.max(...sample(name).map((j) => flexion(j, 'hipR', 'kneeR', 'ankleR')))
      expect(bend, name).toBeGreaterThan(80)
      expect(bend, name).toBeLessThan(97)
    }
    // The back knee hovers above the floor.
    const knee = Math.min(...sample('Dumbbell Reverse Lunge').map((j) => j.kneeL[1]))
    expect(knee).toBeGreaterThan(7)
    expect(knee).toBeLessThan(18)
  })

  it('Barbell Hip Thrust and Back Extension finish in a straight line', () => {
    const bridge = sample('Barbell Hip Thrust').reduce((a, b) => (b.pelvis[1] > a.pelvis[1] ? b : a))
    expect(angleBetween(sub(bridge.kneeR, bridge.hipR), sub(bridge.pelvis, bridge.spine1))).toBeLessThan(15)
    const back = sample('Back Extension').reduce((a, b) => (b.head[1] > a.head[1] ? b : a))
    expect(angleBetween(sub(back.kneeR, back.hipR), sub(back.pelvis, back.spine1))).toBeLessThan(15)
  })

  it('Push-Up keeps a straight body, tucked elbows and the chest off the floor', () => {
    const frames = sample('Push-Up')
    for (const j of frames) {
      expect(flexion(j, 'ankleR', 'hipR', 'shoulderR')).toBeLessThan(12)
      expect(j.spine2[1] - 10.8).toBeGreaterThan(2)
    }
    const lowest = frames.reduce((a, b) => (b.neckBase[1] < a.neckBase[1] ? b : a))
    const flare = angleBetween(sub(lowest.elbowR, lowest.shoulderR), sub(lowest.pelvis, lowest.neckBase))
    expect(flare).toBeGreaterThan(35)
    expect(flare).toBeLessThan(65)
  })

  it('Dumbbell Lateral Raise lifts the elbows to shoulder height, with the hands just below them', () => {
    const frames = sample('Dumbbell Lateral Raise')
    const top = frames.reduce((a, b) => (b.elbowR[1] > a.elbowR[1] ? b : a))
    expect(Math.abs(top.elbowR[1] - top.shoulderR[1])).toBeLessThan(2)
    expect(top.elbowR[1] - top.handR[1]).toBeGreaterThan(3)
    expect(top.elbowR[1] - top.handR[1]).toBeLessThan(10)
  })

  it('Lat Pulldown clears the face and ends at the upper chest', () => {
    const frames = sample('Lat Pulldown')
    for (const j of frames) {
      expect(Math.hypot(j.handR[0] - j.head[0], j.handR[1] - j.head[1])).toBeGreaterThan(14)
    }
    const lowest = frames.reduce((a, b) => (b.handR[1] < a.handR[1] ? b : a))
    expect(lowest.neckBase[1] - lowest.handR[1]).toBeGreaterThan(-3)
    expect(lowest.neckBase[1] - lowest.handR[1]).toBeLessThan(15)
  })

  it('Pec Deck never pulls the elbows behind the shoulders, and the forearms do not cross', () => {
    for (const j of sample('Pec Deck')) {
      for (const side of SIDES) {
        expect(j[`elbow${side}`][0]).toBeGreaterThanOrEqual(j[`shoulder${side}`][0])
        expect(j[`wrist${side}`][2] * signOf(side)).toBeGreaterThan(8)
      }
    }
  })
})

describe('what the camera shows', () => {
  it('Lat Pulldown: the cable never crosses the face, and the bar stops below the neck', () => {
    const exercise = findExercise('Lat Pulldown')!
    const view = projector(exercise.camera)
    const spec = exercise.equipment.find(({ kind }) => kind === 'pulldown')
    if (spec?.kind !== 'pulldown') throw new Error('no pulldown')
    const joints = sample('Lat Pulldown')
    for (const j of joints) {
      const [top, bar] = [view.project(spec.pulley), view.project([j.handR[0], j.handR[1], 0])]
      const head = view.project(j.head)
      if (bar[1] < head[1]) continue
      const k = (head[1] - top[1]) / (bar[1] - top[1])
      // In this view the nose is the edge of the face, about 9 cm from the middle of the head.
      expect((top[0] + (bar[0] - top[0]) * k - head[0]) / view.zoom).toBeGreaterThan(10)
    }
    const lowest = joints.reduce((a, b) => (b.handR[1] < a.handR[1] ? b : a))
    expect(lowest.neckBase[1] - lowest.handR[1]).toBeGreaterThan(4)
  })

  it('Leg Press: both soles lie on the platform, and the camera sees the side they stand on', () => {
    const exercise = findExercise('Leg Press')!
    if (exercise.camera.kind !== 'side') throw new Error('expected a side view')
    for (const j of sample('Leg Press')) {
      const foot = normalize(sub(j.ballR, j.heelR))
      const away = [foot[1], -foot[0]]
      const depth = (p: readonly number[]) => p[0] * away[0] + p[1] * away[1]
      expect(depth(j.ballL)).toBeCloseTo(depth(j.ballR), 5)
      expect(depth(j.heelL)).toBeCloseTo(depth(j.heelR), 5)
      // The far edge moves towards the feet, so their side of the platform is the visible one.
      const [x, y] = exercise.camera.farShift ?? [0.28, 0.1]
      expect(x * away[0] + y * away[1]).toBeLessThan(0)
    }
  })
})

describe('the whole catalog', () => {
  it('has all 55 exercises', () => expect(EXERCISES).toHaveLength(55))

  const travel = (joints: Joints[], name: JointName) => Math.max(...joints.map((j) => distance(j[name], joints[0][name])))

  it.each(['Barbell Curl', 'Dumbbell Biceps Curl', 'Hammer Curl', 'Cable Biceps Curl', 'Triceps Pushdown'])(
    '%s keeps the elbows at the sides',
    (name) => expect(travel(sample(name), 'elbowR')).toBeLessThan(3),
  )

  it.each([['Machine Chest Press', 22, 170], ['Chest-Supported Machine Row', 50, 8]] as const)(
    '%s moves the handles on a rigid arm',
    (name, x, y) => {
      const reach = sample(name).map((j) => Math.hypot(j.handR[0] - x, j.handR[1] - y))
      expect(Math.max(...reach) - Math.min(...reach)).toBeLessThan(0.3)
    },
  )

  it.each(['Barbell Bench Press', 'Barbell Overhead Press', 'Machine Shoulder Press', 'Seated Cable Row', 'Barbell Bent-Over Row'])(
    '%s starts or ends with almost straight arms',
    (name) => {
      const bends = sample(name).map((j) => flexion(j, 'shoulderR', 'elbowR', 'wristR'))
      expect(Math.min(...bends)).toBeLessThan(45)
      expect(Math.max(...bends)).toBeGreaterThan(90)
    },
  )

  it('Bird Dog and Dead Bug always move the opposite arm and leg', () => {
    for (const name of ['Bird Dog', 'Dead Bug']) {
      const joints = sample(name)
      const [first, second] = [joints[30], joints[90]]
      for (const [frame, arm, leg] of [[first, name === 'Bird Dog' ? 'R' : 'L', name === 'Bird Dog' ? 'L' : 'R'], [second, name === 'Bird Dog' ? 'L' : 'R', name === 'Bird Dog' ? 'R' : 'L']] as const) {
        const [stillArm, stillLeg] = [arm === 'R' ? 'L' : 'R', leg === 'R' ? 'L' : 'R'] as const
        expect(distance(frame[`hand${arm}`], joints[0][`hand${arm}`])).toBeGreaterThan(40)
        expect(distance(frame[`ankle${leg}`], joints[0][`ankle${leg}`])).toBeGreaterThan(40)
        expect(distance(frame[`hand${stillArm}`], joints[0][`hand${stillArm}`])).toBeLessThan(0.05)
        expect(distance(frame[`ankle${stillLeg}`], joints[0][`ankle${stillLeg}`])).toBeLessThan(0.05)
      }
    }
  })

  it('Plank and Side Plank stay completely still', () => {
    for (const name of ['Plank', 'Side Plank']) {
      const joints = sample(name)
      for (const joint of Object.keys(joints[0]) as JointName[]) expect(travel(joints, joint)).toBeLessThan(0.01)
    }
  })

  it('Assisted Pull-Up brings the chin over the bar', () => {
    const top = sample('Assisted Pull-Up').reduce((a, b) => (b.head[1] > a.head[1] ? b : a))
    expect(top.head[1] - 10).toBeGreaterThan(top.handR[1])
  })
})
