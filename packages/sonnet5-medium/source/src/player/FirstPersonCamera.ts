import * as THREE from 'three';
import { PhysicsEvents, PlayerPhysics } from './PlayerPhysics';
import { InputState } from './PlayerController';

const BASE_FOV = 75;
const SPRINT_FOV_BONUS = 10;
const WALL_RUN_FOV_BONUS = 6;

const PITCH_LIMIT = Math.PI / 2 - 0.05;

export class FirstPersonCamera {
  yaw = 0;
  pitch = 0;
  private bobTime = 0;
  private landingDip = 0;
  private vaultKick = 0;
  private currentFov = BASE_FOV;
  private currentRoll = 0;
  private currentEyeOffset: number;
  private wallTilt = 0;

  reduceMotion = false;

  constructor(public camera: THREE.PerspectiveCamera, eyeHeight: number) {
    this.currentEyeOffset = eyeHeight;
  }

  setLook(dx: number, dy: number, sensitivity: number) {
    const s = 0.0022 * sensitivity;
    this.yaw -= dx * s;
    this.pitch -= dy * s;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch));
  }

  notifyEvents(events: PhysicsEvents) {
    if (events.landed) this.landingDip = 1;
    if (events.jumped) this.landingDip = Math.max(this.landingDip, -0.4);
    if (events.vaulted) this.vaultKick = 1;
  }

  update(dt: number, physics: PlayerPhysics, input: InputState, feetPosition: THREE.Vector3) {
    const speed = physics.horizontalSpeed;
    const moving = speed > 0.3 && physics.grounded && !physics.sliding;

    // --- Head bob ---
    const reduce = this.reduceMotion ? 0.35 : 1;
    if (moving) {
      const bobSpeed = input.sprint ? 14 : 9;
      this.bobTime += dt * bobSpeed * Math.min(1.4, speed / 6);
    } else {
      this.bobTime += dt * 2;
    }
    const bobAmount = (moving ? 0.045 : 0.012) * reduce;
    const bobY = Math.sin(this.bobTime) * bobAmount;
    const bobX = Math.cos(this.bobTime * 0.5) * bobAmount * 0.6;

    // --- Target eye height (smoothed for slide transitions) ---
    const targetEye = physics.eyeHeight;
    const eyeLerp = 1 - Math.pow(0.001, dt);
    this.currentEyeOffset += (targetEye - this.currentEyeOffset) * eyeLerp;

    // --- Landing dip recovery ---
    this.landingDip += (0 - this.landingDip) * Math.min(1, dt * 8);
    // --- Vault kick recovery ---
    this.vaultKick += (0 - this.vaultKick) * Math.min(1, dt * 6);

    // --- Strafe roll ---
    let strafe = 0;
    if (input.right) strafe += 1;
    if (input.left) strafe -= 1;
    const targetRoll = -strafe * 0.035 * reduce;
    this.currentRoll += (targetRoll - this.currentRoll) * Math.min(1, dt * 6);

    // --- Wall run tilt ---
    const targetWallTilt = physics.wallRunning !== 0 ? -physics.wallRunning * 0.14 * reduce : 0;
    this.wallTilt += (targetWallTilt - this.wallTilt) * Math.min(1, dt * 8);

    // --- FOV based on speed / wall run ---
    let targetFov = BASE_FOV;
    if (input.sprint && physics.grounded && speed > 6) {
      targetFov += SPRINT_FOV_BONUS * Math.min(1, (speed - 6) / 4);
    }
    if (physics.wallRunning !== 0) targetFov += WALL_RUN_FOV_BONUS;
    this.currentFov += (targetFov - this.currentFov) * Math.min(1, dt * 5);
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();

    // --- Compose camera transform ---
    const dipOffset = this.landingDip * -0.12 * reduce;
    this.camera.position.set(
      feetPosition.x + bobX,
      feetPosition.y + this.currentEyeOffset + bobY + dipOffset,
      feetPosition.z
    );

    const vaultPitchKick = this.vaultKick * 0.08 * reduce;
    const euler = new THREE.Euler(this.pitch - vaultPitchKick, this.yaw, this.currentRoll + this.wallTilt, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
  }

  getForward(): THREE.Vector3 {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }
}
