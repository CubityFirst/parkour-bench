import * as THREE from 'three';
import { TUNING } from '../core/constants';
import type { PlayerState } from '../core/types';

/**
 * Owns mouse-look and all first-person camera feedback: head bob, speed FOV,
 * strafe roll, wall-run tilt, landing dip and smooth slide height. All effects
 * can be scaled down via `reduceMotion`.
 */
export class FirstPersonCamera {
  sensitivity: number = TUNING.mouseSensitivity;
  reduceMotion = false;

  private bobPhase = 0;
  private smoothEyeHeight: number = TUNING.standHeight - TUNING.eyeOffset;
  private currentRoll = 0;
  private currentFov: number = TUNING.fovBase;
  private landDip = 0;
  private bobOffset = new THREE.Vector3();

  constructor(private readonly camera: THREE.PerspectiveCamera) {}

  applyLook(dx: number, dy: number, state: PlayerState): void {
    state.yaw -= dx * this.sensitivity;
    state.pitch -= dy * this.sensitivity;
    const limit = Math.PI / 2 - 0.05;
    state.pitch = Math.max(-limit, Math.min(limit, state.pitch));
  }

  /** Register a landing impact (called from the controller on touchdown). */
  addLandImpact(velocity: number): void {
    this.landDip = Math.min(0.28, this.landDip + velocity * 0.012);
  }

  update(dt: number, state: PlayerState, input: { right: number; forward: number }): void {
    const motion = this.reduceMotion ? 0.25 : 1;
    const speed = Math.hypot(state.velocity.x, state.velocity.z);

    // --- Smooth eye height (handles crouch/slide transitions) ---
    const targetEye = state.height - TUNING.eyeOffset;
    this.smoothEyeHeight = THREE.MathUtils.lerp(this.smoothEyeHeight, targetEye, 1 - Math.pow(0.0001, dt));

    // --- Head bob ---
    this.bobOffset.set(0, 0, 0);
    if (state.grounded && speed > 0.6 && state.mode !== 'slide') {
      this.bobPhase += speed * dt * 1.1;
      const amp = Math.min(speed / TUNING.sprintSpeed, 1) * 0.06 * motion;
      this.bobOffset.y = Math.sin(this.bobPhase * 2) * amp;
      this.bobOffset.x = Math.cos(this.bobPhase) * amp * 0.6;
    } else {
      this.bobPhase = 0;
    }

    // --- Landing dip decay ---
    this.landDip = Math.max(0, this.landDip - dt * 0.9);

    // --- Camera position ---
    const eye = _eye.copy(state.position);
    eye.y += this.smoothEyeHeight - this.landDip * motion;
    eye.add(this.bobOffset);
    this.camera.position.copy(eye);

    // --- Roll: strafe lean + wall-run tilt ---
    let targetRoll = -input.right * 0.03 * motion;
    if (state.mode === 'wallrun' && state.wallRun) {
      const dir = state.wallRun.side === 'right' ? -1 : 1;
      targetRoll += dir * 0.28 * motion;
    }
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, 1 - Math.pow(0.002, dt));

    // --- Orientation ---
    _euler.set(state.pitch, state.yaw, this.currentRoll, 'YXZ');
    this.camera.quaternion.setFromEuler(_euler);

    // --- FOV from speed ---
    const t = THREE.MathUtils.clamp(
      (speed - TUNING.walkSpeed) / (TUNING.sprintSpeed - TUNING.walkSpeed),
      0,
      1.3,
    );
    const targetFov = TUNING.fovBase + TUNING.fovSprintBonus * t;
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, 1 - Math.pow(0.02, dt));
    if (Math.abs(this.currentFov - this.camera.fov) > 0.01) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }

  reset(state: PlayerState): void {
    this.smoothEyeHeight = state.height - TUNING.eyeOffset;
    this.currentRoll = 0;
    this.landDip = 0;
    this.bobPhase = 0;
  }
}

const _eye = new THREE.Vector3();
const _euler = new THREE.Euler();
