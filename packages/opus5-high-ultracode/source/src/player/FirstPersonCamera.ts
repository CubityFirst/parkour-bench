import * as THREE from 'three';
import type { Input } from '../core/Input.ts';
import type { Settings } from '../game/GameState.ts';
import { forwardX, forwardZ, rightX, rightZ, type PlayerState } from './PlayerState.ts';
import { clamp, damp, lerp, smoothstep } from '../core/MathUtils.ts';
import {
  CAMERA_SLIDE_ROLL,
  CAMERA_STRAFE_ROLL,
  CAMERA_WALLRUN_ROLL,
  FOV_BASE,
  FOV_FULL_SPEED,
  FOV_LERP,
  FOV_SPRINT_BONUS,
  HEADBOB_AMPLITUDE,
  HEADBOB_WALK_FREQ,
  PITCH_LIMIT,
  SPRINT_SPEED,
} from '../core/Constants.ts';

/* ------------------------------------------------------------------ tuning
 *
 * Constants.ts owns every magnitude that gameplay depends on. The values below
 * are purely presentational shaping values for effects that Constants.ts does
 * not describe (the landing spring, the vault/mantle arcs, the mouse filter).
 * They are kept here, next to the maths that uses them, rather than guessed at
 * from a shared file.
 */

/**
 * Exponential rate of the mouse filter, in 1/s. The time constant is 1/80 s =
 * 12.5 ms, i.e. slightly under one frame at 60 fps, and nothing is ever thrown
 * away (the un-applied remainder is carried to the next frame), so the filter
 * removes sensor jitter without losing or delaying a meaningful amount of
 * motion.
 */
const MOUSE_SMOOTH_LAMBDA = 80;
/** Sanity cap on a single frame of mouse movement (alt-tab / driver spikes). */
const MOUSE_MAX_DELTA = 900;

/** Hard cap on the landing dip, in metres. */
const LAND_DIP_MAX = 0.22;
/** Natural frequency of the critically damped landing spring, in rad/s. */
const LAND_DIP_OMEGA = 11.0;
/** Every landing dips at least this fraction of the maximum. */
const LAND_DIP_FLOOR = 0.18;
/** Upward camera kick on take-off, in metres. */
const TAKEOFF_KICK = 0.035;
/** Degrees of FOV added by a full-strength landing. */
const LAND_FOV_PUNCH = 2.2;
/** Rate at which the landing FOV punch decays. */
const FOV_PUNCH_LAMBDA = 9.0;

/** Downward look nudge when a slide starts, in radians. */
const SLIDE_PITCH_NUDGE = -0.055;
/** Decay rate of one-shot pitch nudges. */
const PITCH_KICK_LAMBDA = 7.0;

/* Vault / mantle procedural arcs. */
const VAULT_DIP = 0.15;
const VAULT_PUSH = 0.11;
const VAULT_PITCH = 0.1;
const VAULT_ROLL = 0.045;
const MANTLE_LIFT = 0.15;
const MANTLE_PUSH = 0.08;
const MANTLE_PITCH = 0.12;
/** The arcs are already continuous; this only hides a mode change mid-arc. */
const ARC_LAMBDA = 24.0;

/* Smoothing rates for the roll channels. */
const ROLL_STRAFE_LAMBDA = 10.0;
const ROLL_WALL_LAMBDA = 7.5;
const ROLL_SLIDE_LAMBDA = 10.0;
const BOB_BLEND_LAMBDA = 12.0;

/** How much of the normal motion survives `settings.reduceMotion`. */
const REDUCE_MOTION_SCALE = 0.15;

const NEAR_PLANE = 0.1;
const FAR_PLANE = 2500;

/** Largest dt a spring/damper step is allowed to see, for stability. */
const MAX_STEP_DT = 1 / 30;

/**
 * First-person camera.
 *
 * Owns `state.yaw` / `state.pitch` (nothing else writes them) and turns the
 * authoritative player state into a camera transform once per render frame.
 *
 * ### Orientation convention
 *
 * The game's convention (docs/ARCHITECTURE.md) is
 * `forward = (cos yaw, 0, sin yaw)`, with yaw increasing as the player turns
 * left. A three.js camera looks down its local `-Z`, so with Euler order `YXZ`
 * a rotation of `ry` about Y points the camera at `(-sin ry, 0, -cos ry)`.
 * Solving `-sin ry = cos yaw` and `-cos ry = sin yaw` gives
 *
 *     ry = -(yaw + PI/2)
 *
 * which is the only place yaw is converted to a three.js rotation.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;

  private readonly input: Input;
  private readonly settings: Settings;

  /* Mouse filter state: movement received but not yet applied, in pixels. */
  private pendingDX = 0;
  private pendingDY = 0;

  /* Head bob. */
  private bobPhase = 0;
  private bobBlend = 0;

  /* Roll channels, radians. Summed into rotation.z. */
  private rollStrafe = 0;
  private rollWall = 0;
  private rollSlide = 0;

  /* Landing / take-off spring: a signed vertical offset in metres. */
  private dip = 0;
  private dipVel = 0;

  /* One-shot look nudges (slide entry), radians. */
  private pitchKick = 0;

  /* Vault / mantle arc, smoothed. */
  private arcY = 0;
  private arcForward = 0;
  private arcPitch = 0;
  private arcRoll = 0;

  /* FOV, degrees. */
  private fovBase = FOV_BASE;
  private fovPunch = 0;

  /* Edge detection (events live for a single fixed step, these do not). */
  private prevGrounded = true;
  private prevStanceSliding = false;

  constructor(input: Input, settings: Settings) {
    this.input = input;
    this.settings = settings;
    this.camera = new THREE.PerspectiveCamera(FOV_BASE, 1, NEAR_PLANE, FAR_PLANE);
    this.camera.rotation.order = 'YXZ';
  }

  /** 1 normally, ~0.15 when the player asked for reduced camera motion. */
  private get motionScale(): number {
    // Read live: the settings object is mutated by the menu at runtime.
    return this.settings.reduceMotion ? REDUCE_MOTION_SCALE : 1;
  }

  /**
   * Consumes the accumulated mouse delta and writes `state.yaw` / `state.pitch`.
   * Called once per RENDER frame, before the fixed physics steps, so that the
   * physics always integrates against the look direction the player can see.
   */
  updateLook(state: PlayerState, dt: number): void {
    const d = this.input.takeMouseDelta();
    this.pendingDX += clamp(d.dx, -MOUSE_MAX_DELTA, MOUSE_MAX_DELTA);
    this.pendingDY += clamp(d.dy, -MOUSE_MAX_DELTA, MOUSE_MAX_DELTA);

    // Apply a fixed fraction of the outstanding movement; the remainder is kept
    // for the next frame so the total rotation is exactly the total input.
    const blend = clamp(1 - Math.exp(-MOUSE_SMOOTH_LAMBDA * Math.max(dt, 0)), 0, 1);
    const useDX = this.pendingDX * blend;
    const useDY = this.pendingDY * blend;
    this.pendingDX -= useDX;
    this.pendingDY -= useDY;

    const sens = this.settings.sensitivity;
    // Mouse right (+dx) turns right. Forward is (cos yaw, sin yaw) and +Z is
    // the player's right, so turning right means yaw increases.
    state.yaw += useDX * sens;
    // Mouse down (+dy) looks down.
    state.pitch = clamp(state.pitch - useDY * sens, -PITCH_LIMIT, PITCH_LIMIT);

    // Keep yaw in (-PI, PI] so it never loses precision over a long session.
    if (state.yaw > Math.PI || state.yaw < -Math.PI) {
      state.yaw -= Math.floor((state.yaw + Math.PI) / (Math.PI * 2)) * Math.PI * 2;
    }
  }

  /**
   * Places the camera for this render frame.
   *
   * `alpha` is the 0..1 interpolation factor between `prevPosition` (start of
   * the last fixed step) and `position` (end of it). Interpolating here is what
   * lets a 120 Hz simulation look perfectly smooth at an unrelated frame rate.
   */
  updateTransform(state: PlayerState, dt: number, alpha: number): void {
    const sdt = Math.min(Math.max(dt, 0), MAX_STEP_DT);
    const motion = this.motionScale;
    const reduced = this.settings.reduceMotion;

    const scripted = state.mode === 'vault' || state.mode === 'mantle';
    const speedNorm = clamp(state.speed / SPRINT_SPEED, 0, 1);

    /* ---------------------------------------------------------- impulses */

    // Landing: `events.landed` only survives one fixed step, and several fixed
    // steps can run per render frame, so also treat an air -> ground edge as a
    // landing. Both are checked on the same frame, so this fires at most once.
    const landedNow =
      !scripted && (state.events.landed || (!this.prevGrounded && state.grounded));
    if (landedNow) {
      const impact = clamp(Math.max(state.landImpact, LAND_DIP_FLOOR), 0, 1);
      // Critically damped x(t) = v0*t*exp(-w*t) peaks at v0/(w*e), so solve for
      // the v0 that produces exactly `LAND_DIP_MAX * impact` of dip.
      this.dipVel -= LAND_DIP_MAX * impact * LAND_DIP_OMEGA * Math.E * motion;
      this.fovPunch += LAND_FOV_PUNCH * impact * motion;
    }

    // Take-off: a very small upward kick.
    const jumpedNow =
      state.events.jumped || (this.prevGrounded && !state.grounded && state.velocity.y > 1);
    if (jumpedNow) {
      this.dipVel += TAKEOFF_KICK * LAND_DIP_OMEGA * Math.E * motion;
    }

    // Slide entry: a short downward look nudge.
    const slidingNow = state.stance === 'slide';
    if ((slidingNow && !this.prevStanceSliding) || state.events.slideStart) {
      this.pitchKick += SLIDE_PITCH_NUDGE * motion;
    }

    this.prevGrounded = state.grounded;
    this.prevStanceSliding = slidingNow;

    /* -------------------------------------------------------- integrate */

    // Critically damped spring (omega repeated twice => zeta = 1): no overshoot
    // past the rest position, so the dip recovers crisply instead of wobbling.
    const k = LAND_DIP_OMEGA * LAND_DIP_OMEGA;
    const c = 2 * LAND_DIP_OMEGA;
    this.dipVel += (-k * this.dip - c * this.dipVel) * sdt;
    this.dip += this.dipVel * sdt;
    if (this.dip < -LAND_DIP_MAX) {
      this.dip = -LAND_DIP_MAX;
      if (this.dipVel < 0) this.dipVel = 0;
    }
    const kickCap = TAKEOFF_KICK * 1.5;
    if (this.dip > kickCap) {
      this.dip = kickCap;
      if (this.dipVel > 0) this.dipVel = 0;
    }

    this.pitchKick = damp(this.pitchKick, 0, PITCH_KICK_LAMBDA, sdt);
    this.fovPunch = damp(this.fovPunch, 0, FOV_PUNCH_LAMBDA, sdt);

    /* -------------------------------------------------------- head bob */

    // Bob only while actually running on the ground: it must vanish completely
    // in the air, in a slide and when standing still.
    const onFoot = state.grounded && state.mode === 'ground' && state.stance === 'stand';
    this.bobBlend = damp(this.bobBlend, onFoot ? 1 : 0, BOB_BLEND_LAMBDA, sdt);
    // Phase advances with real speed, so it freezes when the player stops and
    // resumes from where it was (no snap). The ViewModel uses the identical
    // formula so the arm swing stays locked to the bob.
    this.bobPhase += HEADBOB_WALK_FREQ * speedNorm * sdt;
    if (this.bobPhase > Math.PI * 2) this.bobPhase -= Math.PI * 2;

    const bobAmp = HEADBOB_AMPLITUDE * speedNorm * this.bobBlend * motion;
    // Figure-of-eight: the vertical component runs at twice the lateral rate,
    // so one lateral cycle (two steps) contains two vertical dips.
    const bobY = bobAmp * Math.sin(this.bobPhase * 2);
    const bobLat = reduced ? 0 : bobAmp * 0.45 * Math.sin(this.bobPhase);

    /* ------------------------------------------------------------ roll */

    const rX = rightX(state.yaw);
    const rZ = rightZ(state.yaw);
    const fX = forwardX(state.yaw);
    const fZ = forwardZ(state.yaw);

    // Lateral input gives a crisp response, lateral velocity keeps it honest
    // when the player is sliding sideways or being pushed along a wall.
    const inputSide = (this.input.isDown('right') ? 1 : 0) - (this.input.isDown('left') ? 1 : 0);
    const velSide = clamp((state.velocity.x * rX + state.velocity.z * rZ) / SPRINT_SPEED, -1, 1);
    const side = clamp(inputSide * 0.6 + velSide * 0.4, -1, 1);
    // rotation.z = phi tilts the camera's up vector towards -X, so a negative
    // roll leans the head to the player's right: lean *into* the strafe.
    const strafeTarget = -side * CAMERA_STRAFE_ROLL * motion * (state.grounded ? 1 : 0.6);
    this.rollStrafe = damp(this.rollStrafe, strafeTarget, ROLL_STRAFE_LAMBDA, sdt);

    // Wall run: roll towards the wall. Damping the value itself (rather than a
    // separate blend) eases both the entry and the exit, because wallSide drops
    // to 0 when the run ends and the roll unwinds from wherever it was.
    const wallTarget =
      state.mode === 'wallrun' ? -state.wallSide * CAMERA_WALLRUN_ROLL * motion : 0;
    this.rollWall = damp(this.rollWall, wallTarget, ROLL_WALL_LAMBDA, sdt);

    // Slide: a constant small lean onto the trailing (right) arm, matching the
    // ViewModel's slide pose.
    const slideTarget = slidingNow ? -CAMERA_SLIDE_ROLL * motion : 0;
    this.rollSlide = damp(this.rollSlide, slideTarget, ROLL_SLIDE_LAMBDA, sdt);

    /* ------------------------------------------------- vault / mantle arc */

    let tArcY = 0;
    let tArcFwd = 0;
    let tArcPitch = 0;
    let tArcRoll = 0;
    if (state.mode === 'vault') {
      const t = clamp(state.actionProgress, 0, 1);
      // sin(2*pi*t) is negative over the first half and positive over the
      // second: duck down and forward over the obstacle, then rise off it.
      // It is zero at t = 0 and t = 1, so the arc blends in and out by itself.
      const s = Math.sin(t * Math.PI * 2);
      tArcY = -VAULT_DIP * s;
      tArcFwd = VAULT_PUSH * Math.sin(t * Math.PI);
      tArcPitch = -VAULT_PITCH * s;
      tArcRoll = VAULT_ROLL * Math.sin(t * Math.PI);
    } else if (state.mode === 'mantle') {
      const t = clamp(state.actionProgress, 0, 1);
      const up = Math.sin(t * Math.PI);
      // A pull-up: extra lift on top of the physics, with the head leaning
      // forward over the ledge so the player sees where they are landing.
      tArcY = MANTLE_LIFT * up;
      tArcFwd = MANTLE_PUSH * up;
      tArcPitch = -MANTLE_PITCH * up * smoothstep(t * 1.6);
    }
    this.arcY = damp(this.arcY, tArcY * motion, ARC_LAMBDA, sdt);
    this.arcForward = damp(this.arcForward, tArcFwd * motion, ARC_LAMBDA, sdt);
    this.arcPitch = damp(this.arcPitch, tArcPitch * motion, ARC_LAMBDA, sdt);
    this.arcRoll = damp(this.arcRoll, tArcRoll * motion, ARC_LAMBDA, sdt);

    /* -------------------------------------------------------- transform */

    const a = clamp(alpha, 0, 1);
    const px = lerp(state.prevPosition.x, state.position.x, a);
    const py = lerp(state.prevPosition.y, state.position.y, a);
    const pz = lerp(state.prevPosition.z, state.position.z, a);

    this.camera.position.set(
      px + rX * bobLat + fX * this.arcForward,
      py + state.eyeHeight + bobY + this.dip + this.arcY,
      pz + rZ * bobLat + fZ * this.arcForward,
    );

    const pitch = clamp(state.pitch + this.pitchKick + this.arcPitch, -PITCH_LIMIT, PITCH_LIMIT);
    const roll = this.rollStrafe + this.rollWall + this.rollSlide + this.arcRoll;
    this.camera.rotation.set(pitch, -(state.yaw + Math.PI / 2), roll, 'YXZ');

    /* -------------------------------------------------------------- FOV */

    // FOV is deliberately NOT reduced by reduceMotion: it is the main speed cue
    // and it does not induce motion sickness the way bob and roll can.
    const fovTarget = FOV_BASE + FOV_SPRINT_BONUS * clamp(state.speed / FOV_FULL_SPEED, 0, 1);
    this.fovBase = damp(this.fovBase, fovTarget, FOV_LERP, sdt);
    const fov = this.fovBase + this.fovPunch;
    if (Math.abs(this.camera.fov - fov) > 1e-3) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect > 0 ? aspect : 1;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Drops every damped value and snaps the camera onto the player. Called after
   * a respawn so the view does not smear across the level.
   */
  resetSmoothing(state: PlayerState): void {
    this.pendingDX = 0;
    this.pendingDY = 0;
    this.bobPhase = 0;
    this.bobBlend = 0;
    this.rollStrafe = 0;
    this.rollWall = 0;
    this.rollSlide = 0;
    this.dip = 0;
    this.dipVel = 0;
    this.pitchKick = 0;
    this.arcY = 0;
    this.arcForward = 0;
    this.arcPitch = 0;
    this.arcRoll = 0;
    this.fovBase = FOV_BASE;
    this.fovPunch = 0;
    this.prevGrounded = state.grounded;
    this.prevStanceSliding = state.stance === 'slide';

    this.camera.position.set(
      state.position.x,
      state.position.y + state.eyeHeight,
      state.position.z,
    );
    this.camera.rotation.set(
      clamp(state.pitch, -PITCH_LIMIT, PITCH_LIMIT),
      -(state.yaw + Math.PI / 2),
      0,
      'YXZ',
    );
    if (Math.abs(this.camera.fov - FOV_BASE) > 1e-3) {
      this.camera.fov = FOV_BASE;
      this.camera.updateProjectionMatrix();
    }
  }
}
