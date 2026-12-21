/**
 * Turns the simulation state into what the eyes see: smoothed eye height, head
 * bob, speed field of view, roll, landing dip and vault/mantle motion.
 */
import * as THREE from 'three';
import type { GameEvent, PlayerState } from '../types';

const EYE_BELOW_TOP = 0.18;

export class FirstPersonCamera {
  readonly camera = new THREE.PerspectiveCamera(78, 1, 0.06, 2500);
  /** World-space eye position without bob, for the body and shadows. */
  readonly eye = new THREE.Vector3();

  private eyeHeight = 1.62;
  private stepOffset = 0;
  private lastFeetY = 0;
  private dip = 0;
  private dipVel = 0;
  private roll = 0;
  private bobPhase = 0;
  private bobAmount = 0;
  private fov = 78;

  reset(y: number): void {
    this.eyeHeight = 1.62;
    this.stepOffset = this.dip = this.dipVel = this.roll = this.bobAmount = 0;
    this.lastFeetY = y;
    this.fov = 78;
  }

  onEvent(e: GameEvent): void {
    if (e.type === 'land') this.dipVel -= Math.min(2.6, e.impact * 0.17);
    else if (e.type === 'jump' || e.type === 'wallJump') this.dipVel -= 0.45;
    else if (e.type === 'spring') this.dipVel -= 1.1;
  }

  update(dt: number, state: PlayerState, feet: { x: number; y: number; z: number }, reduceMotion: boolean): void {
    const k = (rate: number) => 1 - Math.exp(-rate * dt);

    this.eyeHeight += (state.height - EYE_BELOW_TOP - this.eyeHeight) * k(13);

    // Smooth out step-ups so small ledges do not jolt the view.
    const rise = feet.y - this.lastFeetY;
    this.lastFeetY = feet.y;
    if (state.mode === 'ground' && Math.abs(rise) > 0.08 && Math.abs(rise) < 0.45) this.stepOffset -= rise;
    this.stepOffset *= 1 - k(12);

    // Damped spring for the landing dip.
    this.dipVel += (-this.dip * 130 - this.dipVel * 17) * dt;
    this.dip += this.dipVel * dt;

    const running = state.mode === 'ground' || state.mode === 'wall';
    const targetBob = running && state.speed > 1.5 ? Math.min(1, state.speed / 9.6) : 0;
    this.bobAmount += (targetBob - this.bobAmount) * k(8);
    this.bobPhase += dt * (6 + state.speed * 0.55);
    const motion = reduceMotion ? 0 : 1;
    const bobY = Math.sin(this.bobPhase * 2) * 0.034 * this.bobAmount * motion;
    const bobX = Math.sin(this.bobPhase) * 0.022 * this.bobAmount * motion;

    let roll = -state.strafe * 0.016;
    // Lean the head towards the wall being run.
    if (state.mode === 'wall') roll = -state.wallSide * 0.13;
    else if (state.mode === 'vault') roll = Math.sin(state.moveT * Math.PI) * 0.09;
    else if (state.mode === 'slide') roll = 0.035;
    this.roll += (roll * motion - this.roll) * k(9);

    let pitchOffset = 0;
    if (state.mode === 'mantle') pitchOffset = -Math.sin(state.moveT * Math.PI) * 0.16 * motion;
    else if (state.mode === 'vault') pitchOffset = -Math.sin(state.moveT * Math.PI) * 0.09 * motion;

    const boost = THREE.MathUtils.clamp((state.speed - 6) / 9, 0, 1);
    const targetFov = 78 + boost * (reduceMotion ? 3 : 15);
    this.fov += (targetFov - this.fov) * k(5);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    this.eye.set(feet.x, feet.y + this.eyeHeight + this.stepOffset, feet.z);
    const rx = Math.cos(state.yaw);
    const rz = -Math.sin(state.yaw);
    this.camera.position.set(
      this.eye.x + rx * bobX,
      this.eye.y + bobY + this.dip * (reduceMotion ? 0.25 : 1),
      this.eye.z + rz * bobX,
    );
    this.camera.rotation.set(state.pitch + pitchOffset, state.yaw, this.roll, 'YXZ');
  }
}
