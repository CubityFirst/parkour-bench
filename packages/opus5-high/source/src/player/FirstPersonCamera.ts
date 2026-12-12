/**
 * First-person camera.
 *
 * Everything here is cosmetic: it reads the player state and layers head bob,
 * landing recoil, strafe/wall-run roll, speed FOV and move-specific kicks on
 * top of the raw eye position. All of it scales with the "camera motion"
 * setting so players who dislike view movement can flatten it to zero.
 */

import * as THREE from 'three';
import { PlayerState, TUNE } from './PlayerState';
import { clamp, damp, lerp } from '../core/Util';

const PITCH_LIMIT = Math.PI / 2 - 0.02;

export interface CameraSettings {
  sensitivity: number;
  motion: number; // 0..1
  baseFov: number;
}

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  settings: CameraSettings = { sensitivity: 1, motion: 1, baseFov: 72 };

  private eyeY = TUNE.standHeight + TUNE.eyeOffset;
  private bobPhase = 0;
  private bobAmount = 0;
  private dip = 0;
  private dipVel = 0;
  private roll = 0;
  private pitchKick = 0;
  private pitchKickVel = 0;
  private fov = 72;
  private lean = 0;
  private shake = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(72, aspect, 0.06, 2600);
    this.camera.rotation.order = 'YXZ';
  }

  /** Raw mouse delta from the pointer lock event. */
  look(dx: number, dy: number, s: PlayerState): void {
    const k = 0.0022 * this.settings.sensitivity;
    s.yaw -= dx * k;
    s.pitch -= dy * k;
    s.pitch = clamp(s.pitch, -PITCH_LIMIT, PITCH_LIMIT);
    if (s.yaw > Math.PI) s.yaw -= Math.PI * 2;
    else if (s.yaw < -Math.PI) s.yaw += Math.PI * 2;
  }

  /** Consume the per-step feedback flags produced by the movement system. */
  onMoveEvents(s: PlayerState): void {
    const m = this.settings.motion;
    if (s.justLanded) {
      this.dipVel -= s.landImpact * 7.2 * m;
      this.shake = Math.max(this.shake, s.landImpact * 0.35 * m);
    }
    if (s.justJumped) this.dipVel += 1.5 * m;
    if (s.justVaulted) {
      this.pitchKickVel -= 4.5 * m;
      this.dipVel -= 2.4 * m;
    }
    if (s.justMantled) this.pitchKickVel += 3.2 * m;
    if (s.justWallJumped) this.dipVel += 2.0 * m;
    if (s.slideStarted) this.dipVel -= 3.0 * m;
  }

  update(s: PlayerState, strafeInput: number, dt: number): void {
    const m = this.settings.motion;
    const speed = s.speed;

    // ---- eye height (smooth so crouch/slide transitions glide)
    const targetEye = s.eyeHeight;
    this.eyeY = damp(this.eyeY, targetEye, 15, dt);

    // ---- head bob while running
    const grounded = s.mode === 'ground' || s.mode === 'slide';
    const moving = grounded && speed > 0.6;
    if (moving) this.bobPhase += (speed / 2.1) * Math.PI * dt * 2;
    const bobTarget = moving ? clamp(speed / TUNE.sprintSpeed, 0, 1.15) : 0;
    this.bobAmount = damp(this.bobAmount, bobTarget, 9, dt);
    const bobY = Math.sin(this.bobPhase * 2) * 0.034 * this.bobAmount * m;
    const bobX = Math.sin(this.bobPhase) * 0.028 * this.bobAmount * m;
    const bobRoll = Math.sin(this.bobPhase) * 0.009 * this.bobAmount * m;

    // ---- landing / jump spring
    this.dipVel += -this.dip * 165 * dt - this.dipVel * 13 * dt;
    this.dip += this.dipVel * dt;
    this.dip = clamp(this.dip, -0.42, 0.25);

    // ---- pitch kick spring (vault / mantle)
    this.pitchKickVel += -this.pitchKick * 150 * dt - this.pitchKickVel * 14 * dt;
    this.pitchKick += this.pitchKickVel * dt;

    // ---- roll: strafing, wall running and sliding
    let targetRoll = -strafeInput * 0.028 * m;
    if (s.mode === 'wallrun') targetRoll = s.wallSide * 0.235 * m;
    else if (s.mode === 'slide') targetRoll += 0.03 * m;
    this.roll = damp(this.roll, targetRoll, s.mode === 'wallrun' ? 11 : 7, dt);

    // ---- forward lean while sprinting / sliding
    const targetLean = (s.mode === 'slide' ? 0.05 : 0) + clamp((speed - TUNE.walkSpeed) / 10, 0, 1) * 0.022;
    this.lean = damp(this.lean, targetLean * m, 6, dt);

    // ---- field of view responds to real speed
    let fovTarget = this.settings.baseFov + clamp((speed - TUNE.walkSpeed) / 6.5, 0, 1.25) * 11 * (0.35 + 0.65 * m);
    if (s.mode === 'slide') fovTarget += 4.5 * m;
    if (s.mode === 'wallrun') fovTarget += 3.5 * m;
    this.fov = damp(this.fov, fovTarget, 6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // ---- assemble
    this.shake = damp(this.shake, 0, 9, dt);
    const sx = (Math.random() - 0.5) * this.shake * 0.05;
    const sy = (Math.random() - 0.5) * this.shake * 0.05;

    const right = tmpR.set(Math.cos(s.yaw), 0, -Math.sin(s.yaw));
    this.camera.position.set(
      s.position.x + right.x * bobX + sx,
      s.position.y + this.eyeY + bobY + this.dip,
      s.position.z + right.z * bobX + sy,
    );
    this.camera.rotation.set(
      clamp(s.pitch + this.pitchKick - this.lean, -PITCH_LIMIT, PITCH_LIMIT),
      s.yaw,
      this.roll + bobRoll,
      'YXZ',
    );
  }

  /** Hard reset used on respawn so the camera does not swing across the map. */
  snap(s: PlayerState): void {
    this.eyeY = s.eyeHeight;
    this.bobPhase = 0;
    this.bobAmount = 0;
    this.dip = this.dipVel = 0;
    this.pitchKick = this.pitchKickVel = 0;
    this.roll = 0;
    this.lean = 0;
    this.shake = 0;
    this.fov = this.settings.baseFov;
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
    this.update(s, 0, 0.016);
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Normalised 0..1 "how fast does this feel" value, for HUD effects. */
  speedRatio(s: PlayerState): number {
    return clamp((s.speed - 3) / (TUNE.sprintSpeed + 2.5), 0, 1);
  }

  get currentFov(): number {
    return this.fov;
  }

  static blend = lerp;
}

const tmpR = new THREE.Vector3();
