import * as THREE from 'three';
import { PlayerState, SLIDING_EYE, SPRINT_SPEED, STANDING_EYE } from './PlayerPhysics';

export class FirstPersonCamera {
  public camera: THREE.PerspectiveCamera;
  public sensitivity = 0.0022;
  public reducedMotion = false;

  private currentEyeHeight = STANDING_EYE;
  private currentRoll = 0;
  private currentFov = 78;
  private bobPhase = 0;
  private landingDip = 0;
  private euler = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(78, aspect, 0.08, 1200);
  }

  public resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public applyMouseLook(state: PlayerState, dx: number, dy: number): void {
    state.yaw -= dx * this.sensitivity;
    state.pitch -= dy * this.sensitivity;
    const maxPitch = Math.PI * 0.47;
    state.pitch = THREE.MathUtils.clamp(state.pitch, -maxPitch, maxPitch);
  }

  public update(state: PlayerState, strafeInput: number, dt: number): void {
    const motionScale = this.reducedMotion ? 0.2 : 1.0;

    // 1. Smooth eye height (standing vs sliding)
    const targetEye = state.sliding ? SLIDING_EYE : STANDING_EYE;
    this.currentEyeHeight = THREE.MathUtils.lerp(
      this.currentEyeHeight,
      targetEye,
      Math.min(1, 14 * dt)
    );

    // 2. Landing impact dip
    if (state.landingImpact > 0.01) {
      this.landingDip = Math.max(this.landingDip, state.landingImpact * 0.16 * motionScale);
      state.landingImpact = 0;
    }
    this.landingDip = THREE.MathUtils.lerp(this.landingDip, 0, Math.min(1, 10 * dt));

    // 3. Subtle walking / sprinting head bob
    let bobY = 0;
    let bobX = 0;
    if (state.grounded && !state.sliding && state.horizontalSpeed > 1.2) {
      const speedFactor = THREE.MathUtils.clamp(state.horizontalSpeed / SPRINT_SPEED, 0.2, 1.15);
      this.bobPhase += dt * (8.5 + speedFactor * 4.5);
      bobY = Math.sin(this.bobPhase * 2) * 0.038 * speedFactor * motionScale;
      bobX = Math.cos(this.bobPhase) * 0.022 * speedFactor * motionScale;
    } else {
      this.bobPhase = 0;
    }

    // 4. Camera roll (wall-run tilt + subtle strafe tilt + vault tilt)
    let targetRoll = 0;
    if (state.wallRunning && state.wallRunSide) {
      // Tilt away from wall slightly so it feels dynamic like Mirror's Edge
      targetRoll = (state.wallRunSide === 'right' ? 0.19 : -0.19) * (this.reducedMotion ? 0.45 : 1.0);
    } else if (state.vaulting) {
      targetRoll = -0.07 * motionScale;
    } else if (state.sliding) {
      targetRoll = 0.05 * motionScale;
    } else {
      targetRoll = -strafeInput * 0.025 * motionScale;
    }
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, Math.min(1, 11 * dt));

    // 5. Speed-dependent FOV
    const speedRatio = THREE.MathUtils.clamp((state.horizontalSpeed - 6.0) / 6.0, 0, 1);
    const targetFov = 78 + speedRatio * (this.reducedMotion ? 3.5 : 10.5) + (state.sliding ? 3.0 * motionScale : 0);
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, Math.min(1, 7 * dt));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // 6. Apply transform
    const rightX = Math.cos(state.yaw);
    const rightZ = -Math.sin(state.yaw);

    this.camera.position.set(
      state.position.x + rightX * bobX,
      state.position.y + this.currentEyeHeight + bobY - this.landingDip,
      state.position.z + rightZ * bobX
    );

    const vaultPitchOffset = state.vaulting ? -0.08 * motionScale : 0;
    this.euler.set(state.pitch + vaultPitchOffset, state.yaw, this.currentRoll, 'YXZ');
    this.camera.quaternion.setFromEuler(this.euler);
  }
}
