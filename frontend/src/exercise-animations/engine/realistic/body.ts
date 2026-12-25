import type { Projector } from '../shapes.ts'
import { FOOT, SIDES, handAxis, isFlat, signOf } from '../skeleton.ts'
import type { Side, Solved } from '../skeleton.ts'
import type { Exercise } from '../types.ts'
import { add, along, cross, dot, length, normalize, scale, sub } from '../vec.ts'
import type { Vec3 } from '../vec.ts'
import { HEADS, headViewOf, placeHead } from './head.ts'
import { LEVELS, dim, ramp } from './palette.ts'
import type { Material } from './palette.ts'
import { brightnessAt, crease, ease, limbRings, litArea, measure, outlineOf, squareTo, tube } from './tube.ts'
import type { Profile, Ring, Tube } from './tube.ts'

export type Shape = {
  key: string
  d: string
  fill: string
  opacity?: number
  stroke?: string
  strokeWidth?: number
  transform?: string
}
export type Detail = 'full' | 'small'

// ---------- Measurements of the body, in centimetres ----------
// [distance from the hip or shoulder, front, back, outside, inside]

const LEG: Profile = [
  [-6, 7.6, 9.4, 7.6, 6.6],
  [0, 8.6, 10.4, 8.6, 7.6],
  [8, 9, 9.8, 8.8, 7.8],
  [18, 8.8, 8.4, 8.2, 7.4],
  [28, 7.6, 7.2, 7, 6.6],
  [37, 6.2, 5.6, 5.8, 5.8],
  [43, 6, 5, 5.3, 5.3],
  [48, 5.2, 5.2, 5, 5],
  [55, 4.4, 6.5, 5.6, 5.3],
  [62, 4.1, 6.2, 5.3, 4.9],
  [70, 3.7, 4.4, 4, 3.9],
  [78, 3.3, 3.3, 3.1, 3.1],
  [85, 3.3, 3.6, 3.1, 3.3],
]
const ARM: Profile = [
  [-3, 5.6, 5.6, 4.4, 3.6],
  [1, 6.3, 6.1, 5.4, 4.4],
  [6, 6.3, 6, 5.7, 4.6],
  [12, 5.2, 5.3, 4.7, 4.3],
  [18, 5.1, 4.9, 4.3, 4.2],
  [24, 4.3, 4.1, 3.9, 3.9],
  [30, 3.7, 4, 4, 3.8],
  [35, 4.2, 3.7, 4.4, 4],
  [40, 4, 3.3, 4, 3.7],
  [48, 3.1, 2.7, 3.2, 3],
  [56, 2.2, 2.1, 2.9, 2.7],
]
/** Heights above the pelvis joint; the last two columns are half the width. */
const TRUNK: Profile = [
  [-9, 7, 8.4, 11, 11],
  [-3, 9, 10.2, 15.6, 15.6],
  [3, 9.7, 10, 16.2, 16.2],
  [10, 9.8, 8.8, 14.8, 14.8],
  [18, 9.6, 7.8, 13.8, 13.8],
  [26, 10.4, 8.8, 15, 15],
  [34, 11.8, 10.2, 17, 17],
  [40, 11.6, 10.8, 18.4, 18.4],
  [44.5, 9.4, 10, 18.6, 18.6],
  [48, 7, 8.6, 16.4, 16.4],
  [50.5, 5.9, 7.4, 11.6, 11.6],
  [53, 5.3, 6.7, 7.4, 7.4],
]

const ARM_STOPS = [11, 15, 19, 22.5, 25, 27, 28.5, 29.5, 30.5, 31.5, 33, 35, 38, 42, 46.5, 51.5, 56]

const range = (from: number, to: number, count: number) =>
  Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1))

type Draw = {
  view: Projector
  detail: Detail
  shapes: Shape[]
  /** Where fingers go when a bar has to be drawn between them and the palm. */
  fingers?: Shape[]
}
/** The shirt from hem to collar, without sleeves. */
const SHIRT = [-1, 1, 5, 10, 15, 20, 25, 30, 34, 38, 41, 44, 46.5, 48, 49.2, 50.2]
const shirtOf = (solved: Solved, view: Projector) => tube(trunkRings(solved, SHIRT, 0.8), view)

/** Base colour plus one lighter layer per brightness level. */
function paint(
  { detail, shapes }: Draw,
  key: string,
  surface: Tube,
  material: Material,
  far: boolean,
  caps: readonly [number, number] = [1, 1],
) {
  const colors = ramp(material, far)
  shapes.push({ key, d: outlineOf(surface, { caps }), fill: colors[detail === 'full' ? 0 : 1] })
  LEVELS.forEach((level, i) => {
    // Small pictures keep two of the five steps.
    if (detail === 'small' && i !== 1 && i !== 3) return
    shapes.push({ key: `${key}Lit${i}`, d: litArea(surface, level, { caps }), fill: colors[i + 1] })
  })
}

function mark({ shapes, detail }: Draw, key: string, d: string, fill: string, opacity: number) {
  if (detail === 'full') shapes.push({ key, d, fill, opacity })
}

/** Soft shadow that a near limb throws on the body behind it (invisible on the dark background). */
function shadow({ shapes, view }: Draw, key: string, surface: Tube, strength = 0.26, caps: readonly [number, number] = [1, 1]) {
  const [x, y] = [Math.round(1.5 * view.zoom), Math.round(1.3 * view.zoom)]
  shapes.push({ key, d: outlineOf(surface, { caps }), fill: '#10141a', opacity: strength, transform: `translate(${x} ${y})` })
}

// ---------- Trunk ----------

function trunkRings({ joints: j, hips, chest, pose }: Solved, heights: readonly number[], grow: number): Ring[] {
  const points = [along(j.pelvis, hips.up, -12), j.pelvis, j.spine1, j.spine2, j.neckBase, along(j.neckBase, chest.up, 6)]
  const at = [-12, 0, 10, 24, 50, 56]
  return heights.map((height) => {
    let i = 0
    while (i < at.length - 2 && height > at[i + 1]) i++
    const k = (height - at[i]) / (at[i + 1] - at[i])
    const turn = Math.min(1, Math.max(0, (height - 4) / 26))
    const front = normalize(add(scale(hips.forward, 1 - turn), scale(chest.forward, turn)))
    // Breathing in widens the ribs a little, most of all at the front.
    const air = (pose.breath ?? 0) * Math.exp(-(((height - 30) / 13) ** 2))
    const reach = measure(TRUNK, height).map((r, way) => r + grow + air * [1.1, 0.2, 0.7, 0.7][way]) as [number, number, number, number]
    return { at: add(points[i], scale(sub(points[i + 1], points[i]), k)), front, side: [0, 0, 1], reach }
  })
}

function drawHips(draw: Draw, solved: Solved) {
  paint(draw, 'hips', tube(trunkRings(solved, [-9, -6, -3, 0, 3, 6, 10], 0.8), draw.view), 'shorts', false, [0.5, 0])
}

function drawTrunk(draw: Draw, solved: Solved, hipsFirst: boolean) {
  const { joints: j, chest } = solved
  const neck = [-4, 0, 4, 8, 11].map((up, i): Ring => {
    const k = i / 4
    return {
      at: add(scale(along(j.neckBase, chest.up, up), 1 - k), scale(along(j.skullBase, solved.headFrame.up, up - 9), k)),
      front: solved.headFrame.forward,
      side: [0, 0, 1],
      reach: [5.2 + 1.2 * (1 - k), 6 + 1 * (1 - k), 6 + 2 * (1 - k) ** 2, 6 + 2 * (1 - k) ** 2],
    }
  })
  paint(draw, 'neck', tube(neck, draw.view), 'skin', false, [0, 1])
  if (!hipsFirst) drawHips(draw, solved)
  const shirt = shirtOf(solved, draw.view)
  // Fills the slope between neck and shoulders behind the shirt, however high the arms are.
  // From the side it would be hidden anyway.
  for (const side of draw.view.axes.eye[0] > 0.25 ? SIDES : []) {
    const [from, to] = [along(j.neckBase, chest.up, -5), along(j[`shoulder${side}`], chest.up, -2.6)]
    const slope = [0.1, 0.4, 0.7, 1].map((k): Ring => {
      const r = 7.4 - 1.9 * k
      return {
        at: add(from, scale(sub(to, from), k)),
        front: chest.forward,
        side: chest.up,
        reach: [r, r, r, r],
      }
    })
    paint(draw, `slope${side}`, tube(slope, draw.view), 'shirt', false, [0, 0.6])
  }
  paint(draw, 'shirt', shirt, 'shirt', false, [0.12, 0.15])
  const dark = ramp('shirt', false)[0]
  // Ring numbers: 0 is the hem, 9 the chest, 13 the collar.
  for (const s of [1, -1]) {
    mark(draw, `chest${s}`, crease(shirt, [[8, s * 12], [7.1, s * 34], [8.2, s * 62]], 0.75), dark, 0.42)
    mark(draw, `lat${s}`, crease(shirt, [[9.4, s * 96], [7, s * 104], [4, s * 98]], 0.8), dark, 0.32)
    mark(draw, `foldLow${s}`, crease(shirt, [[1.2, s * 108], [2.2, s * 76], [2.6, s * 44]], 0.62), dark, 0.45)
    mark(draw, `foldHigh${s}`, crease(shirt, [[2.9, s * 104], [3.7, s * 80], [3.8, s * 52]], 0.5), dark, 0.38)
  }
  mark(draw, 'spine', crease(shirt, [[10, 180], [6, 180], [2, 180]], 0.6), dark, 0.35)
  const collar = tube(trunkRings(solved, [48.2, 49.4, 50.6], 0.9), draw.view)
  mark(draw, 'collar', crease(collar, [[1.6, -88], [0.5, -38], [0, 0], [0.5, 38], [1.6, 88]], 0.55), dark, 0.75)
}

// ---------- Legs and shoes ----------

function drawLeg(
  draw: Draw,
  solved: Solved,
  side: Side,
  far: boolean,
  kneesForward: boolean,
  shirtOver: boolean,
) {
  const { joints: j } = solved
  const [hip, knee, ankle] = [j[`hip${side}`], j[`knee${side}`], j[`ankle${side}`]]
  const bendWay = sub(knee, scale(add(hip, ankle), 0.5))
  const fronts = [squareTo(hip, knee, bendWay), squareTo(knee, ankle, bendWay)] as const
  const outward: Vec3 = [0, 0, signOf(side)]
  const bones = [hip, knee, ankle] as const
  const name = (part: string) => `${part}${side}`

  const drawSkin = () => {
    const skin = tube(limbRings(bones, fronts, signOf(side), LEG, [20, 25, 30, 34, 37, 39, 40.5, 42, 43.2, 44.5, 46, 48, 50.5, 54, 58, 62, 67, 73, 79, 85]), draw.view)
    paint(draw, name('leg'), skin, 'skin', far)
    const dark = ramp('skin', far)[0]
    mark(draw, name('kneecap'), crease(skin, [[8, 58], [10.8, 46], [11.4, 10]], 0.75), dark, 0.24)
    mark(draw, name('calfEdge'), crease(skin, [[12.6, 112], [15, 86], [17, 96]], 0.95), dark, 0.22)
  }
  const drawShorts = () => {
    const rings = limbRings(bones, fronts, signOf(side), LEG, [-5, -1, 3, 8, 13, 18, 22, 25.5, 28], 1)
    // Standing, the seat runs into the lower back. The more the hip bends, the rounder it gets.
    const trunkWay = normalize(sub(j.spine1, j.pelvis))
    const open = -dot(normalize(sub(knee, hip)), trunkWay)
    const straight = ease((open - 0.45) / 0.5)
    const tucked = [4.4, 2.6, 1.3, 0.4, 0, 0, 0, 0, 0]
    // Growing out of the hips: no edge at the top. The hem is a little loose.
    const melts = [1, 0.85, 0.55, 0.2, 0, 0, 0, 0, 0]
    const loose = [0, 0, 0, 0, 0, 0.2, 0.5, 0.8, 1]
    const shorts = tube(
      rings.map((ring, i) => ({
        ...ring,
        melt: melts[i],
        reach: ring.reach.map((r, way) => r + loose[i] - (way === 1 ? tucked[i] * straight : 0)) as unknown as Ring['reach'],
      })),
      draw.view,
    )
    if (!far) shadow(draw, name('legShadow'), tube(rings.slice(3, 8), draw.view), 0.22, [0.5, 0])
    paint(draw, name('shorts'), shorts, 'shorts', far, [1 - 0.5 * straight, 0.1])
    const cloth = ramp('shorts', far)[0]
    // Folds fan out from the crease of the hip and grow as the hip bends.
    const flexed = Math.max(0, Math.min(1, 0.25 + (dot(normalize(sub(knee, hip)), trunkWay) + 1) * 0.75))
    mark(draw, name('hipFold1'), crease(shorts, [[1.4, 18], [2.2, 52], [2.5, 92]], 0.75 * flexed), cloth, 0.5)
    mark(draw, name('hipFold2'), crease(shorts, [[2.5, 12], [3.3, 46], [3.6, 78]], 0.6 * flexed), cloth, 0.42)
    mark(draw, name('hemFold'), crease(shorts, [[7.6, 128], [6.2, 112], [5, 118]], 0.6), cloth, 0.6)
    if (shirtOver) {
      // The shirt hangs over the waistband. As the hip bends, the thigh comes out from under it.
      const under = ease((open + 0.1) / 1.05)
      const hem = -1 + 14.8 * (1 - under)
      const size = ease(under * 2.5)
      const rings = trunkRings(solved, [hem, hem + (14 - hem) * 0.3, hem + (14 - hem) * 0.65, 14], 0.8).map(
        (ring) => ({ ...ring, reach: ring.reach.map((r) => r * size) as unknown as Ring['reach'] }),
      )
      paint(draw, 'shirtHem', tube(rings, draw.view), 'shirt', false, [0.12, 0])
    }
  }
  if (kneesForward) {
    drawShorts()
    drawSkin()
  } else {
    drawSkin()
  }
  drawShoe(draw, j[`ankle${side}`], j[`heel${side}`], j[`ball${side}`], j[`toe${side}`], outward, side, far)
  if (!kneesForward) drawShorts()
}

/** Training shoe: one body, a light sole and laces, bent at the ball of the foot when needed. */
function drawShoe(
  draw: Draw,
  ankle: Vec3,
  heel: Vec3,
  ball: Vec3,
  toe: Vec3,
  outward: Vec3,
  side: Side,
  far: boolean,
) {
  const { view, shapes } = draw
  if (dot(normalize(sub(ball, heel)), view.axes.eye) > 0.75) {
    drawShoeFromFront(draw, ankle, outward, side, far)
    return
  }
  const foot = normalize(sub(ball, heel))
  // Heel and ball are not level in the skeleton; this is the true "up" of the shoe.
  const tilt = Math.atan2(FOOT.heel[1] - FOOT.ball[1], FOOT.ball[0] - FOOT.heel[0])
  const rough = squareTo(heel, ball, sub(ankle, heel))
  const up = normalize(add(scale(rough, Math.cos(tilt)), scale(foot, Math.sin(tilt) * -1)))
  const forward = normalize(sub(foot, scale(up, dot(foot, up))))
  const tipWay = normalize(sub(toe, ball))
  const bent = length(cross(tipWay, foot)) > 0.12
  const tipUp = bent ? squareTo(ball, toe, sub(ankle, ball)) : up
  const tip = bent ? tipWay : forward
  const wide = outward
  const at = (x: number, y: number, z: number): Vec3 =>
    x <= 12
      ? along(along(along(ankle, forward, x), up, y), wide, z)
      : along(along(along(along(along(ankle, forward, 12), up, -8), tip, x - 12), tipUp, y + 8), wide, z)
  // Sole height is 8 cm under the ankle. Each ring: position, top, half width.
  const ring = (x: number, bottom: number, top: number, half: number, melt = 0): Ring => ({
    at: at(x, (top + bottom) / 2, 0),
    front: x <= 12 ? up : tipUp,
    side: wide,
    reach: [(top - bottom) / 2, (top - bottom) / 2, half, half],
    melt,
  })
  const colors = far ? ['#39424e', '#4a5461', '#5b6673'] : ['#66727f', '#93a0ad', '#c3ccd5']
  const body = tube(
    [ring(-6.2, -6.4, 1.2, 2.7), ring(-4.6, -6.8, 2.9, 3.6), ring(-1.4, -6.8, 2.9, 3.9), ring(2.4, -6.8, 2, 4.1), ring(6, -6.8, -0.2, 4.5), ring(10, -6.8, -1.6, 5), ring(14, -6.8, -2.3, 5), ring(17.4, -6.7, -3, 4.2), ring(19.8, -6.4, -4.2, 2.5)],
    view,
  )
  shapes.push({ key: `shoe${side}`, d: outlineOf(body, { caps: [0.6, 0.6] }), fill: colors[0] })
  shapes.push({ key: `shoeMid${side}`, d: litArea(body, 0.3, { caps: [0.6, 0.6] }), fill: colors[1] })
  shapes.push({ key: `shoeLit${side}`, d: litArea(body, 0.72, { caps: [0.6, 0.6] }), fill: colors[2] })
  const sole = tube(
    [ring(-7, -7.9, -4.9, 3.1), ring(-3, -8, -5.1, 4), ring(2, -8, -5.5, 4), ring(7, -8, -5.7, 4.7), ring(12, -8, -5.8, 5.2), ring(16, -8, -5.7, 4.8), ring(20.2, -7.4, -5, 2.9)],
    view,
  )
  shapes.push({ key: `sole${side}`, d: outlineOf(sole, { caps: [0.5, 0.5] }), fill: dim('#e9edf1', far) })
  if (draw.detail === 'full') {
    // Heel cap, side panel and toe seam.
    const seam = far ? '#2b333d' : '#5b6875'
    mark(draw, `shoeHeel${side}`, crease(body, [[1.2, 40], [1.7, 80], [1.2, 128]], 0.5), seam, 0.75)
    mark(draw, `shoePanel${side}`, crease(body, [[2.4, 128], [3.4, 92], [4.3, 52]], 0.65), seam, 0.7)
    mark(draw, `shoeToe${side}`, crease(body, [[5.6, 30], [6.1, 76], [5.7, 120]], 0.45), seam, 0.65)
    const lace = (x: number, y: number) => {
      const [a, b] = [view.project(at(x, y, 2.6)), view.project(at(x + 0.9, y + 0.7, -2.2))]
      return `M${Math.round(a[0])} ${Math.round(a[1])}L${Math.round(b[0])} ${Math.round(b[1])}`
    }
    shapes.push({
      key: `laces${side}`,
      d: lace(3.8, 1.1) + lace(5.6, 0) + lace(7.4, -0.8),
      fill: 'none',
      stroke: dim('#f4f6f8', far),
      strokeWidth: Math.round(0.55 * view.zoom),
    })
  }
}

/** Seen from the toes, a shoe is a rounded box, turned out a little. Centimetres from the ankle, y down. */
function drawShoeFromFront({ view, shapes, detail }: Draw, ankle: Vec3, outward: Vec3, side: Side, far: boolean) {
  const [x, y] = view.project(ankle)
  const mirror = dot(outward, view.axes.right) >= 0 ? 1 : -1
  const zoom = Math.round(view.zoom * 1000) / 1000
  // Stays in line with a figure that lies on its side.
  const { right, up } = view.axes
  const turn = Math.round((Math.atan2(right[1], up[1]) * 180) / Math.PI)
  const transform = `translate(${Math.round(x)} ${Math.round(y)})${turn ? `rotate(${turn})` : ''}scale(${zoom * mirror} ${zoom})`
  const put = (key: string, d: string, color: string, opacity?: number) =>
    shapes.push({ key: `${key}${side}`, d, fill: dim(color, far), opacity, transform })
  // The light comes from the left, so the mirrored shoe swaps its lit and shaded side.
  const lit = mirror === 1 ? 'M-3.4 -0.4C-3.4 -2 -2.8 -2.6 -1.8 -2.6C-1.4 0 -1.2 3 -1.6 6.6L-3.4 6.6C-4 4 -3.6 2 -3.4 -0.4Z' : 'M3.4 -0.4C3.4 -2 2.8 -2.6 1.8 -2.6C1.8 0 3 3 3.6 6.6L5.8 6.6C5.9 4 4.4 2 3.4 -0.4Z'
  put('shoe', 'M-3.6 -2.2C-2.4 -3 2.6 -3 3.6 -2.2C3.9 0 6 2.6 6.3 5.6C6.4 7 6 7.2 5.4 7.2L-3.4 7.2C-4.2 7.2 -4.4 6.6 -4.4 5.6C-4.4 2.6 -3.8 0.4 -3.6 -2.2Z', '#93a0ad')
  put('shoeLit', lit, '#c3ccd5')
  put('toeCap', 'M-4.2 5.4C-3.4 3.4 -0.6 2.8 1.4 3C4 3.2 5.8 4.2 6.3 5.8L6.2 7.2L-4.2 7.2Z', '#aab5c0')
  put('sole', 'M-4.7 6.4C-2 6.9 4 6.9 6.6 6.3C6.9 7.4 6.5 8 5.8 8L-4 8C-4.7 8 -5 7.4 -4.7 6.4Z', '#e9edf1')
  if (detail === 'full') {
    shapes.push({
      key: `laces${side}`,
      d: 'M-1.8 -1.6L2.2 -1.2M-1.6 -0.1L2.6 0.4M-1.4 1.4L3 1.9',
      fill: 'none',
      stroke: dim('#f4f6f8', far),
      strokeWidth: 0.55,
      transform,
    })
  }
}

// ---------- Arms and hands ----------

function drawArm(draw: Draw, solved: Solved, side: Side, far: boolean, exercise: Exercise) {
  const { joints: j } = solved
  const [shoulder, elbow, wrist] = [j[`shoulder${side}`], j[`elbow${side}`], j[`wrist${side}`]]
  // The biceps is on the inside of the bend.
  const inside = sub(scale(add(shoulder, wrist), 0.5), elbow)
  const fronts = [squareTo(shoulder, elbow, inside), squareTo(elbow, wrist, inside)] as const
  const bones = [shoulder, elbow, wrist] as const
  const name = (part: string) => `${part}${side}`

  const skin = tube(limbRings(bones, fronts, signOf(side), ARM, ARM_STOPS), draw.view)
  paint(draw, name('arm'), skin, 'skin', far, [0, 0.6])
  const dark = ramp('skin', far)[0]
  mark(draw, name('biceps'), crease(skin, [[1, 88], [3, 80], [5.4, 58]], 0.7), dark, 0.24)
  mark(draw, name('forearm'), crease(skin, [[8.6, 40], [11.6, 62], [14, 72]], 0.7), dark, 0.22)

  const sleeve = atAngle(draw.view) ? shoulderSleeve(solved, side, fronts[0], draw.view) : sideSleeve()
  function sideSleeve() {
    const rings = limbRings(bones, fronts, signOf(side), ARM, [1.5, 3.5, 5.5, 8, 11, 14, 16.5], 0.8)
    const melts = [1, 0.75, 0.4, 0.12, 0, 0, 0]
    const loose = [0, 0, 0, 0, 0.3, 0.6, 0.8]
    return tube(
      rings.map((ring, i) => ({
        ...ring,
        melt: melts[i],
        reach: ring.reach.map((r) => r + loose[i]) as unknown as Ring['reach'],
      })),
      draw.view,
    )
  }
  paint(draw, name('sleeve'), sleeve, 'shirt', far, [atAngle(draw.view) ? 0.3 : 0.62, 0.1])
  const cloth = ramp('shirt', far)[0]
  mark(draw, name('sleeveFold1'), crease(sleeve, [[1.8, 24], [2.8, 52], [3, 84]], 0.55), cloth, 0.4)
  mark(draw, name('sleeveFold2'), crease(sleeve, [[4.8, 140], [4, 110], [4.2, 82]], 0.5), cloth, 0.4)
  if (exercise.forearmsInFront) {
    // The forearm comes towards the camera and covers the sleeve.
    const bone = sub(wrist, elbow)
    const melts = [1, 0.8, 0.5, 0.2, 0, 0, 0, 0, 0]
    const forearm = [0, 2, 4, 6.5, 9, 13, 18, 22, 26].map((x, i): Ring => {
      const at = along(elbow, bone, x / 26)
      return {
        at,
        melt: melts[i],
        // It starts in the tones the elbow has, so there is no ring around the joint.
        tone: melts[i] ? brightnessAt(skin, at) : undefined,
        front: fronts[1],
        side: scale(normalize(cross(normalize(bone), fronts[1])), signOf(side)),
        reach: measure(ARM, 30 + x),
      }
    })
    paint(draw, name('forearmFront'), tube(forearm, draw.view), 'skin', far, [0.8, 0.6])
  }
  drawHand(draw, solved, side, far, exercise)
}

/** Distances from a point inside the chest, over the shoulder (at 9), to the hem of the sleeve. */
const SLEEVE: Profile = [
  [0, 4, 4, 2, 3],
  [5, 6.4, 6.4, 4.9, 5.4],
  [9, 7.1, 6.9, 6.2, 6],
  [15, 7.1, 6.8, 6.5, 5.4],
  [21, 6.1, 6.2, 5.8, 5.3],
  [25.5, 6.8, 6.6, 6, 5.9],
]
/**
 * Seen from the front, chest, shoulder and sleeve are one surface: it starts inside the chest,
 * in the tones the chest has there, and curves over the shoulder into the arm.
 */
function shoulderSleeve(solved: Solved, side: Side, armFront: Vec3, view: Projector): Tube {
  const { joints: j, chest } = solved
  const [shoulder, elbow] = [j[`shoulder${side}`], j[`elbow${side}`]]
  const inner = along(along(shoulder, normalize([0, 0, -signOf(side)]), 8.9), chest.up, -1.2)
  const rings = limbRings(
    [inner, shoulder, elbow],
    [squareTo(inner, shoulder, chest.forward), armFront],
    signOf(side),
    SLEEVE,
    [0, 3, 6, 9, 12, 15, 18, 21, 23.5, 25.5],
  )
  const melts = [1, 1, 0.85, 0.6, 0.35, 0.15, 0, 0, 0, 0]
  const shirt = shirtOf(solved, view)
  return tube(
    rings.map((ring, i) => ({ ...ring, melt: melts[i], tone: melts[i] ? brightnessAt(shirt, ring.at) : undefined })),
    view,
  )
}
const atAngle = ({ axes }: Projector) => axes.eye[0] > 0.25

type Grip =
  /** Fingers wrapped around a handle: its direction and thickness. */
  | { kind: 'wrap'; axis: Vec3; radius: number }
  /** Palm flat on the floor, or an open hand; `back` is where the back of the hand faces. */
  | { kind: 'flat'; back: Vec3 }

/** How this exercise is held. */
function gripOf({ equipment, arms }: Exercise, side: Side, axisOfHandle: Vec3): Grip {
  if (isFlat(arms, side)) return { kind: 'flat', back: [0, 1, 0] }
  if (arms.kind !== 'hang' && arms.openHand) return { kind: 'flat', back: arms.openHand }
  if (equipment.some(({ kind }) => kind === 'goblet-dumbbell')) return { kind: 'wrap', axis: [0, 1, 0], radius: 7.6 }
  return { kind: 'wrap', axis: axisOfHandle, radius: 1.9 }
}

function drawHand(draw: Draw, solved: Solved, side: Side, far: boolean, exercise: Exercise) {
  const { joints: j } = solved
  const { view, shapes, detail } = draw
  const [wrist, hand] = [j[`wrist${side}`], j[`hand${side}`]]
  const reach = normalize(sub(hand, wrist))
  const colors = ramp('skin', far)
  const s = signOf(side)
  const axisOfHandle = handAxis(exercise, solved, side)
  const grip = gripOf(exercise, side, axisOfHandle)

  const put = (key: string, layer: Shape) => (draw.fingers && key !== 'palm' ? draw.fingers : shapes).push(layer)
  const piece = (key: string, points: readonly Vec3[], radii: readonly number[], flatWay: Vec3, thin = 1) => {
    const rings = points.map((at, i): Ring => {
      const bone = sub(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)])
      const front = squareTo([0, 0, 0], bone, flatWay)
      const r = radii[i]
      return { at, front, side: normalize(cross(bone, front)), reach: [r * thin, r * thin, r, r] }
    })
    const surface = tube(rings, view)
    put(key, { key: `${key}${side}`, d: outlineOf(surface, { caps: [0.9, 0.9] }), fill: colors[detail === 'full' ? 1 : 2] })
    put(key, { key: `${key}Lit${side}`, d: litArea(surface, 0.42, { caps: [0.9, 0.9] }), fill: colors[3] })
    if (detail === 'full') put(key, { key: `${key}High${side}`, d: litArea(surface, 0.8, { caps: [0.9, 0.9] }), fill: colors[4] })
  }

  if (grip.kind === 'flat') {
    // Seen from the side: heel of the hand down, fingers spread forward on the floor.
    const back = squareTo([0, 0, 0], reach, grip.back)
    const wide = scale(normalize(cross(reach, back)), 1)
    const at = (x: number, y: number, z: number): Vec3 =>
      along(along(along(wrist, reach, x), back, y), wide, z)
    ;[-2.7, -0.9, 0.9, 2.7].forEach((z, i) => {
      const long = [6.2, 7.4, 7.8, 7][i]
      piece(`finger${i}`, [at(6, -0.9, z * 1.05), at(6 + long * 0.5, -0.8, z * 1.3), at(6 + long, -1.8, z * 1.5)], [1, 0.95, 0.75], back)
    })
    piece('palm', [at(-1.4, 0.4, 0), at(1.6, 0.1, 0), at(4.4, -0.3, 0), at(7, -0.8, 0)], [2.6, 3.6, 4.2, 3.9], back, 0.52)
    piece('thumb', [at(1, -0.4, -s * 2.4), at(4, -1, -s * 5), at(6.4, -1.8, -s * 6)], [1.3, 1.15, 0.85], back)
    return
  }

  // The handle's own axes: `reach` points from the wrist into the grip, `palm` is where the palm faces.
  const { axis, radius } = grip
  const along0 = normalize(sub(reach, scale(axis, dot(reach, axis))))
  const spread = radius > 5 ? 0.9 : 1
  if (radius > 5) {
    // Two hands cupping the top of an upright dumbbell: palms on its sides, fingers round the front.
    const middle: Vec3 = [hand[0], hand[1], 0]
    const around = (degrees: number, height: number, out: number): Vec3 => {
      const angle = (degrees * Math.PI) / 180
      return add(middle, [-Math.cos(angle) * (radius + out), height, s * Math.sin(angle) * (radius + out)])
    }
    piece('palm', [add(wrist, scale(reach, -0.6)), around(52, -1.6, 1.5), around(82, -0.8, 1.6)], [2.5, 3.4, 3.5], [0, 0, 1], 0.55)
    ;[-3.6, -1.7, 0.2, 2.1].forEach((height, i) => {
      piece(`finger${i}`, [around(76, height, 1.3), around(104, height + 0.3, 1.1), around(136, height + 0.5, 0.9)], [1.05, 1, 0.78], [0, 0, 1])
    })
    piece('thumb', [around(56, 0.6, 1.8), around(72, 3.4, 1.4), around(88, 4.8, 0.8)], [1.35, 1.15, 0.85], [0, 0, 1])
    return
  }
  // Palm faces away from the thumb-side normal of the forearm bend.
  const bendNormal = normalize(cross(axis, along0))
  const palmWay = palmSide(solved, side, exercise, bendNormal)
  const round = (degrees: number, z: number, out: number): Vec3 => {
    // 0 = where the fingers start (far side of the palm), growing as they curl round the handle.
    const angle = (degrees * Math.PI) / 180
    const way = add(scale(along0, Math.cos(angle)), scale(palmWay, Math.sin(angle)))
    return along(along(hand, way, radius + out), axis, z)
  }
  const back = (x: number, z: number): Vec3 =>
    along(along(along(wrist, reach, x), palmWay, -0.8 - x * 0.12), axis, z)
  // Fingers first, then the back of the hand over their roots.
  // A handle that only just turns past the camera keeps its order, or the fingers would swap in view.
  const order = dot(axis, view.axes.eye) > -0.2 ? [0, 1, 2, 3] : [3, 2, 1, 0]
  for (const i of order) {
    const z = (i - 1.5) * 1.95 * spread
    piece(
      `finger${i}`,
      [round(-62, z, 1.3), round(-10, z, 1.25), round(48, z, 1.15), round(104, z, 1), round(150, z, 0.9)],
      [1.1, 1.12, 1.05, 0.98, 0.8],
      axis,
    )
  }
  piece('palm', [back(-1, 0), back(2.4, 0), back(5.6, 0)], [2.5, 3.5, 3.9], palmWay, 0.5)
  // The thumb closes the grip from the other side.
  // It sits on the side of the hand that is nearer the body.
  // On an upright or front-to-back handle it is the forward or upper side; underhand it is the outside.
  const across = Math.abs(axis[2]) > 0.9 && !exercise.equipment.some(({ kind }) => kind === 'pec-deck')
  const inner = across ? (exercise.arms.palms === 'under' ? 3.4 : -3.4) * s * Math.sign(axis[2]) : 3.4
  piece('thumb', [along(back(2, inner * 0.8), palmWay, 1), round(196, inner, 1.2), round(130, inner * 0.92, 1.15)], [1.4, 1.2, 0.95], axis)
}

/** Which way the palm faces, for each way of holding a bar. */
function palmSide({ joints: j }: Solved, side: Side, { equipment, arms }: Exercise, normal: Vec3): Vec3 {
  if (arms.palms) {
    // Overhand or underhand stays the same however the forearm turns.
    const hand = sub(j[`hand${side}`], j[`elbow${side}`])
    const under = cross([0, 0, 1], hand)
    return dot(normal, under) >= 0 === (arms.palms === 'under') ? normal : scale(normal, -1)
  }
  let towards: Vec3
  if (equipment.some(({ kind }) => kind === 'pulldown')) towards = [1, 0, 0]
  else if (arms.kind === 'hang') towards = [-1, 0, 0]
  // Dumbbells at the sides: palms face the body.
  else towards = sub(j.spine2, j[`hand${side}`])
  return dot(normal, towards) >= 0 ? normal : scale(normal, -1)
}

// ---------- The whole person ----------

/** Drawn pieces by the same names the exercises use in `order`. */
export function realisticFigure(
  solved: Solved,
  exercise: Exercise,
  view: Projector,
  detail: Detail,
): { groups: Map<string, Shape[]>; lightAngle: number } {
  const groups = new Map<string, Shape[]>()
  const group = (name: string, fill: (draw: Draw) => void) => {
    const shapes: Shape[] = []
    fill({ view, detail, shapes })
    groups.set(name, shapes)
  }
  // Standing seen from the front: the legs of the shorts cover the hips, the shirt covers both.
  const legsFirst =
    !exercise.shadeFarSide && exercise.order.indexOf('legL') < exercise.order.indexOf('torso')
  // Sitting seen from the front: the knees are closest, so skin goes over the shorts.
  const at = (name: string) => exercise.order.indexOf(name)
  // From the side, unless arms that hang past the waist are already drawn: the shirt would cover them.
  const armSafe = at('legR') < at('armR') || exercise.arms.kind !== 'hang'
  const shirtOver = headViewOf(view) === 'side' && at('torso') < at('legR') && armSafe
  const kneesForward = !exercise.shadeFarSide && exercise.base.kind === 'seated'
  for (const side of SIDES) {
    const far = exercise.shadeFarSide && side === 'L'
    group(`leg${side}`, (draw) => {
      // From the front the legs of the shorts cover the hips.
      if (legsFirst && side === exercise.order.find((name) => name.startsWith('leg'))?.at(-1)) {
        drawHips(draw, solved)
      }
      drawLeg(draw, solved, side, far, kneesForward, side === 'R' && shirtOver)
    })
    group(`arm${side}`, (draw) => {
      if (!far) shadow(draw, `armShadow${side}`, armShadow(solved, side, view))
      const fingers: Shape[] = []
      const split = exercise.order.includes(`grip${side}`)
      drawArm({ ...draw, fingers: split ? fingers : undefined }, solved, side, far, exercise)
      if (split) groups.set(`grip${side}`, fingers)
    })
  }
  group('torso', (draw) => drawTrunk(draw, solved, legsFirst))
  const { transform, lightAngle } = placeHead(solved, view)
  const { skin, art } = HEADS[headViewOf(view)]
  group('head', ({ shapes }) => {
    shapes.push({ key: 'face', d: skin, fill: '#dba684', transform })
    shapes.push({ key: 'faceLight', d: skin, fill: 'url(#light)', transform })
    for (const { key, d, fill = 'none', stroke, width, opacity, fine } of art) {
      if (fine && detail === 'small') continue
      shapes.push({ key: `head-${key}`, d, fill, stroke, strokeWidth: width, opacity, transform })
    }
  })
  return { groups, lightAngle }
}

function armShadow({ joints: j }: Solved, side: Side, view: Projector) {
  const [shoulder, elbow, wrist] = [j[`shoulder${side}`], j[`elbow${side}`], j[`wrist${side}`]]
  const inside = sub(scale(add(shoulder, wrist), 0.5), elbow)
  return tube(
    limbRings([shoulder, elbow, wrist], [squareTo(shoulder, elbow, inside), squareTo(elbow, wrist, inside)], signOf(side), ARM, range(atAngle(view) ? 15 : 7, 54, 10), 0.4),
    view,
  )
}
