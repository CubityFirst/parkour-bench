/** Presentation-only camera: reads the player every frame and layers motion feel on top of yaw/pitch. */
import * as THREE from 'three';
import { MOVE } from '../config.ts';
import { clamp, damp, type Vec3 } from '../core/math.ts';
import type { PlayerController } from './PlayerController.ts';
import type { PlayerEvent } from './types.ts';

const BASE_FOV = 74;
const SPRINT_FOV = 10;
const ZIP_FOV = 16;
const TRAVERSAL_EYE = 1.15;
const STRIDE = 2.1;

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;

  private fresh = true;
  private eye: number = MOVE.standEye;
  private stepOffset = 0;
  private lastFeetY = 0;
  private wasGrounded = false;
  private stride = 0;
  private bob = 0;
  private roll = 0;
  private dip = 0;
  private dipVel = 0;
  private fov = BASE_FOV;

  constructor() {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.05, 3000);
    this.camera.rotation.order = 'YXZ';
  }

  update(player: PlayerController, feet: Vec3, dt: number, events: PlayerEvent[], reducedMotion: boolean): void {
    const state = player.state;
    const traversing = state === 'vault' || state === 'mantle';
    const eyeTarget = traversing ? TRAVERSAL_EYE : player.eyeHeight;
    const grounded = player.body.grounded && (state === 'ground' || state === 'slide');

    if (this.fresh) {
      this.fresh = false;
      this.eye = eyeTarget;
      this.lastFeetY = feet.y;
      this.wasGrounded = grounded;
    }

    this.eye = damp(this.eye, eyeTarget, 13, dt);

    // a height jump between two grounded frames is a step-up: absorb it and ease out
    const rise = feet.y - this.lastFeetY;
    if (grounded && this.wasGrounded && Math.abs(rise) > 0.001 && Math.abs(rise) <= MOVE.stepHeight * 1.5) {
      this.stepOffset = clamp(this.stepOffset - rise, -0.6, 0.6);
    }
    this.lastFeetY = feet.y;
    this.wasGrounded = grounded;
    this.stepOffset = damp(this.stepOffset, 0, 12, dt);

    for (const e of events) {
      if (e.type === 'land') this.dipVel -= clamp((e.impact - 3) * 0.13, 0, 2.6);
      else if (e.type === 'jump') this.dipVel -= e.spring ? 0.9 : 0.5;
      else if (e.type === 'wallJump') this.dipVel -= 0.6;
    }
    // slightly under-damped spring, sub-stepped so long frames stay stable
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.dipVel += (-170 * this.dip - 20 * this.dipVel) * h;
      this.dip += this.dipVel * h;
    }

    const speed = player.speed;
    const bobTarget = state === 'ground' && player.body.grounded ? clamp(speed / MOVE.sprintSpeed, 0, 1) : 0;
    this.bob = damp(this.bob, bobTarget, 9, dt);
    this.stride += speed * dt;
    const phase = (this.stride / STRIDE) * Math.PI;

    const sin = Math.sin(player.yaw);
    const cos = Math.cos(player.yaw);
    const lateral = player.vel.x * cos - player.vel.z * sin;

    let rollTarget = -clamp(lateral / MOVE.sprintSpeed, -1, 1) * 0.022;
    let pitchOff = 0;
    let rollOff = 0;
    const arc = Math.sin(Math.PI * player.traversalT);
    if (state === 'wallrun') rollTarget = -player.wallSide * 0.13; // lean toward the wall
    else if (state === 'slide') rollTarget += 0.055;
    else if (state === 'vault') { pitchOff = -0.09 * arc; rollOff = 0.085 * arc; }
    else if (state === 'mantle') {
      pitchOff = -0.17 * Math.sin(Math.PI * 2 * player.traversalT) * (1 - player.traversalT * 0.4);
      rollOff = -0.045 * arc;
    }
    this.roll = damp(this.roll, rollTarget, 8, dt);

    let fovTarget = BASE_FOV + SPRINT_FOV * clamp((speed - 4) / (MOVE.sprintSpeed - 4), 0, 1);
    if (state === 'zip') fovTarget = BASE_FOV + SPRINT_FOV + (ZIP_FOV - SPRINT_FOV) * clamp((speed - 8) / (MOVE.zipSpeed - 8), 0, 1);

    let bobY = 0;
    let bobX = 0;
    let bobRoll = 0;
    let dipY = 0;
    let roll = 0;
    if (reducedMotion) {
      fovTarget = BASE_FOV;
      pitchOff = 0;
    } else {
      bobY = -Math.abs(Math.cos(phase)) * 0.055 * this.bob + 0.035 * this.bob;
      bobX = Math.sin(phase) * 0.022 * this.bob;
      bobRoll = Math.sin(phase) * 0.004 * this.bob;
      dipY = clamp(this.dip, -0.45, 0.1);
      roll = this.roll + rollOff + bobRoll;
      pitchOff += dipY * 0.18;
    }

    this.fov = reducedMotion ? BASE_FOV : damp(this.fov, fovTarget, 6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.set(
      feet.x + cos * bobX,
      feet.y + this.eye + this.stepOffset + bobY + dipY,
      feet.z - sin * bobX,
    );
    this.camera.rotation.set(clamp(player.pitch + pitchOff, -1.55, 1.55), player.yaw, roll);
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  reset(): void {
    this.fresh = true;
    this.stepOffset = this.stride = this.bob = this.roll = this.dip = this.dipVel = 0;
    this.fov = this.camera.fov = BASE_FOV;
    this.camera.updateProjectionMatrix();
  }
}
