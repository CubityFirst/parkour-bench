/**
 * Every tunable movement value lives here so the "feel" can be adjusted in one
 * place. Units are metres and seconds. Gravity is deliberately much stronger
 * than real life (24 instead of 9.81) because it makes jumps feel athletic and
 * snappy rather than floaty, which is the whole point of the genre.
 */
export const CFG = {
  // ---- body -------------------------------------------------------------
  radius: 0.36,
  standHeight: 1.8,
  crouchHeight: 1.0,
  eyeStand: 1.62,
  eyeCrouch: 0.78,
  stepHeight: 0.45,

  // ---- gravity / falling ------------------------------------------------
  gravity: 24,
  maxFallSpeed: 55,

  // ---- ground movement --------------------------------------------------
  walkSpeed: 6.2,
  crouchSpeed: 3.4,
  sprintSpeed: 11.0,
  groundAccel: 70,
  /** Unitless per-second friction coefficient used when there is no input. */
  groundFriction: 7.0,
  stopSpeed: 2.5,
  /** Gentle decay applied when running faster than the current top speed, so a
   *  slide-boost or wall-jump keeps paying off for a while. */
  overspeedDecay: 3.2,
  /** Extra pull-back proportional to how far over the top speed we are, so
   *  turning at speed cannot be farmed into unlimited acceleration. */
  overspeedK: 3.5,

  // ---- air movement -----------------------------------------------------
  airAccel: 26,
  /** Air steering can never push the player past this unless they arrived with
   *  more speed, which is preserved via `airSpeedCap`. */
  airSteerCap: 11.0,

  // ---- jumping ----------------------------------------------------------
  jumpSpeed: 8.4,
  /** Releasing jump while still rising cuts the remaining upward velocity. */
  jumpCut: 0.45,
  coyoteTime: 0.12,
  jumpBuffer: 0.16,

  // ---- sliding ----------------------------------------------------------
  slideEnterSpeed: 5.0,
  slideBoost: 13.2,
  slideMaxTime: 1.4,
  slideFriction: 6.0,
  slideMinSpeed: 4.0,
  slideSteer: 4.5,
  slideCooldown: 0.22,

  // ---- wall running -----------------------------------------------------
  /** How far past the body radius we look for a wall. */
  wallProbe: 0.62,
  wallrunMinSpeed: 6.0,
  wallrunSpeed: 10.6,
  wallrunMaxTime: 1.9,
  wallrunGravity: 2.6,
  wallrunUpBoost: 2.4,
  wallrunDecel: 0.9,
  /** Inward *speed* (m/s) that pulls the body onto the wall and holds it. */
  wallrunStick: 6.0,
  wallrunMinExitSpeed: 4.5,
  wallJumpOut: 7.2,
  wallJumpUp: 8.0,
  wallCooldown: 0.18,
  /** Max wall attaches before the player must touch the ground again. */
  wallChainLimit: 4,

  // ---- vaulting ---------------------------------------------------------
  vaultMinHeight: 0.4,
  vaultMaxHeight: 1.5,
  vaultReach: 1.4,
  vaultTime: 0.3,
  vaultExitSpeed: 8.6,
  /** Auto-vault kicks in when sprinting straight into a low obstacle. */
  vaultAutoSpeed: 7.5,

  // ---- ledge recovery (mantle) -----------------------------------------
  mantleMinHeight: 0.3,
  mantleMaxHeight: 1.85,
  mantleReach: 1.0,
  mantleTime: 0.36,
  mantleExitSpeed: 5.5,

  // ---- camera -----------------------------------------------------------
  fovBase: 76,
  fovMax: 96,
  /** Below this world Y the player has fallen off the city and respawns. */
  killY: 22,
};

/** Fixed simulation step. 120 Hz keeps per-step motion well under 0.2 m. */
export const FIXED_STEP = 1 / 120;
export const MAX_STEPS_PER_FRAME = 10;
