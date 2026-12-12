/** Tuning constants for player movement. Shared by ParkourSystem and FirstPersonCamera. */
export const MOVEMENT = {
  baseSpeed: 7,
  sprintSpeed: 12,
  groundAccel: 60,
  groundFriction: 50,
  airAccel: 20,
  airSpeedCap: 12.5,

  gravity: 28,
  jumpSpeed: 9.5,
  jumpCutoffMultiplier: 0.45,
  coyoteTime: 0.12,
  jumpBufferTime: 0.15,

  slideTriggerMinSpeed: 3.2,
  slideFriction: 9,
  slideMaxDuration: 1.4,
  slideMinDuration: 0.2,
  slideSteerAccel: 8,

  wallRunMinSpeed: 4.5,
  wallRunGravityScale: 0.12,
  wallRunMaxDuration: 2.2,
  wallRunDetectDistance: 0.7,
  wallRunTangentAccel: 6,
  wallRunJumpUpSpeed: 8,
  wallRunJumpSideSpeed: 6.5,
  wallRunReattachCooldown: 0.5,
  wallRunMinAirTime: 0.08,

  vaultMinHeightAboveFeet: 0.2,
  vaultMaxHeightAboveFeet: 1.15,
  vaultForwardProbeDist: 0.85,
  vaultDuration: 0.4,
  vaultHopHeight: 0.35,

  mantleMinHeightAboveFeet: 0.35,
  mantleMaxHeightAboveFeet: 1.6,
  mantleDuration: 0.45,
  mantleForwardProbeDist: 0.6,

  fallRespawnY: -25,
} as const;
