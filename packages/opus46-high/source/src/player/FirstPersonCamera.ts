import * as THREE from 'three';

export type MotionLevel = 'full' | 'reduced' | 'minimal';

export interface PlayerCameraState {
  position: THREE.Vector3;
  yaw: number;
  pitch: number;
  horizontalSpeed: number;
  grounded: boolean;
  sprinting: boolean;
  sliding: boolean;
  wallRunning: boolean;
  wallRunSide: 'left' | 'right' | null;
  vaulting: boolean;
  mantling: boolean;
  eyeHeight: number;
  strafeInput: number;
  justLanded: boolean;
  landingSpeed: number;
}

const BASE_FOV = 75;
const MAX_FOV_BOOST = 12;
const MAX_SPRINT_SPEED = 12;

export class FirstPersonCamera {
  private bobPhase = 0;
  private currentRoll = 0;
  private currentFOV = BASE_FOV;
  private landingImpact = 0;
  private currentEyeHeight = 1.55;
  motionLevel: MotionLevel = 'full';

  constructor(private camera: THREE.PerspectiveCamera) {
    this.camera.fov = BASE_FOV;
    this.camera.rotation.order = 'YXZ';
  }

  update(state: PlayerCameraState, dt: number): void {
    const motionScale = this.motionLevel === 'full' ? 1 : this.motionLevel === 'reduced' ? 0.4 : 0;

    this.currentEyeHeight = THREE.MathUtils.lerp(this.currentEyeHeight, state.eyeHeight, 1 - Math.pow(0.001, dt));

    const speedRatio = Math.min(state.horizontalSpeed / MAX_SPRINT_SPEED, 1);

    let bobX = 0;
    let bobY = 0;
    if (state.grounded && state.horizontalSpeed > 0.5 && !state.sliding && motionScale > 0) {
      const bobFreq = state.sprinting ? 14 : 10;
      this.bobPhase += state.horizontalSpeed * dt * bobFreq * 0.1;
      const amp = speedRatio * 0.025 * motionScale;
      bobY = Math.sin(this.bobPhase) * amp;
      bobX = Math.cos(this.bobPhase * 0.5) * amp * 0.6;
    } else {
      this.bobPhase = 0;
    }

    if (state.justLanded) {
      this.landingImpact = Math.min(state.landingSpeed * 0.015, 0.12) * motionScale;
    }
    this.landingImpact *= Math.pow(0.05, dt);

    const targetFOV = BASE_FOV + speedRatio * MAX_FOV_BOOST;
    this.currentFOV = THREE.MathUtils.lerp(this.currentFOV, targetFOV, 1 - Math.pow(0.01, dt));

    let targetRoll = 0;
    if (state.wallRunning && motionScale > 0) {
      targetRoll = state.wallRunSide === 'right' ? -0.12 : 0.12;
    } else if (state.grounded && motionScale > 0) {
      targetRoll = -state.strafeInput * 0.012 * speedRatio;
    }
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, 1 - Math.pow(0.005, dt));

    this.camera.position.set(
      state.position.x + bobX,
      state.position.y + this.currentEyeHeight + bobY - this.landingImpact,
      state.position.z
    );

    this.camera.rotation.set(
      state.pitch,
      state.yaw,
      this.currentRoll * motionScale,
      'YXZ'
    );

    if (Math.abs(this.camera.fov - this.currentFOV) > 0.01) {
      this.camera.fov = this.currentFOV;
      this.camera.updateProjectionMatrix();
    }
  }

  reset(): void {
    this.bobPhase = 0;
    this.currentRoll = 0;
    this.currentFOV = BASE_FOV;
    this.landingImpact = 0;
    this.currentEyeHeight = 1.55;
    this.camera.fov = BASE_FOV;
    this.camera.updateProjectionMatrix();
  }
}
