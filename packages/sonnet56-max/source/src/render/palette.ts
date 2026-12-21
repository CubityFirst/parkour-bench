/**
 * The game's colours. Vermilion is reserved for things that help the runner
 * find the way; the background city never uses it.
 */
export const PALETTE = {
  skyTop: 0x1f63c9,
  skyMid: 0x5aa2ea,
  /** Also the haze colour, so distant towers melt into the sky. */
  horizon: 0xcfe4f6,
  sun: 0xfff0d8,
  white: 0xebe9e4,
  offWhite: 0xd9d8d3,
  concrete: 0xaeb3b9,
  metal: 0x8b929b,
  darkMetal: 0x353b44,
  red: 0xe8291a,
  redDeep: 0xa81a10,
  amber: 0xf0a52e,
  teal: 0x2b8c96,
  navy: 0x1d2b40,
} as const;
