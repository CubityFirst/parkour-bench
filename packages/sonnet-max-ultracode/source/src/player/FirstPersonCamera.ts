/**
 * FirstPersonCamera - the player's eyes.
 *
 * Takes the (interpolated) feet position plus the simulation state and produces the camera pose with all of
 * the "juice": head bob, speed FOV, strafe roll, wall-run tilt toward the wall, landing dip, take-off kick,
 * slide drop, vault / mantle motion and bump kicks. Every effect is scaled down to a quarter by the
 * "reduce camera motion" setting (the view direction itself is never touched by it).
 *
 * Sign conventions (three.js): rotation.y > 0 turns left, rotation.x > 0 looks up, rotation.z > 0 rolls the
 * top of the view to the LEFT. So leaning toward a wall on the right is a negative roll.
 *
 * Exposes `camera`, `roll`, `pitchKick` and `bobPhase` so the viewmodel (PlayerBody) can follow it.
 */
import { PerspectiveCamera, Vector3 } from 'three';
import { CAMERA, PLAYER, WALL_RUN } from '../config';
import type { GameSettings, PlayerEvents, PlayerState } from '../types';
import { clamp, clamp01, damp, smoothstep } from '../utils/math';
import type { ViewDriver } from './PlayerBody';

/** Fraction of every motion effect that remains with "reduce camera motion". */
const REDUCED = 0.25;

interface Spring {
  x: number;
  v: number;
}

/** Critically damped spring toward 0 (stable sub-stepping, so long frames cannot blow it up). */
function stepSpring(s: Spring, omega: number, dt: number): void {
  let t = dt;
  while (t > 1e-6) {
    const h = Math.min(t, 1 / 120);
    s.v += (-2 * omega * s.v - omega * omega * s.x) * h;
    s.x += s.v * h;
    t -= h;
  }
}

export class FirstPersonCamera implements ViewDriver {
  readonly camera: PerspectiveCamera;
  /** Total camera roll in radians (also drives the viewmodel). */
  roll = 0;
  /** Total pitch offset added to the player's look pitch (radians, positive = up). */
  pitchKick = 0;
  bobPhase = 0;
  /** 0..1 current head bob strength (diagnostics). */
  bobAmount = 0;

  private eye: number = PLAYER.EYE_STAND;
  private fov: number = CAMERA.BASE_FOV;
  private bobGain = 0;
  private strafeRoll = 0;
  private wallRoll = 0;
  private slideBlend = 0;
  private animPitch = 0;
  private animRoll = 0;
  private animEye = 0;
  private vaultSide = 1;
  private readonly dip: Spring = { x: 0, v: 0 };
  private readonly pitchSpring: Spring = { x: 0, v: 0 };
  private readonly rollSpring: Spring = { x: 0, v: 0 };
  private readonly right = new Vector3();

  constructor(aspect: number) {
    this.camera = new PerspectiveCamera(CAMERA.BASE_FOV, aspect, CAMERA.NEAR, CAMERA.FAR);
    this.camera.rotation.order = 'YXZ';
  }

  setAspect(aspect: number): void {
    if (!(aspect > 0.05) || Math.abs(aspect - this.camera.aspect) < 1e-5) return;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Forget every transient (after a respawn / teleport / start of a run). */
  reset(state: PlayerState, settings: Readonly<GameSettings>): void {
    this.eye = state.eyeHeight;
    this.fov = settings.fov;
    this.bobGain = 0;
    this.strafeRoll = 0;
    this.wallRoll = 0;
    this.slideBlend = 0;
    this.animPitch = 0;
    this.animRoll = 0;
    this.animEye = 0;
    this.dip.x = this.dip.v = 0;
    this.pitchSpring.x = this.pitchSpring.v = 0;
    this.rollSpring.x = this.rollSpring.v = 0;
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
  }

  /* --------------------------------- one-shot kicks --------------------------------- */

  onJump(e: PlayerEvents['jump']): void {
    this.pitchSpring.v += e.fromWall ? 1.5 : 0.9;
    this.dip.v += e.fromWall ? 0.6 : 0.8;
    if (e.fromWall) this.rollSpring.v += 0.7 * (this.wallRoll > 0 ? -1 : 1);
  }

  onLand(e: PlayerEvents['land']): void {
    const impact = clamp(e.impact, 0, 28);
    if (impact < 2.5) return;
    this.dip.v -= impact * 0.45;
    this.pitchSpring.v -= impact * 0.09;
  }

  onSlideStart(e: PlayerEvents['slideStart']): void {
    this.dip.v -= clamp(e.speed, 0, 14) * 0.12;
    this.pitchSpring.v += 0.5;
  }

  onVault(): void {
    this.vaultSide = -this.vaultSide;
  }

  /** Grabbing a ledge jolts the view a little. */
  onMantle(): void {
    this.dip.v -= 0.5;
    this.pitchSpring.v += 0.35;
  }

  onBump(e: PlayerEvents['bump']): void {
    const s = clamp(e.speed, 0, 16);
    this.pitchSpring.v -= s * 0.07;
    this.dip.v -= s * 0.07;
  }

  /* ------------------------------------ per frame ------------------------------------ */

  /**
   * @param pos   interpolated feet position
   * @param state simulation state (yaw / pitch are the live look angles)
   */
  update(dt: number, state: PlayerState, pos: Vector3, settings: Readonly<GameSettings>): void {
    dt = clamp(Number.isFinite(dt) ? dt : 1 / 60, 0.0001, 0.1);
    const motion = settings.reduceMotion ? REDUCED : 1;
    const speed = Number.isFinite(state.speed) ? state.speed : 0;
    const speedFactor = clamp01(speed / 10.5);
    const mode = state.mode;

    // --- eye height (smooth slide drop / stand up) ----------------------------------------------
    this.eye = damp(this.eye, state.eyeHeight, mode === 'slide' ? 16 : 11, dt);

    // --- springs (kicked by the on*() event handlers) ---------------------------------------------
    stepSpring(this.dip, 16, dt);
    stepSpring(this.pitchSpring, 16, dt);
    stepSpring(this.rollSpring, 14, dt);

    // --- head bob (only while running on something) ---------------------------------------------
    const bobTarget = (mode === 'ground' || mode === 'wallrun') && speed > 1 ? speedFactor : 0;
    this.bobGain = damp(this.bobGain, bobTarget, bobTarget > this.bobGain ? 9 : 7, dt);
    this.bobAmount = this.bobGain;
    this.bobPhase = state.stridePhase;
    const phase = state.stridePhase;
    const bobY = -0.5 * (1 + Math.cos(2 * phase)) * 0.042 * this.bobGain * motion;
    const bobX = Math.sin(phase) * 0.026 * this.bobGain * motion;
    const bobRoll = Math.sin(phase) * 0.006 * this.bobGain * motion;

    // --- strafe roll and wall-run tilt --------------------------------------------------------------
    const strafeTarget = mode === 'ground' || mode === 'air' ? -clamp(state.inputX, -1, 1) * 0.024 * speedFactor : 0;
    this.strafeRoll = damp(this.strafeRoll, strafeTarget, 8, dt);
    const wallTarget = mode === 'wallrun' ? -state.wallSide * WALL_RUN.CAMERA_ROLL : 0;
    this.wallRoll = damp(this.wallRoll, wallTarget, mode === 'wallrun' ? 6 : 5, dt);

    // --- slide / vault / mantle animation -----------------------------------------------------------
    this.slideBlend = damp(this.slideBlend, mode === 'slide' ? 1 : 0, 9, dt);
    let animPitchT = 0;
    let animRollT = 0;
    let animEyeT = 0;
    if (mode === 'vault') {
      const s = Math.sin(Math.PI * clamp01(state.vaultProgress));
      animPitchT = -0.15 * s;
      animRollT = 0.07 * this.vaultSide * Math.sin(2 * Math.PI * clamp01(state.vaultProgress));
      animEyeT = -0.1 * s;
    } else if (mode === 'mantle') {
      const s = Math.sin(Math.PI * clamp01(state.mantleProgress));
      animPitchT = 0.14 * s;
      animRollT = 0.025 * s;
      animEyeT = -0.12 * s;
    } else if (mode === 'slide') {
      animPitchT = 0.035;
      animRollT = 0.02 * Math.sin(state.slideTime * 3.1);
    }
    this.animPitch = damp(this.animPitch, animPitchT, 16, dt);
    this.animRoll = damp(this.animRoll, animRollT, 16, dt);
    this.animEye = damp(this.animEye, animEyeT, 16, dt);

    // --- field of view -----------------------------------------------------------------------------
    const fovTarget = settings.fov + (CAMERA.FOV_SPEED_BONUS * smoothstep(5, 13, speed) + 3 * this.slideBlend) * motion;
    this.fov = damp(this.fov, fovTarget, 5, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // --- compose -------------------------------------------------------------------------------------
    this.roll = (this.strafeRoll + this.wallRoll + bobRoll + this.animRoll + this.rollSpring.x) * motion;
    this.pitchKick = (this.pitchSpring.x + this.animPitch) * motion;

    const stepOffset = Number.isFinite(state.stepOffset) ? state.stepOffset : 0;
    const eyeY = this.eye + this.animEye * motion + this.dip.x * motion + bobY + stepOffset;
    const cam = this.camera;
    const cy = Math.cos(state.yaw);
    const sy = Math.sin(state.yaw);
    this.right.set(cy, 0, -sy);
    cam.position.set(pos.x + this.right.x * bobX, pos.y + eyeY, pos.z + this.right.z * bobX);
    cam.rotation.set(clamp(state.pitch + this.pitchKick, -1.553, 1.553), state.yaw, this.roll);
  }
}
