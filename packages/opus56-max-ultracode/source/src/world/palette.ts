import { Pattern, type Finish } from './Kit';

/** The city's colours. Red is reserved for things on the runner's route. */
export const COLOR = {
  white: 0xf3f5f7,
  chalk: 0xe4e8ec,
  mist: 0xc6ced6,
  steel: 0x97a3ae,
  slate: 0x56636f,
  ink: 0x1d262f,
  glass: 0x1f4a6b,
  red: 0xe3121a,
  deepRed: 0xa80d14,
  orange: 0xf2851c,
  yellow: 0xf3b52a,
  blue: 0x1f74d1,
} as const;

/** Finishes shared by the course and the surrounding city. */
export const FINISH = {
  roof: { color: COLOR.white, pattern: Pattern.roof, a: 2.4, b: 7.2 },
  walkway: { color: 0xc3cbd3, pattern: Pattern.panel, a: 0.8, b: 0.8, seed: 9 },
  coping: { color: COLOR.chalk },
  wall: { color: COLOR.white, pattern: Pattern.panel, a: 3.2, b: 2.8 },
  plaster: { color: COLOR.white },
  parapet: { color: COLOR.white, pattern: Pattern.parapet, a: 3 },
  metal: { color: COLOR.mist },
  darkMetal: { color: COLOR.slate },
  ink: { color: COLOR.ink },
  ribbed: { color: COLOR.chalk, pattern: Pattern.ribbed, a: 0.28 },
  louver: { color: COLOR.steel, pattern: Pattern.louver, a: 0.13 },
  fan: { color: COLOR.steel, pattern: Pattern.fan },
  skylight: { color: COLOR.ink, pattern: Pattern.skylight, a: 0.9 },
  red: { color: COLOR.red },
  redLouver: { color: COLOR.red, pattern: Pattern.louver, a: 0.13 },
  /** Chevrons pointing up the face: away from the runner when painted on a floor. */
  redChevron: { color: COLOR.red, pattern: Pattern.chevron, a: 1.5, b: 0 },
} as const satisfies Record<string, Finish>;
