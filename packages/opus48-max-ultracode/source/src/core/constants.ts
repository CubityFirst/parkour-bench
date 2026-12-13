/**
 * Single source of truth for every tuned constant in the game.
 *
 * The movement numbers come from a dedicated physics-design pass and are
 * internally self-consistent (see derivations in comments). Units are SI:
 * metres, seconds, radians. 1 world unit = 1 metre, +Y up, the course runs +Z.
 */

/** Fixed simulation step. Movement is integrated at a constant 120 Hz and the
 *  render frame interpolates between steps, so behaviour is identical at any
 *  display refresh rate. */
export const FIXED_DT = 1 / 120;
/** Never run more than this many fixed steps for one render frame (spiral-of-death guard). */
export const MAX_STEPS_PER_FRAME = 8;

/** Core movement / parkour constants. */
export const PHYS = {
  // Gravity & falling — high gravity (~2.65 g) keeps jumps crisp, never floaty.
  gravity: 26,
  maxFallSpeed: 55,

  // Capsule (modelled as a vertical cylinder vs. axis-aligned world boxes).
  radius: 0.35,
  standHeight: 1.8,
  slideHeight: 1.0,
  standEyeHeight: 1.6,
  slideEyeHeight: 0.85,

  // Horizontal ground movement.
  walkSpeed: 5.0,
  sprintSpeed: 9.5,
  groundAccel: 45, // 0..sprint in ~0.21 s — athletic weight, still responsive
  airAccel: 18, // limited air steering
  airSpeedCap: 12, // hard ceiling on horizontal air speed — kills air-strafe/bunny-hop gain
  groundFriction: 9, // only bleeds speed ABOVE wishSpeed (and all speed when idle)
  stopSpeed: 4, // friction floor for a crisp halt

  // Jumping.
  jumpVelocity: 8.5, // h = v^2/2g = 1.39 m, airtime = 2v/g = 0.654 s
  minJumpVelocity: 3.5, // variable height: early release cuts the rise to this (fine short hops)
  coyoteTimeMs: 90, // kept tight so the forced 9 m wall-run gap stays uncheesable
  jumpBufferMs: 120,

  // Sliding.
  slideBoostSpeed: 11, // slide entry raises speed to min(|v|+boost, this)
  slideEntryBoost: 2.5,
  slideFriction: 6, // linear m/s^2 decel; from 11 lasts the full 1.1 s
  slideMinSpeed: 4, // below this, slide ends
  slideMaxDurationMs: 1100,

  // Wall running.
  wallRunMinSpeed: 6,
  wallRunGravityScale: 0.25, // reduced gravity while on a wall
  wallRunDurationMs: 1300,
  wallRunDetectDist: 0.7, // side probe length from the capsule surface
  wallRunEntryVyMin: 2.5, // entry vy is clamped to [min,max] so a big jump can't balloon
  wallRunEntryVyMax: 4.0,
  wallJumpOutSpeed: 7, // push away from the wall
  wallJumpUpByChain: [7, 5, 3] as readonly number[], // decaying up-kick per consecutive air wall-jump
  wallJumpChainMax: 3, // after this many air wall-jumps, block re-entry until grounded
  wallReStickCooldownMs: 400, // can't re-stick the same wall-normal until this elapses
  wallRunMinHeight: 2.5, // a face must be at least this tall to be runnable
  wallStickSpeed: 2.0, // gentle into-wall velocity so collision pins you on
  wallRunParallelDeg: 50, // max angle between velocity and wall tangent to stick

  // Vaulting (kinematic).
  vaultMaxHeight: 1.1,
  vaultMaxDepth: 1.6,
  vaultDetectDist: 1.3,
  vaultDurationMs: 300,

  // Ledge mantle / recovery (kinematic). Dynamic (fast) catches use a tighter
  // reach/window so a slide-jump cannot mantle across the forced 9 m wall-run gap.
  mantleReachStatic: 0.8, // slow ledge climb reach
  mantleReachDynamic: 0.45, // fast gap-catch reach
  mantleBelow: 0.4, // a ledge top may sit this far below the feet and still catch
  mantleAboveStatic: 1.3, // slow: climb a ledge up to this far above the feet
  mantleAboveDynamic: 0.5, // fast: only catch a near-feet lip
  mantleDurationMs: 350,
  mantleExitSpeedFactor: 0.4,

  // Collision solver.
  groundSnapDist: 0.35, // keeps the player glued over steps/lips, kills airborne flicker
  substepMax: 0.175, // = 0.5*radius; bounds per-substep travel (anti-tunnel)
  skinWidth: 0.001,
} as const;

/** Camera & "feel" constants. */
export const CAM = {
  fovBase: 88, // comfortable base to avoid narrow-FOV nausea while still reading speed
  fovSprint: 102, // reached at the slide-cap speed; ~98 at sprint leaves headroom
  fovSlewMaxDeg: 60, // cap FOV change rate (deg/s) so accel doesn't snap the FOV
  fovLerpRate: 6,
  mouseSensitivity: 0.0022, // rad per pixel (default; user-adjustable)
  mouseSensitivityMin: 0.0006,
  mouseSensitivityMax: 0.005,
  pitchClampRad: (89 * Math.PI) / 180,
  wallRunRollDeg: 12,
  strafeRollDeg: 2.2,
  rollLerpRate: 8,
  eyeLerpRate: 12, // height transition when sliding/standing
  // Head-bob.
  bobFreqWalk: 8.5,
  bobFreqSprint: 11.5,
  bobAmpBase: 0.035,
  bobAmpSprint: 0.055,
  bobLateral: 0.025,
  // Landing dip.
  landingDipMax: 0.22,
  landingDipRecover: 7,
} as const;

/** Rendering / visual configuration (synthesised from the art-direction pass
 *  and the render-critic corrections). */
export const RENDER = {
  dprCap: 1.5,
  exposure: 1.05,
  camNear: 0.15,
  camFar: 4000,
  domeRadius: 3000,
  fogDensity: 0.0014, // FogExp2: readable skyline silhouettes ~300-700 m, gone by ~1200 m
  shadowMapSize: 2048,
  shadowBias: -0.0004,
  shadowNormalBias: 0.03,
  shadowRadius: 3.5,
  shadowFrustumHalf: 46, // ortho half-extent around the player
  shadowCamFar: 360,
  bloomStrength: 0.35,
  bloomRadius: 0.4,
  bloomThreshold: 0.85,
} as const;

/** Art palette (all authored in sRGB). */
export const PALETTE = {
  white: '#EFEFEA', // off-white so it never clips; reads as dazzling in sun+bloom
  red: '#DE1E1E', // runner-vision red
  redEmissive: '#E01E1E',
  glass: '#2F5F96', // reflective blue skyscraper glass
  grayConcrete: '#BAB8B2',
  grayTrim: '#8F8D87',
  accentOrange: '#FF7A1F',
  scaffold: '#6E6F72',
  blackGrate: '#191A1C',
  skyZenith: '#3C84DE',
  skyMid: '#6FA8E6',
  skyHorizon: '#DCEAF7',
  fog: '#D3E4F3',
  clear: '#DCEAF7',
  sun: '#FFF6E8',
  hemiSky: '#BBD6F2',
  hemiGround: '#DAD6CC',
  fillLight: '#CFE0F5',
  cityWhite: ['#EDEDE8', '#DCDCD6', '#C7C9C8', '#B9C6D4'],
  cityGlass: ['#2F5F96', '#3C6FB0', '#5A79A8'],
} as const;

/** Maps a level box's colour name to a material key. */
export type ColorName = 'white' | 'red' | 'gray' | 'blue' | 'orange' | 'scaffold' | 'black';
