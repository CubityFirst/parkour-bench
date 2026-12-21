/** Camera feel: eye height, bob, roll, speed FOV, landing dips and the visible body. */
import * as THREE from 'three';
import type { MoveState, PlayerController } from './PlayerController';
import { TUNE } from './PlayerPhysics';

const BASE_FOV = 78;
const damp = THREE.MathUtils.damp;

export class FirstPersonCamera {
  readonly camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.08, 1600);
  reducedMotion = false;
  bobPhase = 0;
  /** Set when a footfall should be heard. */
  stepped = false;
  private eye = 1.62;
  private roll = 0;
  private dip = 0;
  private dipVel = 0;
  private stepSmooth = 0;
  private lastY = 0;

  reset(y: number): void {
    this.eye = 1.62;
    this.roll = this.dip = this.dipVel = this.stepSmooth = 0;
    this.lastY = y;
  }

  land(speed: number): void {
    this.dipVel -= Math.min(3.2, speed * 0.17);
  }

  kick(amount: number): void {
    this.dipVel += amount;
  }

  update(player: PlayerController, pos: THREE.Vector3, yaw: number, pitch: number, strafe: number, dt: number): void {
    const body = player.body;
    const speed = body.horizontalSpeed;
    const motion = this.reducedMotion ? 0 : 1;
    const state: MoveState = player.state;

    this.eye = damp(this.eye, body.height < TUNE.standHeight ? 0.72 : 1.62, 14, dt);
    // Soften the pop when stepping up a lip.
    const rise = body.pos.y - this.lastY;
    if (body.grounded && rise > 0.06 && rise < 0.5) this.stepSmooth -= rise;
    this.lastY = body.pos.y;
    this.stepSmooth = damp(this.stepSmooth, 0, 14, dt);

    this.dipVel += (-this.dip * 140 - this.dipVel * 17) * dt;
    this.dip += this.dipVel * dt;

    const running = body.grounded && state === 'run' && speed > 1;
    const before = Math.sin(this.bobPhase);
    this.stepped = false;
    if (running || state === 'wallrun') {
      this.bobPhase += dt * (5 + speed * 0.85);
      this.stepped = Math.sign(Math.sin(this.bobPhase)) !== Math.sign(before);
    }
    const bob = running ? motion * Math.min(1, speed / 9) : 0;

    let roll = -strafe * 0.018;
    if (state === 'wallrun') roll = -player.wallSide * 0.17;
    else if (state === 'vault') roll = Math.sin(Math.min(1, player.stateTime / player.traversal!.duration) * Math.PI) * 0.09;
    else if (state === 'slide') roll = 0.035;
    this.roll = damp(this.roll, roll * motion, 10, dt);

    let nod = 0;
    if (state === 'mantle' || state === 'vault') {
      nod = -Math.sin(Math.min(1, player.stateTime / player.traversal!.duration) * Math.PI) * 0.12 * motion;
    }

    this.camera.position.set(
      pos.x + Math.cos(yaw) * Math.cos(this.bobPhase) * 0.035 * bob,
      pos.y + this.eye + Math.abs(Math.sin(this.bobPhase)) * 0.065 * bob + this.dip * motion + this.stepSmooth,
      pos.z - Math.sin(yaw) * Math.cos(this.bobPhase) * 0.035 * bob,
    );
    this.camera.rotation.set(pitch + nod, yaw, this.roll, 'YXZ');

    const rush = THREE.MathUtils.clamp((Math.hypot(speed, body.vel.y * 0.3) - TUNE.walkSpeed) / 9, 0, 1);
    const fov = BASE_FOV + rush * 15 * motion;
    this.camera.fov = damp(this.camera.fov, fov, 6, dt);
    this.camera.updateProjectionMatrix();
  }
}
