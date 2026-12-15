/**
 * First-person camera: mouse look plus the procedural effects that sell speed and
 * weight — eye-height smoothing (slides), head bob, strafe/wall-run roll, take-off and
 * landing dip with a small landing nod, speed-dependent FOV, step-up smoothing and
 * vault/mantle pitch. Every effect is scaled by `motionScale` (reduced camera motion
 * setting) and kept deliberately subtle to avoid discomfort; the eye height itself is
 * not, because it has to follow the collider (slides under ducts).
 */
import * as THREE from 'three';
import type { MoveState } from './PlayerController';
import { TUNING } from './PlayerPhysics';

export interface CameraFrame {
  /** Interpolated feet position. */
  feet: THREE.Vector3;
  eyeTarget: number;
  speed: number;
  verticalSpeed: number;
  state: MoveState;
  grounded: boolean;
  stridePhase: number;
  /** Strafe input -1…1. */
  strafe: number;
  wallSide: -1 | 0 | 1;
  moveProgress: number;
  motionScale: number;
  baseFov: number;
  /**
   * World height of the lowest solid underside above the head at the camera (a duct, a beam), or
   * Infinity / absent when there is none. The camera keeps CEILING_CLEARANCE below it.
   */
  ceiling?: number;
}

const RAD_PER_PIXEL = 0.0022;
/**
 * Minimum gap between the camera and a ceiling above it (m), so neither the eye nor the near
 * plane (0.05 m) gets inside a duct. The eye springs keep it clear in practice; this only catches
 * the frames where the eye is still coming down as a very late slide reaches a duct.
 */
const CEILING_CLEARANCE = 0.1;
/** Spring integration sub-step (s). */
const SPRING_STEP = 1 / 240;
const MAX_PITCH = Math.PI / 2 - 0.03;

/**
 * Eye-height spring stiffness (critically damped, 1/s²). Dropping into a slide or crouch is
 * fast because the collider shrinks at once and the route slides under ducts right after the
 * key press: a slower eye would pass through the duct (90 % of the drop in ~0.1 s).
 */
const EYE_K_LOW_STANCE = 1200;
const EYE_K_DOWN = 320;
const EYE_K_UP = 150;

/**
 * Take-off / landing dip spring (slightly under-damped): an impulse of v m/s peaks at about
 * 0.04 * v metres after 0.1 s. Landing: LAND_DIP_PER_IMPACT per m/s of impact (about 4 cm for a
 * sprint-jump landing at 8 m/s, 10 cm for a big drop); take-off: about 1.5 cm.
 */
const DIP_K = 130;
const DIP_DAMPING = 16;
const LAND_DIP_PER_IMPACT = 0.13;
const JUMP_DIP_KICK = 0.4;
/** Landing nod on the same spring: about 0.011 rad (0.65 degrees) of downward pitch per 10 m/s of impact. */
const LAND_NOD_PER_IMPACT = 0.03;
/** Impacts above this (m/s) do not deepen the dip or nod any further. */
const MAX_FELT_IMPACT = 24;

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;

  private eye: number = TUNING.eyeStand;
  private eyeVel = 0;
  private dip = 0;
  private dipVel = 0;
  /** Landing nod: extra downward pitch (rad). */
  private nod = 0;
  private nodVel = 0;
  private stepOffset = 0;
  private bobWeight = 0;
  private roll = 0;
  private pitchOffset = 0;
  private fov = 82;
  private readonly right = new THREE.Vector3();

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(82, aspect, 0.05, 6000);
    this.camera.rotation.order = 'YXZ';
  }

  /** Applies raw mouse deltas (pixels). */
  look(dx: number, dy: number, sensitivity: number, invertY: boolean): void {
    const k = RAD_PER_PIXEL * sensitivity;
    this.yaw -= dx * k;
    this.pitch -= dy * k * (invertY ? -1 : 1);
    this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch));
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  setOrientation(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  /** Landing impulse; impact = downward speed in m/s. */
  onLand(impact: number, motionScale: number): void {
    const felt = Math.min(Math.max(impact, 0), MAX_FELT_IMPACT) * motionScale;
    this.dipVel -= felt * LAND_DIP_PER_IMPACT;
    this.nodVel -= felt * LAND_NOD_PER_IMPACT;
  }

  /** Take-off (jump, wall jump): a small push-off dip. */
  onJump(motionScale: number): void {
    this.dipVel -= JUMP_DIP_KICK * motionScale;
  }

  /** Automatic step-up: keep the eye steady and let it catch up smoothly. */
  onStepUp(height: number): void {
    this.stepOffset -= height;
  }

  /** Clears all springs (respawn / teleport). */
  snap(eyeHeight: number = TUNING.eyeStand): void {
    this.eye = eyeHeight;
    this.eyeVel = 0;
    this.dip = 0;
    this.dipVel = 0;
    this.nod = 0;
    this.nodVel = 0;
    this.stepOffset = 0;
    this.bobWeight = 0;
    this.roll = 0;
    this.pitchOffset = 0;
  }

  update(dt: number, f: CameraFrame): void {
    const m = f.motionScale;
    dt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.25) : 0;

    // Springs are sub-stepped: explicit integration of stiff springs explodes on long frames.
    const sub = Math.max(1, Math.ceil(dt / SPRING_STEP));
    const h = dt / sub;
    const lowStance = f.state === 'slide' || ((f.state === 'ground' || f.state === 'air') && f.eyeTarget <= TUNING.eyeCrouch);
    for (let i = 0; i < sub; i++) {
      // Eye height: critically damped spring, quick to drop into a slide or crouch.
      const k = f.eyeTarget < this.eye ? (lowStance ? EYE_K_LOW_STANCE : EYE_K_DOWN) : EYE_K_UP;
      const c = 2 * Math.sqrt(k);
      this.eyeVel += (k * (f.eyeTarget - this.eye) - c * this.eyeVel) * h;
      this.eye += this.eyeVel * h;

      // Take-off / landing dip and landing nod.
      this.dipVel += (-DIP_K * this.dip - DIP_DAMPING * this.dipVel) * h;
      this.dip = Math.max(-0.3, Math.min(0.1, this.dip + this.dipVel * h));
      this.nodVel += (-DIP_K * this.nod - DIP_DAMPING * this.nodVel) * h;
      this.nod += this.nodVel * h;
    }
    if (!Number.isFinite(this.eye) || !Number.isFinite(this.dip) || !Number.isFinite(this.nod)) this.snap(f.eyeTarget);

    this.stepOffset *= Math.exp(-14 * dt);

    // Head bob, only while running on the ground.
    const bobTarget = f.state === 'ground' && f.grounded && f.speed > 0.5 ? Math.min(1, f.speed / 6) : 0;
    this.bobWeight = damp(this.bobWeight, bobTarget, 10, dt);
    const amp = (0.02 + 0.0042 * Math.min(f.speed, 12)) * this.bobWeight * m;
    const bobY = (Math.abs(Math.sin(f.stridePhase)) - 0.6) * amp;
    const bobX = Math.sin(f.stridePhase) * amp * 0.5;

    // Roll: subtle strafe lean, a clear lean during wall-runs (head tilts away from the
    // wall so the horizon dips toward it), small tilts for slides and vaults.
    let rollTarget = -f.strafe * 0.02 * Math.min(1, f.speed / 6) * m;
    rollTarget += Math.sin(f.stridePhase) * 0.005 * this.bobWeight * m;
    if (f.state === 'wallrun') rollTarget = f.wallSide * 0.16 * Math.max(m, 0.45);
    else if (f.state === 'zipline') rollTarget = Math.sin(f.stridePhase * 0.5 + f.moveProgress) * 0.02 * m;
    else if (f.state === 'slide') rollTarget = 0.035 * m;
    else if (f.state === 'vault') rollTarget = 0.07 * Math.sin(Math.PI * f.moveProgress) * m;
    this.roll = damp(this.roll, rollTarget, f.state === 'wallrun' ? 7 : 9, dt);

    // Pitch nudges during scripted moves.
    let pitchTarget = 0;
    if (f.state === 'vault') pitchTarget = -0.09 * Math.sin(Math.PI * f.moveProgress);
    else if (f.state === 'mantle') pitchTarget = -0.13 * Math.sin(Math.PI * f.moveProgress);
    this.pitchOffset = damp(this.pitchOffset, pitchTarget * m, 14, dt);

    // Field of view widens with speed (and a little in slides / fast falls).
    const speedFactor = Math.max(0, Math.min(1, (f.speed - TUNING.runSpeed) / (TUNING.slideMaxSpeed - TUNING.runSpeed)));
    const fallFactor = Math.max(0, Math.min(1, (-f.verticalSpeed - 10) / 20));
    const kickScale = m < 1 ? 0.5 : 1;
    const fovTarget = f.baseFov + (speedFactor * 12 + (f.state === 'slide' ? 4 : 0) + fallFactor * 5) * kickScale;
    this.fov = damp(this.fov, fovTarget, 5, dt);

    const cam = this.camera;
    cam.rotation.set(this.pitch + this.pitchOffset + this.nod, this.yaw, this.roll);
    this.right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    let camY = f.feet.y + this.eye + this.dip + this.stepOffset + bobY;
    const ceiling = f.ceiling ?? Infinity;
    if (camY > ceiling - CEILING_CLEARANCE) camY = Math.max(f.feet.y + 0.3, ceiling - CEILING_CLEARANCE);
    cam.position.set(f.feet.x + this.right.x * bobX, camY, f.feet.z + this.right.z * bobX);
    if (Math.abs(cam.fov - this.fov) > 0.01) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
