/**
 * The look of the game in one place: every colour and light value used by the world, the player's
 * kit and (mirrored as CSS custom properties) the interface.
 *
 * Rules the palette encodes:
 *  - ONE reserved ink. `signal` (with its partner `routeWhite`) is painted only on things the
 *    player touches, launches from or passes through on the marked line. Nothing else may use it.
 *  - Everything else stays between hue 40 and 225 degrees: bone, celadon, bottle green, cobalt.
 *    No red, orange, brown, pink or violet surface exists in this world.
 *  - Decks are the mid-value plane, walls are lighter, the haze below is the brightest thing.
 *
 * Colours are sRGB hex values as authored (albedo), not as lit on screen.
 */
export const PALETTE = {
  // ---- the route
  /** Service Magenta: the single wayfinding colour. */
  signal: 0xe0059a,
  /** Route White: the marks knocked out of the signal colour (dashes, bar, fringe, ring). */
  routeWhite: 0xffffff,

  // ---- architecture
  /** Bone: walls, facade fins, parapets, stair heads. */
  bone: 0xece7da,
  /** Bone Light: copings and the blank crown band at the top of every building. */
  boneLight: 0xf3eedf,
  /** Deck Celadon: every walkable roof deck and platform top. */
  deck: 0xafcbb6,
  /** Tone-on-tone deck paint that belongs to the city, never to the route: joints, numerals, crosses. */
  deckMark: 0x93b39d,
  /** Sage: ducts, chillers, tanks, neutral pipes and doors. */
  plant: 0xa7b5aa,
  /** Slate Teal: window slots, louvres, fan wells, shadow gaps under copings. */
  recess: 0x48665f,
  /** Ink: thin linework only (railings, masts, frames, mullions). */
  ink: 0x10231d,
  /** Tone-on-tone numerals on bone walls. */
  wallMark: 0xd2cec2,

  // ---- glass
  /** Bottle glass seen square-on. */
  glassFace: 0x0f5b4c,
  /** Unreflective body colour and spandrel bands. */
  glassBody: 0x0a3a32,
  /** Tint multiplied into reflected sky at normal incidence. */
  glassTint: 0x3fae96,

  // ---- sky and air
  skyZenith: 0x1d4ec0,
  /** Sky at 30 degrees elevation. */
  skyMid: 0x4a8fe0,
  /** Sky at 12 degrees elevation. */
  skyLow: 0x86c1e9,
  /** Sky at 4 degrees elevation: still blue; mint belongs to the horizon band only. */
  skyNearHorizon: 0xbfe0e8,
  /** Sea Haze: the horizon, the fog and the bright depth below the roofs. */
  haze: 0xdcefe6,
  sunDisc: 0xfffbeb,

  // ---- light
  sunLight: 0xfff3dc,
  skyFill: 0xbfe4ea,
  bounceFill: 0xb4cfc8,

  // ---- the player's kit (no skin, no signal colour)
  kitGlove: 0x1b3029,
  kitSleeve: 0x4a7b75,
  kitTrouser: 0x41706a,
  kitShoe: 0xf1f3ea,
  kitSole: 0x1b3029,

  // ---- interface
  paper: 0xf3eedf,
  uiInk: 0x10231d,
} as const;

export type PaletteKey = keyof typeof PALETTE;

/** Light, atmosphere and camera constants that define the look together with the palette. */
export const LOOK = {
  /**
   * Unit vector pointing from the world toward the sun: 38 degrees up, in the south-west
   * (+Z is south, -X is west). The course runs mostly north and east, so the sun stays behind the
   * player: faces turned toward the player are lit and every shadow points onward.
   */
  sunDirection: { x: -0.452, y: 0.616, z: 0.645 },
  sunIntensity: 3.6,
  fillIntensity: 1.7,
  /** FogExp2 density per metre: about 9% at 300 m, 22% at 500 m, 63% at 1 km. */
  fogDensity: 0.001,
  /** Signal-coloured surfaces take only this fraction of the fog, so the route reads through haze. */
  signalFogFactor: 0.4,
  /** Emissive lift (fraction of own colour) that keeps route paint saturated in shade. */
  signalEmissive: 0.25,
  routeWhiteEmissive: 0.12,
  cameraNear: 0.08,
  cameraFar: 2400,
  /** Side of the square shadow volume that follows the player, in metres. */
  shadowSpan: 120,
  /** The shadow volume is centred this far ahead of the viewer. */
  shadowLead: 25,
  /** Planning module of the city: every architectural dimension is a multiple of it. */
  module: 1.2,
  /** Floor-to-floor height. */
  storey: 3.6,
  /** Depth below the lowest course deck at which towers have fully dissolved into the haze. */
  hazeDepth: 190,
} as const;

/** `0xrrggbb` to a CSS colour string. */
export function cssColor(hex: number): string {
  return '#' + hex.toString(16).padStart(6, '0');
}
