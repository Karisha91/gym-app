/** Shadow to highlight. One person, one set of clothes, the same in every exercise. */
const RAMPS = {
  skin: ['#8f5a43', '#a96d52', '#c08264', '#d29878', '#deaa8a', '#e8bb9d'],
  shirt: ['#3f5068', '#4d607a', '#5b708c', '#6a809d', '#7990ad', '#8aa0bb'],
  shorts: ['#262d38', '#2f3743', '#38424f', '#424d5b', '#4c5867', '#576473'],
  metal: ['#5d6874', '#7b8794', '#98a4b0', '#b5bfc9', '#d0d8e0', '#eaeff4'],
} as const
export type Material = keyof typeof RAMPS

const mixed = (hex: string, towards: readonly [number, number, number], amount: number) => {
  const parts = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return `#${parts
    .map((v, i) => Math.round(v + (towards[i] - v) * amount).toString(16).padStart(2, '0'))
    .join('')}`
}
/** Far-side limbs: the same colours, further into the dark. */
const FAR = Object.fromEntries(
  Object.entries(RAMPS).map(([name, ramp]) => [name, ramp.map((color) => mixed(color, [22, 27, 34], 0.42))]),
) as Record<Material, string[]>

export const ramp = (material: Material, far: boolean): readonly string[] =>
  far ? FAR[material] : RAMPS[material]
export const dim = (color: string, far: boolean) => (far ? mixed(color, [22, 27, 34], 0.42) : color)
/** Brightness at which each next colour of a ramp starts. */
export const LEVELS = [0.16, 0.36, 0.56, 0.75, 0.9] as const
