import * as THREE from 'three';
import type { Settings } from '../game/GameState.js';

const DEG2RAD = Math.PI / 180;
const STAND_EYE = 1.65;   // eye height from feet when standing
const SLIDE_EYE = 0.55;   // eye height from feet when sliding

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;

  pitch = 0;   // up/down in radians
  yaw = 0;     // left/right in radians

  private currentEye = STAND_EYE;
  private targetEye = STAND_EYE;
  private currentRoll = 0;
  private targetRoll = 0;
  private currentFOV = 75;
  private targetFOV = 75;
  private bobTimer = 0;
  private bobX = 0;
  private bobY = 0;
  private landBob = 0;    // transient landing impact
  private vaultBob = 0;

  constructor() {
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 2000);
  }

  resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  applyMouseDelta(dx: number, dy: number, settings: Settings) {
    const sens = settings.mouseSensitivity * 0.001;
    this.yaw -= dx * sens;
    this.pitch -= dy * sens;
    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
  }

  update(
    dt: number,
    playerFeet: THREE.Vector3,
    speed: number,
    isGrounded: boolean,
    isSliding: boolean,
    isSprinting: boolean,
    isWallRunning: boolean,
    wallSide: 'left' | 'right' | null,
    landImpact: number,
    isVaulting: boolean,
    settings: Settings
  ) {
    const reduced = settings.reducedCameraMotion;

    // Eye height
    this.targetEye = isSliding ? SLIDE_EYE : STAND_EYE;
    this.currentEye += (this.targetEye - this.currentEye) * Math.min(1, dt * 12);

    // FOV: increases with speed
    const baseF = 75;
    const sprintBonus = isSprinting ? 8 : 0;
    this.targetFOV = Math.min(90, baseF + sprintBonus + (speed > 8 ? (speed - 8) * 2 : 0));
    this.currentFOV += (this.targetFOV - this.currentFOV) * Math.min(1, dt * 6);
    this.camera.fov = this.currentFOV;
    this.camera.updateProjectionMatrix();

    // Camera roll (strafe/wall-run)
    if (isWallRunning && wallSide && !reduced) {
      this.targetRoll = wallSide === 'right' ? -10 * DEG2RAD : 10 * DEG2RAD;
    } else {
      this.targetRoll = 0;
    }
    this.currentRoll += (this.targetRoll - this.currentRoll) * Math.min(1, dt * 8);

    // Head bob
    if (!reduced && isGrounded && speed > 1) {
      const bobRate = isSprinting ? 2.4 : 1.4;
      this.bobTimer += dt * bobRate * Math.PI * 2;
      const amount = isSprinting ? 0.04 : 0.02;
      this.bobY = Math.abs(Math.sin(this.bobTimer)) * amount;
      this.bobX = Math.sin(this.bobTimer * 0.5) * amount * 0.5;
    } else {
      this.bobTimer = 0;
      this.bobY *= (1 - dt * 8);
      this.bobX *= (1 - dt * 8);
    }

    // Landing impact
    if (landImpact > 0 && !reduced) {
      this.landBob = Math.min(0.1, landImpact * 0.004);
    }
    this.landBob *= (1 - dt * 15);

    // Vault camera dip
    if (isVaulting && !reduced) {
      this.vaultBob = 0.08;
    }
    this.vaultBob *= (1 - dt * 10);

    // Build Euler rotation: yaw → pitch → roll
    const euler = new THREE.Euler(
      this.pitch,
      this.yaw,
      this.currentRoll,
      'YXZ'
    );

    this.camera.position.set(
      playerFeet.x + this.bobX,
      playerFeet.y + this.currentEye + this.bobY - this.landBob - this.vaultBob,
      playerFeet.z
    );
    this.camera.rotation.copy(euler);
  }

  // Returns forward direction (horizontal, yaw only)
  getForward(): THREE.Vector3 {
    return new THREE.Vector3(
      -Math.sin(this.yaw),
      0,
      -Math.cos(this.yaw)
    ).normalize();
  }

  getRight(): THREE.Vector3 {
    return new THREE.Vector3(
      Math.cos(this.yaw),
      0,
      -Math.sin(this.yaw)
    ).normalize();
  }
}
