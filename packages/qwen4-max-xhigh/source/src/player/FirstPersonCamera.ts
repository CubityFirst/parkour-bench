import * as THREE from 'three';
import { PlayerController } from './PlayerController';
import { PHYS } from './PlayerPhysics';

export type MotionSetting = 'full' | 'reduced';

/**
 * First-person camera rig: smooth eye height, subtle head bob, speed FOV,
 * strafe/wall-run roll, landing dip and vault pitch. All amplitudes scale
 * down (or off) with the "reduced motion" accessibility setting.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  bobPhase = 0;

  private eye = PHYS.eyeStand;
  private roll = 0;
  private fov = 75;
  private dip = 0;
  private dipVel = 0;
  private bobX = 0;
  private bobY = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(75, aspect, 0.05, 900);
    this.camera.rotation.order = 'YXZ';
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Landing impact feedback (called from player events). */
  kick(impact: number): void {
    this.dipVel -= Math.min(impact, 18) * 0.022;
  }

  takeoff(): void {
    this.dipVel += 0.35;
  }

  update(dt: number, player: PlayerController, motion: MotionSetting, active: boolean): void {
    const scale = motion === 'full' ? 1 : 0.25;
    const speed = player.speed;

    // Eye height follows slide / stand smoothly.
    const eyeTarget = player.eyeHeight;
    this.eye += (eyeTarget - this.eye) * Math.min(1, 12 * dt);

    // Head bob while grounded and moving.
    const bobbing = active && player.onGround && player.state === 'ground' && speed > 0.6;
    if (bobbing) this.bobPhase += dt * (5.2 + speed * 0.62);
    const amp = bobbing ? 0.032 * Math.min(speed / PHYS.sprintSpeed, 1.15) * scale : 0;
    this.bobY += (Math.sin(this.bobPhase * 2) * amp - this.bobY) * Math.min(1, 14 * dt);
    this.bobX += (Math.cos(this.bobPhase) * amp * 0.55 - this.bobX) * Math.min(1, 14 * dt);

    // Roll: strafe lean + wall-run tilt toward the wall + slide lean.
    let rollTarget = 0;
    if (active) {
      const strafe = (player.vel.x * player.rightDir.x + player.vel.z * player.rightDir.z) / PHYS.sprintSpeed;
      rollTarget -= strafe * 0.022 * scale;
      if (player.state === 'wallrun') rollTarget -= player.wallSide * 0.17 * scale;
      if (player.state === 'slide') rollTarget += 0.03 * scale;
    }
    this.roll += (rollTarget - this.roll) * Math.min(1, 9 * dt);

    // Speed-dependent FOV.
    const speedFov = Math.pow(Math.max(0, Math.min(1, (speed - 3.5) / (PHYS.sprintSpeed - 3.5))), 1.4);
    let fovTarget = 75 + speedFov * (motion === 'full' ? 13 : 5);
    if (player.state === 'wallrun') fovTarget += 4 * scale;
    this.fov += (fovTarget - this.fov) * Math.min(1, 6 * dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // Landing dip spring.
    this.dipVel += (-this.dip * 110 - this.dipVel * 13) * dt;
    this.dip += this.dipVel * dt;
    this.dip = Math.max(-0.28, Math.min(0.12, this.dip));

    // Vault / mantle pitch nod.
    let pitchOffset = 0;
    if (player.state === 'vault') pitchOffset = -Math.sin(Math.PI * player.animProgress) * 0.14 * scale;
    if (player.state === 'mantle') pitchOffset = -Math.sin(Math.PI * player.animProgress) * 0.2 * scale;

    const p = player.pos;
    this.camera.position.set(
      p.x + player.rightDir.x * this.bobX,
      p.y + this.eye + this.bobY + this.dip * scale,
      p.z + player.rightDir.z * this.bobX,
    );
    this.camera.rotation.set(player.pitch + pitchOffset, player.yaw, this.roll);
  }
}
