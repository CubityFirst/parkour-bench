/**
 * Every movement number in one place.
 *
 * The level is designed against these values (see `world/Level.ts`), and the headless
 * course test in `tests/` replays the route with them, so changing a number here and
 * re-running `npm test` immediately tells you whether the course is still completable.
 *
 * Units: metres, seconds, radians.
 */
export const TUNING = {
  // --- Collider -----------------------------------------------------------------
  radius: 0.34,
  heightStand: 1.8,
  heightCrouch: 0.92,
  eyeStand: 1.64,
  eyeCrouch: 0.66,

  // --- Gravity & jumping --------------------------------------------------------
  gravity: 25,
  /** Extra gravity multiplier while rising without holding jump (variable jump height). */
  jumpCutGravity: 2.4,
  maxFallSpeed: 48,
  jumpVelocity: 7.9,
  coyoteTime: 0.11,
  jumpBufferTime: 0.13,

  // --- Ground movement ----------------------------------------------------------
  walkSpeed: 5.6,
  sprintSpeed: 9.0,
  /** Extra top speed earned by keeping momentum ("flow"), added on top of sprintSpeed. */
  flowSpeedBonus: 1.5,
  crouchSpeed: 2.8,
  /** Acceleration from standstill; tapers towards `sprintAccel` as speed builds. */
  groundAccel: 46,
  sprintAccel: 7.5,
  /** How quickly sideways drift is killed (grip) while steering on the ground. */
  groundGrip: 34,
  /** Braking when the input opposes the current velocity. */
  groundBrake: 42,
  /** Deceleration with no input. */
  groundFriction: 30,
  /** Gentle bleed of speed that exceeds the current top speed (momentum conservation). */
  overspeedDecel: 5.5,
  /** Seconds after touching down during which grip is reduced, so landings glide. */
  landingGlideTime: 0.14,

  // --- Air movement -------------------------------------------------------------
  airAccel: 10,
  /** Speed the player can always reach in the air from a standstill. */
  airMinSpeed: 4.6,
  /** Braking strength when holding against the direction of travel in the air. */
  airBrake: 9,

  // --- Step handling ------------------------------------------------------------
  stepHeight: 0.32,

  // --- Slide --------------------------------------------------------------------
  slideMinSpeed: 4.6,
  slideBoost: 1.4,
  slideBoostCooldown: 0.9,
  slideMaxSpeed: 12.2,
  slideFriction: 2.2,
  slideFrictionGrowth: 3.4,
  slideEndSpeed: 3.2,
  slideMinTime: 0.28,
  slideSteerRate: 0.9,
  slideBufferTime: 0.18,

  // --- Wall run -----------------------------------------------------------------
  wallRunReach: 0.32,
  wallRunMinSpeed: 4.8,
  wallRunEntrySpeedFloor: 7.2,
  wallRunDuration: 1.55,
  wallRunGravityStart: 0.12,
  wallRunGravityEnd: 0.62,
  wallRunLift: 2.4,
  wallRunMaxEntryRise: 3.0,
  wallRunSpeedDecay: 0.6,
  wallRunAirTime: 0.07,
  wallRunCooldown: 0.22,
  wallRunMaxChain: 3,
  wallRunChainFalloff: 0.78,
  wallJumpUp: 7.6,
  wallJumpOut: 4.6,
  wallJumpAlongFloor: 7.4,
  wallJumpCoyote: 0.14,

  // --- Vault & mantle -----------------------------------------------------------
  vaultMinHeight: 0.34,
  vaultMaxHeight: 1.42,
  vaultMaxDepth: 2.3,
  vaultReachBase: 0.75,
  vaultReachPerSpeed: 0.11,
  vaultMinSpeed: 6.4,
  vaultMaxSpeed: 11.5,
  vaultExitBoost: 0.5,
  mantleMaxHeight: 2.15,
  mantleProbe: 0.3,
  mantleCooldown: 0.25,

  // --- Zip line -----------------------------------------------------------------
  zipHang: 2.02,
  zipGrabRadius: 1.6,
  zipMinSpeed: 8.5,
  zipMaxSpeed: 17.5,
  zipAccel: 5.5,
  zipExitSpeed: 11.5,

  // --- Flow (momentum reward) ---------------------------------------------------
  flowGainSpeed: 8.2,
  flowGainRate: 0.075,
  flowLossSpeed: 6.0,
  flowLossRate: 0.9,
  flowMoveBonus: 0.06,

  // --- Landing ------------------------------------------------------------------
  /** Falls faster than this are "hard": they scrub speed unless you slide out of them. */
  hardLandingSpeed: 15.5,
  hardLandingKeep: 0.62,
} as const;

/** Fixed physics step. Rendering interpolates between steps. */
export const FIXED_DT = 1 / 120;
