// Turns the player's state into a camera: eye height, bob, roll, FOV and impacts.
// Everything here is cosmetic; it never feeds back into movement.

import * as THREE from 'three';

import { MOVE } from './constants.ts';
import type { PlayerController, PlayerEvent } from './PlayerController.ts';
import type { Vec3 } from '../world/types.ts';

const BASE_FOV = 74;

export class FirstPersonCamera {
  readonly camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.08, 1800);
  /** 0..1 cycle used by the arm swing as well. */
  stridePhase = 0;
  bobAmount = 0;

  private eye: number = MOVE.eyeStand;
  private roll = 0;
  private dip = 0;
  private dipVelocity = 0;
  private stepOffset = 0;
  private lastY = 0;
  private wasGrounded = false;

  constructor() {
    this.camera.rotation.order = 'YXZ';
  }

  reset(player: PlayerController): void {
    this.eye = MOVE.eyeStand;
    this.roll = this.dip = this.dipVelocity = this.stepOffset = 0;
    this.lastY = player.body.pos.y;
    this.wasGrounded = player.body.grounded;
    this.camera.fov = BASE_FOV;
    this.camera.updateProjectionMatrix();
  }

  handle(event: PlayerEvent): void {
    switch (event.type) {
      case 'jump':
      case 'walljump':
      case 'spring':
        this.dipVelocity += 0.5;
        break;
      case 'land':
        this.dipVelocity -= Math.min(2.2, (event.value ?? 4) * 0.14);
        break;
    }
  }

  update(dt: number, player: PlayerController, pos: Vec3, yaw: number, pitch: number, strafe: number, reduced: boolean): void {
    const b = player.body;
    const motion = reduced ? 0.25 : 1;
    const speed = b.speed;

    const lowered = player.mode === 'slide' || b.height < MOVE.standHeight;
    const eyeTarget = player.mode === 'mantle' || player.mode === 'vault' ? 1.15 : lowered ? MOVE.eyeSlide : MOVE.eyeStand;
    this.eye += (eyeTarget - this.eye) * Math.min(1, dt * 14);

    // Smooth out the instant snap when stepping over a parapet.
    const dy = b.pos.y - this.lastY;
    if (b.grounded && this.wasGrounded && Math.abs(dy) > 0.08 && Math.abs(dy) <= MOVE.stepHeight + 0.05) this.stepOffset -= dy;
    this.stepOffset *= Math.exp(-dt * 14);
    this.lastY = b.pos.y;
    this.wasGrounded = b.grounded;

    const running = player.mode === 'ground' || player.mode === 'wallrun';
    const bobTarget = running ? Math.min(1, speed / MOVE.sprintSpeed) : 0;
    this.bobAmount += (bobTarget - this.bobAmount) * Math.min(1, dt * 8);
    if (running && speed > 0.5) this.stridePhase = (this.stridePhase + (speed * dt) / (speed > 7 ? 4.7 : 3.6)) % 1;
    const bobY = Math.sin(this.stridePhase * Math.PI * 4) * 0.045 * this.bobAmount * motion;
    const bobX = Math.sin(this.stridePhase * Math.PI * 2) * 0.028 * this.bobAmount * motion;

    // Critically damped spring for landing and take-off.
    this.dipVelocity += (-130 * this.dip - 19 * this.dipVelocity) * dt;
    this.dip += this.dipVelocity * dt;

    let rollTarget = -strafe * 0.014;
    if (player.mode === 'wallrun') rollTarget = -player.wallSide * 0.15; // lean towards the wall
    if (player.mode === 'slide') rollTarget = 0.045;
    if (player.mode === 'vault') rollTarget = Math.sin(player.moveProgress * Math.PI) * 0.09;
    this.roll += (rollTarget * (reduced ? 0.3 : 1) - this.roll) * Math.min(1, dt * 9);

    let nod = 0;
    if (player.mode === 'vault' || player.mode === 'mantle') nod = -Math.sin(player.moveProgress * Math.PI) * 0.14;

    const offsetY = this.eye + bobY + (this.dip * 0.35 + this.stepOffset) * (reduced ? 0.4 : 1);
    this.camera.position.set(pos.x + Math.cos(yaw) * bobX, pos.y + offsetY, pos.z - Math.sin(yaw) * bobX);
    this.camera.rotation.set(pitch + nod * motion, yaw, this.roll);

    const rush = THREE.MathUtils.clamp((Math.hypot(speed, player.mode === 'zip' ? b.vel.y : 0) - MOVE.walkSpeed) / 9, 0, 1);
    const fov = BASE_FOV + rush * (reduced ? 4 : 15);
    this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 5);
    this.camera.updateProjectionMatrix();
  }
}
