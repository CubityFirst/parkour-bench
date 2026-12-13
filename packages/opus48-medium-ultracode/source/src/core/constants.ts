/**
 * Central tuning values for movement + parkour. Units are metres and seconds.
 * These values are chosen so the authored level's gaps are all crossable with
 * margin (see world/Level.ts).
 */
export const TUNING = {
  // Gravity / jump
  gravity: 28, // m/s^2 downward
  jumpVelocity: 10.2, // initial upward velocity on jump
  lowJumpMultiplier: 2.2, // extra gravity when jump released early (variable height)
  maxFallSpeed: 60,

  // Horizontal speed
  walkSpeed: 6.5,
  sprintSpeed: 11.5,
  crouchSpeed: 3.6,
  slideSpeed: 14.5, // speed a slide is boosted to
  slideMinSpeed: 4.0, // below this a slide ends
  slideFriction: 7.0, // deceleration during slide (m/s^2)

  // Acceleration
  groundAccel: 90,
  groundFriction: 11,
  airAccel: 26,
  airControl: 0.55,

  // Dimensions
  radius: 0.34,
  standHeight: 1.8,
  crouchHeight: 0.95,
  eyeOffset: 0.18, // eye is this far below the top of the capsule
  stepHeight: 0.45, // auto step-up for small lips

  // Forgiveness
  coyoteTime: 0.12,
  jumpBufferTime: 0.12,

  // Wall run
  wallRunMinSpeed: 6.5,
  wallRunDuration: 1.6,
  wallRunGravity: 2.0, // strongly reduced gravity while on a wall
  wallRunFallCap: 3.5, // max downward speed while wall-running
  wallRunSpeed: 12.5, // forward speed held while wall-running
  wallStickDistance: 0.8, // how close a wall must be to grab
  wallJumpUp: 8.5,
  wallJumpOut: 8.0,
  wallCooldown: 0.35,

  // Vault
  vaultRange: 2.0,
  vaultMaxHeight: 1.25,
  vaultDuration: 0.3,

  // Mantle / ledge recovery
  mantleReach: 1.1,
  mantleMaxRise: 1.4,
  mantleDuration: 0.32,

  // Camera FX
  fovBase: 78,
  fovSprintBonus: 12,
  mouseSensitivity: 0.0022,
} as const;

/** Fixed physics timestep. */
export const FIXED_DT = 1 / 120;

export const RESPAWN_Y = -40; // falling below this triggers a respawn
