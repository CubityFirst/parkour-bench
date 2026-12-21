/**
 * Every number that shapes how the runner moves. The course in
 * world/Course.ts is built around these values: after changing one, run
 * `npm test`, which plays the whole route and fails if a jump stops working.
 */
export const TUNING = {
  /** Fixed physics step, seconds. */
  step: 1 / 120,

  radius: 0.35,
  /** Narrower than the body, so toes can hang over an edge but heels cannot float. */
  footRadius: 0.27,
  standHeight: 1.8,
  crouchHeight: 0.95,
  stepHeight: 0.38,
  /** In the air a landing just short of an edge is still forgiven by this much. */
  airStepHeight: 0.25,

  walkSpeed: 3.2,
  jogSpeed: 6,
  sprintSpeed: 10,
  crouchSpeed: 3.2,
  backwardSpeed: 4.4,
  strafeSpeed: 5.6,
  /** Quick push up to jogging pace, then a longer build to full sprint. */
  acceleration: 34,
  sprintAcceleration: 4.6,
  /** How fast speed above the current target bleeds off while still running. */
  overspeedDrag: 3.2,
  friction: 30,
  turnRateSlow: 18,
  turnRateFast: 8.5,

  airAcceleration: 15,
  airSpeedFloor: 5.5,

  jumpVelocity: 8.2,
  gravityRise: 21,
  gravityFall: 25,
  /** Extra gravity while rising after the jump key was let go. */
  gravityCut: 48,
  terminalVelocity: 42,
  coyoteTime: 0.13,
  jumpBuffer: 0.15,
  /** Share of a ramp's upward motion that is added to a jump. */
  rampLift: 0.65,
  /** Touch-downs harder than this (m/s) cost speed unless rolled out in a slide. */
  hardLanding: 17,
  hardLandingKeep: 0.62,

  slideMinSpeed: 4.6,
  slideBoost: 1.5,
  slideMaxBoosted: 11.6,
  slideBoostCooldown: 1.1,
  slideFriction: 3.6,
  slideEndSpeed: 3.6,
  slideMinTime: 0.42,
  slideTurnRate: 1.9,
  slideBuffer: 0.25,

  wallMinSpeed: 5,
  wallReach: 1,
  wallSpeed: 9.4,
  wallMaxTime: 1.65,
  wallEntryLift: 1.4,
  wallGravityStart: 3,
  wallGravityEnd: 9,
  wallJumpUp: 7.6,
  wallJumpOut: 6.1,
  /** Late wall jumps still count this long after running off the end. */
  wallCoyote: 0.2,

  vaultMinHeight: 0.4,
  vaultMaxHeight: 1.5,
  vaultMaxDepth: 2.4,
  vaultReach: 1.15,
  vaultReachPerSpeed: 0.11,
  vaultMinSpeed: 6.5,
  vaultBuffer: 0.28,

  mantleMinHeight: 0.25,
  mantleMaxHeight: 2.15,
  mantleReach: 0.4,

  ziplineReach: 1.45,
  ziplineHang: 2.12,
  ziplineStartSpeed: 8,
  ziplineAcceleration: 6.5,
  ziplineMaxSpeed: 19,
  ziplineExitKeep: 0.62,
} as const;
