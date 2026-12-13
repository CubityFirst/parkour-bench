/**
 * Central tuning values. Movement numbers here were chosen together with the level
 * layout (gap widths, wall lengths, clearances) - change them with care and re-run the
 * route bot (see README) afterwards.
 */
import type { Settings } from './types';

/** Physics runs at a fixed 120 Hz independent of the render frame rate. */
export const FIXED_DT = 1 / 120;
/** Longest frame we simulate in one go (prevents the spiral of death after tab switches). */
export const MAX_FRAME_TIME = 0.1;

/** One UV unit of tiled materials covers this many metres of world space. */
export const UV_METERS = 4;

export const DEFAULT_SETTINGS: Settings = {
  mouseSensitivity: 1.0,
  reduceMotion: false,
  volume: 0.7,
};

export const STORAGE_KEYS = {
  settings: 'rooftopflow.settings.v1',
  bestTime: 'rooftopflow.best.v1',
} as const;

/** Base look speed: radians per mouse pixel at sensitivity 1.0. */
export const MOUSE_RADIANS_PER_PIXEL = 0.0022;
export const PITCH_LIMIT = (89 * Math.PI) / 180;

export const PLAYER = {
  halfWidth: 0.3,
  standHeight: 1.8,
  /** Hull height while sliding / crouching. */
  slideHeight: 0.85,
  eyeStand: 1.64,
  eyeSlide: 0.6,
  /** Automatic step-up for small lips (curbs, pipes) while grounded. */
  stepHeight: 0.4,

  /* ----- ground movement ----- */
  runSpeed: 6.2,
  sprintSpeed: 9.5,
  /** Extra top speed gained by holding sprint for a while ("momentum"). */
  momentumBonus: 1.2,
  momentumBuildRate: 0.45, // per second while sprinting at speed
  momentumDecayRate: 1.2, // per second otherwise
  backwardsFactor: 0.65,
  groundAccel: 42,
  groundDecel: 38, // friction when no input
  overspeedDecel: 7, // slow bleed when faster than the current max speed
  crouchSpeed: 3.2,

  /* ----- air ----- */
  gravity: 27,
  fallGravityMult: 1.28,
  terminalVelocity: 55,
  jumpSpeed: 9.0,
  jumpCutMult: 0.45, // vy multiplier when the jump key is released early
  airAccel: 13,
  coyoteTime: 0.12,
  jumpBuffer: 0.13,
  /** Landing impact (m/s) above which horizontal speed is bled off. */
  landFrictionImpact: 9,
  landFrictionMax: 0.3, // max fraction of speed lost on a very hard landing
  landRollRetain: 0.97, // with slide held on touchdown the speed is kept

  /* ----- slide ----- */
  slideMinSpeed: 5.2,
  slideBoost: 0.9,
  slideFriction: 5.2,
  slideEndSpeed: 2.9,
  slideCooldown: 0.25,
  slideSteer: 2.2, // m/s^2 of sideways steering while sliding
  slideJumpSpeed: 8.4,
  slideBuffer: 0.25, // press slide this long before touchdown and it still slides

  /* ----- wall run ----- */
  wallRunMinSpeed: 6.0,
  wallRunSpeed: 9.0, // tangential speed is lifted to at least this
  wallRunReach: 0.85, // distance from hull side to the wall that still counts as contact (forgiving)
  wallRunGravity: 6,
  wallRunMaxFall: 2.8,
  wallRunMaxRise: 2.0,
  wallRunMaxTime: 1.8,
  wallRunAirBudget: 2.6, // total wall-run time per airtime
  wallJumpAway: 6.0,
  wallJumpUp: 8.2,
  wallRunMinHeight: 0.5, // hull must be this far above the wall's base to attach
  wallRunDetachGrace: 0.12, // seconds without wall contact before the run ends

  /* ----- vault / mantle ----- */
  vaultMinTop: 0.4, // obstacle top above feet
  vaultMaxTop: 1.4,
  vaultMaxDepth: 2.6, // thicker than this -> climb on top instead of going over
  vaultReach: 1.0, // + speed * vaultReachPerSpeed
  vaultReachPerSpeed: 0.07,
  vaultDuration: 0.44,
  vaultExitSpeed: 6.5,
  mantleMinTop: 0.5,
  mantleMaxTop: 1.75,
  mantleReach: 0.55,
  mantleDuration: 0.58,
  mantleExitSpeed: 4.0,
  mantleCooldown: 0.35,

  /* ----- death / respawn ----- */
  killBelowRoute: 34, // respawn when this far below the lowest platform
} as const;

export const CAMERA = {
  baseFov: 72,
  maxFovBoost: 15,
  fovSpeedMin: 6.5, // FOV starts to widen above this speed
  fovSpeedMax: 12,
  bobWalkAmp: 0.018,
  bobSprintAmp: 0.036,
  strafeRoll: (2.3 * Math.PI) / 180,
  wallRunRoll: (13 * Math.PI) / 180,
  landDipMax: 0.2,
  /** Motion scale applied when "reduce camera motion" is on. */
  reducedMotionScale: 0.2,
  near: 0.05,
  far: 2500,
} as const;
