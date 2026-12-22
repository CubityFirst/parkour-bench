/**
 * Movement tuning. Every number that shapes how the player moves lives here so the
 * level can be designed (and tested) against the same values the simulation uses.
 *
 * Units: metres, seconds, m/s, m/s^2.
 */
export const PLAYER = {
  // --- body ---
  radius: 0.3, // half-width of the (square) collision box
  standHeight: 1.8,
  slideHeight: 0.9,
  standEyeHeight: 1.62,
  slideEyeHeight: 0.68,
  stepHeight: 0.35, // ledges up to this height are walked up automatically

  // --- running ---
  runSpeed: 6.0, // default speed
  sprintSpeed: 9.0, // with Shift held
  flowBonusSpeed: 1.5, // extra top speed at full flow
  backpedalScale: 0.7,
  groundAccel: 34, // while below run speed
  sprintAccel: 11, // above run speed: sprint builds up rather than snapping on
  groundDecel: 30, // no input
  turnAccel: 55, // redirecting existing speed toward the wish direction
  overspeedDecel: 6, // speed above the current target (slide exit, drop, wall jump) bleeds off at this rate
  crouchSpeed: 2.8, // forced-crouch crawl speed under a low ceiling
  bumpSpeedLoss: 3, // a collision that removes at least this much speed counts as a bump
  strideBase: 0.55, // metres per footstep at a standstill...
  stridePerSpeed: 0.14, // ...plus this much per m/s (strides lengthen with speed)
  eyeHeightRate: 12, // 1/s response of the eye-height smoothing (slide, stand-up, steps)
  flowGainTime: 3.0, // seconds of sustained sprinting to fill the flow meter
  flowMinSpeed: 7.5, // flow builds above this speed and drains below it
  flowDrainTime: 1.2,
  flowHoldTime: 0.3, // a vault or a climb holds the meter, and so does this long after it: time to get back up to speed

  // --- air ---
  gravity: 26,
  terminalSpeed: 55,
  airAccel: 12, // limited steering in the air
  airMaxWishSpeed: 6.0, // air input can never push the player faster than max(takeoff speed, this)

  // --- jump ---
  jumpSpeed: 8.4, // apex ~1.36 m, ~0.65 s of air time on flat ground
  jumpCutSpeed: 3.2, // releasing jump early clamps upward speed to this (variable jump height)
  coyoteTime: 0.12,
  jumpBufferTime: 0.13,

  // --- landing ---
  hardLandingSpeed: 15, // downward impact speed that counts as a heavy landing
  hardLandingSlow: 0.6, // horizontal speed multiplier after a heavy landing
  landingGraceTime: 0.12, // friction is relaxed briefly after landing so momentum carries through
  landingGraceFriction: 0.15, // friction multiplier during that grace period

  // --- slide ---
  slideMinSpeed: 4.0, // must be moving at least this fast to start a slide
  slideBoost: 1.2, // speed added when a slide starts (once per slideBoostCooldown)
  slideBoostCooldown: 1.0,
  slideMaxSpeed: 12.5,
  slideFriction: 4.2, // deceleration while sliding
  slideStopSpeed: 2.6, // the slide ends below this speed
  slideSteer: 2.2, // rad/s the slide direction can be bent toward the look direction
  slideBufferTime: 0.2, // slide pressed just before landing still triggers
  slideMinTime: 0.25, // releasing the key earlier than this does not cut the slide short

  // --- wall run ---
  wallRunMinSpeed: 4.5, // minimum speed along the wall to start / keep running
  wallRunSpeed: 8.6, // the run accelerates toward this speed along the wall
  wallRunMaxTime: 1.7,
  wallRunGravityScale: 0.07,
  wallRunEntryLift: 1.2, // minimum upward speed granted on entry (gives the run its shallow arc)
  wallRunEntryMaxUp: 1.5, // upward speed carried into a run is capped here: a run stays near the height it was caught at
  wallRunMaxEntryFall: 16, // falling faster than this, the wall can no longer be caught
  wallRunAccel: 10, // how quickly the run reaches its speed along the wall
  wallRunRampStart: 0.7, // fraction of the run after which gravity ramps back to full
  wallRunGap: 0.06, // the body is held this far off the wall face
  wallRunHoldRate: 14, // 1/s strength of the attraction that keeps that gap
  wallRunHoldMaxSpeed: 3, // m/s cap on the attraction
  wallRunMaxApproachAngle: 55, // degrees between velocity and wall plane above which a run is refused
  wallRunMaxLookAngle: 100, // degrees the view may turn away from the run direction
  wallRunReleaseTime: 0.15, // forward may be released this long before the run ends
  wallJumpGraceTime: 0.15, // a wall jump is still accepted this long after running off the wall
  wallJumpMinTime: 0.5, // a leap asked for sooner than this into a run waits until then: a double tap at the take-off must not throw the run away
  wallRunProbe: 1.1, // how far to each side walls are detected: a jump from anywhere on a lane beside the wall catches it
  wallRunMinHeight: 1.5, // the wall must cover at least this much of the body above the feet
  wallRunMinAirTime: 0.06,
  wallRunChainScale: 0.7, // each consecutive run without touching the ground lasts this much shorter
  wallRunMaxChain: 3,
  wallJumpPush: 5.6, // speed away from the wall
  wallJumpUp: 7.9,

  // --- vault ---
  vaultMinHeight: 0.35,
  vaultMaxHeight: 1.3, // obstacle top above the feet
  vaultMaxDepth: 2.0, // thicker obstacles are climbed onto instead of crossed
  vaultReach: 1.15, // base detection distance in front of the player
  vaultReachPerSpeed: 0.07, // extra reach per m/s
  vaultDuration: 0.34,
  vaultMinExitSpeed: 5.5,
  interactBufferTime: 0.18,

  // --- mantle (ledge recovery) ---
  mantleMinHeight: 0.35,
  mantleReach: 2.15, // ledge top above the feet that can still be grabbed
  mantleForwardReach: 0.55, // how far in front of the body a wall can be
  mantleDurationBase: 0.28,
  mantleDurationPerMeter: 0.16,
  mantleExitSpeed: 3.6,
  mantleSpeedKeep: 0.6, // share of the approach speed that survives a mantle
  mantleCooldown: 0.25,
  mantleInset: 0.08, // how far past the ledge edge the body is placed
  mantleMaxFallSpeed: 20, // falling faster than this, a ledge can no longer be caught

  // --- simulation ---
  fixedDt: 1 / 120,
  maxSubstepDistance: 0.2, // larger per-tick moves are split up so nothing tunnels
  groundProbe: 0.03, // thickness of the probe below the feet that decides "standing on something"
} as const;

export type PlayerConfig = { -readonly [K in keyof typeof PLAYER]: number };

export function createPlayerConfig(overrides: Partial<PlayerConfig> = {}): PlayerConfig {
  return { ...PLAYER, ...overrides };
}
