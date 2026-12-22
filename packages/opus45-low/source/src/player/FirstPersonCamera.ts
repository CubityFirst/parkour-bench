import * as THREE from 'three';
import { PlayerPhysicsState } from './PlayerPhysics';

export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera;

  private yaw = 0;
  private pitch = 0;
  private targetFov = 75;
  private currentFov = 75;
  private roll = 0;
  private targetRoll = 0;
  private headBob = 0;
  private headBobTimer = 0;
  private landingImpact = 0;
  private slideOffset = 0;
  private vaultPitch = 0;

  private baseFov = 75;
  private maxFov = 95;
  private sensitivity = 0.002;
  private cameraMotionEnabled = true;

  constructor() {
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
  }

  setSensitivity(value: number): void {
    this.sensitivity = 0.001 + value * 0.004;
  }

  setCameraMotion(enabled: boolean): void {
    this.cameraMotionEnabled = enabled;
  }

  handleMouseMove(movementX: number, movementY: number): void {
    this.yaw -= movementX * this.sensitivity;
    this.pitch -= movementY * this.sensitivity;
    this.pitch = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, this.pitch));
  }

  update(dt: number, physicsState: PlayerPhysicsState, input: { right: number }): void {
    const speed = Math.sqrt(
      physicsState.velocity.x ** 2 + physicsState.velocity.z ** 2
    );

    this.targetFov = this.baseFov + (speed / 12) * (this.maxFov - this.baseFov);
    this.currentFov += (this.targetFov - this.currentFov) * Math.min(1, dt * 8);
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();

    if (this.cameraMotionEnabled) {
      if (physicsState.grounded && speed > 2) {
        this.headBobTimer += dt * speed * 0.8;
        const bobAmount = physicsState.sliding ? 0.02 : 0.04;
        this.headBob = Math.sin(this.headBobTimer) * bobAmount * (speed / 12);
      } else {
        this.headBob *= 0.9;
      }

      this.targetRoll = -input.right * 0.03;

      if (physicsState.wallRunning) {
        this.targetRoll = physicsState.wallRunSide === 'left' ? 0.15 : -0.15;
      }

      this.roll += (this.targetRoll - this.roll) * Math.min(1, dt * 8);

      if (physicsState.sliding) {
        this.slideOffset += (0.5 - this.slideOffset) * Math.min(1, dt * 10);
      } else {
        this.slideOffset += (0 - this.slideOffset) * Math.min(1, dt * 10);
      }

      if (physicsState.vaulting) {
        this.vaultPitch = Math.sin(physicsState.vaultProgress * Math.PI) * 0.2;
      } else {
        this.vaultPitch *= 0.8;
      }

      this.landingImpact *= 0.9;
    } else {
      this.headBob = 0;
      this.roll = 0;
      this.slideOffset = 0;
      this.vaultPitch = 0;
      this.landingImpact = 0;
    }

    const eyeHeight = physicsState.sliding ? 0.6 : 1.6;
    const targetY = physicsState.position.y + eyeHeight - this.slideOffset * 0.3;

    this.camera.position.set(
      physicsState.position.x,
      targetY + this.headBob - this.landingImpact,
      physicsState.position.z
    );

    const euler = new THREE.Euler(
      this.pitch + this.vaultPitch,
      this.yaw,
      this.roll,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(euler);
  }

  applyLandingImpact(speed: number): void {
    if (this.cameraMotionEnabled) {
      this.landingImpact = Math.min(0.2, Math.abs(speed) * 0.02);
    }
  }

  getYaw(): number {
    return this.yaw;
  }

  getPitch(): number {
    return this.pitch;
  }

  getForward(): THREE.Vector3 {
    const forward = new THREE.Vector3(0, 0, -1);
    forward.applyQuaternion(this.camera.quaternion);
    forward.y = 0;
    forward.normalize();
    return forward;
  }

  resize(): void {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }
}
