/**
 * Every number that shapes how movement feels, in metres and seconds.
 * The course is measured against these values, and `npm test` runs the whole
 * route with them, so a change here that breaks a jump is caught there.
 */

/** Simulation rate. Fixed, so movement is identical at any display rate. */
export const TICK_RATE = 120;
export const TICK = 1 / TICK_RATE;

export const BODY = {
  radius: 0.35,
  /** Slightly narrower than the body, so you never stand on thin air. */
  footRadius: 0.3,
  standHeight: 1.8,
  crouchHeight: 0.92,
  /** Ledges up to this height are simply walked over. */
  stepHeight: 0.5,
  /** Feet this far below an edge while airborne still make the landing. */
  airStepHeight: 0.42,
  /** How far the feet reach down to stay glued to slopes and small drops. */
  snapDistance: 0.34,
} as const;

export const RUN = {
  walkSpeed: 5.6,
  sprintSpeed: 9.4,
  crouchSpeed: 3.2,
  /** Added to sprint speed as momentum builds to its maximum. */
  momentumBonus: 1.7,
  /** Acceleration from standstill, easing off to `accelerationAtTop`. */
  acceleration: 40,
  accelerationAtTop: 6,
  /** Braking when no key is held, and when reversing direction. */
  braking: 34,
  reversing: 52,
  /** Speed above the current maximum bleeds off gently, never abruptly. */
  overspeedDrag: 2.6,
  /** How fast the running direction follows the view, slow and fast. */
  turnRateSlow: 17,
  turnRateFast: 9,
} as const;

export const JUMP = {
  speed: 8.2,
  /** Gravity while rising with the button held, after release, and falling. */
  gravityRising: 22,
  gravityReleased: 48,
  gravityFalling: 28,
  terminalSpeed: 46,
  coyoteTime: 0.13,
  bufferTime: 0.16,
  /** Extra lift from running off a ramp, as a share of the climbing speed. */
  rampLift: 0.55,
  maxRampLift: 2.2,
} as const;

export const AIR = {
  /** Sideways steering, and braking when pulling back. */
  steering: 10,
  braking: 15,
  /** A standing jump can still drift up to this speed. */
  driftSpeed: 4.6,
} as const;

export const LANDING = {
  /** Fall speed where a landing starts to cost momentum. */
  hardSpeed: 19.5,
  /** Speed kept after the hardest landing. Sliding into it keeps everything. */
  hardestKeep: 0.45,
} as const;

export const SLIDE = {
  minEntrySpeed: 4.6,
  bufferTime: 0.22,
  boost: 1.5,
  maxBoostedSpeed: 12.2,
  boostCooldown: 0.9,
  /** Friction is light at first so a slide carries, then bites. */
  frictionEarly: 1.9,
  frictionLate: 7.5,
  carryTime: 0.65,
  minTime: 0.42,
  exitSpeed: 3.4,
  turnRate: 1.7,
  /** Crawl speed kept under a low ceiling, so nobody gets stuck there. */
  crawlSpeed: 3.6,
} as const;

export const WALL_RUN = {
  minSpeed: 4.8,
  /** Gap between body and wall that still catches. */
  reach: 0.6,
  runSpeed: 9.6,
  maxTime: 1.6,
  /** Upward speed at the moment of contact. */
  entryLift: 2.9,
  gravityEarly: 4.6,
  gravityLate: 11.5,
  /** Gravity ramps from early to late across this window. */
  fadeStart: 0.7,
  minAirTime: 0.09,
  /** Wall runs allowed before the feet must touch a floor again. */
  maxChain: 4,
  jumpOut: 5.4,
  jumpUp: 7.7,
  /** Grace period for the leap after the wall has ended. */
  coyoteTime: 0.16,
} as const;

export const VAULT = {
  minHeight: 0.45,
  maxHeight: 1.4,
  /** Obstacles deeper than this are climbed onto, not over. */
  maxDepth: 2,
  bufferTime: 0.34,
  /** Look-ahead distance at rest, plus a share of the current speed. */
  baseRange: 0.75,
  rangePerSpeed: 0.13,
  minSpeed: 6.4,
  exitBoost: 0.35,
} as const;

export const MANTLE = {
  minHeight: 0.42,
  maxHeight: 2.3,
  reach: 0.42,
  baseTime: 0.24,
  timePerMetre: 0.13,
  /** Share of the approach speed that survives the climb. */
  keepSpeed: 0.72,
  minExitSpeed: 4.2,
} as const;

export const ZIPLINE = {
  /** Hands to feet while hanging. */
  hangHeight: 2.12,
  catchRadius: 1.15,
  minSpeed: 7.5,
  maxSpeed: 17.5,
  acceleration: 7.5,
  jumpUp: 6.2,
  cooldown: 0.6,
} as const;

export const MOMENTUM = {
  /** Gained per second at full sprint, and per completed move. */
  perSecond: 0.045,
  perMove: 0.065,
  /** Lost per second when slower than a run. */
  decay: 0.9,
  keepSpeed: 7.4,
} as const;
