import * as THREE from 'three';
import { CONFIG } from '../config';
import type { PlayerController } from './PlayerController';

/**
 * First-person camera: owns yaw/pitch (mouse look) and applies movement-feel
 * effects — speed FOV, head bob, strafe roll, wall-run tilt, landing dip and a
 * smooth slide-height transition.
 *
 * All effects can be muted via the reduce-motion setting.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;

  yaw = 0;
  pitch = 0;

  private bobPhase = 0;
  private currentFov: number;
  private currentRoll = 0;
  private landDip = 0; // transient downward offset after a hard landing
  private smoothEyeY = 0; // smoothed eye height for slide transitions
  private initialized = false;

  private readonly maxPitch = Math.PI / 2 - 0.05;

  // Reusable scratch to avoid per-frame allocation on the render hot path.
  private readonly _feet = new THREE.Vector3();
  private readonly _eye = new THREE.Vector3();
  private readonly _euler = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(CONFIG.BASE_FOV, aspect, 0.05, 2000);
    this.currentFov = CONFIG.BASE_FOV;
  }

  setInitialYaw(yaw: number): void {
    this.yaw = yaw;
    this.pitch = 0;
  }

  /** Apply accumulated mouse delta (pixels) with a sensitivity multiplier. */
  applyLook(dx: number, dy: number, sensitivity: number): void {
    const s = CONFIG.MOUSE_SENS_BASE * sensitivity;
    this.yaw -= dx * s;
    this.pitch -= dy * s;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -this.maxPitch, this.maxPitch);
    // Keep yaw bounded for numeric stability.
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  /** Trigger a landing dip proportional to impact speed. */
  triggerLanding(impactSpeed: number): void {
    const dip = THREE.MathUtils.clamp(impactSpeed / 18, 0, 1) * CONFIG.LAND_DIP;
    this.landDip = Math.max(this.landDip, dip);
  }

  onResize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Position the camera from the player's state. `alpha` is the render
   * interpolation factor for smooth motion between fixed ticks.
   */
  update(player: PlayerController, renderDt: number, reduceMotion: boolean): void {
    // Interpolated feet position between the last two physics states.
    const feet = player.getInterpolatedPosition(this._feet);

    const speed = Math.hypot(player.velocity.x, player.velocity.z);
    const speedFrac = THREE.MathUtils.clamp(
      (speed - CONFIG.WALK_SPEED) / (CONFIG.SPRINT_SPEED * 1.4 - CONFIG.WALK_SPEED),
      0,
      1,
    );

    // --- Eye height (smoothed for slide crouch) ---
    const targetEyeY = player.currentHeight - CONFIG.EYE_OFFSET;
    if (!this.initialized) {
      this.smoothEyeY = targetEyeY;
      this.initialized = true;
    }
    this.smoothEyeY = THREE.MathUtils.damp(this.smoothEyeY, targetEyeY, 14, renderDt);

    // --- Head bob (walking/sprinting on ground) ---
    let bobOffsetY = 0;
    let bobOffsetX = 0;
    if (!reduceMotion && player.state === 'ground' && speed > 0.6) {
      this.bobPhase += renderDt * CONFIG.BOB_FREQ * (0.6 + speedFrac);
      const amp = CONFIG.BOB_AMP * (0.5 + speedFrac);
      bobOffsetY = Math.sin(this.bobPhase * 2) * amp;
      bobOffsetX = Math.cos(this.bobPhase) * amp * 0.6;
    } else {
      // Ease the phase so we don't pop when stopping.
      this.bobPhase += renderDt * 2;
    }

    // --- Landing dip decay ---
    this.landDip = THREE.MathUtils.damp(this.landDip, 0, 9, renderDt);

    // --- FOV from speed ---
    const targetFov = CONFIG.BASE_FOV + CONFIG.SPEED_FOV_GAIN * speedFrac +
      (player.state === 'wallrun' ? 6 : 0);
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 8, renderDt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.01) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // --- Roll (strafe + wall-run) ---
    let targetRoll = 0;
    if (!reduceMotion) {
      targetRoll += -player.strafeSign * CONFIG.STRAFE_ROLL * speedFrac;
      if (player.state === 'wallrun' && player.wallSide) {
        targetRoll += (player.wallSide === 'right' ? -1 : 1) * CONFIG.WALLRUN_ROLL;
      }
    }
    this.currentRoll = THREE.MathUtils.damp(this.currentRoll, targetRoll, 10, renderDt);

    // --- Compose camera transform ---
    // Lateral bob is applied along the camera-right axis so it is always a
    // side-to-side sway regardless of heading (right = (cos yaw, 0, -sin yaw)).
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    this._eye.set(
      feet.x + rx * bobOffsetX,
      feet.y + this.smoothEyeY - this.landDip - (reduceMotion ? 0 : bobOffsetY),
      feet.z + rz * bobOffsetX,
    );
    this.camera.position.copy(this._eye);

    this._euler.set(this.pitch, this.yaw, this.currentRoll, 'YXZ');
    this.camera.quaternion.setFromEuler(this._euler);
  }

  /** Flat forward vector (ignoring pitch) for movement. */
  getForward(out = new THREE.Vector3()): THREE.Vector3 {
    out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    return out;
  }
}
