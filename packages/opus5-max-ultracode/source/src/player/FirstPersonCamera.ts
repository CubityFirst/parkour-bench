/**
 * ROOFTOP FLOW - first-person camera rig.
 *
 * Takes the interpolated player snapshot and drives the render camera: aim,
 * speed FOV, distance-driven head bob, strafe / wall-run roll, landing dip and
 * the short vault / mantle lurches.
 *
 * Design rules that make this comfortable rather than nauseating:
 *  - The aim (yaw/pitch) is applied RAW. The controller already smooths mouse
 *    input; smoothing it twice reads as input lag.
 *  - Every *optional* motion is accumulated separately and multiplied by
 *    `motionScale` exactly once at the end, so the camera-motion setting at 0
 *    leaves nothing but aim + eye height. Step smoothing is the one exception:
 *    it *removes* motion the physics injected, so turning camera motion off
 *    must not turn it off too.
 *  - The bob phase comes from `snap.stridePhase`, never a wall clock, so it
 *    freezes the instant the player stops and dips exactly once per footstep
 *    event rather than at some unrelated multiple of it.
 */

import * as THREE from 'three';
import type { MoveState, PlayerEvent, PlayerSnapshot } from '../core/Types.ts';
import { clamp, damp, smoothstep } from '../core/MathUtils.ts';
import {
  FOV_BASE,
  FOV_SPRINT_BONUS,
  FOV_SLIDE_BONUS,
  FOV_LERP,
  WALK_SPEED,
  SPRINT_SPEED,
  HEADBOB_AMPLITUDE,
  HEADBOB_LATERAL,
  STRAFE_ROLL,
  WALLRUN_CAMERA_ROLL,
  LAND_DIP_MAX,
  LAND_DIP_PER_SPEED,
  LAND_DIP_RECOVER,
  VAULT_DURATION,
  MANTLE_DURATION,
  PITCH_LIMIT,
  STEP_HEIGHT,
} from '../core/Constants.ts';

const TAU = Math.PI * 2;

/* Tuning that has no home in Constants.ts (which must not be modified). All of
 * it is deliberately small: the brief asks for speed cues, not for shake. */

/** Seconds for the wall-run roll to ease fully in, and again to ease out. */
const WALLRUN_ROLL_EASE = 0.18;
/** How quickly the bob envelope follows the speed factor. */
const BOB_ENVELOPE_RATE = 9.0;
/** How quickly the strafe roll follows lateral velocity. */
const STRAFE_ROLL_RATE = 7.5;
/** Radians of downward pitch per metre of landing dip (~2 deg at the cap). */
const LAND_PITCH_PER_DIP = 0.12;
/** Peak pitch swing of the vault lurch (down, then up). */
const VAULT_PITCH_KICK = 0.085;
/** Peak roll of the vault lurch - the push-off hand side. */
const VAULT_ROLL = 0.045;
/** Peak downward drop of the vault lurch, metres. */
const VAULT_DIP = 0.055;
/** Peak upward surge of the mantle, metres. */
const MANTLE_SURGE = 0.11;
/** Peak upward pitch kick of the mantle. */
const MANTLE_PITCH_KICK = 0.07;
/** Roll flick away from the wall on a wall jump. */
const WALLJUMP_FLICK = 0.06;
const WALLJUMP_FLICK_RATE = 7.0;
/** Seconds of the take-off lurch (legs extending as the player leaves). */
const JUMP_KICK_DURATION = 0.2;
/** Peak upward surge of the take-off lurch, metres. */
const JUMP_KICK_RISE = 0.032;
/** Peak upward pitch kick of the take-off lurch. */
const JUMP_KICK_PITCH = 0.022;
/**
 * How fast a swallowed step-up is paid back, 1/s. 14 clears 95% of a full
 * STEP_HEIGHT ledge in ~0.21 s: fast enough to feel like running, slow enough
 * that the single-frame teleport never reaches the eye.
 */
const STEP_SMOOTH_RATE = 14.0;
/** Below this the step offset is snapped to zero rather than dribbling on. */
const STEP_SMOOTH_EPSILON = 1e-4;
/** FOV difference (degrees) worth rebuilding the projection matrix for. */
const FOV_EPSILON = 0.01;
/** Largest substep used for the landing-dip spring, and a loop guard. */
const SPRING_MAX_STEP = 1 / 120;
const SPRING_MAX_STEPS = 16;
/** Frame deltas are clamped before they reach any smoothing. */
const MAX_UPDATE_DT = 0.1;

export class FirstPersonCamera {
  private readonly camera: THREE.PerspectiveCamera;
  /** Reused so composing the orientation never allocates. */
  private readonly euler: THREE.Euler;

  private motionScale: number;
  /** Smoothed field of view in degrees, independent of the camera's own value. */
  private fov: number;
  /** 0..1 envelope on the head bob; damped so stopping decays the offset. */
  private bobEnvelope: number;
  private strafeRoll: number;
  /** Envelope (0..1) and signed target of the wall-run roll. */
  private wallRollT: number;
  private wallRollSign: number;
  /** Landing dip: positive = camera pushed down, with its spring velocity. */
  private dip: number;
  private dipVel: number;
  /** Roll impulse left over from a wall jump. */
  private flickRoll: number;
  /** Lurch timers. All start "finished" so their shapes evaluate to zero. */
  private vaultTime: number;
  private mantleTime: number;
  private jumpTime: number;
  /**
   * Metres of step-up the camera has not paid back yet. The collision solver
   * lifts the feet onto a ledge inside a single 1/120 s step; this holds the
   * eye behind and releases it smoothly.
   */
  private stepOffset: number;
  /** Previous frame's feet height, grounded flag and state, for the detector. */
  private lastFeetY: number;
  private lastGrounded: boolean;
  private lastState: MoveState;
  /** False until the first update after a reset has seeded the trackers. */
  private trackersSeeded: boolean;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    this.euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this.motionScale = 1;
    this.fov = FOV_BASE;
    this.bobEnvelope = 0;
    this.strafeRoll = 0;
    this.wallRollT = 0;
    this.wallRollSign = 0;
    this.dip = 0;
    this.dipVel = 0;
    this.flickRoll = 0;
    this.vaultTime = VAULT_DURATION;
    this.mantleTime = MANTLE_DURATION;
    this.jumpTime = JUMP_KICK_DURATION;
    this.stepOffset = 0;
    this.lastFeetY = 0;
    this.lastGrounded = false;
    this.lastState = 'air';
    this.trackersSeeded = false;
    this.camera.fov = FOV_BASE;
    this.camera.updateProjectionMatrix();
  }

  setMotionScale(scale: number): void {
    this.motionScale = clamp(scale, 0, 1);
  }

  update(snap: PlayerSnapshot, dt: number): void {
    const step = clamp(dt, 0, MAX_UPDATE_DT);
    const m = this.motionScale;

    /* ---- field of view ------------------------------------------------ */
    // t ramps across the walk..sprint band; smoothstep keeps the ends soft so
    // nudging past WALK_SPEED does not snap the lens.
    const speedT = smoothstep(WALK_SPEED, SPRINT_SPEED, snap.speed);
    let fovTarget = FOV_BASE + (FOV_SPRINT_BONUS * speedT) * m;
    if (snap.state === 'slide') fovTarget += FOV_SLIDE_BONUS * m;
    this.fov = damp(this.fov, fovTarget, FOV_LERP, step);
    if (Math.abs(this.fov - fovTarget) < FOV_EPSILON * 0.5) this.fov = fovTarget;
    if (Math.abs(this.camera.fov - this.fov) > FOV_EPSILON) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    /* ---- view basis (yaw only; the body never rolls with pitch) -------- */
    const rightX = Math.cos(snap.yaw);
    const rightZ = -Math.sin(snap.yaw);

    /* ---- head bob ----------------------------------------------------- */
    // `stridePhase` advances PI per footstep and freezes with the stride, so
    // the bob is locked to the audible footfalls: -cos(2*phase) is at its
    // trough exactly when a step fires (one dip per foot), while sin(phase)
    // sways once per two steps (one sway per full gait cycle).
    const bobTarget =
      snap.grounded && snap.state === 'ground' ? clamp(snap.speed / SPRINT_SPEED, 0, 1) : 0;
    this.bobEnvelope = damp(this.bobEnvelope, bobTarget, BOB_ENVELOPE_RATE, step);
    const phase = snap.stridePhase;
    const bobSide = Math.sin(phase) * HEADBOB_LATERAL * this.bobEnvelope;
    const bobUp = -Math.cos(phase * 2) * HEADBOB_AMPLITUDE * this.bobEnvelope;

    /* ---- strafe roll --------------------------------------------------- */
    // Lateral component of velocity in view space; banking is *into* the slide,
    // i.e. strafing right drops the right side of the frame.
    const lateral = snap.vx * rightX + snap.vz * rightZ;
    const strafeTarget = -clamp(lateral / SPRINT_SPEED, -1, 1) * STRAFE_ROLL;
    this.strafeRoll = damp(this.strafeRoll, strafeTarget, STRAFE_ROLL_RATE, step);

    /* ---- wall-run roll ------------------------------------------------- */
    // Signature effect: lean towards the wall. The sign is latched while the
    // wall is held so the ease-out after release keeps rolling the right way.
    if (snap.state === 'wallrun' && snap.wallSide !== 0) {
      this.wallRollSign = -snap.wallSide;
      this.wallRollT = Math.min(1, this.wallRollT + step / WALLRUN_ROLL_EASE);
    } else {
      this.wallRollT = Math.max(0, this.wallRollT - step / WALLRUN_ROLL_EASE);
    }
    const wallRoll = smoothstep(0, 1, this.wallRollT) * this.wallRollSign * WALLRUN_CAMERA_ROLL;

    /* ---- landing dip + wall-jump flick --------------------------------- */
    this.integrateDip(step);
    this.flickRoll = damp(this.flickRoll, 0, WALLJUMP_FLICK_RATE, step);

    /* ---- take-off / vault / mantle lurches ------------------------------ */
    this.vaultTime = Math.min(VAULT_DURATION, this.vaultTime + step);
    this.mantleTime = Math.min(MANTLE_DURATION, this.mantleTime + step);
    this.jumpTime = Math.min(JUMP_KICK_DURATION, this.jumpTime + step);
    const vt = this.vaultTime / VAULT_DURATION;
    const mt = this.mantleTime / MANTLE_DURATION;
    const jt = this.jumpTime / JUMP_KICK_DURATION;
    // sin(TAU*t) is one full down-then-up swing; sin(PI*t) is a single lobe.
    // Both are exactly zero at t = 1, so a finished lurch contributes nothing.
    const vaultLobe = Math.sin(Math.PI * vt);
    const mantleLobe = Math.sin(Math.PI * mt);
    const vaultPitch = -Math.sin(TAU * vt) * VAULT_PITCH_KICK;
    const vaultRoll = vaultLobe * VAULT_ROLL;
    const vaultDip = -vaultLobe * VAULT_DIP;
    const mantleRise = mantleLobe * MANTLE_SURGE;
    const mantlePitch = mantleLobe * MANTLE_PITCH_KICK;
    // Take-off: the legs extend, so the eye surges up and the view lifts a
    // little before gravity takes over. Front-loaded so the kick lands on the
    // frame the player pressed, not a tenth of a second later.
    const jumpLobe = Math.sin(Math.PI * Math.pow(jt, 0.7));
    const jumpRise = jumpLobe * JUMP_KICK_RISE;
    const jumpPitch = jumpLobe * JUMP_KICK_PITCH;

    /* ---- step smoothing -------------------------------------------------- */
    // CollisionWorld.move lifts the feet onto a kerb or a stair tread inside
    // one physics step, which reaches the eye as a hard jolt of up to
    // STEP_HEIGHT. Swallow any grounded-to-grounded rise and pay it back over
    // ~0.2 s. A jump, a mantle or a respawn all break the grounded run, so
    // genuine vertical travel is never eaten.
    if (!this.trackersSeeded) {
      this.lastFeetY = snap.y;
      this.lastGrounded = snap.grounded;
      this.lastState = snap.state;
      this.trackersSeeded = true;
    }
    if (snap.grounded && this.lastGrounded && snap.state === this.lastState) {
      const rise = snap.y - this.lastFeetY;
      if (rise > 0) this.stepOffset = Math.min(STEP_HEIGHT, this.stepOffset + rise);
    }
    this.lastFeetY = snap.y;
    this.lastGrounded = snap.grounded;
    this.lastState = snap.state;
    this.stepOffset = damp(this.stepOffset, 0, STEP_SMOOTH_RATE, step);
    if (this.stepOffset < STEP_SMOOTH_EPSILON) this.stepOffset = 0;

    /* ---- compose -------------------------------------------------------- */
    const upOffset = (bobUp - this.dip + vaultDip + mantleRise + jumpRise) * m;
    const sideOffset = bobSide * m;
    const roll = (this.strafeRoll + wallRoll + vaultRoll + this.flickRoll) * m;
    const pitchKick =
      (-this.dip * LAND_PITCH_PER_DIP + vaultPitch + mantlePitch + jumpPitch) * m;

    this.camera.position.set(
      snap.x + rightX * sideOffset,
      // Step smoothing sits outside `m`: it cancels motion rather than adding
      // it, so the comfort setting must not be able to switch it off.
      snap.y + snap.eyeHeight + upOffset - this.stepOffset,
      snap.z + rightZ * sideOffset,
    );
    // YXZ: yaw first, then pitch, then roll about the view axis - so roll can
    // never bleed into where the player is actually aiming.
    this.euler.set(
      clamp(snap.pitch + pitchKick, -PITCH_LIMIT, PITCH_LIMIT),
      snap.yaw,
      roll,
      'YXZ',
    );
    this.camera.quaternion.setFromEuler(this.euler);
  }

  onEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'land': {
        const amount = Math.min(LAND_DIP_MAX, Math.abs(event.impactSpeed) * LAND_DIP_PER_SPEED);
        // Kick the spring with a velocity rather than teleporting the offset:
        // a critically damped spring released from rest at v0 peaks at
        // v0 / (w * e), so v0 = amount * w * e reaches the same depth while
        // the first frame still renders at zero. Max() keeps a harder landing
        // from being swallowed by an in-flight recovery, and vice versa.
        const impulse = amount * LAND_DIP_RECOVER * Math.E;
        if (impulse > this.dipVel) this.dipVel = impulse;
        break;
      }
      case 'jump':
        this.jumpTime = 0;
        break;
      case 'vault':
        this.vaultTime = 0;
        break;
      case 'mantle':
        this.mantleTime = 0;
        break;
      case 'walljump':
        // Flick away from the wall: the wall roll leans by `wallRollSign`.
        this.flickRoll = -this.wallRollSign * WALLJUMP_FLICK;
        break;
      case 'respawn':
        this.clearMotion();
        break;
      default:
        break;
    }
  }

  reset(snap: PlayerSnapshot): void {
    this.clearMotion();
    this.fov = FOV_BASE;
    this.camera.fov = FOV_BASE;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(snap.x, snap.y + snap.eyeHeight, snap.z);
    this.euler.set(clamp(snap.pitch, -PITCH_LIMIT, PITCH_LIMIT), snap.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this.euler);
  }

  /** Drop every accumulator so a respawn cannot inherit a dip or a roll. */
  private clearMotion(): void {
    this.bobEnvelope = 0;
    this.strafeRoll = 0;
    this.wallRollT = 0;
    this.wallRollSign = 0;
    this.dip = 0;
    this.dipVel = 0;
    this.flickRoll = 0;
    this.vaultTime = VAULT_DURATION;
    this.mantleTime = MANTLE_DURATION;
    this.jumpTime = JUMP_KICK_DURATION;
    this.stepOffset = 0;
    this.trackersSeeded = false;
  }

  /**
   * Critically damped spring back to zero: x'' = -2*w*x' - w^2*x with w =
   * LAND_DIP_RECOVER. Substepped because a long frame (2*w*dt > 1) would make
   * the explicit integration ring or blow up.
   */
  private integrateDip(dt: number): void {
    if (this.dip === 0 && this.dipVel === 0) return;
    const w = LAND_DIP_RECOVER;
    let remaining = dt;
    let guard = SPRING_MAX_STEPS;
    while (remaining > 1e-6 && guard > 0) {
      const h = Math.min(SPRING_MAX_STEP, remaining);
      remaining -= h;
      guard -= 1;
      this.dipVel += (-2 * w * this.dipVel - w * w * this.dip) * h;
      this.dip += this.dipVel * h;
    }
    if (Math.abs(this.dip) < 1e-5 && Math.abs(this.dipVel) < 1e-4) {
      this.dip = 0;
      this.dipVel = 0;
    }
  }
}
