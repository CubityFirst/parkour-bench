import type { Paint } from './GeometryBatcher.ts';

/** The course's paint shelf. Red is reserved for things the runner uses. */
export const PAINT = {
  white: { color: 0xf3f4f2, rough: 0.7 },
  plaster: { color: 0xe6e9ea, rough: 0.85 },
  shade: { color: 0xc3cbd1, rough: 0.8 },
  grey: { color: 0x98a3ab, rough: 0.6 },
  steel: { color: 0xb9c2c8, rough: 0.38, metal: 0.65 },
  slate: { color: 0x515d67, rough: 0.6 },
  dark: { color: 0x232b33, rough: 0.65 },
  black: { color: 0x12171c, rough: 0.7 },
  red: { color: 0xe4040f, rough: 0.42 },
  redDeep: { color: 0xb4030d, rough: 0.5 },
  orange: { color: 0xff7a12, rough: 0.55 },
  amber: { color: 0xffb01f, rough: 0.55 },
  glass: { color: 0x2c4c63, rough: 0.07, metal: 0.85 },
  lamp: { color: 0xffffff, rough: 0.3 },
} satisfies Record<string, Paint>;
