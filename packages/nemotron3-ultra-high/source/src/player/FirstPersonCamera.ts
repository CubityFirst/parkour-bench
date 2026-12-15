import * as THREE from 'three';
import { PlayerPhysics, PlayerState } from './PlayerPhysics';

export interface CameraConfig {
  baseFov: number;
  sprintFov: number;
  fovLerpSpeed: number;
  mouseSensitivity: number;
  headBobFrequency: number;
  headBobAmplitude: number;
  sprintHeadBobMultiplier: number;
  landingBobAmount: number;
  landingBobDuration: number;
  rollAmount: number;
  rollLerpSpeed: number;
  wallRunTiltAmount: number;
  wallRunTiltLerpSpeed: number;
  vaultPitchAmount: number;
  vaultPitchDuration: number;
  slideHeightLerpSpeed: number;
  reducedMotion: boolean;
}

export const DEFAULT_CAMERA_CONFIG: CameraConfig = {
  baseFov: 75,
  sprintFov: 90,
  fovLerpSpeed: 8,
  mouseSensitivity: 0.002,
  headBobFrequency: 8,
  headBobAmplitude: 0.02,
  sprintHeadBobMultiplier: 1.5,
  landingBobAmount: 0.15,
  landingBobDuration: 0.3,
  rollAmount: 0.08,
  rollLerpSpeed: 10,
  wallRunTiltAmount: 0.25,
  wallRunTiltLerpSpeed: 8,
  vaultPitchAmount: -0.3,
  vaultPitchDuration: 0.4,
  slideHeightLerpSpeed: 10,
  reducedMotion: false
};

export class FirstPersonCamera {
  private camera: THREE.PerspectiveCamera;
  private config: CameraConfig;
  private playerPhysics: PlayerPhysics;

  private yaw: number = 0;
  private pitch: number = 0;
  private roll: number = 0;
  private targetRoll: number = 0;

  private headBobTimer: number = 0;
  private headBobOffset: THREE.Vector3 = new THREE.Vector3();

  private landingBobTimer: number = 0;
  private landingBobAmount: number = 0;
  private wasGrounded: boolean = true;

  private wallRunTilt: number = 0;
  private targetWallRunTilt: number = 0;

  private vaultPitchTimer: number = 0;
  private vaultPitchAmount: number = 0;

  private fov: number;
  private targetFov: number;

  private previousVelocity: THREE.Vector3 = new THREE.Vector3();

  constructor(camera: THREE.PerspectiveCamera, playerPhysics: PlayerPhysics, config: CameraConfig = DEFAULT_CAMERA_CONFIG) {
    this.camera = camera;
    this.playerPhysics = playerPhysics;
    this.config = config;
    this.fov = config.baseFov;
    this.targetFov = config.baseFov;
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
  }

  public update(dt: number): void {
    this.updateFov(dt);
    this.updateHeadBob(dt);
    this.updateLandingBob(dt);
    this.updateRoll(dt);
    this.updateWallRunTilt(dt);
    this.updateVaultPitch(dt);
    this.updateCameraTransform();
    this.wasGrounded = this.playerPhysics.isOnGround();
  }

  public onMouseMove(deltaX: number, deltaY: number): void {
    if (this.config.reducedMotion) return;
    
    this.yaw -= deltaX * this.config.mouseSensitivity;
    this.pitch -= deltaY * this.config.mouseSensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
  }

  public setMouseSensitivity(sensitivity: number): void {
    this.config.mouseSensitivity = sensitivity;
  }

  public setReducedMotion(enabled: boolean): void {
    this.config.reducedMotion = enabled;
  }

  private updateFov(dt: number): void {
    const speed = this.playerPhysics.getHorizontalSpeed();
    const maxSpeed = this.playerPhysics.getConfig().sprintSpeed;
    const sprintRatio = THREE.MathUtils.clamp(speed / maxSpeed, 0, 1);
    
    this.targetFov = THREE.MathUtils.lerp(this.config.baseFov, this.config.sprintFov, sprintRatio);
    this.fov = THREE.MathUtils.lerp(this.fov, this.targetFov, this.config.fovLerpSpeed * dt);
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
  }

  private updateHeadBob(dt: number): void {
    if (this.config.reducedMotion) {
      this.headBobOffset.set(0, 0, 0);
      return;
    }

    const speed = this.playerPhysics.getHorizontalSpeed();
    const state = this.playerPhysics.getState();
    
    if (speed > 0.5 && (state === PlayerState.WALKING || state === PlayerState.SPRINTING || state === PlayerState.SLIDING)) {
      const frequency = this.config.headBobFrequency * (state === PlayerState.SPRINTING ? this.config.sprintHeadBobMultiplier : 1);
      const amplitude = this.config.headBobAmplitude * (state === PlayerState.SPRINTING ? this.config.sprintHeadBobMultiplier : 1) * (state === PlayerState.SLIDING ? 0.3 : 1);
      
      this.headBobTimer += dt * frequency * (speed / this.playerPhysics.getConfig().walkSpeed);
      
      this.headBobOffset.x = Math.sin(this.headBobTimer) * amplitude * 0.5;
      this.headBobOffset.y = Math.abs(Math.sin(this.headBobTimer * 2)) * amplitude;
      this.headBobOffset.z = 0;
    } else {
      this.headBobTimer = 0;
      this.headBobOffset.lerp(new THREE.Vector3(0, 0, 0), 10 * dt);
    }
  }

  private updateLandingBob(dt: number): void {
    if (this.config.reducedMotion) return;

    const isGrounded = this.playerPhysics.isOnGround();
    const velocity = this.playerPhysics.getVelocity();
    
    if (!this.wasGrounded && isGrounded && velocity.y < -5) {
      this.landingBobTimer = this.config.landingBobDuration;
      this.landingBobAmount = this.config.landingBobAmount * Math.min(Math.abs(velocity.y) / 20, 1);
    }

    if (this.landingBobTimer > 0) {
      this.landingBobTimer -= dt;
      const progress = 1 - this.landingBobTimer / this.config.landingBobDuration;
      const eased = Math.sin(progress * Math.PI);
      this.headBobOffset.y -= eased * this.landingBobAmount;
    }
  }

  private updateRoll(dt: number): void {
    if (this.config.reducedMotion) {
      this.roll = 0;
      return;
    }

    const velocity = this.playerPhysics.getVelocity();
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const lateralSpeed = velocity.dot(right);
    const maxSpeed = this.playerPhysics.getConfig().sprintSpeed;
    
    this.targetRoll = THREE.MathUtils.clamp(-lateralSpeed / maxSpeed, -1, 1) * this.config.rollAmount;
    this.roll = THREE.MathUtils.lerp(this.roll, this.targetRoll, this.config.rollLerpSpeed * dt);
  }

  private updateWallRunTilt(dt: number): void {
    if (this.config.reducedMotion) {
      this.wallRunTilt = 0;
      return;
    }

    const state = this.playerPhysics.getState();
    if (state === PlayerState.WALL_RUNNING_LEFT) {
      this.targetWallRunTilt = this.config.wallRunTiltAmount;
    } else if (state === PlayerState.WALL_RUNNING_RIGHT) {
      this.targetWallRunTilt = -this.config.wallRunTiltAmount;
    } else {
      this.targetWallRunTilt = 0;
    }

    this.wallRunTilt = THREE.MathUtils.lerp(this.wallRunTilt, this.targetWallRunTilt, this.config.wallRunTiltLerpSpeed * dt);
  }

  private updateVaultPitch(dt: number): void {
    if (this.config.reducedMotion) {
      this.vaultPitchAmount = 0;
      return;
    }

    const state = this.playerPhysics.getState();
    if (state === PlayerState.VAULTING) {
      if (this.vaultPitchTimer === 0) {
        this.vaultPitchTimer = this.config.vaultPitchDuration;
      }
      this.vaultPitchTimer -= dt;
      const progress = 1 - this.vaultPitchTimer / this.config.vaultPitchDuration;
      const eased = Math.sin(progress * Math.PI);
      this.vaultPitchAmount = eased * this.config.vaultPitchAmount;
    } else {
      this.vaultPitchTimer = 0;
      this.vaultPitchAmount = THREE.MathUtils.lerp(this.vaultPitchAmount, 0, 10 * dt);
    }
  }

  private updateCameraTransform(): void {
    const playerPos = this.playerPhysics.getPosition();
    const cameraHeight = this.playerPhysics.getCameraHeight();
    
    this.camera.position.set(
      playerPos.x + this.headBobOffset.x,
      playerPos.y + cameraHeight + this.headBobOffset.y,
      playerPos.z + this.headBobOffset.z
    );

    const euler = new THREE.Euler(this.pitch + this.vaultPitchAmount, this.yaw, this.roll + this.wallRunTilt, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
  }

  public getYaw(): number {
    return this.yaw;
  }

  public getPitch(): number {
    return this.pitch;
  }

  public setYaw(yaw: number): void {
    this.yaw = yaw;
  }

  public setPitch(pitch: number): void {
    this.pitch = THREE.MathUtils.clamp(pitch, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
  }

  public getDirection(): THREE.Vector3 {
    const direction = new THREE.Vector3();
    this.camera.getWorldDirection(direction);
    return direction;
  }

  public getRight(): THREE.Vector3 {
    const right = new THREE.Vector3();
    right.setFromMatrixColumn(this.camera.matrix, 0);
    right.y = 0;
    right.normalize();
    return right;
  }

  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  public reset(): void {
    this.headBobTimer = 0;
    this.headBobOffset.set(0, 0, 0);
    this.landingBobTimer = 0;
    this.landingBobAmount = 0;
    this.roll = 0;
    this.targetRoll = 0;
    this.wallRunTilt = 0;
    this.targetWallRunTilt = 0;
    this.vaultPitchTimer = 0;
    this.vaultPitchAmount = 0;
    this.fov = this.config.baseFov;
    this.targetFov = this.config.baseFov;
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
    this.wasGrounded = true;
  }
}