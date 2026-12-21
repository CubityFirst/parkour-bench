/**
 * Every movement number in the game lives here. Units are metres and seconds.
 * The course in world/Level.ts is designed around these values, and the tests
 * in tests/ fail if a change makes part of the course impossible.
 */

/** Fixed simulation step: movement is identical at any display refresh rate. */
export const FIXED_DT = 1 / 120;

export const BODY = {
  radius: 0.32,
  standHeight: 1.8,
  lowHeight: 0.92,
  eyeStand: 1.64,
  eyeLow: 0.74,
  /** Ledges up to this height are walked over without a jump. */
  stepHeight: 0.45,
} as const;

export const MOVE = {
  runSpeed: 6.2,
  sprintSpeed: 9.8,
  backpedalScale: 0.65,
  crouchSpeed: 3.2,
  /** Acceleration from standstill up to running speed. */
  accelRun: 48,
  /** Slower build from running speed to full sprint: momentum is earned. */
  accelSprint: 9,
  decelStop: 38,
  /** Speed above the sprint cap (after vaults and slides) bleeds off gently. */
  decelOverspeed: 3.5,
  brake: 46,
  /** How fast the velocity vector can be steered on the ground (rad/s). */
  turnRate: 11,
  airAccel: 17,
  airSpeedCap: 5.6,
  gravityRise: 22,
  gravityFall: 28,
  /** Gravity multiplier once the jump button is released on the way up. */
  jumpCutScale: 2.4,
  jumpSpeed: 7.4,
  jumpForwardBoost: 0.35,
  maxFallSpeed: 46,
  coyoteTime: 0.12,
  jumpBufferTime: 0.14,
  hardLandingSpeed: 18.5,
  hardLandingKeep: 0.45,
  staggerTime: 0.3,
} as const;

export const SLIDE = {
  minEntrySpeed: 4.2,
  boost: 1.6,
  maxBoostSpeed: 11.8,
  boostCooldown: 0.9,
  friction: 3.1,
  minSpeed: 3.2,
  minTime: 0.35,
  turnRate: 1.6,
  bufferTime: 0.28,
} as const;

export const WALLRUN = {
  /** Largest gap between body and wall that still catches the wall. */
  reach: 0.5,
  /** Speed along the wall needed to start. */
  minSpeed: 4.2,
  /** Entry speed is lifted to at least this, so a wall run always carries. */
  floorSpeed: 8.2,
  maxSpeed: 11.6,
  maxTime: 1.75,
  gravity: 3.6,
  /** After `sagStart` seconds the runner starts to peel off and drop. */
  sagGravity: 20,
  sagStart: 1.05,
  minGroundClearance: 0.45,
  jumpUp: 6.9,
  jumpOut: 6.2,
  reattachDelay: 0.25,
  /** Wall runs allowed before the runner has to touch a floor again. */
  maxChain: 4,
  coyoteTime: 0.16,
  releaseGrace: 0.14,
} as const;

export const VAULT = {
  reach: 1.55,
  minHeight: 0.42,
  maxHeight: 1.4,
  /** Obstacles deeper than this are climbed onto instead of cleared. */
  maxDepth: 1.7,
  maxDrop: 3,
  bufferTime: 0.32,
  minExitSpeed: 6.2,
  exitBoost: 0.4,
} as const;

export const MANTLE = {
  reach: 0.42,
  minHeight: 0.42,
  maxHeight: 2.15,
  /** A ledge is only grabbed once the jump has slowed below this. */
  maxRiseSpeed: 4.6,
  minExitSpeed: 3.4,
  momentumKeep: 0.75,
} as const;
