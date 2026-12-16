/** Tunable movement constants. All speeds in m/s, distances in metres. */
export const PHYS = {
  gravity: -24,
  maxFall: -42,

  walkSpeed: 6.2,
  sprintSpeed: 11.5,
  groundAccel: 62,
  airAccel: 17,
  /** Exponential decay coefficient when no move input is held. */
  groundFriction: 7.5,
  /** Gentle decay of speed above the current cap while input is held. */
  overspeedDecay: 1.6,

  jumpVel: 8.6,
  /** Velocity multiplier when jump is released early (variable height). */
  jumpCut: 0.5,
  coyoteTime: 0.12,
  jumpBufferTime: 0.12,

  radius: 0.35,
  standHeight: 1.8,
  slideHeight: 0.9,
  eyeStand: 1.62,
  eyeSlide: 0.55,

  slideFriction: 3.1,
  slideBoost: 1.1,
  slideBoostCap: 13.2,
  slideMinSpeed: 3.2,
  slideMaxTime: 1.5,

  wallRunGravity: -2.5,
  wallRunVyClamp: -0.45,
  wallRunEntryLift: 0.6,
  wallRunMinSpeed: 6.5,
  wallRunTargetSpeed: 10,
  wallRunDuration: 1.5,
  wallRunCooldown: 0.65,
  wallRunJumpNormal: 5.6,
  wallRunProbe: 0.8,

  vaultMinHeight: 0.45,
  vaultMaxHeight: 1.3,
  vaultReach: 1.35,
  vaultMaxDepth: 1.5,
  vaultTime: 0.32,

  mantleMinReach: 0.75,
  mantleMaxReach: 1.95,
  mantleReach: 0.95,
  mantleTime: 0.38,

  /** Below this altitude the run is considered a fall. */
  killY: 8,

  /** Fixed physics timestep. */
  fixedDt: 1 / 120,
} as const;

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';
