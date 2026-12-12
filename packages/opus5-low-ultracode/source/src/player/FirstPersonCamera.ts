import * as THREE from 'three';
import { TUNE } from './PlayerPhysics';

export interface CameraSignals {
  /** Eye position in world space (already includes crouch/slide height). */
  eye: THREE.Vector3;
  horizontalSpeed: number;
  grounded: boolean;
  sliding: boolean;
  /** -1 = wall on the left, +1 = wall on the right, 0 = not wall-running. */
  wallSide: number;
  /** -1..1 strafe input for camera roll. */
  strafe: number;
  /** 0..1, decays after a landing. */
  landImpact: number;
  /** 0..1 progress through a vault, 0 when not vaulting. */
  vaultProgress: number;
  /** Seconds of continuous movement, drives head bob phase. */
  bobPhase: number;
}

const MAX_PITCH = Math.PI / 2 - 0.02;

/** Frame-rate independent exponential smoothing. */
function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/**
 * Owns yaw/pitch and all the "feel" layers stacked on top of the raw eye
 * position: head bob, speed FOV, strafe roll, wall-run tilt, landing dip and
 * the vault lurch. Everything scales with `motionScale` so players sensitive
 * to camera motion can turn it down to zero without losing the mouse look.
 */
export class FirstPersonCamera {
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  motionScale = 1;

  readonly camera: THREE.PerspectiveCamera;

  private baseFov = 78;
  private fov = 78;
  private roll = 0;
  private bobOffsetY = 0;
  private bobOffsetX = 0;
  private dip = 0;
  private vaultDip = 0;
  private smoothedEyeY = 0;
  private initialised = false;

  /** Public so the player body rig can mirror the sway. */
  bobValue = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.08, 1200);
    this.camera.rotation.order = 'YXZ';
  }

  reset(yaw: number): void {
    this.yaw = yaw;
    this.pitch = 0;
    this.roll = 0;
    this.bobOffsetX = 0;
    this.bobOffsetY = 0;
    this.dip = 0;
    this.vaultDip = 0;
    this.fov = this.baseFov;
    this.initialised = false;
  }

  applyMouse(dx: number, dy: number): void {
    const s = 0.0022 * this.sensitivity;
    this.yaw -= dx * s;
    this.pitch -= dy * s;
    this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch));
    // Keep yaw bounded so long sessions can't accumulate float error.
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  /** Horizontal forward vector derived from yaw only. */
  getForward(out: THREE.Vector3): THREE.Vector3 {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  getRight(out: THREE.Vector3): THREE.Vector3 {
    return out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  update(s: CameraSignals, dt: number): void {
    const m = this.motionScale;

    if (!this.initialised) {
      this.smoothedEyeY = s.eye.y;
      this.initialised = true;
    }

    // --- smooth eye height (slide down / stand up transitions) -------------
    // Snap when the step is huge (respawn / teleport) to avoid a long slide.
    if (Math.abs(s.eye.y - this.smoothedEyeY) > 3) this.smoothedEyeY = s.eye.y;
    else this.smoothedEyeY = damp(this.smoothedEyeY, s.eye.y, 16, dt);

    // --- head bob ----------------------------------------------------------
    const speedRatio = Math.min(1, s.horizontalSpeed / TUNE.SPRINT_SPEED);
    const bobAmp = s.grounded && !s.sliding ? speedRatio * 0.052 : 0;
    const phase = s.bobPhase;
    this.bobValue = Math.sin(phase * 2);
    const targetBobY = -Math.abs(Math.sin(phase)) * bobAmp;
    const targetBobX = Math.sin(phase) * bobAmp * 0.6;
    this.bobOffsetY = damp(this.bobOffsetY, targetBobY, 18, dt);
    this.bobOffsetX = damp(this.bobOffsetX, targetBobX, 18, dt);

    // --- roll: strafe lean + wall-run tilt ---------------------------------
    let targetRoll = -s.strafe * 0.028;
    if (s.wallSide !== 0) targetRoll += s.wallSide * 0.2;
    if (s.sliding) targetRoll += s.strafe * 0.02;
    this.roll = damp(this.roll, targetRoll * m, 9, dt);

    // --- landing dip + vault lurch -----------------------------------------
    this.dip = damp(this.dip, -s.landImpact * 0.26 * m, 14, dt);
    const vaultCurve = s.vaultProgress > 0 ? Math.sin(s.vaultProgress * Math.PI) : 0;
    this.vaultDip = damp(this.vaultDip, -vaultCurve * 0.2 * m, 22, dt);

    // --- field of view ------------------------------------------------------
    let targetFov = this.baseFov + speedRatio * 11;
    if (s.sliding) targetFov += 5;
    if (s.wallSide !== 0) targetFov += 4;
    this.fov = damp(this.fov, this.baseFov + (targetFov - this.baseFov) * (0.35 + 0.65 * m), 7, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // --- compose ------------------------------------------------------------
    const right = _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this.camera.position.set(
      s.eye.x + right.x * this.bobOffsetX * m,
      this.smoothedEyeY + (this.bobOffsetY + this.dip + this.vaultDip) * m,
      s.eye.z + right.z * this.bobOffsetX * m
    );

    _euler.set(this.pitch, this.yaw, this.roll, 'YXZ');
    this.camera.quaternion.setFromEuler(_euler);
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}

const _euler = new THREE.Euler();
const _right = new THREE.Vector3();
