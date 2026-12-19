import * as THREE from 'three';

export interface CameraFeedbackState {
  speed: number;
  maxSprintSpeed: number;
  grounded: boolean;
  strafeInput: number;
  isSliding: boolean;
  isWallRunning: boolean;
  wallRunSide: -1 | 1;
  isVaulting: boolean;
  vaultIsMantle: boolean;
  eyeOffset: number;
  reduceMotion: boolean;
}

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;

  private baseFov = 74;
  private currentFov = 74;
  private currentRoll = 0;
  private currentEyeOffset = 1.62;
  private bobTime = 0;
  private landingDip = 0;
  private landingDipVel = 0;
  private vaultKick = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.08, 650);
    this.camera.rotation.order = 'YXZ';
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  resetLook(yaw = 0, pitch = -0.04): void {
    this.yaw = yaw;
    this.pitch = pitch;
    this.currentRoll = 0;
    this.currentFov = this.baseFov;
    this.landingDip = 0;
    this.landingDipVel = 0;
    this.vaultKick = 0;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  }

  applyMouseDelta(dx: number, dy: number, sensitivity: number): void {
    const scale = 0.0021 * sensitivity;
    this.yaw -= dx * scale;
    this.pitch -= dy * scale;
    const maxPitch = Math.PI * 0.47;
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
  }

  triggerLanding(fallSpeed: number): void {
    const strength = Math.min(1, fallSpeed / 18);
    this.landingDipVel -= strength * 3.8;
  }

  triggerVault(): void {
    this.vaultKick = 1.0;
  }

  update(
    px: number,
    py: number,
    pz: number,
    state: CameraFeedbackState,
    dt: number
  ): void {
    const motionScale = state.reduceMotion ? 0.25 : 1.0;

    // Smooth eye height (standing <-> sliding)
    const eyeLerp = 1 - Math.exp(-15 * dt);
    this.currentEyeOffset += (state.eyeOffset - this.currentEyeOffset) * eyeLerp;

    // Dynamic FOV with speed
    const speedRatio = Math.max(0, Math.min(1.25, state.speed / state.maxSprintSpeed));
    const targetFov =
      this.baseFov +
      speedRatio * (state.isSliding ? 14 : 11) * (state.reduceMotion ? 0.35 : 1);
    const fovLerp = 1 - Math.exp(-9 * dt);
    this.currentFov += (targetFov - this.currentFov) * fovLerp;
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Camera roll: strafe tilt + wall-run lean
    let targetRoll = -state.strafeInput * 0.032 * motionScale;
    if (state.isWallRunning) {
      // Lean slightly away from wall for dramatic heroic feel
      targetRoll = state.wallRunSide * -0.19 * (state.reduceMotion ? 0.45 : 1);
    } else if (state.isSliding) {
      targetRoll += 0.035 * motionScale;
    }
    const rollLerp = 1 - Math.exp(-11 * dt);
    this.currentRoll += (targetRoll - this.currentRoll) * rollLerp;

    // Landing dip spring
    const springK = 140;
    const damping = 18;
    const acc = -springK * this.landingDip - damping * this.landingDipVel;
    this.landingDipVel += acc * dt;
    this.landingDip += this.landingDipVel * dt;

    // Vault kick decay
    this.vaultKick = Math.max(0, this.vaultKick - dt * 3.8);

    // Subtle head bob while running/sprinting on ground or wall
    let bobY = 0;
    let bobX = 0;
    if ((state.grounded || state.isWallRunning) && state.speed > 1.2 && !state.isSliding) {
      const freq = state.speed > 9.5 ? 11.8 : 8.5;
      this.bobTime += dt * freq;
      const amp = Math.min(1, state.speed / state.maxSprintSpeed) * 0.048 * motionScale;
      bobY = Math.sin(this.bobTime * 2) * amp;
      bobX = Math.cos(this.bobTime) * amp * 0.45;
    }

    // Position camera
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    this.camera.position.set(
      px + rightX * bobX,
      py + this.currentEyeOffset + bobY + this.landingDip * 0.14 * motionScale,
      pz + rightZ * bobX
    );

    const vaultPitch = state.isVaulting
      ? (state.vaultIsMantle ? -0.11 : -0.18) * Math.sin(this.vaultKick * Math.PI) * motionScale
      : 0;
    this.camera.rotation.set(this.pitch + vaultPitch, this.yaw, this.currentRoll);
  }
}
