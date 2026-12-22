/**
 * The view. Mouse look is applied directly (never smoothed); everything that communicates
 * movement is layered on top and can be turned off with the reduced-motion setting.
 */
import { PerspectiveCamera } from 'three';
import { clamp, damp, lerp } from '../core/math.ts';
import type { CameraRig } from '../render/contracts.ts';
import { DEFAULT_SETTINGS } from '../game/Settings.ts';
import { EYE_CROUCH, EYE_STAND, FLOW_SPEED, STAND_HEIGHT } from './constants.ts';
import type { PlayerState, SimEvent } from './types.ts';

const WALL_ROLL = 0.13;
const ROLL_DURATION = 0.48;
const MAX_PITCH = 1.55;

export class FirstPersonCamera implements CameraRig {
  readonly camera: PerspectiveCamera;

  private baseFov: number;
  private fov: number;
  private eye = EYE_STAND;
  private roll = 0;
  private bobWeight = 0;
  private stepOffset = 0;
  private lastFeetY = 0;
  private wasGrounded = true;
  /** Vertical spring for landings and takeoffs, in metres. */
  private dip = 0;
  private dipVelocity = 0;
  private rollTime = -1;
  private shake = 0;
  private flourishTime = 0;
  private flourishDuration = 0;
  private flourish: 'vault' | 'mantle' | null = null;
  private kick = 0;

  constructor(baseFov: number = DEFAULT_SETTINGS.fov) {
    this.baseFov = baseFov;
    this.fov = baseFov;
    this.camera = new PerspectiveCamera(baseFov, 1, 0.08, 1500);
    this.camera.rotation.order = 'YXZ';
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  setBaseFov(fov: number): void {
    this.fov += fov - this.baseFov;
    this.baseFov = fov;
  }

  reset(state: PlayerState): void {
    this.eye = state.height < STAND_HEIGHT ? EYE_CROUCH : EYE_STAND;
    this.fov = this.baseFov;
    this.roll = this.bobWeight = this.stepOffset = this.dip = this.dipVelocity = 0;
    this.shake = this.kick = 0;
    this.rollTime = -1;
    this.flourish = null;
    this.lastFeetY = state.pos.y;
    this.wasGrounded = state.onGround;
    this.camera.position.set(state.pos.x, state.pos.y + this.eye, state.pos.z);
    this.camera.rotation.set(state.pitch, state.yaw, 0);
    this.applyFov();
  }

  onEvent(event: SimEvent): void {
    switch (event.type) {
      case 'jump':
        this.dipVelocity -= 0.55;
        break;
      case 'spring':
        this.dipVelocity -= 1.1;
        this.kick = 1;
        break;
      case 'walljump':
        this.dipVelocity -= 0.6;
        break;
      case 'land':
        if (event.roll) this.rollTime = 0;
        else this.dipVelocity -= clamp(event.fallSpeed - 3, 0, 15) * 0.19;
        if (event.hard) this.shake = 1;
        break;
      case 'vault':
      case 'mantle':
        this.flourish = event.type;
        this.flourishTime = 0;
        this.flourishDuration = event.duration;
        break;
      case 'zip-start':
        this.dipVelocity -= 0.9;
        break;
    }
  }

  update(state: PlayerState, alpha: number, dt: number, reducedMotion: boolean): void {
    const x = lerp(state.prevPos.x, state.pos.x, alpha);
    const y = lerp(state.prevPos.y, state.pos.y, alpha);
    const z = lerp(state.prevPos.z, state.pos.z, alpha);
    const speed = Math.hypot(state.vel.x, state.vel.z);
    const crouched = state.height < STAND_HEIGHT;

    // Stepping onto a lip moves the feet instantly; let the eye catch up smoothly.
    const rise = y - this.lastFeetY;
    if (dt > 0 && state.onGround && this.wasGrounded && Math.abs(rise) > 0.08 && Math.abs(rise) < 0.6) {
      this.stepOffset -= rise;
    }
    this.lastFeetY = y;
    this.wasGrounded = state.onGround;
    this.stepOffset = damp(this.stepOffset, 0, 14, dt);

    this.eye = damp(this.eye, crouched ? EYE_CROUCH : EYE_STAND, crouched ? 22 : 12, dt);

    // Landing spring.
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.dipVelocity += (-190 * this.dip - 21 * this.dipVelocity) * h;
      this.dip += this.dipVelocity * h;
    }
    this.dip = clamp(this.dip, -0.42, 0.14);

    // Field of view opens with speed.
    const rush = clamp((speed - 5) / (FLOW_SPEED - 5), 0, 1);
    let target = this.baseFov + rush * 12;
    if (state.mode === 'slide') target += 3;
    if (state.mode === 'zip') target = this.baseFov + 12 + clamp((state.zipSpeed - 9) / 8, 0, 1) * 7;
    if (reducedMotion) target = this.baseFov + rush * 4;
    this.fov = damp(this.fov, target, 5, dt);

    // Roll: lean into strafes, toward the wall being run, and a little while sliding.
    const lateral = state.vel.x * Math.cos(state.yaw) - state.vel.z * Math.sin(state.yaw);
    let rollTarget = -clamp(lateral, -10, 10) * 0.0026;
    if (state.mode === 'wallrun') rollTarget = -state.wallSide * WALL_ROLL;
    else if (state.mode === 'slide') rollTarget += 0.045;
    this.roll = damp(this.roll, reducedMotion ? 0 : rollTarget, 9, dt);

    // Head bob follows the stride so footfalls and sound agree.
    const running = state.mode === 'ground' && speed > 1;
    const bobTarget = running ? clamp(speed / 9, 0.25, 1) : state.mode === 'wallrun' ? 0.75 : 0;
    this.bobWeight = damp(this.bobWeight, bobTarget, 8, dt);
    const phase = Math.sin(Math.PI * state.stride);
    const bobY = (Math.abs(phase) - 0.64) * 0.075 * this.bobWeight;
    const bobX = phase * 0.028 * this.bobWeight;

    let pitch = state.pitch;
    let roll = this.roll;
    let lift = this.stepOffset;
    let side = 0;

    if (!reducedMotion) {
      lift += this.dip + bobY;
      side = bobX;

      if (this.rollTime >= 0) {
        this.rollTime += dt;
        const t = this.rollTime / ROLL_DURATION;
        if (t >= 1) this.rollTime = -1;
        else {
          const curve = Math.sin(Math.PI * t);
          pitch -= curve * 0.62;
          lift -= curve * 0.6;
          roll += curve * 0.09;
        }
      }
      if (this.flourish) {
        this.flourishTime += dt;
        const t = this.flourishTime / this.flourishDuration;
        if (t >= 1) this.flourish = null;
        else {
          const curve = Math.sin(Math.PI * t);
          pitch -= curve * (this.flourish === 'vault' ? 0.11 : 0.17);
          roll += curve * (this.flourish === 'vault' ? 0.075 : -0.035);
        }
      }
      this.shake = Math.max(0, this.shake - dt * 3.6);
      if (this.shake > 0) {
        const t = this.shake * 40;
        roll += Math.sin(t * 2.3) * 0.022 * this.shake;
        pitch += Math.sin(t * 3.1) * 0.016 * this.shake;
      }
      this.kick = Math.max(0, this.kick - dt * 2.5);
      pitch += Math.sin(Math.PI * this.kick) * 0.05;
    } else {
      this.flourish = null;
      this.rollTime = -1;
      this.shake = this.kick = 0;
    }

    // Never push the eye through the floor, or above the collision body.
    const eye = clamp(this.eye + lift, 0.34, Math.max(this.eye + 0.1, 0.9));
    const rightX = Math.cos(state.yaw);
    const rightZ = -Math.sin(state.yaw);
    this.camera.position.set(x + rightX * side, y + eye, z + rightZ * side);
    this.camera.rotation.set(clamp(pitch, -MAX_PITCH, MAX_PITCH), state.yaw, roll);
    this.applyFov();
  }

  private applyFov(): void {
    const fov = clamp(this.fov, 40, 110);
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
  }
}
