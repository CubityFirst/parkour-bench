import * as THREE from 'three';
import { PlayerState } from './PlayerController';

const EYE_OFFSET = 0.65;        // eye offset from top of standing height
const EYE_OFFSET_SLIDE = 0.15;  // eye offset while sliding (near crouch top)
const BASE_FOV = 78;
const SPRINT_FOV_BONUS = 10;

export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera;
  // Smoothing state.
  private smoothEyeY = 0;
  private smoothFov = BASE_FOV;
  private smoothRoll = 0;
  private bobPhase = 0;
  private bobAmount = 0;
  private landingImpact = 0;
  // Vault/mantle camera dip timer.
  private vaultDip = 0;
  reduceMotion = false;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.1, 2000);
  }

  setAspect(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  resetTo(position: THREE.Vector3, yaw: number) {
    this.smoothEyeY = position.y + (this.reduceMotion ? EYE_OFFSET : EYE_OFFSET);
    this.smoothFov = BASE_FOV;
    this.smoothRoll = 0;
    this.bobPhase = 0;
    this.bobAmount = 0;
    this.landingImpact = 0;
    this.vaultDip = 0;
    this.camera.position.set(position.x, this.smoothEyeY, position.z);
    this.camera.rotation.set(0, yaw, 0, 'YXZ');
  }

  update(state: PlayerState, dt: number) {
    // ---- Target eye height ----
    const heightTop = state.position.y + state.height;
    const slideBlend = state.sliding ? 1 : 0;
    const eyeOffset = THREE.MathUtils.lerp(EYE_OFFSET, EYE_OFFSET_SLIDE, slideBlend);
    let targetEyeY = heightTop - (state.height - (state.height - eyeOffset));
    // Simpler: eye at feet + (height - eyeOffset)
    targetEyeY = state.position.y + state.height - eyeOffset;

    // ---- Head bob ----
    const bobTarget = state.grounded && !state.sliding ? Math.min(1, state.speed / 11) : 0;
    this.bobAmount = THREE.MathUtils.damp(this.bobAmount, bobTarget, 6, dt);
    const bobFreq = 2.1 * Math.max(1, state.speed / 5);
    this.bobPhase += bobFreq * dt;
    const bobY = Math.sin(this.bobPhase * 2) * 0.05 * this.bobAmount * (this.reduceMotion ? 0.3 : 1);
    const bobX = Math.sin(this.bobPhase) * 0.04 * this.bobAmount * (this.reduceMotion ? 0.3 : 1);

    // ---- Landing impact dip ----
    if (state.justLanded) {
      const impact = Math.min(0.35, Math.abs(state.velocity.y) * 0.025 + 0.14);
      this.landingImpact = Math.max(this.landingImpact, impact);
    }
    this.landingImpact = Math.max(0, this.landingImpact - dt * 1.8);

    if (state.justVaulted) this.vaultDip = 0.3;
    this.vaultDip = Math.max(0, this.vaultDip - dt * 1.4);

    // ---- Smooth eye position ----
    const dipMul = this.reduceMotion ? 0.3 : 1;
    const dip = (this.landingImpact + this.vaultDip) * dipMul;
    this.smoothEyeY = THREE.MathUtils.damp(this.smoothEyeY, targetEyeY - dip, 14, dt);

    // ---- FOV (speed-dependent) ----
    const speedT = Math.min(1, Math.max(0, (state.speed - 6) / 6));
    let targetFov = BASE_FOV + SPRINT_FOV_BONUS * speedT;
    if (state.wallRunning) targetFov += 4;
    this.smoothFov = THREE.MathUtils.damp(this.smoothFov, targetFov, 6, dt);
    this.camera.fov = this.smoothFov;
    this.camera.updateProjectionMatrix();

    // ---- Roll (strafe + wall run) ----
    let targetRoll = 0;
    // Strafe-based roll: right-hand velocity component.
    const sinY = Math.sin(state.yaw), cosY = Math.cos(state.yaw);
    const rightX = cosY, rightZ = -sinY;
    const strafe = state.velocity.x * rightX + state.velocity.z * rightZ;
    targetRoll -= THREE.MathUtils.clamp(strafe / 14, -1, 1) * 0.035;
    if (state.wallRunning === 'left') targetRoll += 0.22;
    if (state.wallRunning === 'right') targetRoll -= 0.22;
    const rollDamp = this.reduceMotion ? 0.35 : 1;
    this.smoothRoll = THREE.MathUtils.damp(this.smoothRoll, targetRoll * rollDamp, 10, dt);

    // ---- Apply ----
    this.camera.position.x = state.position.x + bobX;
    this.camera.position.z = state.position.z;
    this.camera.position.y = this.smoothEyeY + bobY;
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = state.yaw;
    this.camera.rotation.x = state.pitch;
    this.camera.rotation.z = this.smoothRoll;
  }
}
