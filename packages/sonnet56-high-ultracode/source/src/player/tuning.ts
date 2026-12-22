/**
 * Every movement number in one place. Units are metres and seconds.
 * The course in world/Level.ts is designed around these values, and tests/ verifies it.
 */
export const TUNING = {
  /** Half width of the player's square collision footprint. */
  radius: 0.35,
  standHeight: 1.8,
  crouchHeight: 0.9,
  eyeStand: 1.62,
  eyeCrouch: 0.68,

  runSpeed: 6.4,
  sprintSpeed: 9.6,
  backwardFactor: 0.7,
  maxHorizontalSpeed: 16,

  /** Acceleration up to run speed. */
  groundAccel: 46,
  /** Slower build from run speed to sprint speed, which gives momentum some weight. */
  sprintAccel: 9,
  /** Deceleration with no input. */
  stopDecel: 34,
  /** Bleed-off when faster than the current target (after slides and ziplines). */
  overspeedDecel: 3.2,
  /** Deceleration when sprint is released. */
  easeDecel: 12,
  /** How quickly ground velocity swings toward the input direction, radians per second. */
  turnRate: 13,

  airAccel: 15,
  gravity: 24,
  jumpVelocity: 8.1,
  /** Extra gravity while rising after jump is released (variable jump height). */
  jumpCutGravity: 2.2,
  maxFallSpeed: 38,
  coyoteTime: 0.12,
  jumpBuffer: 0.14,
  stepHeight: 0.45,

  /** Landing faster than this (downward) is "hard" and costs speed unless you roll. */
  hardLandingSpeed: 15,
  hardLandingKeep: 0.5,

  slideMinSpeed: 4.6,
  slideBoost: 1.7,
  slideBoostCap: 11.8,
  slideBoostCooldown: 0.9,
  slideFriction: 3.4,
  slideMinTime: 0.35,
  slideEndSpeed: 3.6,
  crawlSpeed: 3.6,
  slideSteer: 1.6,

  wallReach: 1.15,
  /** Fastest the body is drawn in toward a wall it grabbed from a distance. */
  wallPull: 6,
  /** A jump press this soon after a run starts is ignored. */
  wallKickDelay: 0.25,
  wallMinSpeed: 4.6,
  wallRunSpeed: 9.4,
  wallMaxSpeed: 11.5,
  wallMaxTime: 1.65,
  wallStartLift: 3.0,
  wallGravityEarly: 3.0,
  wallGravityLate: 10,
  wallLateAfter: 1.0,
  wallJumpUp: 7.8,
  wallJumpAway: 5.8,
  /** Push off the wall when looking straight away from it. */
  wallJumpAim: 9,
  wallCoyote: 0.18,

  vaultReach: 1.5,
  vaultMinRise: 0.4,
  vaultMaxRise: 1.45,
  vaultMaxDepth: 1.8,
  vaultExitSpeed: 7.2,
  interactBuffer: 0.25,

  /** Highest ledge above the feet that hands can catch. */
  mantleMaxRise: 2.15,
  mantleReach: 0.45,
  /** Ledge catch height for a late Space press after running off an edge. */
  scrambleMaxRise: 1.1,

  padVelocity: 11.2,

  zipMaxSpeed: 17,
  zipAccel: 7,
  /** Distance from the feet to the hands while hanging. */
  zipHang: 2.0,
  zipGrabRadius: 1.4,
} as const;
