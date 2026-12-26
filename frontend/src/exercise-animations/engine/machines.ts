import type { Built, Contact } from './equipment.ts'
import { BONES, SIDES, chestPoint, handAxis, signOf } from './skeleton.ts'
import type { Solved } from './skeleton.ts'
import { box, cylinder, skin, slab, tipped, wire } from './shapes.ts'
import type { Part, Solid } from './shapes.ts'
import type { EquipmentSpec, Exercise } from './types.ts'
import { add, along, dot, length, normalize, scale, sub } from './vec.ts'
import type { Vec3 } from './vec.ts'

/** Where a bar rests on the upper back. The Smith machine guides this same point. */
export const BAR_ON_BACK = { forward: -9, up: -7 } as const
/** Where a bar rests in the crease of the hips, in hip directions from the pelvis. */
export const BAR_ON_HIPS = { forward: 11.5, up: 1 } as const
/** Top of the shoulders, where calf-machine pads rest. */
export const SHOULDER_PAD = { forward: 0, up: 3.5 } as const

type MachineSpec = Extract<
  EquipmentSpec,
  {
    kind:
      | 'barbell' | 'fixture' | 'handles' | 'shin-lever' | 'foot-sled'
      | 'back-sled' | 'shoulder-carriage' | 'thigh-lever' | 'cable'
      | 'cross-cables' | 'press-lever' | 'press-carriage' | 'swing-arms' | 'assist-station' | 'side-mat'
  }
>

/** Length of each end of a cable rope. */
const ROPE = 30

export function buildMachine(
  spec: MachineSpec,
  exercise: Exercise,
  solved: Solved,
  holds: (planted: boolean) => Contact[],
): Built {
  const { joints: j, hips, chest, targets } = solved
  const flat = (p: Vec3, z = 0): Vec3 => [p[0], p[1], z]
  const middle = flat(scale(add(targets.R, targets.L), 0.5))

  switch (spec.kind) {
    case 'barbell': {
      const center =
        spec.at === 'back'
          ? chestPoint(j.neckBase, chest, BAR_ON_BACK)
          : spec.at === 'hips'
            ? along(along(j.pelvis, hips.forward, BAR_ON_HIPS.forward), hips.up, BAR_ON_HIPS.up)
            : middle
      const at = (z: number) => flat(center, z)
      // Hands sit on the bar, wherever along it they are.
      const contacts = (['R', 'L'] as const).map((side) => ({
        key: `hand${side}`,
        body: j[`hand${side}`],
        anchor: at(targets[side][2]),
        planted: false,
      }))
      const r = spec.plateRadius
      return {
        parts: [
          { key: 'plateFar', tone: exercise.camera.kind === 'side' ? 'accentFar' : 'accent', solids: [cylinder(at(-54), at(-50), r, true)] },
          { key: 'bar', tone: 'metal', solids: [cylinder(at(-50), at(50), 1.5)] },
          // See-through only where it would hide the body.
          { key: 'plateNear', tone: exercise.camera.kind === 'side' ? 'glass' : 'accent', solids: [cylinder(at(50), at(54), r)] },
          { key: 'hub', tone: 'metal', solids: [cylinder(at(54), at(60), 2.6)] },
        ],
        contacts,
      }
    }

    case 'fixture':
      return {
        parts: [{ key: spec.key, tone: spec.tone, still: true, solids: spec.slabs.map(slab) }],
        contacts: [],
      }

    case 'handles':
      return {
        parts: [
          {
            key: spec.key,
            tone: 'frame',
            still: true,
            solids: [cylinder(add(targets.R, [0, 0, 5]), add(targets.R, [0, 0, -5]), 2)],
          },
        ],
        contacts: holds(true),
      }

    case 'shin-lever': {
      // The axle of the machine lines up with the knee.
      const axle = flat(scale(add(j.kneeR, j.kneeL), 0.5))
      const shin = normalize(sub(j.ankleR, j.kneeR))
      const ahead: Vec3 = [-shin[1], shin[0], 0]
      const out = spec.side === 'front' ? 1 : -1
      const pad = along(along(axle, shin, spec.at), ahead, out * 8)
      const arm = 21
      return {
        parts: [
          {
            key: 'lever',
            tone: 'frame',
            solids: [
              skin([flat(axle, arm), 3.4], [flat(axle, arm), 3.4]),
              skin([flat(axle, arm), 2.2], [flat(along(axle, shin, spec.at * 0.9), arm), 2]),
              skin([flat(along(axle, shin, spec.at * 0.9), arm), 2], [flat(pad, arm), 2]),
            ],
          },
          { key: 'pad', tone: 'accent', solids: [cylinder(flat(pad, -18), flat(pad, 18), 4.6)] },
        ],
        contacts: [
          {
            key: 'shinPad',
            // Same spot on the shin all the way round.
            body: flat(along(along(j.kneeR, shin, spec.at), ahead, out * 8)),
            anchor: pad,
            planted: false,
          },
        ],
      }
    }

    case 'foot-sled': {
      const ball = flat(scale(add(j.ballR, j.ballL), 0.5))
      const heel = flat(scale(add(j.heelR, j.heelL), 0.5))
      const along1 = normalize(sub(ball, heel))
      const away: Vec3 = [along1[1], -along1[0], 0]
      const face = along(ball, away, 5)
      const [top, bottom] = [along(face, along1, 16), along(face, along1, -26)]
      return {
        parts: [
          {
            key: 'platform',
            tone: 'accent',
            solids: [
              slab({ from: [top[0], top[1]], to: [bottom[0], bottom[1]], r: 2.2, halfWidth: 24 }),
            ],
          },
          {
            key: 'carriage',
            tone: 'frame',
            solids: [skin([face, 3], [along(face, away, 14), 3]), skin([along(top, along1, -6), 2.4], [along(face, away, 14), 2.4])],
          },
        ],
        contacts: [],
      }
    }

    case 'back-sled': {
      const behind = (p: Vec3, up: number): readonly [number, number] => {
        const q = along(along(p, chest.forward, -13), chest.up, up)
        return [q[0], q[1]]
      }
      const top = along(j.neckBase, chest.up, 2)
      return {
        parts: [
          {
            key: 'backPad',
            tone: 'cushion',
            solids: [slab({ from: behind(j.pelvis, -6), to: behind(j.neckBase, 0), r: 3, halfWidth: 15 })],
          },
          {
            key: 'sledHandles',
            tone: 'frame',
            solids: [
              skin([along(targets.R, chest.up, -5), 1.9], [along(targets.R, chest.up, 6), 1.9]),
              skin([along(targets.R, chest.up, 6), 1.9], [[top[0], top[1], targets.R[2]], 1.9]),
            ],
          },
          {
            key: 'sledHandleFar',
            tone: 'frame',
            solids: [
              skin([along(targets.L, chest.up, -5), 1.9], [along(targets.L, chest.up, 6), 1.9]),
              skin([along(targets.L, chest.up, 6), 1.9], [[top[0], top[1], targets.L[2]], 1.9]),
            ],
          },
          {
            key: 'shoulderPads',
            tone: 'accent',
            solids: [skin([[top[0], top[1], 15], 3.6], [[...flat(along(top, chest.forward, -13)).slice(0, 2), 15] as unknown as Vec3, 3.6])],
          },
        ],
        contacts: [],
      }
    }

    case 'shoulder-carriage': {
      const pad = chestPoint(j.neckBase, chest, SHOULDER_PAD)
      const x = exercise.base.kind === 'standing' ? (exercise.base.rail?.x ?? 0) : 0
      const anchor: Vec3 = [x, pad[1], 0]
      const arm: Vec3 = [x + 2, pad[1] + 1, 16]
      return {
        parts: [
          {
            key: 'carriage',
            tone: 'frame',
            solids: [
              skin([arm, 2.4], [[spec.postX, pad[1] + 1, 8], 2.4]),
              box([spec.postX - 5, pad[1] - 6, -5], [spec.postX + 5, pad[1] + 12, 5]),
            ],
          },
          {
            key: 'shoulderPads',
            tone: 'accent',
            solids: [skin([[x - 5, pad[1] + 1, 15], 3.8], [[x + 6, pad[1] + 1, 15], 3.8])],
          },
        ],
        contacts: [{ key: 'shoulderPad', body: flat(pad), anchor, planted: false }],
      }
    }

    case 'thigh-lever': {
      const pivot: Vec3 = [...spec.pivot, 0]
      const [hip, knee] = [flat(j.hipR), flat(j.kneeR)]
      const thigh = normalize(sub(knee, hip))
      const above: Vec3 = [-thigh[1], thigh[0], 0]
      const offset = 11
      // Rigid lever: its length is fixed, so find the angle where the pad rests on the thigh.
      const reach = length(sub(pivot, [hip[0] + spec.at, hip[1] + offset, 0]))
      const padAt = (angle: number): Vec3 => add(pivot, [-reach * Math.cos(angle), reach * Math.sin(angle), 0])
      const gap = (angle: number) => dot(sub(padAt(angle), hip), above) - offset
      let [low, high] = [-0.9, 0.9]
      for (let i = 0; i < 40; i++) {
        const half = (low + high) / 2
        if (gap(half) > 0) high = half
        else low = half
      }
      const pad = padAt((low + high) / 2)
      const onThigh = along(along(hip, thigh, dot(sub(pad, hip), thigh)), above, offset)
      return {
        parts: [
          {
            key: 'lever',
            tone: 'frame',
            solids: [skin([flat(pivot, 14), 3.2], [flat(pad, 14), 2.6])],
          },
          { key: 'pad', tone: 'accent', solids: [cylinder(flat(pad, -18), flat(pad, 18), 4.2)] },
        ],
        contacts: [{ key: 'thighPad', body: onThigh, anchor: pad, planted: false }],
      }
    }

    case 'cable': {
      const [px, py, pz] = spec.pulley
      const end = spec.to === 'hands' ? middle : j.ankleR
      const toPulley = normalize(sub(spec.pulley, end))
      const rope: Solid[] =
        spec.to === 'hands'
          ? [skin([targets.R, 1.6], [along(middle, toPulley, 12), 1.6]), skin([targets.L, 1.6], [along(middle, toPulley, 12), 1.6])]
          : [skin([along(j.ankleR, toPulley, -1), 4.6], [along(along(j.ankleR, normalize(sub(j.kneeR, j.ankleR)), 5), toPulley, -1), 4.8])]
      if (spec.to === 'hands' && spec.grip === 'bar') {
        const wide = Math.abs(targets.R[2]) + 8
        rope.splice(0, 2, skin([flat(middle, wide), 1.8], [flat(middle, -wide), 1.8]))
      } else if (spec.to === 'hands' && spec.grip === 'handle') {
        rope.splice(0, 2, skin([add(middle, [0, -7, 0]), 1.8], [add(middle, [0, 7, 0]), 1.8]), skin([middle, 1.3], [along(middle, toPulley, 8), 1.3]))
      } else if (spec.to === 'hands') {
        // The two ends of the rope keep their length while the hands move apart.
        const knot = along(middle, toPulley, Math.sqrt(Math.max(9, ROPE ** 2 - targets.R[2] ** 2)))
        rope.splice(0, 2, ...[targets.R, targets.L].map((hand) => skin([along(hand, sub(hand, knot), 4 / ROPE), 1.6], [knot, 1.6])))
      }
      const tail =
        spec.to === 'ankle'
          ? along(end, toPulley, 4)
          : spec.grip === 'bar'
            ? middle
            : spec.grip === 'handle'
              ? along(middle, toPulley, 8)
              : along(middle, toPulley, Math.sqrt(Math.max(9, ROPE ** 2 - targets.R[2] ** 2)))
      return {
        parts: [
          { key: 'cable', tone: 'cable', solids: [wire(spec.pulley, tail)] },
          { key: 'attachment', tone: 'accent', solids: rope },
          { key: 'pulley', tone: 'frame', still: true, solids: [cylinder([px, py, pz - 1.5], [px, py, pz + 1.5], 5)] },
        ],
        contacts: spec.to === 'hands' ? holds(false) : [],
      }
    }

    case 'cross-cables': {
      const [x, y, z] = spec.pulley
      return {
        parts: SIDES.flatMap((side): Part[] => {
          const s = signOf(side)
          const pulley: Vec3 = [x, y, s * z]
          const hand = j[`hand${side}`]
          const axis = handAxis(exercise, solved, side)
          const strap = along(hand, normalize(sub(pulley, hand)), 9)
          return [
            {
              key: `tower${side}`,
              tone: 'frame',
              still: true,
              solids: [
                box([x - 4, 0, s * (z + 7) - 4], [x + 4, y + 14, s * (z + 7) + 4]),
                box([x - 16, 0, s * (z + 7) - 7], [x + 16, 4, s * (z + 7) + 7]),
              ],
            },
            { key: `pulley${side}`, tone: 'frame', still: true, solids: [cylinder([x - 1.5, y, s * z], [x + 1.5, y, s * z], 5)] },
            { key: `cable${side}`, tone: 'cable', solids: [wire(pulley, strap)] },
            {
              key: `handle${side}`,
              tone: 'accent',
              solids: [
                skin([along(hand, axis, -6), 1.8], [along(hand, axis, 6), 1.8]),
                skin([along(hand, axis, -6), 1], [strap, 1]),
                skin([along(hand, axis, 6), 1], [strap, 1]),
              ],
            },
          ]
        }),
        contacts: [],
      }
    }

    case 'press-lever': {
      return {
        parts: SIDES.flatMap((side): Part[] => {
          const hand = targets[side]
          const z = hand[2] + signOf(side) * 7
          const axis = handAxis(exercise, solved, side)
          return [
            { key: `lever${side}`, tone: 'frame', solids: [skin([[...spec.pivot, z], 3], [[hand[0], hand[1], z], 2])] },
            { key: `handle${side}`, tone: 'accent', solids: [skin([along(hand, axis, -7), 2], [along(hand, axis, 7), 2])] },
          ]
        }),
        contacts: holds(false),
      }
    }

    case 'press-carriage': {
      const [x, low, z] = spec.rail
      return {
        parts: SIDES.flatMap((side): Part[] => {
          const s = signOf(side)
          const hand = targets[side]
          return [
            {
              key: `rail${side}`,
              tone: 'frame',
              still: true,
              solids: [box([x - 3, low, s * z - 3], [x + 3, spec.top, s * z + 3])],
            },
            {
              key: `carriage${side}`,
              tone: 'accent',
              solids: [
                skin([[hand[0], hand[1], hand[2] - s * 7], 2.1], [[hand[0], hand[1], s * z], 2.1]),
                box([Math.min(x, hand[0]) - 2, hand[1] - 6, s * z - 4.5], [Math.max(x, hand[0]) + 2, hand[1] + 6, s * z + 4.5], 1.5),
              ],
            },
          ]
        }),
        contacts: holds(false),
      }
    }

    case 'swing-arms': {
      const shoulder = scale(add(j.shoulderR, j.shoulderL), 0.5)
      return {
        parts: SIDES.flatMap((side): Part[] => {
          const hand = j[`hand${side}`]
          const axle: Vec3 = [shoulder[0], spec.height, signOf(side) * BONES.clavicle]
          const above: Vec3 = [hand[0], spec.height, hand[2]]
          return [
            {
              key: `lever${side}`,
              tone: 'frame',
              solids: [skin([axle, 2.6], [above, 2.4]), skin([above, 2.4], [add(hand, [0, 7, 0]), 1.8])],
            },
            { key: `handle${side}`, tone: 'accent', solids: [skin([add(hand, [0, -7, 0]), 2], [add(hand, [0, 7, 0]), 2])] },
          ]
        }),
        contacts: [],
      }
    }

    case 'assist-station': {
      const [x, y, z] = targets.R
      const post = spec.postX
      const knee = flat(scale(add(j.kneeR, j.kneeL), 0.5))
      const top = knee[1] - 5.5
      const shin = scale(add(j.ankleR, j.ankleL), 0.5)
      return {
        parts: [
          {
            key: 'frame',
            tone: 'frame',
            still: true,
            solids: [
              ...[-1, 1].map((s) => box([post - 3, 0, s * (z + 12) - 3], [post + 3, y + 4, s * (z + 12) + 3])),
              ...[-1, 1].map((s) => box([post - 26, 0, s * (z + 12) - 4], [post + 26, 4, s * (z + 12) + 4])),
              ...[-1, 1].map((s) => box([Math.min(post, x) - 2, y - 2, s * (z + 12) - 2], [Math.max(post, x) + 2, y + 3, s * (z + 12) + 2])),
            ],
          },
          { key: 'column', tone: 'frame', still: true, solids: [box([post - 3, 0, -3], [post + 3, y - 60, 3])] },
          {
            key: 'pad',
            tone: 'accent',
            solids: [box([shin[0] + 14, top - 6, -17], [knee[0] + 9, top, 17], 2)],
          },
          { key: 'padArm', tone: 'cushion', solids: [box([knee[0], top - 11, -4], [post, top - 6, 4])] },
          { key: 'bar', tone: 'metal', still: true, solids: [skin([[x, y, -z - 12], 1.9], [[x, y, z + 12], 1.9])] },
        ],
        contacts: [
          ...holds(true),
          { key: 'knees', body: knee, anchor: [knee[0], top + 5.5, 0], planted: false },
        ],
      }
    }

    case 'side-mat': {
      const roll = exercise.camera.kind === 'orbit' ? (exercise.camera.roll ?? 0) : 0
      const corner = (x: number, y: number, along: number): [Vec3, number] => [tipped([x, y, along], -roll), 0.8]
      const corners = [-spec.halfWidth, spec.halfWidth].flatMap((x) =>
        [spec.from, spec.to].flatMap((z) => [corner(x, spec.level - 0.8, z), corner(x, spec.level - 3, z)]),
      )
      return { parts: [{ key: 'floor', tone: 'floor', still: true, solids: [skin(...corners)] }], contacts: [] }
    }
  }
}

