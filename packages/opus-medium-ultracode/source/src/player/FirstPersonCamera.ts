/**
 * Turns the player's physical state into a camera transform with motion feedback:
 * smoothed eye height, head bob, strafe roll, wall-run tilt, landing dip (damped spring),
 * speed-dependent FOV and small procedural moves for jump / vault / mantle / zipline.
 *
 * "Reduced" camera motion scales every effect down substantially.
 */
import * as THREE from 'three';
import type { PlayerController } from './PlayerController';
import { PHYS, clamp } from './PlayerPhysics';

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  baseFov = 78;
  motionScale = 1;

  private eye: number = PHYS.EYE_STAND;
  private bobPhase = 0;
  private bobAmount = 0;
  private roll = 0;
  private fovKick = 0;
  /** Landing dip spring (metres, negative = down). */
  private dip = 0;
  private dipVel = 0;
  /** Pitch impulse spring (radians), used for jump/vault/mantle nods. */
  private nod = 0;
  private nodVel = 0;
  private smoothPos = new THREE.Vector3();
  private initialized = false;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.05, 3000);
    this.camera.rotation.order = 'YXZ';
  }

  /** Called on discrete gameplay events. */
  impulse(kind: 'jump' | 'land' | 'vault' | 'mantle' | 'walljump' | 'slide', strength = 1): void {
    const m = this.motionScale;
    switch (kind) {
      case 'jump':
        this.dipVel -= 0.6 * m;
        this.nodVel += 0.25 * m;
        break;
      case 'walljump':
        this.nodVel += 0.35 * m;
        break;
      case 'land':
        this.dipVel -= (0.8 + 2.6 * strength) * m;
        this.nodVel -= (0.3 + 0.9 * strength) * m;
        break;
      case 'vault':
        this.nodVel -= 0.9 * m;
        break;
      case 'mantle':
        this.nodVel -= 0.7 * m;
        break;
      case 'slide':
        this.nodVel += 0.2 * m;
        break;
    }
  }

  /** Snap smoothing after a teleport. */
  snap(): void {
    this.initialized = false;
    this.dip = this.dipVel = this.nod = this.nodVel = 0;
    this.roll = 0;
    this.fovKick = 0;
  }

  update(p: PlayerController, alpha: { x: number; y: number; z: number }, dt: number): void {
    const m = this.motionScale;
    const cam = this.camera;

    // Eye height eases between standing and sliding.
    const targetEye = p.state === 'zipline' ? PHYS.EYE_STAND + 0.05 : p.eyeHeight;
    this.eye += (targetEye - this.eye) * (1 - Math.exp(-14 * dt));

    // Head bob only while running on the ground.
    const speed = p.speedH;
    const bobTarget = p.state === 'ground' && speed > 1 ? clamp(speed / PHYS.SPRINT_SPEED, 0, 1.2) : 0;
    this.bobAmount += (bobTarget - this.bobAmount) * (1 - Math.exp(-10 * dt));
    if (p.state === 'ground') this.bobPhase += dt * (5.2 + speed * 0.55);
    const bobY = Math.abs(Math.sin(this.bobPhase)) * 0.045 * this.bobAmount * m - 0.02 * this.bobAmount * m;
    const bobX = Math.cos(this.bobPhase) * 0.025 * this.bobAmount * m;

    // Roll: strafe lean + wall-run tilt toward the wall + zipline sway.
    let rollTarget = -p.lastStrafe * 0.022 * clamp(speed / 6, 0, 1);
    if (p.state === 'wallrun') rollTarget = -p.wallSide * 0.16;
    if (p.state === 'slide' && !p.crouchTrapped) rollTarget += 0.04;
    if (p.state === 'zipline') rollTarget += Math.sin(performance.now() * 0.003) * 0.02;
    rollTarget *= m;
    this.roll += (rollTarget - this.roll) * (1 - Math.exp(-8 * dt));

    // Springs for dips and nods.
    const k = 120;
    const c = 16;
    this.dipVel += (-k * this.dip - c * this.dipVel) * dt;
    this.dip += this.dipVel * dt;
    this.dip = clamp(this.dip, -0.35, 0.15);
    this.nodVel += (-90 * this.nod - 14 * this.nodVel) * dt;
    this.nod += this.nodVel * dt;
    this.nod = clamp(this.nod, -0.25, 0.25);

    // Scripted move offsets.
    let actionPitch = 0;
    let actionRoll = 0;
    if (p.state === 'vault') {
      const s = Math.sin(p.actionT * Math.PI);
      actionPitch = -0.12 * s;
      actionRoll = 0.05 * s;
    } else if (p.state === 'mantle') {
      const s = Math.sin(p.actionT * Math.PI);
      actionPitch = -0.18 * s;
    }

    // FOV widens with speed (and a little more while falling fast / ziplining).
    const fall = Math.max(0, -p.vel.y - 8) * 0.25;
    const fovTarget = clamp((speed - PHYS.WALK_SPEED) * 1.6 + fall, 0, 14) * m;
    this.fovKick += (fovTarget - this.fovKick) * (1 - Math.exp(-4 * dt));
    const fov = this.baseFov + this.fovKick;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    // Position: interpolated physics position + eye + bob (bob along camera right).
    const target = new THREE.Vector3(alpha.x, alpha.y + this.eye + bobY + this.dip, alpha.z);
    if (!this.initialized) {
      this.smoothPos.copy(target);
      this.initialized = true;
    } else {
      this.smoothPos.copy(target);
    }
    const rx = Math.cos(p.yaw);
    const rz = -Math.sin(p.yaw);
    cam.position.set(this.smoothPos.x + rx * bobX, this.smoothPos.y, this.smoothPos.z + rz * bobX);

    cam.rotation.y = p.yaw;
    cam.rotation.x = clamp(p.pitch + this.nod + actionPitch * m, -1.55, 1.55);
    cam.rotation.z = this.roll + actionRoll * m;
  }
}
