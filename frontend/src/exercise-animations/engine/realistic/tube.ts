import type { Projector } from '../shapes.ts'
import { add, along, cross, dot, length, normalize, scale, sub } from '../vec.ts'
import type { Vec3 } from '../vec.ts'

export type Point = readonly [number, number]

/**
 * One cross-section of a body part: a centre, which way is front and side,
 * and how far the surface reaches in each of the four directions.
 */
export type Ring = {
  at: Vec3
  front: Vec3
  side: Vec3
  /** front, back, outside, inside */
  reach: readonly [number, number, number, number]
  /** 0 = shaded normally, 1 = melts into the part it grows out of. */
  melt?: number
  /** How bright that part is there. Tones then continue across the border. */
  tone?: number
}

/** The light never moves: from the top left, a little in front of the figure. */
const LIGHT = normalize([-0.42, 0.66, 0.62])
const rightAngle = Math.PI / 2
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v))
/** 0 to 1 without corners. */
export const ease = (v: number) => {
  const t = clamp(v, 0, 1)
  return t * t * (3 - 2 * t)
}

type Slice = {
  c: Point
  n: Point
  half: number
  phi: number
  strength: number
  melt: number
  ring: Ring
  center: Vec3
  axes: readonly [number, number]
  toEye: Vec3
  /** 1 when seen from the side, near 0 when pointing at the camera. */
  sideways: number
}

/** A continuous surface through all rings, as the camera sees it. */
export type Tube = { slices: Slice[]; view: Projector }

export function tube(rings: readonly Ring[], view: Projector): Tube {
  const { right, up, eye } = view.axes
  const light = add(add(scale(right, LIGHT[0]), scale(up, LIGHT[1])), scale(eye, LIGHT[2]))
  const centers = rings.map(({ at, front, side, reach: [f, b, o, i] }) =>
    along(along(at, front, (f - b) / 2), side, (o - i) / 2),
  )
  const flat = centers.map((center) => view.project(center))
  let lastNormal: Point = [1, 0]
  const slices = rings.map((ring, i): Slice => {
    const [a, b] = [Math.max(0, i - 1), Math.min(rings.length - 1, i + 1)]
    const [dx, dy] = [flat[b][0] - flat[a][0], flat[b][1] - flat[a][1]]
    const size = Math.hypot(dx, dy)
    const n: Point = size > 1e-3 ? [-dy / size, dx / size] : lastNormal
    lastNormal = n
    // Screen y runs down, world y runs up.
    const across = add(scale(right, n[0]), scale(up, -n[1]))
    const axis = normalize(sub(centers[b], centers[a]))
    const facing = sub(eye, scale(axis, dot(eye, axis)))
    // Pointing straight at the camera there is no clear "towards the viewer" side; ease into the eye direction.
    const toEye = normalize(add(facing, scale(eye, 0.45 * (1 - length(facing)) ** 2)))
    const [f, bk, o, inn] = ring.reach
    const axes = [(f + bk) / 2, (o + inn) / 2] as const
    const x = dot(light, across)
    // A little light always comes from the viewer. Without it, a highlight could jump from one
    // edge to the other when a limb turns its back to the light.
    const straight = dot(light, toEye)
    const y = (straight + Math.sqrt(straight * straight + 0.12)) / 2
    return {
      c: flat[i],
      n,
      half: Math.hypot(axes[0] * dot(ring.front, across), axes[1] * dot(ring.side, across)) * view.zoom,
      phi: Math.atan2(x, y),
      strength: Math.hypot(x, y),
      melt: ring.melt ?? 0,
      ring,
      center: centers[i],
      axes,
      toEye,
      sideways: Math.min(1, length(facing) * 1.25),
    }
  })
  return { slices, view }
}

const n0 = Math.round
/** Closed curve through the midpoints, so there are no corners. */
export function smooth(points: readonly Point[]) {
  const mid = (a: Point, b: Point) => `${n0((a[0] + b[0]) / 2)} ${n0((a[1] + b[1]) / 2)}`
  let d = `M${mid(points[points.length - 1], points[0])}`
  points.forEach((p, i) => {
    d += `Q${n0(p[0])} ${n0(p[1])} ${mid(p, points[(i + 1) % points.length])}`
  })
  return `${d}Z`
}

/**
 * How far an end bulges out. Seen from the side that is the rounding we asked for;
 * a limb pointing at the camera shows its full round cross-section instead.
 */
const capSize = ({ sideways }: Slice, cap: number) => cap * sideways + (1 - sideways) * 1.1

/** Rounded start and end of a strip between two across-positions (-1 to 1). */
function strip({ slices }: Tube, range: (slice: Slice) => readonly [number, number], caps: readonly [number, number]) {
  const left: Point[] = []
  const right: Point[] = []
  const at = ({ c, n, half }: Slice, u: number, out = 0): Point => [
    c[0] + n[0] * half * u - n[1] * out,
    c[1] + n[1] * half * u + n[0] * out,
  ]
  const last = slices.length - 1
  slices.forEach((slice, i) => {
    const [a, b] = range(slice)
    const w = ((b - a) / 2) * slice.half
    const m = (a + b) / 2
    if (i === 0 && caps[0] > 0) {
      left.push(at(slice, m + (a - m) * 0.62, w * 0.86 * capSize(slice, caps[0])))
      right.push(at(slice, m + (b - m) * 0.62, w * 0.86 * capSize(slice, caps[0])))
    }
    left.push(at(slice, a))
    right.push(at(slice, b))
    if (i === last && caps[1] > 0) {
      left.push(at(slice, m + (a - m) * 0.62, -w * 0.86 * capSize(slice, caps[1])))
      right.push(at(slice, m + (b - m) * 0.62, -w * 0.86 * capSize(slice, caps[1])))
    }
  })
  return smooth([...left, ...right.reverse()])
}

export type TubeStyle = { caps?: readonly [number, number] }

/** The whole outline. */
export const outlineOf = (shape: Tube, { caps = [1, 1] }: TubeStyle = {}) => strip(shape, () => [-1, 1], caps)

/**
 * The part of the surface that is brighter than `level` (0 to 1).
 * Worked out from the angle between surface and light, so it slides smoothly as a limb turns.
 */
export function litArea(shape: Tube, level: number, { caps = [1, 1] }: TubeStyle = {}) {
  const keep = level < 0.7 ? 1 : 0
  return strip(
    shape,
    ({ phi, strength, melt: full, sideways, ring }) => {
      // Pointing at the camera, the far end is out of sight and must not show through.
      const melt = full * sideways
      // Highlights grow in gently when a surface turns into the light.
      const over = clamp((strength - level) / 0.14, 0, 1)
      const spread = Math.acos(clamp(level / strength, -1, 1)) * over * over * (3 - 2 * over)
      const a = Math.sin(clamp(phi - spread, -rightAngle, rightAngle))
      const b = Math.sin(clamp(phi + spread, -rightAngle, rightAngle))
      const m = (a + b) / 2
      // Where a limb grows out of the body, tones flow together instead of ending in an edge.
      const same = ring.tone === undefined || !keep ? keep : ease((ring.tone - level) / 0.16 + 0.5)
      return [a + (m - (m + 1) * same - a) * melt, b + (m + (1 - m) * same - b) * melt]
    },
    caps,
  )
}

/** How bright the surface is at a world point, as seen by the camera. */
export function brightnessAt({ slices, view }: Tube, point: Vec3) {
  const [x, y] = view.project(point)
  let best = { away: Infinity, value: 0 }
  for (let i = 1; i < slices.length; i++) {
    const [p, q] = [slices[i - 1], slices[i]]
    const [dx, dy] = [q.c[0] - p.c[0], q.c[1] - p.c[1]]
    const k = clamp(((x - p.c[0]) * dx + (y - p.c[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1)
    const away = Math.hypot(x - p.c[0] - dx * k, y - p.c[1] - dy * k)
    const on = ({ c, n, half, phi, strength }: Slice) => {
      const across = clamp(((x - c[0]) * n[0] + (y - c[1]) * n[1]) / half, -1, 1)
      return strength * Math.cos(Math.asin(across) - phi)
    }
    if (away < best.away) best = { away, value: on(p) * (1 - k) + on(q) * k }
  }
  return best.value
}

/** Position on the surface: `along` counts rings, `angle` runs from front (0) to outside (90). */
function surface({ slices, view }: Tube, position: number, angle: number) {
  const i = clamp(Math.floor(position), 0, slices.length - 2)
  const k = position - i
  const on = (slice: Slice) => {
    const [cos, sin] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)]
    const way = add(scale(slice.ring.front, cos), scale(slice.ring.side, sin))
    const p = along(along(slice.center, slice.ring.front, slice.axes[0] * cos), slice.ring.side, slice.axes[1] * sin)
    return { p: view.project(p), facing: dot(way, slice.toEye) }
  }
  const [a, b] = [on(slices[i]), on(slices[i + 1])]
  return {
    p: [a.p[0] + (b.p[0] - a.p[0]) * k, a.p[1] + (b.p[1] - a.p[1]) * k] as Point,
    facing: a.facing + (b.facing - a.facing) * k,
  }
}

/**
 * A soft crease or muscle edge on the surface, thickest in the middle.
 * It gets thinner as it turns away from the camera, so it never pops in or out.
 */
export function crease(
  shape: Tube,
  points: readonly (readonly [position: number, angle: number])[],
  width: number,
) {
  const STEPS = 6
  const path: { p: Point; w: number }[] = []
  for (let i = 0; i <= STEPS; i++) {
    const t = (i / STEPS) * (points.length - 1)
    const j = Math.min(Math.floor(t), points.length - 2)
    const [a, b] = [points[j], points[j + 1]]
    const { p, facing } = surface(shape, a[0] + (b[0] - a[0]) * (t - j), a[1] + (b[1] - a[1]) * (t - j))
    const seen = clamp(facing * 2.2, 0, 1)
    path.push({ p, w: Math.sin((i / STEPS) * Math.PI) * width * seen * shape.view.zoom })
  }
  const up: Point[] = []
  const down: Point[] = []
  path.forEach(({ p, w }, i) => {
    const [q, r] = [path[Math.max(0, i - 1)].p, path[Math.min(STEPS, i + 1)].p]
    const size = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1
    const n: Point = [-(r[1] - q[1]) / size, (r[0] - q[0]) / size]
    up.push([p[0] + n[0] * w, p[1] + n[1] * w])
    down.push([p[0] - n[0] * w, p[1] - n[1] * w])
  })
  return smooth([...up, ...down.reverse()])
}

/** Part of `direction` that is square to the bone from a to b. */
export function squareTo(a: Vec3, b: Vec3, direction: Vec3): Vec3 {
  const bone = normalize(sub(b, a))
  return normalize(sub(direction, scale(bone, dot(direction, bone))))
}

/** Surface measurements: [distance along the limb, front, back, outside, inside]. */
export type Profile = readonly (readonly [number, number, number, number, number])[]

/** Reads a profile at any distance, without kinks. */
export function measure(profile: Profile, x: number): [number, number, number, number] {
  let i = 0
  while (i < profile.length - 2 && x > profile[i + 1][0]) i++
  const [p, q] = [profile[i], profile[i + 1]]
  const t = clamp((x - p[0]) / (q[0] - p[0]), 0, 1)
  const k = t * t * (3 - 2 * t)
  return [1, 2, 3, 4].map((j) => p[j] + (q[j] - p[j]) * k) as [number, number, number, number]
}

/**
 * Rings along two bones that share a joint. Around the joint the centre line is a curve,
 * so the skin bends as one surface.
 */
export function limbRings(
  [a, joint, b]: readonly [Vec3, Vec3, Vec3],
  /** Side of the joint that bends outwards for a knee (front) or inwards for an elbow. */
  fronts: readonly [Vec3, Vec3],
  /** 1 for the right limb, -1 for the left: which way round is "outside". */
  hand: number,
  profile: Profile,
  distances: readonly number[],
  grow = 0,
): Ring[] {
  const [first, second] = [sub(joint, a), sub(b, joint)]
  const [l1, l2] = [length(first), length(second)]
  const [u1, u2] = [scale(first, 1 / l1), scale(second, 1 / l2)]
  const BLEND = 7
  return distances.map((x) => {
    const past = x - l1
    let at: Vec3
    let turn: number
    if (past < -BLEND) {
      at = along(a, u1, x)
      turn = 0
    } else if (past > BLEND) {
      at = along(joint, u2, past)
      turn = 1
    } else {
      turn = (past + BLEND) / (2 * BLEND)
      const [p, q] = [along(joint, u1, -BLEND), along(joint, u2, BLEND)]
      at = add(add(scale(p, (1 - turn) ** 2), scale(joint, 2 * turn * (1 - turn))), scale(q, turn ** 2))
    }
    const bone = normalize(add(scale(u1, 1 - turn), scale(u2, turn)))
    const rough = add(scale(fronts[0], 1 - turn), scale(fronts[1], turn))
    const front = normalize(sub(rough, scale(bone, dot(rough, bone))))
    const side = scale(normalize(cross(bone, front)), hand)
    const reach = measure(profile, x).map((r) => r + grow) as [number, number, number, number]
    return { at, front, side, reach }
  })
}
