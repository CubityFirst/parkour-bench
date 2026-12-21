/** Every movement number in one place. Units: metres, seconds. */
export const TUNE = {
  halfWidth: 0.35,
  standHeight: 1.8,
  lowHeight: 0.9,
  stepHeight: 0.36,

  runSpeed: 6,
  sprintSpeed: 9.6,
  crouchSpeed: 3,
  /** Acceleration below run speed, then the slower build-up to a full sprint. */
  accelLow: 46,
  accelHigh: 13,
  brake: 36,
  /** How fast speed above the current target bleeds off on the ground. */
  overspeedDrag: 3.2,
  turnRate: 11,
  airAccel: 14,

  gravity: 24,
  fallGravity: 28,
  /** Extra gravity multiplier when jump is released early (variable height). */
  jumpCut: 2.1,
  terminalVelocity: 42,
  jumpVelocity: 7.8,
  coyoteTime: 0.12,
  jumpBuffer: 0.14,
  /** How long an early [E] press waits for an obstacle to come into reach. */
  interactBuffer: 0.2,

  slideMinSpeed: 4.6,
  slideBoost: 1.6,
  slideBoostCap: 11.2,
  slideFriction: 4.2,
  slideEndSpeed: 3.4,
  slideMinTime: 0.35,
  /** Seconds before another slide grants a speed boost again. */
  slideBoostCooldown: 0.9,

  wallMinSpeed: 4.8,
  wallRunSpeed: 9.4,
  wallDuration: 1.65,
  wallGravity: 4.5,
  /** Sideways distance from a runnable panel at which a run still catches. */
  wallReach: 0.9,
  wallJumpUp: 7.4,
  wallJumpOut: 5.6,

  springVelocity: 10.8,
  springBoost: 0.8,

  zipHang: 2.05,
  zipCatchRadius: 1.3,
  zipMinSpeed: 8,
  zipMaxSpeed: 17,
  zipAccel: 9,

  /** Highest ledge above the feet that can be grabbed. */
  ledgeReach: 2.05,
  mantleTime: 0.38,
  vaultMaxHeight: 1.35,
  vaultReach: 1.5,
  vaultMaxDepth: 3.4,
} as const;
