interface PhysTuning {
  radius: number
  standHeight: number
  slideHeight: number
  eyeStand: number
  eyeSlide: number
  stepHeight: number
  gravity: number
  maxFall: number
  walkSpeed: number
  sprintSpeed: number
  backScale: number
  strafeScale: number
  groundAccel: number
  groundFriction: number
  stopSpeed: number
  airAccel: number
  airMaxWishSpeed: number
  airDrag: number
  jumpSpeed: number
  jumpCut: number
  coyoteTime: number
  jumpBuffer: number
  landFrictionTime: number
  slideMinSpeed: number
  slideBoost: number
  slideFriction: number
  slideEndSpeed: number
  slideMaxTime: number
  slideCooldown: number
  slideSteer: number
  wallMinSpeed: number
  wallDetectDist: number
  wallMaxTime: number
  wallGravityScale: number
  wallUpKick: number
  wallDrag: number
  wallStick: number
  wallJumpUp: number
  wallJumpOut: number
  wallJumpKeep: number
  wallMaxPerAir: number
  wallRelatchDelay: number
  vaultMinHeight: number
  vaultMaxHeight: number
  vaultDuration: number
  vaultExitSpeed: number
  vaultCooldown: number
  mantleMaxHeight: number
  mantleMinHeight: number
  mantleDuration: number
  mantleExitSpeed: number
  mantleCooldown: number
  killY: number
}

/**
 * Central movement tuning.
 *
 * Every number the player can *feel* lives here so the whole character can be
 * re-balanced in one place. Units are metres and seconds; the level geometry in
 * `world/Level.ts` is dimensioned directly against the derived values below
 * (see `JUMP_REACH`), which is what keeps every gap provably crossable.
 */
export const PHYS: Readonly<PhysTuning> = {
  // ---- body -------------------------------------------------------------
  radius: 0.38, // horizontal half-extent of the player AABB
  standHeight: 1.86,
  slideHeight: 0.95,
  eyeStand: 1.68,
  eyeSlide: 0.66,
  stepHeight: 0.56, // curbs/parapets this tall are walked over, not blocked

  // ---- gravity ----------------------------------------------------------
  gravity: 26.5, // snappy, not floaty
  maxFall: 58,

  // ---- ground movement --------------------------------------------------
  walkSpeed: 6.5,
  sprintSpeed: 11.7,
  backScale: 0.72, // running backwards is slower
  strafeScale: 0.92,
  groundAccel: 92,
  groundFriction: 11.5,
  stopSpeed: 2.6,

  // ---- air movement -----------------------------------------------------
  airAccel: 36, // snappy direction changes...
  airMaxWishSpeed: 2.6, // ...but only this much *new* speed per direction (air-strafe style)
  airDrag: 0.12,

  // ---- jumping ----------------------------------------------------------
  jumpSpeed: 9.4,
  jumpCut: 0.45, // vy multiplier when the jump key is released early
  coyoteTime: 0.13,
  jumpBuffer: 0.16,
  landFrictionTime: 0.1, // brief grace after landing before friction bites

  // ---- sliding ----------------------------------------------------------
  slideMinSpeed: 5.0, // need this much speed to start a slide
  slideBoost: 14.2, // slides launch you to at least this speed
  slideFriction: 13.0, // m/s^2, linear — a slide should carry ~7 m
  slideEndSpeed: 4.6,
  slideMaxTime: 1.9,
  slideCooldown: 0.32,
  slideSteer: 3.4, // how hard you can curve a slide

  // ---- wall running -----------------------------------------------------
  wallMinSpeed: 6.2,
  wallDetectDist: 0.85, // from the player's side surface — forgiving on purpose
  wallMaxTime: 1.55,
  wallGravityScale: 0.16,
  wallUpKick: 2.1, // little lift when you latch on
  wallDrag: 1.4, // m/s^2 bleed while on a wall
  wallStick: 3.0,
  wallJumpUp: 8.5,
  wallJumpOut: 6.6,
  wallJumpKeep: 0.86, // fraction of along-wall speed kept on the kick-off
  wallMaxPerAir: 3, // anti-exploit: limited latches per airtime
  wallRelatchDelay: 0.45,

  // ---- vaulting ---------------------------------------------------------
  vaultMinHeight: 0.32,
  vaultMaxHeight: 1.42,
  vaultDuration: 0.3,
  vaultExitSpeed: 8.2,
  vaultCooldown: 0.25,

  // ---- mantling / ledge recovery ---------------------------------------
  mantleMaxHeight: 2.05,
  mantleMinHeight: -0.25, // ledges slightly *below* the feet still catch
  mantleDuration: 0.36,
  mantleExitSpeed: 4.4,
  mantleCooldown: 0.3,

  // ---- world ------------------------------------------------------------
  killY: -42, // below this you have fallen off the roofs
}

/** Seconds of airtime for a full-height jump from flat ground. */
export const JUMP_AIRTIME = (2 * PHYS.jumpSpeed) / PHYS.gravity

/**
 * Horizontal distance a full-speed sprint jump covers on level ground.
 * Level gaps are sized as a fraction of this so every jump is provably fair.
 * (~8.2 m at the tuning above.)
 */
export const JUMP_REACH = PHYS.sprintSpeed * JUMP_AIRTIME
