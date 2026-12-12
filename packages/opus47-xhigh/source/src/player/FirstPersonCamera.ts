import * as THREE from 'three';
import {
  EYE_OFFSET,
  EYE_OFFSET_SLIDE,
  PlayerState,
  SPRINT_SPEED,
  STAND_HEIGHT,
  SLIDE_HEIGHT,
} from './PlayerPhysics';

const BASE_FOV = 78;
const SPRINT_FOV = 92;

export interface CameraSettings {
  sensitivity: number;      // 0..1 maps to radian-per-pixel
  reducedMotion: boolean;
}

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  pitch = 0;
  settings: CameraSettings = { sensitivity: 0.5, reducedMotion: false };
  private curFov = BASE_FOV;
  private curHeight = EYE_OFFSET;
  private curRoll = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.05, 2000);
  }

  setSensitivity(v: number): void {
    this.settings.sensitivity = THREE.MathUtils.clamp(v, 0.05, 1);
  }

  setReducedMotion(v: boolean): void {
    this.settings.reducedMotion = v;
  }

  // Called from pointer-lock mousemove.
  applyMouse(dx: number, dy: number, state: PlayerState): void {
    const s = this.settings.sensitivity * 0.0022;
    state.yaw -= dx * s;
    this.pitch -= dy * s;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  // Each frame: drive camera transform from player state with feedback.
  update(st: PlayerState, dt: number): void {
    // Speed-based FOV.
    const speed01 = THREE.MathUtils.clamp(st.speed / SPRINT_SPEED, 0, 1.2);
    const targetFov = this.settings.reducedMotion
      ? BASE_FOV
      : THREE.MathUtils.lerp(BASE_FOV, SPRINT_FOV, Math.pow(speed01, 1.4));
    this.curFov = THREE.MathUtils.damp(this.curFov, targetFov, 6, dt);
    if (Math.abs(this.curFov - this.camera.fov) > 0.01) {
      this.camera.fov = this.curFov;
      this.camera.updateProjectionMatrix();
    }

    // Eye height (slide vs stand) with smooth transition.
    const targetEye = st.mode === 'slide' ? EYE_OFFSET_SLIDE : EYE_OFFSET;
    this.curHeight = THREE.MathUtils.damp(this.curHeight, targetEye, 12, dt);

    // Head bob (very subtle).
    let bob = 0;
    if (!this.settings.reducedMotion && st.grounded && st.mode !== 'slide') {
      const amp = st.wantSprint ? 0.055 : 0.03;
      bob = Math.sin(st.headBobPhase) * amp * THREE.MathUtils.clamp(st.speed / 6, 0, 1);
    }

    // Landing dip.
    const landingDip = this.settings.reducedMotion ? 0 : -st.landingImpact * 0.22;

    const eyeY = st.position.y + this.curHeight + bob + landingDip;
    this.camera.position.set(st.position.x, eyeY, st.position.z);

    // Orientation: yaw then pitch, then roll.
    const roll = this.settings.reducedMotion ? 0 : (st.cameraRoll + st.wallTilt);
    this.curRoll = THREE.MathUtils.damp(this.curRoll, roll, 10, dt);
    const euler = _euler.set(this.pitch, st.yaw, this.curRoll, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
  }
}

const _euler = new THREE.Euler();
