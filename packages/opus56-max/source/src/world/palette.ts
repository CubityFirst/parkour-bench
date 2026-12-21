import { Finish, type Paint } from './GeometryBuilder.ts';

/** Colours used across the city. Red is reserved for the route. */
export const Color = {
  white: 0xf1f4f6,
  chalk: 0xe4e9ec,
  pale: 0xcfd7dc,
  steel: 0xa9b5bd,
  slate: 0x5b6873,
  graphite: 0x2b343d,
  ink: 0x161c23,
  red: 0xe2120c,
  redDeep: 0xb50d0a,
  orange: 0xf28a1c,
  amber: 0xf6c12a,
  azure: 0x1f7fd0,
  navy: 0x1a3a63,
} as const;

/** Ready-made paints. */
export const paint = {
  roof: { color: Color.chalk, finish: Finish.membrane },
  wall: { color: Color.white, finish: Finish.panel },
  trim: { color: Color.white },
  coping: { color: 0xf6f8f9 },
  flashing: { color: 0x3a4754 },
  paver: { color: 0xc4ced4, finish: Finish.paver },
  steel: { color: Color.steel, finish: Finish.sheet, gloss: 0.62 },
  duct: { color: 0xdde4e8, finish: Finish.sheet, gloss: 0.5 },
  louvre: { color: Color.pale, finish: Finish.louvre },
  dark: { color: Color.graphite },
  rubber: { color: Color.ink },
  grating: { color: 0x9ba8b1, finish: Finish.grating, gloss: 0.45 },
  glass: { color: 0x3d6a8f, finish: Finish.glassGrid, gloss: 0.95 },
  red: { color: Color.red, gloss: 0.42, guide: 1 },
  orange: { color: Color.orange, finish: Finish.panel, guide: 0.6 },
  crown: { color: 0x7f9db6, finish: Finish.glassGrid },
  redMatte: { color: Color.red, guide: 1 },
  redDuct: { color: Color.red, finish: Finish.sheet, gloss: 0.42, guide: 1 },
} satisfies Record<string, Paint>;
