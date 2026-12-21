/**
 * Every number that defines how the runner moves, in metres and seconds.
 * The course in world/Course.ts is sized against these: a flat sprint jump
 * carries about 6.5 m, so ordinary gaps are 4-5.5 m wide.
 */
export const STEP_DT = 1 / 120;

export const BODY = {
  radius: 0.35,
  standHeight: 1.8,
  slideHeight: 0.95,
  standEye: 1.66,
  slideEye: 0.72,
  /** Tallest lip that can be walked over without a jump. */
  stepHeight: 0.42,
  airStepHeight: 0.3,
} as const;

export const MOVE = {
  runSpeed: 5.4,
  sprintSpeed: 9.2,
  crouchSpeed: 2.8,
  backSpeed: 4,
  /** Quick off the mark, then a longer build to full sprint. */
  startAccel: 40,
  sprintAccel: 9,
  brake: 30,
  /** How quickly speed above the current cap bleeds off (slides, line exits). */
  overspeedDecay: 3.2,
  /** Radians per second the velocity may swing towards the input. */
  turnRate: 11,
  airAccel: 15,
  airSpeed: 5.4,
} as const;

export const JUMP = {
  velocity: 8.2,
  rampBonus: 1.6,
  gravityUp: 22,
  gravityDown: 27,
  /** Gravity while rising with the jump key released: gives short hops. */
  gravityCut: 52,
  terminal: 42,
  coyote: 0.12,
  buffer: 0.14,
  /** Landing faster than this costs speed unless the player rolls. */
  hardLanding: 17,
  hardLandingKeep: 0.55,
} as const;

export const SLIDE = {
  minEntry: 4.6,
  boost: 1.6,
  maxBoosted: 11,
  friction: 4.2,
  /** Gentler under a low ceiling so nobody grinds to a halt beneath a duct. */
  frictionLow: 1.2,
  endSpeed: 3.4,
  minTime: 0.3,
  boostCooldown: 0.9,
  steer: 1.6,
} as const;

export const WALL = {
  reach: 0.5,
  minSpeed: 4.8,
  speed: 9.8,
  accel: 6,
  maxTime: 1.35,
  gravity: 5.4,
  entryLift: 2.4,
  jumpUp: 7.6,
  jumpOut: 5,
  coyote: 0.16,
  /** Consecutive runs allowed before touching a roof again. */
  maxChain: 3,
} as const;

export const VAULT = {
  minHeight: 0.43,
  maxHeight: 1.45,
  maxThickness: 2.2,
  reach: 0.55,
  reachPerSpeed: 0.13,
  minSpeed: 5.2,
  buffer: 0.3,
} as const;

export const MANTLE = { maxHeight: 2.15, reach: 0.4 } as const;

export const LINE = {
  hang: 2.05,
  grab: 1.15,
  minSpeed: 7,
  maxSpeed: 17,
  accel: 7,
} as const;
