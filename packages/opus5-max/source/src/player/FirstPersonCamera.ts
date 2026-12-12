/**
 * First-person camera: mouse look plus the procedural motion that sells speed
 * (head bob, strafe roll, wall-run tilt, landing dip, speed FOV).
 *
 * Every effect is scaled by the "camera motion" setting so players who dislike
 * head movement can turn it down to zero without losing the game feel elsewhere.
 */

import * as THREE from 'three';
import { PlayerController, MoveState, MOVE } from './PlayerController';
import { Input } from '../core/Input';
import { Settings } from '../core/Settings';
import { clamp, damp } from '../core/MathUtils';

const BASE_FOV = 78;
const SPRINT_FOV_GAIN = 13;

export class FirstPersonCamera {
  private bobPhase = 0;
  private bobAmount = 0;
  private roll = 0;
  private pitchOffset = 0;
  private heightOffset = 0;
  private fov = BASE_FOV;
  private shake = 0;
  private readonly eye = new THREE.Vector3();
  private readonly delta = { x: 0, y: 0 };
  /** Extra yaw/pitch applied by effects, never fed back into the player's aim. */
  private yawOffset = 0;

  constructor(
    readonly camera: THREE.PerspectiveCamera,
    private readonly player: PlayerController,
    private readonly input: Input,
    private readonly settings: Settings,
  ) {
    camera.fov = BASE_FOV;
    camera.near = 0.08;
    camera.far = 2600;
    camera.rotation.order = 'YXZ';
    camera.updateProjectionMatrix();
  }

  /** Applies accumulated mouse movement. Called once per rendered frame. */
  applyLook(): void {
    this.input.takeMouseDelta(this.delta);
    if (this.delta.x !== 0 || this.delta.y !== 0) {
      this.player.addLook(this.delta.x, this.delta.y, this.settings.sensitivity);
    }
  }

  /** `alpha` interpolates between the previous and current fixed-step state. */
  update(dt: number, alpha: number): void {
    const p = this.player;
    const motion = this.settings.cameraMotion;

    // ---- head bob --------------------------------------------------------
    const moving = p.grounded && p.speed > 1.2 && p.state !== MoveState.Slide;
    const speedN = clamp(p.speed / MOVE.sprintSpeed, 0, 1.2);
    if (moving) {
      this.bobPhase += dt * (5.4 + speedN * 5.0);
      this.bobAmount = damp(this.bobAmount, 0.5 + speedN * 0.62, 7, dt);
    } else {
      this.bobAmount = damp(this.bobAmount, 0, 7, dt);
      if (this.bobAmount < 0.02) this.bobPhase = 0;
    }
    const bobY = Math.sin(this.bobPhase * 2) * 0.026 * this.bobAmount * motion;
    const bobX = Math.sin(this.bobPhase) * 0.021 * this.bobAmount * motion;
    const bobRoll = Math.sin(this.bobPhase) * 0.0075 * this.bobAmount * motion;

    // ---- roll ------------------------------------------------------------
    let targetRoll = -p.inputStrafe * 0.028;
    if (p.state === MoveState.WallRun) targetRoll = p.wallSide * 0.26;
    else if (p.state === MoveState.Slide) targetRoll += 0.035;
    else if (p.state === MoveState.Vault) targetRoll += 0.08;
    this.roll = damp(this.roll, targetRoll * motion, p.state === MoveState.WallRun ? 11 : 7, dt);

    // ---- vertical kick ---------------------------------------------------
    const land = p.landKick;
    const vault = p.vaultKick;
    const targetHeight = (-land * 0.26 - vault * 0.1 - p.stepKick * 0.03) * motion;
    this.heightOffset = damp(this.heightOffset, targetHeight, 16, dt);

    const targetPitch = (land * 0.07 + vault * 0.13) * motion;
    this.pitchOffset = damp(this.pitchOffset, targetPitch, 13, dt);

    // ---- a little yaw lead while wall running ----------------------------
    const targetYaw = p.state === MoveState.WallRun ? -p.wallSide * 0.045 * motion : 0;
    this.yawOffset = damp(this.yawOffset, targetYaw, 8, dt);

    // ---- field of view ---------------------------------------------------
    let targetFov = BASE_FOV + clamp((p.speed - MOVE.walkSpeed) / (MOVE.sprintSpeed - MOVE.walkSpeed), 0, 1.35) * SPRINT_FOV_GAIN;
    if (p.state === MoveState.WallRun) targetFov += 4;
    if (p.state === MoveState.Slide) targetFov += 6;
    this.fov = damp(this.fov, targetFov, 6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // ---- micro shake at very high speed ----------------------------------
    this.shake = damp(this.shake, clamp((p.speed - MOVE.sprintSpeed) / 6, 0, 1) * 0.0022 * motion, 5, dt);
    const t = performance.now() * 0.001;
    const shakeX = Math.sin(t * 31.3) * this.shake;
    const shakeY = Math.cos(t * 27.7) * this.shake;

    // ---- compose ---------------------------------------------------------
    p.getEyePosition(alpha, this.eye);
    this.camera.position.set(
      this.eye.x + bobX * (p.forward.z) + 0,
      this.eye.y + bobY + this.heightOffset,
      this.eye.z - bobX * (p.forward.x),
    );
    this.camera.rotation.set(
      p.pitch - this.pitchOffset + shakeY,
      p.yaw + this.yawOffset + shakeX,
      this.roll + bobRoll,
      'YXZ',
    );
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  reset(): void {
    this.bobPhase = 0;
    this.bobAmount = 0;
    this.roll = 0;
    this.pitchOffset = 0;
    this.heightOffset = 0;
    this.yawOffset = 0;
    this.shake = 0;
    this.fov = BASE_FOV;
    this.camera.fov = BASE_FOV;
    this.camera.updateProjectionMatrix();
  }
}
