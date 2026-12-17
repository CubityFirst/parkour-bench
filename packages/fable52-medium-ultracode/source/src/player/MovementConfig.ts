/**
 * All movement tuning lives here so the level can be designed against known numbers.
 *
 * Derived reach (flat ground, used by the level design):
 *  - jump apex            = jumpVelocity^2 / (2*gravity)        ~ 1.29 m
 *  - full-jump air time   = 2*jumpVelocity / gravity             ~ 0.63 s
 *  - sprint jump distance = sprintSpeed * air time               ~ 6.0 m  (design gaps <= 4.5 m)
 *  - walk jump distance   = walkSpeed * air time                 ~ 3.8 m
 *  - wall run distance    = ~wallRunSpeed * wallRunMaxTime       ~ 15 m   (design wall gaps 9-11 m)
 */
export const MovementConfig = {
  // Collider (axis-aligned box)
  radius: 0.35, // half-width on X and Z
  standHeight: 1.8,
  slideHeight: 0.9,
  standEye: 1.62,
  slideEye: 0.62,
  stepHeight: 0.32, // auto step-up onto small lips while grounded

  // Ground movement
  walkSpeed: 6.0,
  sprintSpeed: 9.5,
  groundAccel: 60, // m/s^2 toward the wished velocity
  groundFriction: 9, // 1/s exponential decel with no input
  landingFrictionTime: 0.12, // s of reduced friction after landing so momentum carries

  // Air
  gravity: 26,
  jumpVelocity: 8.2,
  jumpCutMultiplier: 0.45, // vertical speed multiplier when jump is released early
  airAccel: 14,
  airMaxWishSpeed: 2.2, // limits air steering without capping carried momentum
  coyoteTime: 0.12,
  jumpBufferTime: 0.14,
  terminalVelocity: 50,

  // Slide
  slideMinSpeed: 4.5, // need this horizontal speed to start
  slideBoost: 1.5, // added on entry (capped by slideMaxSpeed)
  slideMaxSpeed: 12.5,
  slideFriction: 3.2, // m/s^2 linear decel
  slideEndSpeed: 2.5, // slide ends below this (if there is headroom)
  slideMaxTime: 1.6,
  slideCooldown: 0.25,

  // Wall run
  wallRunMinSpeed: 5.0,
  wallRunSpeed: 10.0, // speed along the wall is eased toward this
  wallRunMaxTime: 1.6,
  wallRunGravityScale: 0.1,
  wallRunMinHeight: 0.9, // feet must be this far above ground to start
  wallRunDetect: 0.3, // how far from the collider side a wall is detected
  wallJumpUp: 7.6,
  wallJumpAway: 5.0,
  wallRunSameWallCooldown: 0.9, // cannot re-attach to the same wall straight away

  // Vault (E)
  vaultMinHeight: 0.45,
  vaultMaxHeight: 1.35,
  vaultMaxDepth: 2.2, // obstacle thickness that can be cleared
  vaultReach: 1.1, // how far in front the obstacle may be
  vaultTime: 0.38,
  vaultExitSpeedMin: 6.5,
  interactBufferTime: 0.25, // an E press is remembered this long, so pressing a little early still vaults

  // Ledge mantle (automatic while airborne and pushing toward a ledge)
  mantleMinHeight: 0.6, // ledge top above feet
  mantleMaxHeight: 2.25,
  mantleReach: 0.55,
  mantleTime: 0.42,
} as const;

export type MovementConfigType = typeof MovementConfig;
