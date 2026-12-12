/**
 * FirstPersonCamera — owns yaw/pitch mouse look and all the subtle,
 * speed-communicating camera effects: head bob, strafe roll, wall-run tilt,
 * speed-based FOV, landing impact and the smooth crouch/slide height dip.
 *
 * Every effect is scaled by the "reduce motion" comfort setting, which can
 * damp them all the way to near-zero.
 */

import * as THREE from 'three';
import { GameState } from '../game/GameState';
import { PHYS, PlayerPhysics } from './PlayerPhysics';

const LOOK_BASE = 0.0022; // radians per pixel at sensitivity 1
const PITCH_LIMIT = Math.PI / 2 - 0.08;
const DEG = Math.PI / 180;

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;

  private state: GameState;

  // Smoothed effect accumulators
  private eyeHeight = PHYS.standEye;
  private bobPhase = 0;
  private bobAmount = 0;
  private roll = 0;
  private wallTilt = 0;
  private fov = 75;
  private landDip = 0;
  private landDipVel = 0;
  private vaultPitch = 0;

  private baseFov = 75;

  constructor(aspect: number, state: GameState) {
    this.state = state;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.05, 1200);
    this.fov = this.baseFov;
  }

  reset(yaw: number) {
    this.yaw = yaw;
    this.pitch = 0;
    this.eyeHeight = PHYS.standEye;
    this.bobPhase = 0;
    this.bobAmount = 0;
    this.roll = 0;
    this.wallTilt = 0;
    this.landDip = 0;
    this.landDipVel = 0;
    this.vaultPitch = 0;
    this.fov = this.baseFov;
  }

  setAspect(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Apply accumulated mouse movement to yaw/pitch. */
  applyLook(dx: number, dy: number) {
    const sens = LOOK_BASE * this.state.settings.sensitivity;
    this.yaw -= dx * sens;
    this.pitch -= dy * sens;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch));
    // keep yaw bounded for numerical niceness
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  /** React to a landing impact (speed-scaled downward dip). */
  onLand(intensity: number) {
    const reduce = this.state.settings.reduceMotion ? 0.35 : 1;
    this.landDipVel -= Math.min(0.18, 0.012 * intensity + 0.03) * reduce * 60;
  }

  /** Small forward/down nudge when vaulting or mantling. */
  onVault() {
    const reduce = this.state.settings.reduceMotion ? 0.3 : 1;
    this.vaultPitch = 0.14 * reduce;
  }

  /**
   * Advance effects and position the camera. Called once per rendered frame.
   * `p` is the live player state; `dt` is the render delta.
   */
  update(p: PlayerPhysics, dt: number) {
    const reduce = this.state.settings.reduceMotion;
    const motionScale = reduce ? 0.25 : 1;
    p.yaw = this.yaw; // feed look direction back into movement

    const speed = p.horizontalSpeed();

    // ---- Eye height (crouch/slide dip) ----
    const targetEye = p.isCrouched ? PHYS.slideEye : PHYS.standEye;
    this.eyeHeight = damp(this.eyeHeight, targetEye, 14, dt);

    // ---- Head bob ----
    if (p.onGround && speed > 0.6 && !p.sliding) {
      const freq = 1.6 + speed * 0.5;
      this.bobPhase += dt * freq;
      const targetAmt = Math.min(1, speed / PHYS.sprintSpeed) * 0.055 * motionScale;
      this.bobAmount = damp(this.bobAmount, targetAmt, 8, dt);
    } else {
      this.bobAmount = damp(this.bobAmount, 0, 8, dt);
    }
    const bobY = Math.sin(this.bobPhase * 2) * this.bobAmount;
    const bobX = Math.cos(this.bobPhase) * this.bobAmount * 0.6;

    // ---- Strafe roll ----
    const strafe = (p.wishX || 0);
    const targetRoll = -strafe * 1.6 * DEG * motionScale;
    this.roll = damp(this.roll, targetRoll, 10, dt);

    // ---- Wall-run tilt ----
    const targetTilt = p.wallRunning ? p.wallSide * 11 * DEG * (reduce ? 0.4 : 1) : 0;
    this.wallTilt = damp(this.wallTilt, targetTilt, 9, dt);

    // ---- Landing dip (spring) ----
    this.landDipVel += -this.landDip * 180 * dt; // spring
    this.landDipVel *= Math.exp(-9 * dt); // damping
    this.landDip += this.landDipVel * dt;
    this.landDip = Math.max(-0.35, Math.min(0.1, this.landDip));

    // ---- Vault pitch decay ----
    this.vaultPitch = damp(this.vaultPitch, 0, 7, dt);

    // ---- FOV from speed ----
    const speed01 = Math.max(0, (speed - PHYS.walkSpeed) / (PHYS.sprintSpeed - PHYS.walkSpeed));
    const slideExtra = p.sliding ? 6 : 0;
    const targetFov = this.baseFov + (reduce ? 4 : 12) * clamp01(speed01) + slideExtra;
    this.fov = damp(this.fov, targetFov, 6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // ---- Compose camera transform ----
    const eye = this.eyeHeight + bobY + this.landDip;
    this.camera.position.set(
      p.position.x + bobX * Math.cos(this.yaw),
      p.position.y + eye,
      p.position.z + bobX * Math.sin(this.yaw),
    );

    const euler = new THREE.Euler(
      this.pitch - this.vaultPitch + this.landDip * 0.4,
      this.yaw,
      this.roll + this.wallTilt,
      'YXZ',
    );
    this.camera.quaternion.setFromEuler(euler);
  }
}

// --- small math helpers ---
function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
