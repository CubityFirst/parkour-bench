/**
 * Every movement number in one place.
 *
 * The level is authored against these values (jump distances, slide lengths,
 * wall-run reach), so changing them means re-running `npm test`, which plays
 * the whole course with a scripted runner.
 *
 * Units: metres, seconds, radians.
 */
export const Tuning = {
  // --- Body -----------------------------------------------------------------
  radius: 0.3,
  standHeight: 1.8,
  crouchHeight: 0.9,
  /** Eye sits this far below the top of the collider. */
  eyeDrop: 0.17,

  // --- Gravity and jumping --------------------------------------------------
  gravity: 26,
  terminalVelocity: 46,
  /** 8.6 m/s against 26 m/s² gives a 1.42 m apex and 0.66 s of air time. */
  jumpSpeed: 8.6,
  /** Upward speed is multiplied by this when jump is released early. */
  jumpCutFactor: 0.45,
  coyoteTime: 0.12,
  jumpBufferTime: 0.13,

  // --- Ground movement ------------------------------------------------------
  walkSpeed: 5.0,
  /** Sprint speed reached almost immediately. The course is designed for this. */
  sprintBaseSpeed: 8.4,
  /** Top speed that builds up slowly while a sprint is kept unbroken. */
  sprintMaxSpeed: 10.0,
  crouchSpeed: 2.8,
  backpedalFactor: 0.75,
  accelLow: 44,
  accelMidStart: 26,
  accelMidEnd: 9,
  /** Slow build from base sprint to top speed: this is the "flow" reward. */
  accelFlow: 1.15,
  brakeAccel: 55,
  stopDecel: 34,
  /** How fast sideways velocity is shed when the wish direction changes. */
  turnGrip: 40,
  /** Share of that shed sideways speed that is carried into the new direction. */
  turnRedirect: 0.6,
  /** Deceleration applied while moving faster than the current target speed. */
  overspeedDecel: 7,
  stepHeight: 0.42,
  /** Landing faster than this is a hard landing unless the player slides out. */
  hardLandingSpeed: 15.5,
  hardLandingKeep: 0.6,

  // --- Air ------------------------------------------------------------------
  airAccel: 9,
  airMinControlSpeed: 4.5,

  // --- Slide ----------------------------------------------------------------
  slideMinSpeed: 4.2,
  slideBoost: 1.3,
  slideMaxSpeed: 12.5,
  slideBoostCooldown: 1.0,
  slideGraceTime: 0.3,
  slideFrictionEarly: 1.5,
  slideFriction: 5.0,
  slideEndSpeed: 3.0,
  slideMinTime: 0.28,
  slideMaxTime: 2.4,
  slideSteerRate: 0.95,
  slideJumpFactor: 0.96,

  // --- Wall run -------------------------------------------------------------
  wallReach: 0.45,
  wallRunMinSpeed: 5.0,
  wallRunMinAirTime: 0.08,
  wallRunMaxFallSpeed: 13,
  wallRunDuration: 1.6,
  /** Fraction of the run with light gravity before it ramps up. */
  wallRunSustain: 0.6,
  wallRunGravity: 5.0,
  wallRunGravityEnd: 22,
  wallRunEntryMinVy: -2.0,
  wallRunEntryMaxVy: 3.3,
  wallRunSpeed: 9.4,
  wallRunAccel: 5,
  wallRunDrag: 1.0,
  wallRunMaxSpeed: 11.5,
  wallRunCooldown: 0.3,
  /** Wall runs allowed before the player has to touch the ground again. */
  wallRunMaxChain: 3,
  wallCoyoteTime: 0.14,
  wallJumpOut: 4.6,
  wallJumpLookOut: 2.4,
  wallJumpUp: 7.8,

  // --- Vault ----------------------------------------------------------------
  vaultBufferTime: 0.22,
  vaultMinHeight: 0.3,
  vaultMaxHeight: 1.3,
  /** Obstacles deeper than this are climbed onto instead of vaulted over. */
  vaultMaxDepth: 2.6,
  vaultReachBase: 0.55,
  vaultReachPerSpeed: 0.085,
  vaultExitMinSpeed: 6.5,
  vaultMaxExitSpeed: 11.5,

  // --- Mantle (ledge recovery) ----------------------------------------------
  /** A ledge can be grabbed when its top is at most this far above the feet. */
  mantleReach: 1.65,
  mantleMinHeight: 0.3,
  mantleCooldown: 0.25,
};

/** Physics always advances in steps of this size, whatever the display rate. */
export const FIXED_DT = 1 / 120;
