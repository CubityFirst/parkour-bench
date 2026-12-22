/** All movement constants in one place. Units: metres, seconds. */
export const TUNING = {
  radius: 0.35,
  standHeight: 1.8,
  crouchHeight: 0.9,

  walkSpeed: 6.5,
  sprintSpeed: 10.5,
  crouchSpeed: 3.2,
  groundAccel: 48,
  groundDecel: 42,
  /** How quickly speed above the current cap bleeds off on the ground (keeps momentum from slides). */
  overspeedDecel: 9,
  airAccel: 16,
  airSteerSpeed: 6.5,

  gravity: 26,
  jumpVelocity: 8.6,
  /** Extra gravity multiplier while rising after the jump key was released (variable jump height). */
  lowJumpGravity: 2.1,
  coyoteTime: 0.12,
  jumpBuffer: 0.13,
  stepHeight: 0.36,

  slideMinStartSpeed: 5,
  slideBoost: 1.5,
  slideMaxSpeed: 13.5,
  slideFriction: 3.0,
  slideEndSpeed: 3.0,
  slideCooldown: 0.8,

  wallRunMinSpeed: 5,
  wallRunSpeed: 9.5,
  wallRunMaxTime: 1.7,
  wallRunGravity: 7,
  wallRunLateGravity: 14,
  wallRunReach: 0.3,
  wallJumpPush: 5,
  wallJumpUp: 8,

  vaultMaxRise: 1.6,
  mantleMaxRise: 2.05,
} as const;
