/** The whole game's colours. White city, one red, and very little else. */
export const PALETTE = {
  red: 0xe3161f,
  redDeep: 0xa90d16,
  white: 0xf6f8fa,
  concrete: 0xdfe4e8,
  concreteShade: 0xc3cad1,
  metal: 0x9aa4ad,
  dark: 0x23282e,
  glass: 0x5f9fd0,
  orange: 0xff7a1a,
  yellow: 0xffc21f,
  blue: 0x1f5fd0,
  skyTop: 0x1268cf,
  skyMid: 0x3fa2ee,
  haze: 0xc9e6f6,
  /** Tint of the air at middle distance, before the pale haze takes over. */
  air: 0x74bbe8,
  sun: 0xffedc8,
  asphalt: 0x6b7683,
  pavement: 0xb4bec8,
};

/** Direction from the ground towards the sun (not normalised). */
export const SUN_DIRECTION = { x: -0.68, y: 0.88, z: 0.3 };
