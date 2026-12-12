/**
 * Central tuning values for ROOFTOP FLOW.
 * Units are metres and seconds. Keeping these in one place makes the
 * movement feel easy to tweak without hunting through the physics code.
 */
export const CFG = {
  // --- Simulation ---
  fixedDt: 1 / 120, // fixed physics step (frame-rate independent)
  maxSubSteps: 6,
  gravity: 26,

  // --- Player dimensions ---
  radius: 0.34,
  standHeight: 1.85,
  slideHeight: 0.95,
  eyeStand: 1.62,
  eyeSlide: 0.75,

  // --- Horizontal movement (Quake/Source style accelerate+friction) ---
  walkSpeed: 6.2,
  sprintSpeed: 10.6,
  crouchSpeed: 3.4,
  groundAccel: 13,
  airAccel: 4.6,
  airControl: 0.9,
  friction: 9,

  // --- Sliding ---
  slideBoost: 12.8, // speed the slide snaps up to when triggered at pace
  slideFriction: 2.3,
  slideMinSpeed: 4.0, // drop out of slide below this
  slideMinTrigger: 6.0, // must be at least this fast to start a slide

  // --- Jumping ---
  jumpVel: 9.7,
  jumpCutMul: 0.45, // velocity multiplier when jump released early
  coyoteTime: 0.1,
  jumpBuffer: 0.12,
  groundStick: 2.0, // small downward velocity to keep contact

  // --- Wall running ---
  wallDetectDist: 0.65,
  wallRunMinSpeed: 6.0,
  wallRunMaxTime: 1.5,
  wallRunGravity: 6.5, // reduced gravity while on a wall
  wallRunUpBoost: 2.4, // small lift when latching
  wallStick: 4.0,
  wallJumpUp: 8.4,
  wallJumpPush: 7.6,
  wallReattachDelay: 0.35,

  // --- Vaulting / mantling ---
  vaultTime: 0.3,
  vaultMaxHeight: 1.35,
  vaultReach: 1.5,
  mantleTime: 0.3,
  mantleMaxReach: 1.45, // how far below a ledge top the player can grab
  mantleMinDrop: 0.15,

  // --- World ---
  killY: 8, // falling below this respawns the player

  // --- Camera ---
  fovBase: 80,
  fovSprintAdd: 13,
  mouseSensitivity: 0.0022,
  bobFreq: 11,
  bobAmp: 0.055,
  strafeRoll: 0.035,
  wallRunRoll: 0.18,
};

export type Config = typeof CFG;
