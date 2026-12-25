import { OPACITY, STROKES, TONES, UNIT, pathOf } from '../shapes.ts'
import type { Part, Projector, Solid, Tone } from '../shapes.ts'
import { along, cross, dot, normalize, sub } from '../vec.ts'
import type { Vec3 } from '../vec.ts'
import type { Detail, Shape } from './body.ts'
import { ramp } from './palette.ts'
import { litArea, outlineOf, tube } from './tube.ts'

const GREEN = ['#187a57', '#22996d', '#34d399', '#7be8c0']
const GREEN_FAR = ['#125c42', '#1a7453', '#229a70', '#2fae81']
const STEPS = [0.34, 0.6, 0.92]

const rampOf = (tone: Tone): readonly string[] | undefined => {
  if (tone === 'accent') return GREEN
  if (tone === 'accentFar') return GREEN_FAR
  if (tone === 'metal') return [1, 3, 4, 5].map((i) => ramp('metal', false)[i])
  return undefined
}

/**
 * Equipment for the realistic figure: same shapes and places, no thick gaps,
 * and round things are lit by the same light as the body.
 */
export function drawEquipment(part: Part, view: Projector, detail: Detail): Shape[] {
  const { key, tone, solids } = part
  const line = STROKES[tone]
  const colors = rampOf(tone)
  if (!line && colors) {
    if (solids.length > 1 && solids.every(({ kind }) => kind === 'skin')) {
      // One continuous bar, not a row of pieces.
      return [
        { key, d: pathOf(solids, view), fill: colors[0] },
        { key: `${key}-light`, d: pathOf(solids, view, true), fill: colors[2] },
      ]
    }
    return solids.flatMap((solid, i) => drawRound(`${key}${i}`, solid, view, colors, detail))
  }
  const { light, shade } = TONES[tone]
  const base: Shape = {
    key,
    d: pathOf(solids, view),
    fill: line ? light : shade,
    // Skin should keep its own colour behind the see-through plate.
    opacity: tone === 'glass' ? 0.08 : OPACITY[tone],
    stroke: line?.color ?? '#0f1317',
    strokeWidth: (line?.width ?? 0.5) * UNIT,
  }
  return light === shade || line ? [base] : [base, { key: `${key}-light`, d: pathOf(solids, view, true), fill: light }]
}

function drawRound(key: string, solid: Solid, view: Projector, colors: readonly string[], detail: Detail): Shape[] {
  if (solid.kind !== 'cylinder') {
    return [
      { key, d: pathOf([solid], view), fill: colors[0] },
      { key: `${key}-light`, d: pathOf([solid], view, true), fill: colors[2] },
    ]
  }
  if (key.startsWith('hub')) solid = { ...solid, r: 1.7 }
  // Light dumbbells seen end-on: small enough to leave the hands visible.
  if (/^dumbbell[LR]/.test(key) && (solid.face || solid.dim)) solid = { ...solid, r: solid.r * 0.8 }
  const axis = normalize(sub(solid.to, solid.from))
  const towards = dot(axis, view.axes.eye)
  const base: Shape = { key, d: pathOf([solid], view), fill: colors[solid.dim ? 0 : 1] }
  if (solid.dim) return [base]
  if (Math.abs(towards) > 0.75) {
    // The round end faces the camera: a flat plate with a rim and a hub.
    const end = towards > 0 ? solid.to : solid.from
    const disc = (r: number): string =>
      pathOf([{ kind: 'cylinder', from: along(end, axis, -0.05), to: end, r }], view)
    const plate: Shape[] = [
      base,
      { key: `${key}-plate`, d: disc(solid.r * 0.93), fill: colors[2] },
      { key: `${key}-dish`, d: disc(solid.r * 0.66), fill: colors[1], opacity: 0.55 },
    ]
    return solid.r < 4
      ? plate.slice(0, 2)
      : [...plate, { key: `${key}-hub`, d: disc(solid.r * 0.24), fill: colors[3], opacity: 0.9 }]
  }
  const front: Vec3 = normalize(cross(axis, Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0]))
  const side = cross(axis, front)
  const reach = [solid.r, solid.r, solid.r, solid.r] as const
  const surface = tube(
    [0, 0.02, 0.35, 0.65, 0.98, 1].map((k) => ({
      at: along(solid.from, sub(solid.to, solid.from), k),
      front,
      side,
      reach,
    })),
    view,
  )
  const bands = detail === 'small' ? [1] : [0, 1, 2]
  return [
    { ...base, d: outlineOf(surface, { caps: [0, 0] }), fill: colors[0] },
    ...bands.map((i) => ({
      key: `${key}-lit${i}`,
      d: litArea(surface, STEPS[i], { caps: [0, 0] }),
      fill: colors[i + 1],
    })),
  ]
}
