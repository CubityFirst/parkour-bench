/**
 * FirstPersonCamera - turns the player's physical state into a camera pose.
 *
 * The camera follows the interpolated (render-time) position of the physics
 * body and layers a set of subtle procedural effects on top:
 *   - head bob while moving on the ground (and matching footstep callbacks)
 *   - strafe roll, wall-run tilt and slide lean
 *   - speed-dependent field of view
 *   - a damped spring dip on landing
 *   - smoothed eye height when crouching/sliding and on automatic step-ups
 * All amplitudes shrink when "reduced camera motion" is enabled.
 */

import * as THREE from 'three';
import { CROUCH_HEIGHT } from './PlayerPhysics.ts';
import { MOVE } from './PlayerController.ts';
import type { PlayerController } from './PlayerController.ts';

export const BASE_FOV = 78;
const STAND_EYE = 1.62;
const CROUCH_EYE = 0.55;
const WALLRUN_TILT = 0.17;
const STRAFE_ROLL = 0.025;
const SLIDE_ROLL = 0.05;

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  reducedMotion = false;
  /** Called when a foot hits the ground (argument: movement speed). */
  onFootstep: ((speed: number) => void) | null = null;

  private eyeHeight = STAND_EYE;
  private bobPhase = 0;
  private bobWeight = 0;
  private lastBob = 0;
  private roll = 0;
  private fov = BASE_FOV;
  private landOffset = 0;
  private landVelocity = 0;
  private stepOffset = 0;
  private actionDip = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.06, 2600);
    this.camera.rotation.order = 'YXZ';
  }

  /** Snaps all smoothed values (used after a respawn). */
  snap(player: PlayerController): void {
    this.eyeHeight = this.targetEye(player);
    this.bobWeight = 0;
    this.roll = 0;
    this.landOffset = 0;
    this.landVelocity = 0;
    this.stepOffset = 0;
    this.actionDip = 0;
    const p = player.pos;
    this.camera.position.set(p.x, p.y + this.eyeHeight, p.z);
  }

  private targetEye(player: PlayerController): number {
    return player.physics.height === CROUCH_HEIGHT ? CROUCH_EYE : STAND_EYE;
  }

  update(player: PlayerController, yaw: number, pitch: number, dt: number, alpha: number): void {
    const motion = this.reducedMotion ? 0.3 : 1;
    const ev = player.events;
    const ph = player.physics;
    const state = player.state;

    // Landing impact -> damped spring dip.
    if (ev.landed > 3) {
      this.landVelocity -= Math.min(0.9, (ev.landed - 3) * 0.045) * (this.reducedMotion ? 0.5 : 1);
    }
    this.landVelocity += (-190 * this.landOffset - 17 * this.landVelocity) * dt;
    this.landOffset += this.landVelocity * dt;

    // Automatic step-up: absorb the instant height change.
    if (ev.stepped > 0) this.stepOffset -= ev.stepped;
    this.stepOffset = damp(this.stepOffset, 0, 11, dt);

    // Eye height follows crouch / slide / stand smoothly.
    this.eyeHeight = damp(this.eyeHeight, this.targetEye(player), 13, dt);

    // Head bob (only with real ground movement).
    const speed = player.speed;
    const onGround = ph.grounded && (state === 'ground' || state === 'crouch');
    const moving = onGround && speed > 0.6;
    this.bobWeight = damp(this.bobWeight, moving ? 1 : 0, moving ? 10 : 14, dt);
    if (moving) {
      const stride = speed > MOVE.WALK_SPEED ? 3.0 : 2.2;
      this.bobPhase += dt * ((speed / stride) * Math.PI * 2);
      const s = Math.sin(this.bobPhase * 2);
      if (this.lastBob > -0.92 && s <= -0.92 && this.onFootstep) this.onFootstep(speed);
      this.lastBob = s;
    }
    const amp = (0.012 + 0.024 * Math.min(1, speed / MOVE.SPRINT_SPEED)) * this.bobWeight * motion;
    const bobY = Math.sin(this.bobPhase * 2) * amp;
    const bobX = Math.cos(this.bobPhase) * amp * 0.9;

    // Roll: strafe lean + wall-run tilt (toward the wall) + slide lean.
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const lateral = player.vel.x * rx + player.vel.z * rz;
    let rollTarget = (-(lateral / MOVE.SPRINT_SPEED) * STRAFE_ROLL) * (onGround ? 1 : 0.4);
    if (state === 'wallrun' && player.wall) {
      rollTarget = -player.wallSide * WALLRUN_TILT * (this.reducedMotion ? 0.35 : 1);
    } else if (state === 'slide') {
      rollTarget = SLIDE_ROLL * motion;
    }
    this.roll = damp(this.roll, rollTarget, 7, dt);

    // Vault / mantle: a small procedural dip at the start of the move.
    const dipping = state === 'vault' || state === 'mantle';
    this.actionDip = damp(this.actionDip, dipping ? -0.22 * motion : 0, dipping ? 16 : 9, dt);

    // Field of view grows with speed.
    const speedK = Math.min(1, Math.max(0, (speed - MOVE.WALK_SPEED) / (MOVE.SLIDE_MAX_SPEED - MOVE.WALK_SPEED)));
    const fovTarget = BASE_FOV + 9 * speedK + (state === 'slide' ? 3 : 0);
    this.fov = damp(this.fov, fovTarget, 6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // Interpolated body position.
    const prev = player.prevPos;
    const cur = player.pos;
    const px = prev.x + (cur.x - prev.x) * alpha;
    const py = prev.y + (cur.y - prev.y) * alpha;
    const pz = prev.z + (cur.z - prev.z) * alpha;

    const eye = this.eyeHeight + bobY + this.landOffset + this.stepOffset + this.actionDip;
    this.camera.position.set(px + rx * bobX, py + eye, pz + rz * bobX);
    this.camera.rotation.set(pitch, yaw, this.roll);
  }

  /** Eye height for the current stance (used by the body model). */
  get currentEye(): number {
    return this.eyeHeight;
  }

  get currentFov(): number {
    return this.fov;
  }
}
