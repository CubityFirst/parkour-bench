import * as THREE from 'three';
import type { GameSettings } from '../game/GameState';
import type { PlayerEvents, PlayerState } from './PlayerPhysics';

function damp(cur: number, target: number, lambda: number, dt: number): number {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  private bobPhase = 0;
  private currentRoll = 0;
  private currentPitchOffset = 0;
  private currentFov: number;
  private landDip = 0;
  private landDipVel = 0;
  private vaultDip = 0;
  private currentEyeOffsetX = 0;
  private currentEyeOffsetY = 0;
  private currentEyeHeight = 1.62;
  private swayTime = 0;

  constructor(fov: number, aspect: number) {
    this.camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 1400);
    this.camera.rotation.order = 'YXZ';
    this.currentFov = fov;
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  reset(baseFov: number): void {
    this.bobPhase = 0;
    this.currentRoll = 0;
    this.currentPitchOffset = 0;
    this.currentFov = baseFov;
    this.landDip = 0;
    this.landDipVel = 0;
    this.vaultDip = 0;
    this.currentEyeOffsetX = 0;
    this.currentEyeOffsetY = 0;
    this.currentEyeHeight = 1.62;
    this.camera.fov = baseFov;
    this.camera.updateProjectionMatrix();
  }

  update(state: PlayerState, events: PlayerEvents, settings: GameSettings, dt: number): void {
    const motionScale = settings.reduceMotion ? 0.25 : 1.0;
    const speed = Math.hypot(state.vel.x, state.vel.z);
    this.swayTime += dt;

    // --- 1. Landing impact spring damper ---
    if (events.landed > 1.8) {
      const impact = Math.min(0.42, (events.landed / 16) * 0.35) * motionScale;
      this.landDipVel -= impact * 9.5;
    }
    const springK = 140;
    const springC = 16;
    const accel = -springK * this.landDip - springC * this.landDipVel;
    this.landDipVel += accel * dt;
    this.landDip += this.landDipVel * dt;

    // --- 2. Vault / Mantle subtle pitch dip ---
    let targetVaultDip = 0;
    if (state.transition?.active) {
      const p = state.transition.timer / state.transition.duration;
      targetVaultDip = Math.sin(p * Math.PI) * (state.transition.kind === 'vault' ? -0.095 : 0.065) * motionScale;
    }
    this.vaultDip = damp(this.vaultDip, targetVaultDip, 14, dt);

    // --- 3. Head bob while walking/sprinting ---
    let targetBobX = 0;
    let targetBobY = 0;
    if (state.grounded && !state.isSliding && speed > 1.5) {
      const bobFreq = speed > 9.0 ? 11.2 : 8.2;
      this.bobPhase += dt * bobFreq;
      const amp = (speed > 9.0 ? 0.055 : 0.032) * motionScale;
      targetBobY = Math.sin(this.bobPhase * 2) * amp;
      targetBobX = Math.cos(this.bobPhase) * amp * 0.55;
    } else if (state.wallRunSide) {
      this.bobPhase += dt * 11.8;
      targetBobY = Math.sin(this.bobPhase * 2) * 0.045 * motionScale;
    } else {
      this.bobPhase = damp(this.bobPhase, 0, 6, dt);
    }

    this.currentEyeOffsetX = damp(this.currentEyeOffsetX, targetBobX, 14, dt);
    this.currentEyeOffsetY = damp(this.currentEyeOffsetY, targetBobY, 14, dt);
    this.currentEyeHeight = damp(this.currentEyeHeight, state.eyeHeight, 16, dt);

    // --- 4. Camera Roll (strafing, wall-run toward wall, slide, vault, zipline) ---
    let targetRoll = 0;
    if (state.wallRunSide === 'left') {
      // Gently tilt toward the left wall (positive Z roll tilts camera left)
      targetRoll = 0.17 * motionScale;
    } else if (state.wallRunSide === 'right') {
      // Gently tilt toward the right wall (negative Z roll tilts camera right)
      targetRoll = -0.17 * motionScale;
    } else if (state.action === 'zipline') {
      targetRoll = Math.sin(this.swayTime * 2.1) * 0.038 * motionScale;
    } else if (state.transition?.active && state.transition.kind === 'vault') {
      const p = state.transition.timer / state.transition.duration;
      const dir = state.transition.handSide === 'left' ? -1 : 1;
      targetRoll = Math.sin(p * Math.PI) * 0.085 * dir * motionScale;
    } else if (state.isSliding) {
      targetRoll = -0.05 * motionScale;
    } else {
      // Subtle strafe roll based on velocity projected onto right axis
      const rightX = Math.cos(state.yaw);
      const rightZ = -Math.sin(state.yaw);
      const lateralSpeed = state.vel.x * rightX + state.vel.z * rightZ;
      targetRoll = THREE.MathUtils.clamp(-lateralSpeed * 0.0038, -0.048, 0.048) * motionScale;
    }
    this.currentRoll = damp(this.currentRoll, targetRoll, 11, dt);

    // --- 5. Speed-dependent Field of View ---
    const speedNorm = THREE.MathUtils.clamp((speed - 6.0) / 14.0, 0, 1);
    const fovBoost = state.action === 'zipline' ? 14 : state.isSliding ? 9 : 11;
    const targetFov = settings.fov + speedNorm * fovBoost * (settings.reduceMotion ? 0.35 : 1.0);
    this.currentFov = damp(this.currentFov, targetFov, 7, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // --- 6. Apply Transform ---
    this.currentPitchOffset = damp(
      this.currentPitchOffset,
      this.vaultDip + this.landDip * 0.14,
      18,
      dt
    );

    const rightX = Math.cos(state.yaw);
    const rightZ = -Math.sin(state.yaw);
    this.camera.position.set(
      state.pos.x + rightX * this.currentEyeOffsetX,
      state.pos.y + this.currentEyeHeight + this.currentEyeOffsetY + this.landDip * 0.48,
      state.pos.z + rightZ * this.currentEyeOffsetX
    );

    this.camera.rotation.set(
      THREE.MathUtils.clamp(state.pitch + this.currentPitchOffset, -Math.PI * 0.49, Math.PI * 0.49),
      state.yaw,
      this.currentRoll,
      'YXZ'
    );
  }
}
