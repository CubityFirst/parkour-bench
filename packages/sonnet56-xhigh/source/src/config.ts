/**
 * Every number that shapes how movement feels lives here.
 * Units are metres, seconds and radians.
 */
export const FIXED_DT = 1 / 120;
export const MAX_STEPS_PER_FRAME = 12;

export const BODY = {
  halfWidth: 0.32,
  standHeight: 1.8,
  lowHeight: 0.95,
  eyeStand: 1.62,
  eyeSlide: 0.72,
  stepHeight: 0.42,
  airStepHeight: 0.35,
} as const;

export const MOVE = {
  walkSpeed: 5.2,
  sprintSpeed: 8.6,
  /** Top speed once momentum has been held for a few seconds. */
  momentumSpeed: 10.2,
  momentumBuildTime: 2.6,

  /** Snappy start up to walking pace, then a heavier ramp into a sprint. */
  accelStart: 46,
  accelSprint: 11,
  decel: 34,
  /** How quickly speed above the current cap bleeds off on the ground. */
  overspeedDecay: 3.6,
  turnRate: 13,

  airAccel: 16,
  airSteerCap: 5.4,

  jumpVelocity: 7.5,
  gravityUp: 22,
  gravityDown: 28,
  /** Extra gravity multiplier while rising with the jump key released. */
  jumpCutGravity: 2.4,
  terminalVelocity: 46,
  coyoteTime: 0.12,
  jumpBufferTime: 0.14,
  vaultBufferTime: 0.34,
  slideBufferTime: 0.22,

  hardLandingSpeed: 16,

  slideBoost: 1.5,
  slideMaxSpeed: 11.6,
  slideMinEntry: 4.2,
  slideMinTime: 0.42,
  slideEndSpeed: 3.2,
  slideFrictionStart: 0.8,
  slideFriction: 3.4,
  slideStartGrace: 0.3,
  slideBoostCooldown: 1.1,
  /** Speed kept while pinned under a low ceiling, so nobody gets stuck. */
  tunnelSpeed: 5.6,
  crouchSpeed: 3,

  wallMinSpeed: 4.5,
  wallRunSpeed: 9,
  wallMaxTime: 1.85,
  /** How far from the body a runnable wall can be caught. */
  wallReach: 1.2,
  /** Speed at which the body is drawn in once it has caught the wall. */
  wallPull: 8,
  /** Upward kick on attaching, then gravity ramps from start to end. */
  wallStartLift: 2,
  wallGravityStart: 2,
  wallGravityEnd: 11,
  /** Wall runs allowed before the feet have to touch ground again. */
  wallMaxPerAirtime: 3,
  wallJumpOut: 5.6,
  wallJumpUp: 7.6,
  wallCoyoteTime: 0.16,
  wallCooldown: 0.22,

  ledgeMinReach: 0.36,
  ledgeMaxReach: 1.9,

  vaultMinHeight: 0.4,
  vaultMaxHeight: 1.35,
  vaultMaxDepth: 2.2,

  rampJumpVelocity: 10.4,

  zipMinSpeed: 8,
  zipMaxSpeed: 17,
  zipAccel: 5.5,
  /** Distance from the feet up to the hands while hanging. */
  zipHang: 2.05,
} as const;
