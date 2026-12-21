/**
 * Every number that defines how the runner feels lives here.
 * Units are metres, seconds and metres per second.
 */
export const TUNING = {
  // Body
  radius: 0.35,
  standHeight: 1.8,
  slideHeight: 0.9,
  standEye: 1.64,
  slideEye: 0.62,
  stepHeight: 0.42,

  // Running
  walkSpeed: 5.4,
  sprintSpeed: 9.2,
  crouchSpeed: 3.2,
  /** Extra sprint speed at full flow (see PlayerState.flow). */
  flowSpeedBonus: 1.5,
  /** Acceleration from a standstill; fades towards `accelTop` at full speed. */
  accelStart: 48,
  accelTop: 8,
  /** How quickly the velocity direction follows the input direction, 1/s. */
  turnRate: 13,
  brake: 46,
  /** Decay of speed above the current maximum. Low, so momentum carries. */
  overspeedDrag: 3,

  // Air
  gravityUp: 21,
  gravityDown: 25,
  /** Gravity multiplier while rising with jump released: gives variable height. */
  jumpCutGravity: 2.6,
  jumpSpeed: 8,
  /** Fraction of upward ramp velocity added to a jump. */
  rampJumpCarry: 0.6,
  airAccel: 13,
  airMinControlSpeed: 4.5,
  terminalSpeed: 42,
  coyoteTime: 0.12,
  jumpBuffer: 0.15,

  // Landing
  heavyLanding: 14.5,
  hardLanding: 20.5,

  // Sliding
  slideMinEntrySpeed: 4.6,
  slideBoost: 1.3,
  slideMaxBoostedSpeed: 11.8,
  slideFriction: 2.7,
  slideEndSpeed: 3.4,
  slideMinTime: 0.35,
  /** Speed is never allowed below this under a low ceiling, so nobody gets stuck. */
  slideTunnelSpeed: 4.6,
  slideBuffer: 0.22,

  // Wall running
  wallReach: 1.15,
  wallMinSpeed: 4.4,
  wallMaxTime: 1.9,
  wallRunSpeed: 9.4,
  wallEntryLift: 2.5,
  wallGravityStart: 2.6,
  wallGravityEnd: 10,
  wallJumpUp: 7.2,
  wallJumpOut: 5.4,
  wallCoyote: 0.14,

  // Vaulting and climbing
  vaultMinHeight: 0.45,
  vaultMaxHeight: 1.4,
  vaultMaxDepth: 2.4,
  vaultReach: 1.0,
  vaultBuffer: 0.28,
  vaultMinSpeed: 7,
  mantleReach: 0.5,
  mantleMaxHeight: 2.2,

  // Riding a cable
  cableGrabRadius: 1.25,
  cableHang: 2.12,
  cableMinSpeed: 8,
  cableMaxSpeed: 19,
  cableAccel: 9,

  /** Falling this far below the last supported height counts as a fall. */
  fallLimit: 13,
} as const;

export const FIXED_DT = 1 / 120;
