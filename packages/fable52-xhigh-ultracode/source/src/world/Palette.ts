/**
 * UPDRAFT colour script.
 *
 * A sun-baked rooftop city at golden hour: warm ivory and sandstone architecture,
 * bronze mirrored towers, long cool shadows - and one saturated colour, the teal
 * "Wayline", reserved for things the player can use to move (never for decoration).
 *
 * All values are sRGB hex colours. This file is plain data (safe to import in Node).
 */
export const PALETTE = {
  // --- sky and atmosphere ---
  skyZenith: 0x3f79b3,
  skyMid: 0x8fbad6,
  skyHorizon: 0xffd9a8,
  sunGlow: 0xfff0cf,
  haze: 0xf3cfa6, // fog colour: distant buildings dissolve into warm haze
  cloud: 0xfff4e2,

  // --- light ---
  sunLight: 0xffd9a6,
  skyLight: 0xb9d4ee, // hemisphere sky term (gives the shadows their cool tint)
  groundLight: 0xd9b48a, // hemisphere ground-bounce term

  // --- architecture ---
  plaster: 0xf0e7d3,
  sandstone: 0xdcc59f,
  concrete: 0xbfb5a5,
  roof: 0xe6dcc8,
  paver: 0xc9bda6,
  metal: 0xcfc8bb,
  metalDark: 0x4a4038,
  grate: 0x2e2a27,
  solar: 0x1a2436,
  foliage: 0x73914f,
  wood: 0xa9794d,
  street: 0x4f4a45,

  // --- towers ---
  // A brown bronze, half as saturated as the Wayline: a wall run passes half a metre from a
  // whole face of this glass, and a richer amber there is a second signal colour.
  glassBronze: 0xb28c5c,
  glassSmoke: 0x2d343b,
  facadeIvory: 0xe9dfca,
  facadeSand: 0xd3ba92,
  facadeConcrete: 0xb5ab9c,
  windowDark: 0x3a4048,
  windowWarm: 0xe2a45c,

  // --- wayfinding: the Wayline ---
  accent: 0x00b7c2,
  accentBright: 0x2fe6ea,
  accentDeep: 0x007f8c,

  // --- interface ---
  uiInk: 0x1b1a18,
  uiPaper: 0xf6f0e3,
  uiMuted: 0x8d867b,
} as const;

export type PaletteKey = keyof typeof PALETTE;

/** CSS hex string ("#rrggbb") for a palette entry. */
export function cssColor(key: PaletteKey): string {
  return `#${PALETTE[key].toString(16).padStart(6, '0')}`;
}
