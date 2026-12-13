import * as THREE from 'three';
import { MOVE } from './PlayerPhysics';
import { type Vec3 } from '../world/CollisionWorld';

/** Read-only view of the player that the camera needs. */
export interface CameraSource {
  position: Vec3;
  height: number;
  velocity: Vec3;
  onGround: boolean;
  yaw: number;
  pitch: number;
  wallNormal: { x: number; z: number };
  wallRunning: boolean;
  /** Vault/mantle progress 0..1, or -1 when idle. */
  vaultProgress: number;
}

const BASE_FOV = 74;

/**
 * First-person camera with subtle, speed-aware feedback: head bob, speed FOV, strafe roll,
 * wall-run tilt, landing dip, takeoff kick and a vault lift. `motion` scales all of it, so
 * "Reduce camera motion" keeps the cues but calms them down.
 */
export class FirstPersonCamera {
  readonly camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.05, 1200);
  private readonly hands = new THREE.Group();
  private eyeY = 1.6;
  private initialised = false;
  private fov = BASE_FOV;
  private roll = 0;
  private bobPhase = 0;
  private bobAmount = 0;
  private landKick = 0;
  private jumpKick = 0;

  constructor() {
    const material = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.7 });
    const armGeometry = new THREE.BoxGeometry(0.13, 0.12, 0.34);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(armGeometry, material);
      arm.position.set(side * 0.22, 0, 0);
      this.hands.add(arm);
    }
    this.hands.position.set(0, -0.42, -0.55);
    this.hands.visible = false;
    this.camera.add(this.hands);
  }

  onLand(impact: number, motion: number): void {
    this.landKick = Math.min(0.14, impact * 0.012) * motion;
  }

  onJump(motion: number): void {
    this.jumpKick = 0.035 * motion;
  }

  update(dt: number, src: CameraSource, motion: number): void {
    const hs = Math.hypot(src.velocity.x, src.velocity.z);
    const rightX = Math.cos(src.yaw);
    const rightZ = -Math.sin(src.yaw);
    const sprintFactor = Math.min(1, Math.max(0, (hs - MOVE.walkSpeed) / (MOVE.sprintSpeed - MOVE.walkSpeed)));

    // Eye height follows the collision body, so sliding lowers the view.
    const targetEye = src.height - MOVE.eyeOffset;
    if (!this.initialised) {
      this.eyeY = targetEye;
      this.initialised = true;
    }
    this.eyeY += (targetEye - this.eyeY) * (1 - Math.exp(-16 * dt));

    // Head bob, only while grounded and moving.
    const moving = src.onGround && hs > 0.8;
    if (moving) this.bobPhase += dt * (3.2 + hs * 0.9);
    const targetBob = moving ? (0.022 + 0.018 * sprintFactor) * motion : 0;
    this.bobAmount += (targetBob - this.bobAmount) * (1 - Math.exp(-8 * dt));
    const bobY = Math.sin(this.bobPhase * 2) * this.bobAmount;
    const bobX = Math.cos(this.bobPhase) * this.bobAmount * 0.6;

    this.landKick *= Math.exp(-9 * dt);
    this.jumpKick *= Math.exp(-12 * dt);

    // Roll: a slight lean while strafing, and a tilt toward the wall while wall running.
    const lateral = src.velocity.x * rightX + src.velocity.z * rightZ;
    const wallTilt = src.wallRunning
      ? (src.wallNormal.x * rightX + src.wallNormal.z * rightZ) * 0.11
      : 0;
    const targetRoll = (Math.max(-0.035, Math.min(0.035, -lateral * 0.0045)) + wallTilt) * motion;
    this.roll += (targetRoll - this.roll) * (1 - Math.exp(-10 * dt));

    // Speed-dependent FOV.
    const fovTarget = BASE_FOV + sprintFactor * 12 * (0.4 + 0.6 * motion);
    this.fov += (fovTarget - this.fov) * (1 - Math.exp(-4 * dt));
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    const vaultLift = src.vaultProgress >= 0 ? Math.sin(Math.PI * src.vaultProgress) * 0.14 * motion : 0;
    this.camera.position.set(
      src.position.x + rightX * bobX,
      src.position.y + this.eyeY + bobY - this.landKick + vaultLift,
      src.position.z + rightZ * bobX,
    );
    this.camera.rotation.set(src.pitch + this.jumpKick, src.yaw, this.roll, 'YXZ');

    // Simple hands appear only while vaulting or mantling, low in the view.
    const v = src.vaultProgress;
    this.hands.visible = v >= 0;
    if (v >= 0) {
      const k = Math.sin(Math.PI * v);
      this.hands.position.set(0, -0.42 + k * 0.18, -0.55 - k * 0.2);
    }
  }
}
