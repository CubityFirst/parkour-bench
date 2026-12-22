/**
 * The colour script. Everything is white until it matters:
 *  - architecture: warm whites in the sun, clean blue in the shade
 *  - red: only things the runner uses (see Piece.route)
 *  - orange / yellow / teal / blue: sparse accents on buildings, never on the route
 */
export const PALETTE = {
  white: 0xf7f7f4,
  offWhite: 0xe9ebea,
  paleGray: 0xd3d8dc,
  midGray: 0x9ba4ad,
  darkGray: 0x4a535e,
  graphite: 0x262d36,

  red: 0xe8110f,

  orange: 0xf57c14,
  yellow: 0xf6b81c,
  teal: 0x18a7a0,
  blue: 0x1f6fd6,

  skyZenith: 0x1c6fc6,
  skyMid: 0x3fa4ea,
  skyHorizon: 0xa6daf5,
  /** Air at the horizon, down in the shaded streets, and towards the sun. */
  haze: 0xbfe1f7,
  hazeDeep: 0x4f8fca,
  hazeSun: 0xfffaf0,
  sun: 0xfff2d8,
  /** Ambient light: the blue sky above, sunlight bounced off roofs below and off facades around. */
  skylight: 0x8abdff,
  bounce: 0xc6daf7,
} as const;

/**
 * Direction towards the sun: high, from the left and slightly behind the runner (the course heads
 * towards -Z). Surfaces facing the runner are lit, so the red reads as red, and every object still
 * shows one bright and one shaded side.
 */
export const SUN_DIRECTION = { x: -0.6, y: 0.68, z: 0.36 } as const;

export function accentColor(accent: string | undefined): number {
  switch (accent) {
    case 'orange':
      return PALETTE.orange;
    case 'yellow':
      return PALETTE.yellow;
    case 'blue':
      return PALETTE.blue;
    case 'teal':
      return PALETTE.teal;
    case 'graphite':
      return PALETTE.graphite;
    default:
      return PALETTE.offWhite;
  }
}
