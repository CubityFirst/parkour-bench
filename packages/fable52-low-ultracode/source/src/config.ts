/**
 * Central movement tuning. The level is designed against these numbers, so the
 * "reach" values at the bottom must stay true if anything here is retuned.
 * Units: metres, seconds.
 */
export const TUNING = {
  fixedDt: 1 / 120,

  // Body
  radius: 0.35, // half-width of the player's square (AABB) footprint
  standHeight: 1.8,
  slideHeight: 0.9,
  eyeOffset: 0.15, // eye sits this far below the top of the collider
  stepHeight: 0.35, // ledges up to this height are walked up automatically

  // Ground movement
  walkSpeed: 6.0,
  sprintSpeed: 9.6,
  groundAccel: 60,
  groundFriction: 10,
  landingFriction: 4, // softer friction for a moment after landing (keeps momentum)
  landingFrictionTime: 0.18,

  // Air
  gravity: 24,
  airAccel: 14,
  airMaxSteerSpeed: 6.0, // air input cannot accelerate beyond this, but never slows a faster jump
  jumpVelocity: 8.0,
  jumpCutMultiplier: 0.45, // releasing jump early multiplies upward velocity by this
  coyoteTime: 0.12,
  jumpBuffer: 0.13,
  terminalVelocity: 45,

  // Slide
  slideMinSpeed: 4.5, // need this much horizontal speed to start a slide
  slideBoost: 1.5, // added on slide start (capped at slideMaxSpeed)
  slideMaxSpeed: 12.5,
  slideFriction: 3.2, // m/s^2 deceleration
  slideEndSpeed: 2.5,
  slideMaxTime: 1.6,
  slideSteer: 1.2,

  // Wall run
  wallRunMinSpeed: 5.0,
  wallRunMaxTime: 1.7,
  wallRunGravity: 3.0, // replaces normal gravity while running on a wall
  wallRunSpeed: 9.6, // speed along the wall is pulled towards this
  wallRunEntryUpBoost: 2.5, // vertical speed is set to at least this on entry
  wallRunDetect: 0.35, // extra reach beyond the body for finding a wall
  wallRunMinHeight: 0.8, // feet must be this far above the ground
  wallJumpOut: 5.5,
  wallJumpUp: 7.4,
  wallRunCooldown: 0.35, // same wall cannot be re-grabbed before touching ground

  // Vault (E, or automatic when sprinting into a low obstacle)
  vaultMinHeight: 0.4,
  vaultMaxHeight: 1.35,
  vaultReach: 1.1,
  vaultMaxDepth: 2.2, // obstacle thicker than this is mantled onto instead of crossed
  vaultTime: 0.38,

  // Ledge recovery / mantle
  mantleMaxHeight: 2.25, // ledge top may be this far above the feet
  mantleMinHeight: 0.45,
  mantleReach: 0.6,
  mantleTime: 0.5,

  // Camera
  baseFov: 78,
  maxFovBoost: 16,
} as const;

/**
 * Derived reach numbers used by the level designer (flat, same-height landing):
 *   jump apex            = v^2 / 2g            = 1.33 m
 *   jump air time        = 2v / g              = 0.67 s
 *   walking jump         = 6.0 * 0.67          = 4.0 m
 *   sprint jump          = 9.6 * 0.67          = 6.4 m   (design gaps <= 5 m)
 *   sprint jump, 2m drop = 9.6 * 0.86          = 8.2 m   (design gaps <= 6.5 m)
 *   wall run             = 9.6 * 1.7           = 16 m    (design gaps 10-13 m)
 *   slide clearance      = slideHeight 0.9     (design openings 1.1-1.2 m high)
 *   standing blocked     = standHeight 1.8     (slide tunnels are < 1.7 m high)
 */
export const REACH = {
  jumpApex: 1.33,
  sprintJumpFlat: 6.4,
  walkJumpFlat: 4.0,
  wallRunLength: 16,
} as const;
