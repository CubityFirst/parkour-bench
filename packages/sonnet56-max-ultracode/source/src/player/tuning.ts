/**
 * Every number that shapes the movement feel, in metres, seconds and radians.
 * The level layout is designed against these values (see tests/route.test.ts, which plays it).
 */
export const TUNING = {
  // Body
  halfWidth: 0.35,
  standHeight: 1.8,
  crouchHeight: 0.9,
  eyeHeight: 1.62,
  crouchEyeHeight: 0.72,

  // Ground speed
  walkSpeed: 5.2,
  sprintSpeed: 8.4,
  /** Extra top speed earned by keeping momentum ("flow"): sprint tops out at sprintSpeed + flowBonus. */
  flowBonus: 2.1,
  crouchSpeed: 3.0,
  backpedalScale: 0.8,

  // Ground handling
  accelLow: 48, // up to walking pace: immediate response
  accelHigh: 13, // walking pace to full sprint: a short, felt build-up
  friction: 36, // no input: stop quickly
  overspeedFriction: 5, // bleeding off speed gained from slides and wall jumps
  turnRate: 13, // rad/s the velocity can rotate toward the input direction
  reverseBrake: 46,

  // Air handling
  airTurnRate: 2.6,
  airAccel: 14,
  airControlSpeed: 6, // air input can build speed up to this, never beyond existing momentum
  airBrake: 9,

  // Vertical
  jumpVelocity: 8.4,
  springboardVelocity: 11.8,
  gravityRise: 24,
  gravityFall: 30,
  /** Extra gravity multiplier while rising after the jump key is released: variable jump height. */
  jumpCutScale: 2.2,
  terminalVelocity: 42,
  coyoteTime: 0.12,
  jumpBufferTime: 0.14,
  /** Lips up to this height are walked (or skimmed) over without breaking stride. */
  stepHeight: 0.4,

  // Slide
  slideMinSpeed: 5.6,
  slideBoost: 1.3,
  slideBoostCooldown: 1.1,
  slideFriction: 4.2,
  slideTurnRate: 1.7,
  slideMinTime: 0.42,
  slideMaxTime: 1.5,
  slideEndSpeed: 3.2,
  slideBufferTime: 0.3,

  // Wall run
  wallRunMinSpeed: 5.5,
  wallRunDuration: 1.75,
  wallRunEarlyGravity: 3.5,
  wallRunLateGravity: 9,
  wallRunLateAfter: 1.0,
  /** How far from a wall (beyond the body) a run can still latch on; the runner is drawn in. */
  wallRunReach: 0.9,
  wallRunLimit: 3, // per airtime
  wallJumpPush: 6.0,
  wallJumpUp: 8.0,
  wallCoyoteTime: 0.18,
  /**
   * Seconds on a wall before a press kicks off it. The run latches by itself just after leaving a
   * roof, so a late take-off press would otherwise throw the runner sideways into the gap.
   */
  wallJumpDelay: 0.28,

  // Springboard
  /**
   * How far before a ramp a running jump is left to the lip. A jump from any farther out still comes
   * down before the drop, even at full slide speed.
   */
  springboardRunUp: 4.5,

  // Vault and ledge
  vaultMinHeight: 0.42,
  vaultMaxHeight: 1.35,
  vaultMaxDepth: 2.4,
  vaultReach: 1.0,
  mantleMinHeight: 0.4,
  mantleMaxHeight: 2.2,
  mantleReach: 0.45,
  /**
   * Leaving the ground without having pressed Space in this many seconds grabs no ledge, so a gap still
   * has to be jumped. Pressing Space, even too late to jump, brings the grab back. Longer than a full jump,
   * so that jumping early and running on off the edge still counts.
   */
  walkOffGrace: 0.8,

  // Landing
  hardLandingSpeed: 16.5,
  hardLandingStun: 0.35,
  /** Falling this far below the last solid footing means the player missed the route. */
  killFall: 11,

  // Zipline
  zipGrabRadius: 1.35,
  zipHang: 2.05,
  zipMinSpeed: 9,
  zipMaxSpeed: 19,
  zipBoost: 5,
} as const;

export type Tuning = typeof TUNING;
