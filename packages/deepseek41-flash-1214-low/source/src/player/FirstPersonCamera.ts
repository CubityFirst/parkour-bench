import * as THREE from 'three';

export interface CameraFrameState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  onGround: boolean;
  sliding: boolean;
  eyeTarget: number;
  wallRunActive: boolean;
  wallRunSide: 1 | -1;
  sprinting: boolean;
  vaultProgress: number | null;
  mantleProgress: number | null;
}

const BASE_FOV = 78;
const LOOK_SENSITIVITY = 0.00215;
const MAX_PITCH = 1.42;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function wrapAngle(angle: number): number {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

/**
 * Owns the first-person camera's look angles and all procedural motion:
 * speed FOV, head bob, strafe lean, wall-run tilt, landing spring, slide eye
 * height and vault/mantle body language. Functional height changes stay full
 * strength in reduced-motion mode; decorative motion is scaled down.
 */
export class FirstPersonCamera {
  yaw = 0;
  pitch = 0;
  targetYaw = 0;
  targetPitch = 0;
  sensitivity = 1;
  reducedMotion = false;

  private eyeHeight = 1.64;
  private bobPhase = 0;
  private roll = 0;
  private fov = BASE_FOV;
  private landingOffset = 0;
  private landingVel = 0;
  private pitchKick = 0;

  constructor(readonly camera: THREE.PerspectiveCamera) {}

  reset(yaw: number, eyeHeight = 1.64): void {
    this.yaw = yaw;
    this.targetYaw = yaw;
    this.pitch = 0;
    this.targetPitch = 0;
    this.eyeHeight = eyeHeight;
    this.bobPhase = 0;
    this.roll = 0;
    this.fov = BASE_FOV;
    this.landingOffset = 0;
    this.landingVel = 0;
    this.pitchKick = 0;
    this.camera.fov = BASE_FOV;
    this.camera.updateProjectionMatrix();
  }

  setYaw(yaw: number): void {
    this.yaw = wrapAngle(yaw);
    this.targetYaw = this.yaw;
    this.pitch = 0;
    this.targetPitch = 0;
  }

  /** Mouse delta in pixels. */
  addLook(dx: number, dy: number): void {
    const scale = LOOK_SENSITIVITY * this.sensitivity;
    this.targetYaw -= dx * scale;
    this.targetPitch -= dy * scale;
    this.targetPitch = clamp(this.targetPitch, -MAX_PITCH, MAX_PITCH);
    // Keep both angles bounded without changing the current smoothed value.
    const wrapped = wrapAngle(this.targetYaw);
    const delta = wrapped - this.targetYaw;
    this.targetYaw = wrapped;
    this.yaw += delta;
  }

  onJump(): void {
    const m = this.motionScale();
    this.pitchKick += 0.018 * m;
  }

  onWallJump(): void {
    const m = this.motionScale();
    this.pitchKick += 0.024 * m;
  }

  onLand(impact: number): void {
    const m = this.motionScale();
    const strength = clamp(impact * 0.082, 0.22, 2.2);
    this.landingVel -= strength * m;
    this.pitchKick -= clamp(impact * 0.0038, 0.008, 0.045) * m;
  }

  private motionScale(): number {
    return this.reducedMotion ? 0.3 : 1;
  }

  update(dt: number, state: CameraFrameState): void {
    const motion = this.motionScale();
    const speed = Math.hypot(state.velocity.x, state.velocity.z);

    // Smooth mouse look.
    const lookFactor = 1 - Math.exp(-34 * dt);
    this.yaw += (this.targetYaw - this.yaw) * lookFactor;
    this.pitch += (this.targetPitch - this.pitch) * lookFactor;

    // Camera height (slide / stand) is functional and always full strength.
    const eyeFactor = 1 - Math.exp(-13 * dt);
    this.eyeHeight += (state.eyeTarget - this.eyeHeight) * eyeFactor;

    // Head bob tied to ground speed.
    const bobActive = state.onGround && !state.sliding && speed > 0.6;
    if (bobActive) {
      this.bobPhase += dt * (speed * 1.05 + 2.0);
    }
    const speedFactor = clamp(speed / 7.5, 0, 1.35);
    const bobAmp = (state.sprinting ? 0.036 : 0.024) * motion * speedFactor;
    const bobY = bobActive ? Math.sin(this.bobPhase * 2) * bobAmp : 0;
    const bobX = bobActive ? Math.sin(this.bobPhase) * bobAmp * 0.65 : 0;

    // Landing impact spring (slightly under-damped for a soft bounce).
    const springK = 165;
    const springDamp = 18;
    this.landingVel += (-this.landingOffset * springK - this.landingVel * springDamp) * dt;
    this.landingOffset += this.landingVel * dt;
    this.landingOffset = clamp(this.landingOffset, -0.34, 0.12);

    // One-shot pitch kick decays smoothly toward zero.
    this.pitchKick *= Math.exp(-11 * dt);

    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    // Roll: strafe lean + wall-run tilt + a little action body language.
    const localRightSpeed = state.velocity.x * rightX + state.velocity.z * rightZ;
    let targetRoll = -(localRightSpeed / 9.3) * 0.024 * motion;
    if (state.sliding) targetRoll *= 0.3;
    if (state.wallRunActive) {
      targetRoll = -state.wallRunSide * 0.17 * (this.reducedMotion ? 0.35 : 1);
    }

    let actionRoll = 0;
    let actionPitch = 0;
    if (state.vaultProgress !== null) {
      const p = state.vaultProgress;
      actionRoll = Math.sin(Math.PI * p) * 0.045 * motion;
      actionPitch = -Math.sin(Math.PI * p) * 0.035 * motion;
    } else if (state.mantleProgress !== null) {
      const p = state.mantleProgress;
      actionRoll = -Math.sin(Math.PI * p) * 0.035 * motion;
      actionPitch = Math.sin(Math.PI * p) * 0.04 * motion;
    }

    const rollFactor = 1 - Math.exp(-9 * dt);
    this.roll += (targetRoll + actionRoll - this.roll) * rollFactor;

    // Speed-dependent field of view.
    const speedT = clamp((speed - 5.6) / (9.3 - 5.6), 0, 1);
    let fovBoost = speedT * 8.5;
    if (state.wallRunActive) fovBoost += 2.0;
    if (state.sliding) fovBoost += 1.5;
    const fovScale = this.reducedMotion ? 0.35 : 1;
    const targetFov = BASE_FOV + fovBoost * fovScale;
    const fovFactor = 1 - Math.exp(-5 * dt);
    this.fov += (targetFov - this.fov) * fovFactor;
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.set(
      state.position.x + rightX * bobX,
      state.position.y + this.eyeHeight + this.landingOffset + bobY,
      state.position.z + rightZ * bobX,
    );
    this.camera.rotation.set(this.pitch + this.pitchKick + actionPitch, this.yaw, this.roll, 'YXZ');
  }
}
