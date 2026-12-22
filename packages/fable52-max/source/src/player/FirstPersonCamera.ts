/**
 * First-person camera: mouse look plus all the secondary motion that makes running feel
 * physical - head bob in step with the stride, a wider view at speed, roll into strafes
 * and turns, a tilt away from the wall during a wall run, a dip on landing, and small
 * kicks for vaults, climbs and slides.
 *
 * Everything except mouse look is scaled by `motion`, which the "reduce camera motion"
 * setting lowers.
 */
import * as THREE from 'three';
import { DEG, Spring, clamp, damp, lerp, smoothstep } from '../core/math.ts';
import type { PlayerController, PlayerEvent } from './PlayerController.ts';
import { TUNING as T } from './Tuning.ts';

const MAX_PITCH = 89 * DEG;
/** Radians per pixel of mouse travel at sensitivity 1. */
const LOOK_SCALE = 0.0021;
/** Most the field of view ever widens at speed, in degrees. */
export const MAX_FOV_KICK = 15;

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;
  /** Vertical field of view at rest, in degrees. */
  baseFov = 68;
  /** 1 = full camera motion; the accessibility setting lowers it. */
  motion = 1;

  // --- values other systems read (arms, body, post effect)
  /** Eye position without bob, in world space. */
  readonly eye = new THREE.Vector3();
  bobX = 0;
  bobY = 0;
  /** Total roll in radians. */
  roll = 0;
  /** 0..1, how fast the world is rushing past (drives the speed streaks). */
  rush = 0;
  /** Current extra field of view in degrees. */
  fovKick = 0;
  /** Yaw rate in radians per second, smoothed. */
  turnRate = 0;

  private readonly dip = new Spring(190, 19);
  private readonly nod = new Spring(150, 17);
  private readonly tilt = new Spring(120, 17);
  private readonly lean = new Spring(150, 21);
  private bobAmount = 0;
  private lastYaw = 0;
  private time = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.12, 3200);
    this.camera.rotation.order = 'YXZ';
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Snap to a new heading (spawn, respawn) and settle every spring. */
  reset(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = pitch;
    this.lastYaw = yaw;
    this.turnRate = 0;
    this.dip.reset();
    this.nod.reset();
    this.tilt.reset();
    this.lean.reset();
    this.bobAmount = 0;
    this.bobX = this.bobY = 0;
    this.roll = 0;
    this.rush = 0;
    this.fovKick = 0;
  }

  /** Mouse look. `dx`/`dy` are in pixels. */
  applyLook(dx: number, dy: number, sensitivity: number, invertY: boolean): void {
    const k = LOOK_SCALE * sensitivity;
    this.yaw -= dx * k;
    this.pitch = clamp(this.pitch - dy * k * (invertY ? -1 : 1), -MAX_PITCH, MAX_PITCH);
  }

  handleEvent(e: PlayerEvent): void {
    const m = this.motion;
    switch (e.type) {
      case 'jump':
        this.dip.kick(0.55 * m);
        this.nod.kick(0.16 * m);
        break;
      case 'land': {
        const s = Math.min(e.speed, 24);
        this.dip.kick(-s * 0.17 * m);
        this.nod.kick(-s * (e.hard ? 0.075 : 0.05) * m);
        break;
      }
      case 'slideStart':
        this.nod.kick(-0.4 * m);
        break;
      case 'wallRunStart':
        this.dip.kick(0.35 * m);
        break;
      case 'wallJump':
        this.dip.kick(0.6 * m);
        this.nod.kick(0.2 * m);
        break;
      case 'vault':
        this.tilt.kick(-1.3 * m);
        this.nod.kick(-0.8 * m);
        break;
      case 'mantle':
        this.nod.kick(-(0.5 + 0.3 * e.rise) * m);
        break;
      case 'zipStart':
        this.dip.kick(-0.9 * m);
        this.nod.kick(-0.3 * m);
        break;
      case 'zipEnd':
        this.dip.kick(0.35 * m);
        break;
      case 'bonk':
        this.nod.kick(-0.5 * m);
        this.dip.kick(-0.35 * m);
        break;
      default:
        break;
    }
  }

  /**
   * Places the camera for this frame. `alpha` is the interpolation factor between the
   * previous and the current physics step.
   */
  update(player: PlayerController, alpha: number, dt: number): void {
    const b = player.body;
    const m = this.motion;
    this.time += dt;

    const x = lerp(player.prevX, b.x, alpha) + player.visX;
    const z = lerp(player.prevZ, b.z, alpha) + player.visZ;
    const y =
      lerp(player.prevY, b.y, alpha) +
      lerp(player.prevEyeHeight, player.eyeHeight, alpha) +
      lerp(player.prevStepOffset, player.stepOffset, alpha) +
      player.visY;
    this.eye.set(x, y, z);

    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    // --- field of view: widens with speed, a touch more in a slide or on a wall
    const v = Math.hypot(player.speed, b.vy * 0.35);
    let kick = 8.5 * smoothstep(T.walkSpeed, T.sprintSpeed + 1.5, v) + 6 * smoothstep(T.sprintSpeed + 1.5, 17.5, v);
    if (player.sliding) kick += 2.5;
    if (player.wallRunning) kick += 2;
    kick = Math.min(MAX_FOV_KICK, kick) * (0.35 + 0.65 * m);
    this.fovKick = damp(this.fovKick, kick, 5.5, dt);
    const fov = this.baseFov + this.fovKick;
    if (Math.abs(this.camera.fov - fov) > 0.005) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    this.rush = m >= 1 ? smoothstep(10.5, 17.5, v) : 0;

    // --- head bob, in step with the stride
    const moving = (b.onGround && !player.sliding && player.speed > 1.2) || player.wallRunning;
    const bobTarget = moving ? clamp(player.speed / T.sprintSpeed, 0.35, 1.2) * (player.crouching ? 0.6 : 1) : 0;
    this.bobAmount = damp(this.bobAmount, bobTarget, moving ? 9 : 14, dt);
    const phase = player.stride;
    const step = phase - Math.floor(phase);
    this.bobY = -Math.cos(step * Math.PI * 2) * 0.026 * this.bobAmount * m;
    this.bobX = Math.sin(phase * Math.PI) * 0.02 * this.bobAmount * m;
    const bobRoll = Math.sin(phase * Math.PI) * 0.0035 * this.bobAmount * m;

    // --- roll: wall-run tilt (away from the wall), strafing, leaning into turns
    let tiltTarget = 0;
    if (player.wallRunning) tiltTarget = player.wallSide * 0.235;
    else if (player.sliding) tiltTarget = 0.05;
    else if (player.zip) tiltTarget = Math.sin(this.time * 1.9) * 0.022;
    this.tilt.update(tiltTarget * m, dt);

    const lateral = b.vx * rightX + b.vz * rightZ;
    let dyaw = this.yaw - this.lastYaw;
    this.lastYaw = this.yaw;
    if (dt > 1e-5) {
      dyaw = clamp(dyaw / dt, -8, 8);
      this.turnRate = damp(this.turnRate, dyaw, 12, dt);
    }
    const speedFactor = smoothstep(2, 9, player.speed);
    const leanTarget = -clamp(lateral / 9, -1, 1) * 0.03 + clamp(this.turnRate * 0.011 * speedFactor, -0.04, 0.04);
    this.lean.update(leanTarget * m, dt);

    this.dip.update(0, dt);
    this.nod.update(0, dt);
    this.roll = this.tilt.value + this.lean.value + bobRoll;

    const lift = clamp(this.bobY + this.dip.value, -0.32, 0.2);
    this.camera.position.set(x + rightX * this.bobX, y + lift, z + rightZ * this.bobX);
    this.camera.rotation.set(clamp(this.pitch + this.nod.value, -MAX_PITCH, MAX_PITCH), this.yaw, this.roll, 'YXZ');
  }
}
