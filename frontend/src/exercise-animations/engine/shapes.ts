import type { Camera, Slab } from './types.ts'
import { cross, dot, normalize, rad, sub } from './vec.ts'
import type { Vec3 } from './vec.ts'

/** A solid: the tight skin around a few balls, or a cylinder. */
export type Ball = { at: Vec3; r: number }
export type Solid =
  | { kind: 'skin'; balls: readonly Ball[]; box?: boolean }
  /** `face`: the `to` end looks at the camera. `dim`: stays in shadow. */
  | { kind: 'cylinder'; from: Vec3; to: Vec3; r: number; face?: boolean; dim?: boolean }
  | { kind: 'wire'; from: Vec3; to: Vec3 }

export const COLORS = { background: '#14181d', line: '#262c34', cable: '#8b95a1' } as const

/** Each material has a lit colour and a shadow colour. Equal colours mean flat. */
export const TONES = {
  accent: { light: '#34d399', shade: '#1f9d70' },
  accentFar: { light: '#1f8f68', shade: '#17694d' },
  frame: { light: '#8b95a1', shade: '#8b95a1' },
  metal: { light: '#dfe5ec', shade: '#98a3b1' },
  /** Near weight plate: see-through, so it never hides the body. */
  glass: { light: '#34d399', shade: '#34d399' },
  cushion: { light: '#465163', shade: '#323b48' },
  floor: { light: '#262c34', shade: '#262c34' },
  cable: { light: 'none', shade: 'none' },
} as const
export type Tone = keyof typeof TONES
/** Tones drawn as lines instead of filled shapes. */
export const STROKES: Partial<Record<Tone, { color: string; width: number }>> = {
  cable: { color: COLORS.cable, width: 1.4 },
  glass: { color: '#34d399', width: 2 },
}
export const OPACITY: Partial<Record<Tone, number>> = { glass: 0.2 }

export type Part = {
  key: string
  tone: Tone
  solids: readonly Solid[]
  /** Not visible right now, but still counted, so the list of shapes never changes. */
  hidden?: boolean
  /** Never moves, so it is drawn only once. */
  still?: boolean
}

/**
 * The drawing grid is fine enough to use whole numbers only (0.1 px at 400 px).
 * Writing decimals into path strings was the slowest part of a frame.
 */
export const VIEW = 4000
/** Stroke widths and other small sizes are given on a 200-wide drawing. */
export const UNIT = VIEW / 200
type Point = readonly [number, number]

/** Tips a point over to the figure's left, around the front-to-back axis. */
export function tipped([x, y, z]: Vec3, degrees: number): Vec3 {
  const [s, c] = [Math.sin(rad(degrees)), Math.cos(rad(degrees))]
  return [x, y * c + z * s, z * c - y * s]
}

export function projector(camera: Camera) {
  const zoom = VIEW / camera.span
  const [cx, cy] = camera.center
  const toScreen = (x: number, y: number): Point => [
    VIEW / 2 + (x - cx) * zoom,
    VIEW / 2 - (y - cy) * zoom,
  ]
  if (camera.kind === 'side') {
    // Oblique: x and y are kept as they are, depth only nudges the far side.
    // The nudge levels off, so wide things such as a barbell stay close to the figure.
    const [right, up] = camera.farShift ?? [0.28, 0.1]
    const depth = (z: number) => 26 * Math.tanh(z / 26)
    return {
      zoom,
      project: ([x, y, z]: Vec3) => toScreen(x - depth(z) * right, y - depth(z) * up),
      axes: { right: [1, 0, 0] as Vec3, up: [0, 1, 0] as Vec3, eye: [0, 0, 1] as Vec3 },
    }
  }
  const [sy, cyaw] = [Math.sin(rad(camera.yaw)), Math.cos(rad(camera.yaw))]
  const [sp, cp] = [Math.sin(rad(camera.pitch)), Math.cos(rad(camera.pitch))]
  // The figure stays upright in its own space; a roll turns the camera and the floor around it.
  const back = (v: Vec3) => tipped(v, -(camera.roll ?? 0))
  const right = back([cyaw, 0, -sy])
  const up = back([-sy * sp, cp, -cyaw * sp])
  const eye = back([sy * cp, sp, cyaw * cp])
  return {
    zoom,
    project: (p: Vec3) => toScreen(dot(p, right), dot(p, up)),
    /** Screen directions in the figure's space; `eye` points at the viewer. */
    axes: { right, up, eye },
  }
}
export type Projector = ReturnType<typeof projector>

const STEPS = 24
const circle = (steps: number) =>
  Array.from({ length: steps }, (_, i): Point => {
    const angle = (i / steps) * Math.PI * 2
    return [Math.cos(angle), Math.sin(angle)]
  })
const CIRCLE = circle(STEPS)
/** For big round things such as weight plates. */
const FINE_CIRCLE = circle(STEPS * 2)

type Circle = { c: Point; r: number }

/**
 * Skin around several circles: for each direction, keep the circle that sticks out most.
 * No sorting, so it is much cheaper than a general hull.
 */
function skinAround(circles: readonly Circle[]) {
  // Tiny details (fingers, ears) need fewer points to look round.
  const steps = circles.every(({ r }) => r < 3 * UNIT) ? STEPS / 2 : STEPS
  const outermost = (angle: number) => {
    const [x, y] = [Math.cos(angle), Math.sin(angle)]
    let best = circles[0]
    let most = -Infinity
    for (const circle of circles) {
      const reach = circle.c[0] * x + circle.c[1] * y + circle.r
      if (reach > most) {
        most = reach
        best = circle
      }
    }
    return best
  }
  let d = ''
  const point = ({ c, r }: Circle, angle: number) => {
    d += `${d ? 'L' : 'M'}${n(c[0] + Math.cos(angle) * r)} ${n(c[1] + Math.sin(angle) * r)}`
  }
  /** Where the outline moves to another circle, look closer so none in between is skipped. */
  const between = (a: Circle, from: number, b: Circle, to: number, depth: number) => {
    if (a === b || depth === 0) return
    const middle = (from + to) / 2
    const found = outermost(middle)
    between(a, from, found, middle, depth - 1)
    point(found, middle)
    between(found, middle, b, to, depth - 1)
  }
  const turn = (Math.PI * 2) / steps
  let current = outermost(0)
  for (let i = 0; i < steps; i++) {
    const next = outermost((i + 1) * turn)
    point(current, i * turn)
    between(current, i * turn, next, (i + 1) * turn, 3)
    current = next
  }
  return `${d}Z`
}

/** Convex hull (monotone chain). Always wound the same way, so overlaps stay filled. */
function hull(points: Point[]) {
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const turn = (o: Point, a: Point, b: Point) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list: Point[]) => {
    const chain: Point[] = []
    for (const p of list) {
      while (chain.length > 1 && turn(chain[chain.length - 2], chain[chain.length - 1], p) <= 0) {
        chain.pop()
      }
      chain.push(p)
    }
    chain.pop()
    return chain
  }
  return [...half(points), ...half(points.reverse())]
}

const n = Math.round

/** Two circles and their shared tangents, with real arcs. Used for every limb. */
function capsule(a: Point, ra: number, b: Point, rb: number) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const d = Math.hypot(dx, dy)
  if (d <= Math.abs(ra - rb) + 1e-3) {
    const [c, r] = ra > rb ? [a, ra] : [b, rb]
    return `M${n(c[0] - r)} ${n(c[1])}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0Z`
  }
  const base = Math.atan2(dy, dx)
  const spread = Math.acos((ra - rb) / d)
  const on = (c: Point, r: number, angle: number) =>
    `${n(c[0] + r * Math.cos(angle))} ${n(c[1] + r * Math.sin(angle))}`
  const bigA = ra >= rb ? 1 : 0
  return (
    `M${on(a, ra, base + spread)}A${n(ra)} ${n(ra)} 0 ${bigA} 1 ${on(a, ra, base - spread)}` +
    `L${on(b, rb, base - spread)}A${n(rb)} ${n(rb)} 0 ${1 - bigA} 1 ${on(b, rb, base + spread)}Z`
  )
}

/** The lit area: the same shape, a bit smaller and moved towards the light (top left). */
const LIT_SIZE = 0.8
const LIT_SHIFT = 0.13

export function pathOf(solids: readonly Solid[], view: Projector, lit = false) {
  const { zoom } = view
  const size = lit ? LIT_SIZE : 1
  const project = (p: Vec3, r = 0): Point => {
    const [x, y] = view.project(p)
    const shift = lit ? r * zoom * LIT_SHIFT : 0
    return [x - shift, y - shift]
  }
  let d = ''
  for (const solid of solids) {
    if (solid.kind === 'wire') {
      const [a, b] = [project(solid.from), project(solid.to)]
      d += `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`
      continue
    }
    if (solid.kind === 'skin' && solid.balls.length === 2) {
      const [a, b] = solid.balls
      d += capsule(project(a.at, a.r), a.r * zoom * size, project(b.at, b.r), b.r * zoom * size)
      continue
    }
    if (solid.kind === 'skin') {
      const circles = solid.balls.map((ball) => ({
        c: project(ball.at, ball.r),
        r: ball.r * zoom * size,
      }))
      // Boxes are long with tiny corners, so they get the exact hull.
      d += solid.box
        ? outline(hull(circles.flatMap(({ c, r }) => CIRCLE.map(([x, y]): Point => [c[0] + x * r, c[1] + y * r]))))
        : skinAround(circles)
      continue
    }
    const points: Point[] = []
    const axis = normalize(sub(solid.to, solid.from))
    const u = normalize(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]))
    const v = cross(axis, u)
    const ring = (end: Vec3, r: number) =>
      (r > 10 ? FINE_CIRCLE : CIRCLE).map(([x, y]) =>
        project([
          end[0] + (u[0] * x + v[0] * y) * r,
          end[1] + (u[1] * x + v[1] * y) * r,
          end[2] + (u[2] * x + v[2] * y) * r,
        ]),
      )
    if (lit && solid.dim) continue
    if (lit && solid.face) {
      // Seen end-on: a lit end plate with a dark hub.
      const plate = hull(ring(solid.to, solid.r * 0.84))
      const hub = hull(ring(solid.to, solid.r * 0.3)).reverse()
      d += outline(plate) + outline(hub)
      continue
    }
    const inset = lit ? 0.12 : 0
    const span = sub(solid.to, solid.from)
    for (const k of [inset, 1 - inset]) {
      const end: Vec3 = [
        solid.from[0] + span[0] * k,
        solid.from[1] + span[1] * k,
        solid.from[2] + span[2] * k,
      ]
      points.push(...ring(end, solid.r * (lit ? 0.74 : 1)))
    }
    d += outline(hull(points))
  }
  return d
}

const outline = (points: Point[]) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`

// Small builders used by the figure and the equipment.
export const skin = (...balls: [Vec3, number][]): Solid => ({
  kind: 'skin',
  balls: balls.map(([at, r]) => ({ at, r })),
})
export const cylinder = (from: Vec3, to: Vec3, r: number, face = false): Solid => ({
  kind: 'cylinder',
  from,
  to,
  r,
  face,
})
export const wire = (from: Vec3, to: Vec3): Solid => ({ kind: 'wire', from, to })
/** Cushion, plate or beam between two points of the side view. */
export const slab = ({ from, to, r, halfWidth, z = 0, drop = 0 }: Slab): Solid => ({
  kind: 'skin',
  box: true,
  balls: [from, to].flatMap(([x, y]) =>
    (drop ? [y, y - drop] : [y]).flatMap((height) =>
      [z - halfWidth, z + halfWidth].map((depth): Ball => ({ at: [x, height, depth], r })),
    ),
  ),
})
/** Upright rounded box from two opposite corners. */
export const box = (a: Vec3, b: Vec3, r = 1.5): Solid => {
  const at = (i: 0 | 1 | 2, end: number) =>
    end ? Math.max(a[i], b[i]) - r : Math.min(a[i], b[i]) + r
  const balls: Ball[] = []
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) {
    balls.push({ at: [at(0, x), at(1, y), at(2, z)], r })
  }
  return { kind: 'skin', balls, box: true }
}
