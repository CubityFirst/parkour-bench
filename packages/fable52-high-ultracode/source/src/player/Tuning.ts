/**
 * Every number that defines how the runner moves lives here, so the movement
 * code, the level design and the tests all agree on the same values.
 *
 * What these values produce is MEASURED by simulation, not derived by hand:
 * run `npx tsx tests/capabilities.ts` to print the table (top speeds, jump
 * distances for several height differences, mantle reach, slide distance,
 * wall-run gap, vault limits). The level is designed against that table, so
 * re-run it after changing anything in this file.
 *
 * Rough orientation only (the table is the truth):
 *   - sprint jump on flat ground: a bit over 5 m of horizontal travel
 *   - jump apex: roughly 1.3 m
 *   - mantle reach: ledges up to ~2.2 m above the feet
 *   - slide: roughly 8-9 m of travel from a full sprint
 *   - wall run: roughly 15 m along a wall in 1.8 s, ending about 0.7 m lower
 *     than it began (a slight lift first, then a gentle sink)
 */
export const TUNING = {
  // --- Body -----------------------------------------------------------------
  /** Half width of the (square) collision box. */
  radius: 0.3,
  standHeight: 1.8,
  /** Collision height while sliding / crouching / tucked over a vault. */
  slideHeight: 0.9,
  standEyeHeight: 1.62,
  slideEyeHeight: 0.7,
  /**
   * Over a vault the body tucks so that the head travels on a low arc instead of
   * following the feet over the obstacle; the eye never gets closer to the feet than this.
   */
  vaultEyeHeight: 0.6,
  /**
   * Stiffness of the critically damped spring that moves the eye between stand
   * and slide height (rad/s): it eases in and out and settles in about 0.25 s.
   */
  eyeHeightLerp: 20,
  /** Small ledges up to this height are stepped onto automatically while grounded. */
  stepHeight: 0.32,
  /** How fast the eye catches up after a step-up / step-down moved the feet instantly (1/s). */
  stepSmoothLerp: 13,

  // --- Ground movement ------------------------------------------------------
  walkSpeed: 5.2,
  sprintSpeed: 8.6,
  crouchSpeed: 2.6,
  /** Acceleration towards the wish velocity on the ground, up to walking speed (m/s^2). */
  groundAccel: 46,
  /** Acceleration from walking speed up to sprint speed (m/s^2): the sprint builds up instead of snapping. */
  sprintAccel: 20,
  /** Deceleration when there is no input (m/s^2). */
  groundFriction: 38,
  /**
   * When moving faster than the current max speed (after a slide, wall jump...)
   * the excess bleeds off at this gentle rate instead of being clamped, so
   * momentum carries through chained moves.
   */
  overspeedDecay: 3.5,
  /** Brief window after landing where friction is reduced so landings keep their flow. */
  landingGraceTime: 0.12,
  /** Friction / overspeed-decay multiplier during the landing grace window. */
  landingGraceFriction: 0.2,
  /** Landings harder than this (m/s of downward speed) start to scrub horizontal speed. */
  hardLandingSpeed: 15,
  /** Impact speed at which the scrub reaches its maximum. */
  hardLandingMaxSpeed: 26,
  /** Largest fraction of horizontal speed a very hard landing removes. */
  hardLandingScrub: 0.4,

  // --- Air ------------------------------------------------------------------
  gravity: 26,
  /** Extra gravity multiplier while falling (snappier, less floaty arcs). */
  fallGravityScale: 1.2,
  terminalSpeed: 55,
  /**
   * Air steering acceleration (m/s^2). Limited: it cannot build speed past
   * airMaxSpeed, and one sprint jump (0.62 s) can bend the path by about 35
   * degrees or shift the landing about 1.6 m sideways - enough to correct a
   * jump, not enough to turn around in the air.
   */
  airAccel: 9,
  /**
   * Part of airAccel that works AGAINST the current velocity: holding back in
   * the air shortens a jump, it does not stop the runner dead.
   */
  airBrakeScale: 0.5,
  /** Air control never accelerates the player beyond max(takeoff speed, this). */
  airMaxSpeed: 5.2,

  // --- Jump -----------------------------------------------------------------
  jumpSpeed: 8.3,
  /** Releasing jump while rising multiplies the upward speed by this (variable jump height). */
  jumpCutFactor: 0.45,
  coyoteTime: 0.12,
  jumpBufferTime: 0.13,

  // --- Slide ----------------------------------------------------------------
  /** Minimum ground speed needed to start a slide. */
  slideMinStartSpeed: 4.4,
  /** Speed added when a slide starts (capped by slideMaxSpeed). */
  slideBoost: 1.6,
  /** A slide boost never pushes the speed beyond this. */
  slideMaxSpeed: 11.5,
  /** After a boosted slide, slides started within this time get no boost (no boost chaining). */
  slideBoostCooldown: 1.2,
  /** Slide deceleration (m/s^2). */
  slideFriction: 5.5,
  /** The slide ends when the speed drops below this. */
  slideEndSpeed: 3.2,
  slideMaxTime: 1.5,
  /** A slide cannot be cancelled by releasing the key before this time. */
  slideMinTime: 0.3,
  /** How strongly the slide direction can be steered (rad/s). */
  slideSteer: 1.1,
  slideCooldown: 0.25,

  // --- Wall run -------------------------------------------------------------
  /** Minimum horizontal speed to start / keep a wall run. */
  wallRunMinSpeed: 4.8,
  /** Speed along the wall is raised to at least this while wall running. */
  wallRunSpeed: 8.4,
  /** How quickly the speed along the wall rises to wallRunSpeed (m/s^2). */
  wallRunAccel: 12,
  /**
   * Max distance between the player box and the wall to attach when travelling
   * (nearly) parallel to it. Generous on purpose: a runner anywhere on a 1.2 m
   * take-off plank beside the wall (body centre up to 1.5 m out) attaches by
   * just jumping straight ahead.
   */
  wallRunReach: 1.35,
  /** The same for a runner coming at the wall at an angle: they have to get close first. */
  wallRunAngledReach: 0.45,
  /** How fast an attached runner is drawn in against the wall (m/s). */
  wallRunHugSpeed: 6,
  /** Feet must be at least this high above the ground to attach. */
  wallRunMinGroundClearance: 0.55,
  /** Max duration of a single wall run. */
  wallRunMaxTime: 1.8,
  /** Gravity multiplier during a wall run. */
  wallRunGravityScale: 0.12,
  /** Vertical speed at the start of a wall run (a slight lift before the gentle sink). */
  wallRunEntryLift: 2.4,
  /** Away-from-wall speed of a wall jump. */
  wallJumpPush: 4.6,
  /** Upward speed of a wall jump. */
  wallJumpUp: 7.6,
  /** Away-from-wall speed when a wall run ends without a jump. */
  wallRunDetachPush: 1.2,
  /**
   * After leaving a wall no new wall run can start for this long (and that wall's
   * top cannot be grabbed). The SAME wall can never be run again until grounded.
   */
  wallRunReattachDelay: 0.3,
  /** Wall runs allowed between two landings (prevents infinite chains). */
  wallRunMaxChain: 3,

  // --- Vault ----------------------------------------------------------------
  /** Obstacle top must be within this height range above the feet to vault. */
  vaultMinHeight: 0.35,
  vaultMaxHeight: 1.3,
  /** Max distance from the player box to the obstacle face. */
  vaultReach: 1.15,
  /** Max obstacle depth that can be vaulted over. */
  vaultMaxDepth: 1.8,
  /** Longest a vault may take; fast approaches finish sooner (the move runs at the entry speed). */
  vaultTime: 0.6,
  /** Speed on exiting a vault is at least this. */
  vaultExitSpeed: 6.0,
  /** Vertical speed of the hop onto the obstacle when the approach is too short to rise at running pace (m/s). */
  vaultRiseSpeed: 8,
  /** The feet pass this far above the obstacle top. */
  vaultClearance: 0.06,
  /**
   * Pressing E this long before a vault becomes possible still triggers it. Longer
   * than the lead of the vault prompt (see PlayerController), so E pressed the
   * moment the prompt shows always becomes the vault.
   */
  interactBufferTime: 0.4,

  // --- Mantle / ledge recovery ---------------------------------------------
  /** Ledge top must be at most this high above the feet to be grabbed. */
  mantleMaxHeight: 2.25,
  /** Ledges lower than this above the feet are handled by step-up / landing instead. */
  mantleMinHeight: 0.3,
  /** Max distance from the player box to the wall below the ledge when starting a mantle with E from the ground. */
  mantleReach: 0.5,
  /** In the air the mantle starts automatically once the wall is this close (practically: on contact). */
  mantleContactReach: 0.12,
  /** Duration of a mantle: lerps between these by ledge height. */
  mantleMinTime: 0.26,
  mantleMaxTime: 0.52,
  /** Speed given when a mantle finishes (forward); low ledges keep more of the approach speed. */
  mantleExitSpeed: 3.6,

  // --- Footsteps ------------------------------------------------------------
  /** Stride length = strideBase + stridePerSpeed * speed, so the cadence rises gently with speed. */
  strideBase: 0.9,
  stridePerSpeed: 0.13,
} as const;

export type Tuning = { -readonly [K in keyof typeof TUNING]: number };
