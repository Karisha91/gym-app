import type { Projector } from '../shapes.ts'
import type { Solved } from '../skeleton.ts'
import { along, dot } from '../vec.ts'
import type { Vec3 } from '../vec.ts'

/**
 * Head drawings in centimetres around the middle of the head: x to the right, y down.
 * They face right (side, three-quarter) or the viewer (front) and move as one rigid piece.
 */
type Drawing = readonly { key: string; d: string; fill?: string; stroke?: string; width?: number; opacity?: number; fine?: boolean }[]

const SKIN = '#dba684'
const SHADOW = '#a96d52'
const DEEP = '#7d4c39'
const HAIR = '#3a2a22'
const SHINE = '#5a4334'
const LIP = '#b87362'
const EYE = '#2b2422'
const WHITE = '#efe6df'

export const HEADS: Record<'side' | 'quarter' | 'front', { skin: string; art: Drawing }> = {
  side: {
    // Forehead, nose, lips, chin, jaw, neck, back of the skull.
    skin: 'M3.5 -10.6C6.6 -9.6 8.5 -7.2 8.9 -4.6C9.1 -3.6 8.9 -2.9 8.8 -2.2C8.9 -1.5 9.7 0.2 10.7 1.7C11.1 2.4 10.6 2.9 9.6 3.1C9.2 3.3 9.2 3.7 9.4 4.2C9.9 4.7 9.9 5.2 9.3 5.5C9.8 6 9.6 6.6 9 6.9C8.6 7.2 8.8 7.7 8.9 8.4C9 9.8 8.1 10.8 6.5 11C4.4 11.2 1.8 9.9 0 8.4C-1 9.6 -3.4 10 -5.6 9.4C-6.4 7 -7.6 5 -8.4 2.6C-9.6 -1 -9 -5.6 -6 -8.6C-3.4 -11 0.4 -11.4 3.5 -10.6Z',
    art: [
      { key: 'jaw', d: 'M8.6 9.6C6.6 9.9 3 8.6 0.6 6.6C-0.6 5.6 -1.2 4 -1.4 2.8C-2.6 5 -2.4 8.4 -3.4 9.8C-1.6 10 -0.6 9.2 0 8.4C1.8 9.9 4.4 11.2 6.5 11C7.6 10.9 8.4 10.4 8.6 9.6Z', fill: SHADOW, opacity: 0.55 },
      { key: 'hair', d: 'M5.6 -9.4C6.6 -10.6 5 -12.2 2.6 -12.3C-2.4 -12.7 -7 -11 -9 -7.4C-10.8 -4 -10.2 0.6 -8.6 3.4C-8 4.8 -7.2 6 -6.6 6.8C-5 6.4 -4 5.2 -3.7 3.4C-3.9 2 -4 0.6 -3.3 -0.6C-2.6 -1.4 -1.6 -1.6 -1.2 -1.2C-0.5 -1.5 -0.2 -3 0 -4.4C0.6 -6.2 2.4 -7 4.2 -7.4C5.2 -7.8 5.6 -8.6 5.6 -9.4Z', fill: HAIR },
      { key: 'shine', d: 'M1.8 -11.2C-2.4 -11.4 -5.8 -10 -7.4 -7.2C-5.4 -8.8 -2.6 -9.8 1 -9.8C2.6 -9.8 3.6 -10.6 1.8 -11.2Z', fill: SHINE, opacity: 0.8, fine: true },
      { key: 'ear', d: 'M-1.2 -1.6C0.2 -2.2 1 -1 0.7 0.4C0.5 1.6 0 2.9 -1 3.1C-2.1 3.2 -2.7 1.8 -2.9 0.4C-3 -0.8 -2.2 -1.5 -1.2 -1.6Z', fill: SKIN },
      { key: 'earFold', d: 'M-1.2 -0.8C-0.2 -1 0 0 -0.6 0.8C-1 1.4 -0.9 1.8 -1.2 2.2', stroke: SHADOW, width: 0.42, fine: true },
      { key: 'brow', d: 'M8.6 -4C7.4 -4.7 6 -4.6 5.1 -3.8C6.2 -4 7.4 -3.8 8.5 -3.2Z', fill: HAIR },
      { key: 'eyeWhite', d: 'M8.2 -1.5C7.6 -2.3 6.8 -2.3 5.8 -1.5C6.6 -1 7.5 -0.9 8.1 -1.1Z', fill: WHITE },
      { key: 'iris', d: 'M8.1 -1.9C7.5 -2.1 7.2 -1.6 7.4 -1C7.7 -0.9 8 -1 8.1 -1.1C8.2 -1.4 8.2 -1.7 8.1 -1.9Z', fill: EYE },
      { key: 'lid', d: 'M8.4 -1.6C7.6 -2.5 6.7 -2.4 5.6 -1.4', stroke: DEEP, width: 0.42 },
      { key: 'nostril', d: 'M9.3 2.6C8.8 2.1 8.2 2.2 8.1 2.8', stroke: DEEP, width: 0.4, fine: true },
      { key: 'lips', d: 'M9.5 4.2C8.7 4.1 7.8 4.6 7.2 5.2C7.8 5.9 8.7 6.6 9.2 6.5C9.7 6.2 9.6 5.8 9.2 5.4C9.8 5.1 9.8 4.6 9.5 4.2Z', fill: LIP },
      { key: 'mouth', d: 'M9.4 5.4C8.6 5.3 7.8 5.2 6.9 5.2', stroke: DEEP, width: 0.36 },
    ],
  },
  quarter: {
    skin: 'M-0.6 -10.8C4 -11.2 7.4 -8.4 7.9 -4.4C8 -3 7.7 -1.8 7.9 -0.6C8 1 7.7 2.4 7.4 3.8C7.1 6 6.2 8.2 4.8 9.8C3.7 11 2 11.2 0.6 10.5C-1.8 9.2 -4.2 6.8 -5.4 3.6C-7.4 2.6 -8.6 -1 -8.4 -4C-8 -8.2 -4.8 -10.6 -0.6 -10.8Z',
    art: [
      { key: 'jaw', d: 'M4.8 9.8C2.6 9.6 -1.6 7.4 -4 2.6C-4.4 3.2 -5 3.6 -5.4 3.6C-4.2 6.8 -1.8 9.2 0.6 10.5C2 11.2 3.7 11 4.8 9.8Z', fill: SHADOW, opacity: 0.5 },
      { key: 'socketShade', d: 'M7.8 -3.4C6.8 -3.6 6 -3.2 5.6 -2.2C6.2 -1 7.2 -0.8 7.9 -0.8C7.7 -1.8 8 -2.6 7.8 -3.4Z', fill: SHADOW, opacity: 0.35, fine: true },
      { key: 'noseShade', d: 'M4.9 -2.6C5.4 -0.8 6.3 0.8 6.5 2C6.4 2.9 5.2 3.2 4.2 3C5 2.4 5.2 1.4 4.8 0.2C4.6 -0.8 4.5 -1.8 4.9 -2.6Z', fill: SHADOW, opacity: 0.55 },
      { key: 'hair', d: 'M7.4 -6.4C7.9 -9 5.6 -12 0.8 -12.3C-4.6 -12.6 -9 -9.6 -9.4 -4.6C-9.6 -1.6 -8.6 1.8 -7 3.8C-6.4 3.2 -6.2 2.2 -6.4 1C-6.8 -0.4 -6.6 -1.4 -5.9 -1.8C-5.2 -2 -4.8 -1.6 -4.6 -1.2C-4.4 -3 -4.6 -4.6 -3.8 -5.8C-2 -7.4 1 -7 3.6 -7.6C5.2 -8 6.6 -7.8 7.4 -6.4Z', fill: HAIR },
      { key: 'shine', d: 'M1.4 -11.2C-2.8 -11.4 -6.6 -9.6 -7.6 -6.2C-5.6 -8.6 -2.4 -9.4 1.4 -9.2C3.6 -9.2 3.8 -11 1.4 -11.2Z', fill: SHINE, opacity: 0.8, fine: true },
      { key: 'ear', d: 'M-5.4 -2C-4.2 -2.2 -3.9 -0.8 -4.2 0.6C-4.4 2 -4.9 3.2 -5.7 3.2C-6.8 3 -7.2 1.2 -7.2 -0.2C-7.2 -1.4 -6.4 -1.9 -5.4 -2Z', fill: SKIN },
      { key: 'earFold', d: 'M-5.6 -1.2C-4.8 -1.3 -4.8 -0.2 -5.3 0.6C-5.6 1.2 -5.4 1.7 -5.7 2.2', stroke: SHADOW, width: 0.42, fine: true },
      { key: 'browNear', d: 'M-0.6 -3.6C0.6 -4.9 2.2 -5 3.6 -4.2L3.5 -3.5C2.2 -4 0.8 -3.8 -0.6 -3.6Z', fill: HAIR },
      { key: 'browFar', d: 'M5.4 -4.2C6.2 -4.8 7.1 -4.7 7.7 -4L7.6 -3.5C6.9 -3.9 6.2 -3.9 5.5 -3.5Z', fill: HAIR },
      { key: 'whiteNear', d: 'M0.2 -1.6C1 -2.6 2.4 -2.6 3.3 -1.4C2.4 -0.8 1 -0.8 0.2 -1.6Z', fill: WHITE },
      { key: 'whiteFar', d: 'M5.7 -1.5C6.1 -2.4 7 -2.4 7.5 -1.6C7 -1 6.2 -0.9 5.7 -1.5Z', fill: WHITE },
      { key: 'irisNear', d: 'M2 -2.4C2.8 -2.4 3 -1.7 2.8 -1.2C2.4 -0.9 1.8 -0.9 1.5 -1.1C1.3 -1.7 1.5 -2.3 2 -2.4Z', fill: EYE },
      { key: 'irisFar', d: 'M6.6 -2.2C7.2 -2.2 7.3 -1.6 7.1 -1.2C6.8 -1 6.4 -1 6.2 -1.2C6 -1.6 6.1 -2.1 6.6 -2.2Z', fill: EYE },
      { key: 'lidNear', d: 'M0 -1.5C1 -2.8 2.5 -2.7 3.4 -1.4', stroke: DEEP, width: 0.42 },
      { key: 'lidFar', d: 'M5.6 -1.5C6.1 -2.5 7 -2.5 7.6 -1.7', stroke: DEEP, width: 0.4 },
      { key: 'nose', d: 'M4.6 2.9C5.4 3.4 6.2 3.1 6.6 2.3', stroke: DEEP, width: 0.4, fine: true },
      { key: 'lips', d: 'M2.4 5.6C3.4 4.9 4.4 4.7 5 4.9C5.6 4.7 6.2 4.9 6.5 5.4C6 6.5 5.1 7 4.4 6.9C3.6 6.8 2.9 6.3 2.4 5.6Z', fill: LIP },
      { key: 'mouth', d: 'M2.2 5.5C3.4 5.8 4.6 5.6 5.2 5.7C5.8 5.6 6.2 5.6 6.6 5.3', stroke: DEEP, width: 0.36 },
    ],
  },
  front: {
    skin: 'M0 -10.8C4.8 -10.8 7.5 -7.6 7.5 -3.4C7.5 -1.8 7.4 -0.4 7.1 1.4C6.8 4.4 6 7 4.2 9C2.8 10.6 1.6 11.2 0 11.2C-1.6 11.2 -2.8 10.6 -4.2 9C-6 7 -6.8 4.4 -7.1 1.4C-7.4 -0.4 -7.5 -1.8 -7.5 -3.4C-7.5 -7.6 -4.8 -10.8 0 -10.8Z',
    art: [
      { key: 'jaw', d: 'M7.2 0C6.6 2 5.6 4 4.6 5.6C3.8 7.6 2.4 9.6 0.6 11.2C2 11.1 3 10.4 4.2 9C6 7 6.8 4.4 7.1 1.4Z', fill: SHADOW, opacity: 0.5 },
      { key: 'noseShade', d: 'M0.9 -2.6C1 -0.6 1.9 1.2 2 2.2C1.8 3 0.8 3.3 0 3.2C0.8 2.4 0.9 1.2 0.6 0Z', fill: SHADOW, opacity: 0.5 },
      { key: 'earLeft', d: 'M-7.2 -1.8C-8.4 -2.2 -8.9 -1 -8.6 0.6C-8.4 2 -7.7 3 -6.9 2.8Z', fill: SKIN },
      { key: 'earRight', d: 'M7.2 -1.8C8.4 -2.2 8.9 -1 8.6 0.6C8.4 2 7.7 3 6.9 2.8Z', fill: SHADOW },
      { key: 'hair', d: 'M-7.4 -2.2C-8.8 -7 -6.4 -12.2 0 -12.3C6.4 -12.2 8.8 -7 7.4 -2.2C6.9 -3 6.8 -4.8 6 -6.2C4.2 -7.6 1.6 -7.2 -0.8 -7.6C-2.8 -7.8 -4.8 -7.4 -6 -6C-6.8 -4.8 -6.9 -3 -7.4 -2.2Z', fill: HAIR },
      { key: 'shine', d: 'M-0.6 -11.2C-3.6 -11.2 -5.8 -9.6 -6.4 -7.2C-4.8 -9 -2.6 -9.6 0.4 -9.4C2.4 -9.4 2 -11.2 -0.6 -11.2Z', fill: SHINE, opacity: 0.8, fine: true },
      { key: 'browLeft', d: 'M-5.4 -3.4C-4.2 -4.7 -2.6 -4.7 -1.4 -4L-1.5 -3.3C-2.8 -3.8 -4 -3.7 -5.4 -3.4Z', fill: HAIR },
      { key: 'browRight', d: 'M5.4 -3.4C4.2 -4.7 2.6 -4.7 1.4 -4L1.5 -3.3C2.8 -3.8 4 -3.7 5.4 -3.4Z', fill: HAIR },
      { key: 'whiteLeft', d: 'M-4.8 -1.4C-3.9 -2.4 -2.5 -2.4 -1.6 -1.3C-2.5 -0.7 -3.9 -0.7 -4.8 -1.4Z', fill: WHITE },
      { key: 'whiteRight', d: 'M4.8 -1.4C3.9 -2.4 2.5 -2.4 1.6 -1.3C2.5 -0.7 3.9 -0.7 4.8 -1.4Z', fill: WHITE },
      { key: 'irisLeft', d: 'M-3.2 -2.2C-2.4 -2.2 -2.2 -1.4 -2.5 -0.9C-2.9 -0.7 -3.5 -0.7 -3.9 -0.9C-4.2 -1.4 -4 -2.2 -3.2 -2.2Z', fill: EYE },
      { key: 'irisRight', d: 'M3.2 -2.2C4 -2.2 4.2 -1.4 3.9 -0.9C3.5 -0.7 2.9 -0.7 2.5 -0.9C2.2 -1.4 2.4 -2.2 3.2 -2.2Z', fill: EYE },
      { key: 'lidLeft', d: 'M-5 -1.3C-3.9 -2.6 -2.5 -2.6 -1.4 -1.3', stroke: DEEP, width: 0.42 },
      { key: 'lidRight', d: 'M5 -1.3C3.9 -2.6 2.5 -2.6 1.4 -1.3', stroke: DEEP, width: 0.42 },
      { key: 'nose', d: 'M-1.5 2.6C-0.8 3.3 0.8 3.3 1.6 2.6', stroke: DEEP, width: 0.4, fine: true },
      { key: 'lips', d: 'M-2.5 5.6C-1.5 4.9 -0.6 4.7 0 4.9C0.6 4.7 1.5 4.9 2.5 5.6C1.6 6.7 0.8 7 0 7C-0.8 7 -1.6 6.7 -2.5 5.6Z', fill: LIP },
      { key: 'mouth', d: 'M-2.6 5.5C-1.4 5.9 -0.6 5.7 0 5.8C0.6 5.7 1.4 5.9 2.6 5.5', stroke: DEEP, width: 0.36 },
    ],
  },
}

export type HeadView = keyof typeof HEADS
export const headViewOf = ({ axes }: Projector): HeadView =>
  axes.eye[0] < 0.25 ? 'side' : axes.eye[0] < 0.9 ? 'quarter' : 'front'

/** The drawings are a touch small for this body. */
const SIZE = 1.05
const round = (v: number) => Math.round(v * 1000) / 1000

/** Places the head drawing, and gives the angle that keeps its light coming from the top left. */
export function placeHead({ joints, headFrame }: Solved, view: Projector) {
  const { right, up } = view.axes
  const flat = (v: Vec3) => [dot(v, right), -dot(v, up)] as const
  const top = flat(headFrame.up)
  const size = Math.hypot(top[0], top[1]) || 1
  const angle = (Math.atan2(top[0], -top[1]) * 180) / Math.PI
  const [x, y] = view.project(along(joints.head, headFrame.up, -2.2))
  // Bending the head forward in a front view only shortens it a little.
  return {
    transform: `translate(${Math.round(x)} ${Math.round(y)})rotate(${round(angle)})scale(${round(view.zoom * SIZE)} ${round(view.zoom * SIZE * Math.max(size, 0.9))})`,
    lightAngle: round(-angle),
  }
}
