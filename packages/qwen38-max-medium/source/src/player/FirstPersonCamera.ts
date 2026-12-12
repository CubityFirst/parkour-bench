import * as THREE from 'three';
import { Input } from './Input';
import { PlayerController } from './PlayerController';
import { PHYS, clamp, damp } from './PlayerPhysics';
import type { Settings } from '../game/GameState';

/**
 * First-person camera rig: mouse look, speed FOV, head bob, strafe roll,
 * wall-run tilt, landing dip and small action kicks (vault / mantle).
 * All decorative motion is scaled by the "reduced camera motion" setting.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;

  private eye = PHYS.standHeight * 0.92;
  /** Run cycle phase, shared with PlayerBody for arm swing. */
  bobPhase = 0;
  private roll = 0;
  private dip = 0;
  private dipVel = 0;
  private kick = 0;
  private kickVel = 0;
  private fov = 78;

  constructor() {
    this.camera = new THREE.PerspectiveCamera(78, 16 / 9, 0.05, 1200);
    this.camera.rotation.order = 'YXZ';
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  applyMouse(dx: number, dy: number, sensitivity: number): void {
    const k = 0.0021 * sensitivity;
    this.yaw -= dx * k;
    this.pitch = clamp(this.pitch - dy * k, -1.52, 1.52);
  }

  /** Impulse for landing impact (downward dip). */
  landDip(impact: number): void {
    this.dipVel += Math.min(impact, 16) * 0.05;
  }

  /** Impulse for vault / mantle / jump (pitch kick). */
  pitchKick(amount: number): void {
    this.kickVel += amount;
  }

  update(dt: number, player: PlayerController, input: Input, settings: Settings): void {
    const motion = settings.reducedCameraMotion ? 0.25 : 1;
    const speed = player.speed;

    // eye height follows the body posture
    let eyeTarget = PHYS.standHeight * 0.92;
    if (player.mode === 'slide') eyeTarget = 0.72;
    else if (player.mode === 'wallrun') eyeTarget = 1.5;
    else if (player.mode === 'ledge') eyeTarget = 1.35;
    this.eye = damp(this.eye, eyeTarget, 12, dt);

    // head bob while running on the ground
    if (player.grounded && speed > 1.2 && player.mode !== 'slide') {
      this.bobPhase += speed * dt * 1.35;
    } else {
      this.bobPhase += speed * dt * 0.4;
    }
    const bobAmt = clamp(speed / PHYS.sprintSpeed, 0, 1) * 0.05 * motion * (player.grounded ? 1 : 0.15);
    const bobY = Math.sin(this.bobPhase * 2) * bobAmt * 0.6;
    const bobRoll = Math.sin(this.bobPhase) * bobAmt * 0.35;

    // landing dip spring
    this.dipVel += (-this.dip * 90 - this.dipVel * 13) * dt;
    this.dip += this.dipVel * dt;

    // action pitch kick spring
    this.kickVel += (-this.kick * 120 - this.kickVel * 15) * dt;
    this.kick += this.kickVel * dt;

    // roll: strafe lean + wall-run tilt
    const axis = input.axis();
    let rollTarget = -axis.x * 0.02 * motion + bobRoll;
    if (player.mode === 'wallrun') rollTarget += player.wallSide * 0.1 * motion;
    this.roll = damp(this.roll, rollTarget, 10, dt);

    // speed FOV
    const fovTarget = 78 + 13 * clamp((speed - 6.2) / 3.6, 0, 1) + (player.mode === 'slide' ? 2 : 0);
    this.fov = damp(this.fov, fovTarget, 6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.set(player.pos.x, player.pos.y + this.eye + bobY - this.dip * motion, player.pos.z);
    this.camera.rotation.set(this.pitch + this.kick * 0.02 * motion, this.yaw, this.roll);
  }

  /** Hard reset (respawn / run start). */
  reset(yaw: number, pitch = -0.05): void {
    this.yaw = yaw;
    this.pitch = pitch;
    this.roll = 0;
    this.dip = 0;
    this.dipVel = 0;
    this.kick = 0;
    this.kickVel = 0;
    this.bobPhase = 0;
    this.eye = PHYS.standHeight * 0.92;
  }
}
