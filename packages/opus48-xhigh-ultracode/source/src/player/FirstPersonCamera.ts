/* ============================================================================
   FirstPersonCamera — owns yaw/pitch (mouse look) and applies all the physical
   camera feedback: speed-based FOV, head-bob, strafe roll, wall-run tilt,
   landing dip and a vault cue. A "reduce motion" option scales the effects down.
   ========================================================================== */

import * as THREE from 'three';
import type { PlayerState, InputFrame, StepEvents } from './PlayerState';
import { PlayerBody } from './PlayerBody';
import {
  BASE_FOV, MAX_FOV, WALK_SPEED, SPRINT_SPEED, MOUSE_SENS_BASE, PITCH_LIMIT,
} from '../game/constants';

const damp = (current: number, target: number, lambda: number, dt: number): number =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

export class FirstPersonCamera {
  yaw = 0;
  pitch = 0;
  private sens = MOUSE_SENS_BASE;
  private reduce = 0; // 0 = full motion, 1 = none

  readonly body = new PlayerBody();

  private fov = BASE_FOV;
  private roll = 0;
  private bobY = 0;
  private bobX = 0;
  private landDip = 0;
  private vaultCue = 0;
  private wallTilt = 0;

  constructor(readonly camera: THREE.PerspectiveCamera) {
    camera.add(this.body.group);
  }

  setSensitivity(mult: number): void {
    this.sens = MOUSE_SENS_BASE * mult;
  }

  /** @param amount 0..1, where 1 fully suppresses camera motion */
  setReduceMotion(amount: number): void {
    this.reduce = THREE.MathUtils.clamp(amount, 0, 1);
    this.body.setVisible(true);
  }

  reset(yaw: number): void {
    this.yaw = yaw;
    this.pitch = 0;
    this.roll = 0;
    this.bobX = this.bobY = 0;
    this.landDip = 0;
    this.vaultCue = 0;
    this.wallTilt = 0;
    this.fov = BASE_FOV;
  }

  onMouseMove(dx: number, dy: number): void {
    this.yaw -= dx * this.sens;
    this.pitch -= dy * this.sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -PITCH_LIMIT, PITCH_LIMIT);
    // keep yaw in a sane range
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  /** React to discrete movement events (landing impact, vault cue). */
  handleEvents(ev: StepEvents): void {
    if (ev.landed) {
      this.landDip = Math.min(0.32, ev.landSpeed * 0.018);
    }
    if (ev.vault || ev.mantle) {
      this.vaultCue = 1;
    }
    if (ev.wallJump) {
      this.landDip = Math.max(this.landDip, 0.06);
    }
  }

  /**
   * Position and orient the camera for this rendered frame.
   * @param pos interpolated feet position
   */
  update(dt: number, state: PlayerState, input: InputFrame, pos: THREE.Vector3): void {
    const motion = 1 - this.reduce;
    const speed = Math.hypot(state.vel.x, state.vel.z);

    // --- FOV: ramps up with speed, extra kick in slide / wall-run ----------
    const spd01 = THREE.MathUtils.clamp((speed - WALK_SPEED) / (SPRINT_SPEED - WALK_SPEED), 0, 1.3);
    let targetFov = BASE_FOV + (MAX_FOV - BASE_FOV) * spd01 * (0.5 + 0.5 * motion);
    if (state.mode === 'slide') targetFov += 4 * motion;
    if (state.mode === 'wallrun') targetFov += 3 * motion;
    this.fov = damp(this.fov, targetFov, 6, dt);

    // --- head-bob ----------------------------------------------------------
    let targetBobY = 0, targetBobX = 0;
    if (state.grounded && state.mode !== 'slide' && speed > 1.6) {
      const phase = state.bobDist * 2.0;
      const amp = Math.min(0.07, 0.022 + speed * 0.0042) * motion;
      targetBobY = Math.sin(phase) * amp;
      targetBobX = Math.sin(phase * 0.5) * amp * 0.7;
    }
    this.bobY = damp(this.bobY, targetBobY, 12, dt);
    this.bobX = damp(this.bobX, targetBobX, 12, dt);

    // --- roll: strafe lean + wall-run tilt ---------------------------------
    const strafe = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let targetRoll = -strafe * 0.035 * motion;
    const targetWallTilt = state.mode === 'wallrun' ? state.wallSide * 0.2 * (0.4 + 0.6 * motion) : 0;
    this.wallTilt = damp(this.wallTilt, targetWallTilt, 8, dt);
    targetRoll += this.wallTilt;
    this.roll = damp(this.roll, targetRoll, 10, dt);

    // --- decays ------------------------------------------------------------
    this.landDip = damp(this.landDip, 0, 9, dt);
    this.vaultCue = damp(this.vaultCue, 0, 7, dt);

    // --- compose camera transform ------------------------------------------
    const eye = state.eye;
    this.camera.position.set(
      pos.x + this.bobX * Math.cos(this.yaw),
      pos.y + eye + this.bobY - this.landDip - this.vaultCue * 0.12,
      pos.z - this.bobX * Math.sin(this.yaw),
    );
    const pitch = this.pitch - this.vaultCue * 0.12 - this.landDip * 0.3;
    this.camera.rotation.set(pitch, this.yaw, this.roll, 'YXZ');
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();

    // --- arms --------------------------------------------------------------
    const moving = state.grounded && speed > 1.6 && state.mode !== 'slide';
    this.body.update(dt, speed, moving, this.vaultCue, this.reduce);
  }

  dispose(): void {
    this.body.dispose();
  }
}
