/**
 * The runner's head: eye height, bob, roll, landing dip, field of view and the
 * short gestures for vaults and pull-ups. Every effect is scaled down by the
 * "reduced camera motion" setting.
 */

import * as THREE from 'three';
import { BODY, MOVE } from '../game/config.ts';
import type { PlayerController, PlayerEvent } from './PlayerController.ts';

const DEG = Math.PI / 180;
const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;

/** A critically-damped-ish spring used for impacts. */
class Spring {
  value = 0;
  private velocity = 0;
  private readonly stiffness: number;
  private readonly damping: number;

  constructor(stiffness: number, damping: number) {
    this.stiffness = stiffness;
    this.damping = damping;
  }

  kick(velocity: number): void {
    this.velocity += velocity;
  }

  reset(): void {
    this.value = this.velocity = 0;
  }

  update(dt: number): void {
    // Sub-step so a slow frame cannot make the spring blow up.
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.velocity += (-this.stiffness * this.value - this.damping * this.velocity) * h;
      this.value += this.velocity * h;
    }
  }
}

export interface CameraSettings {
  fov: number;
  reducedMotion: boolean;
}

export class FirstPersonCamera {
  readonly camera = new THREE.PerspectiveCamera(70, 1, 0.08, 2400);
  /** 0 at a jog, 1 at full momentum; drives the speed blur and wind. */
  rush = 0;
  roll = 0;
  pitch = 0;
  eye: number = BODY.eyeStand;

  private readonly dip = new Spring(190, 19);
  private readonly nod = new Spring(150, 17);
  private stepOffset = 0;
  private bobWeight = 0;
  private fovKick = 0;
  private lean = 0;
  private tumble = 1;

  reset(): void {
    this.dip.reset();
    this.nod.reset();
    this.stepOffset = this.bobWeight = this.fovKick = this.lean = this.rush = this.roll = 0;
    this.eye = BODY.eyeStand;
    this.tumble = 1;
  }

  react(event: PlayerEvent, settings: CameraSettings): void {
    const amount = settings.reducedMotion ? 0.3 : 1;
    switch (event.type) {
      case 'land': {
        const impact = clamp((event.speed - 4) / 14, 0, 1);
        this.dip.kick(-(0.35 + impact * 2.1) * amount * (event.speed > 2 ? 1 : 0));
        this.nod.kick(-impact * 1.3 * amount);
        break;
      }
      case 'hardLanding':
        this.nod.kick(-1.4 * amount);
        break;
      case 'jump':
      case 'walljump':
        this.dip.kick(-0.45 * amount);
        this.nod.kick(0.18 * amount);
        break;
      case 'stepUp':
        this.stepOffset = Math.max(-0.5, this.stepOffset - event.height);
        break;
      case 'stepDown':
        this.stepOffset = Math.min(0.5, this.stepOffset + event.height);
        break;
      case 'roll':
        if (!settings.reducedMotion) this.tumble = 0;
        break;
      default:
        break;
    }
  }

  /** `at` is the interpolated feet position, `strafe` the -1..1 input. */
  update(
    dt: number,
    player: PlayerController,
    at: THREE.Vector3,
    yaw: number,
    pitch: number,
    strafe: number,
    settings: CameraSettings,
  ): void {
    const reduced = settings.reducedMotion;
    const mode = player.mode;
    const speed = player.speed;
    const low = mode === 'slide' || mode === 'crouch';
    const climbing = mode === 'vault' || mode === 'mantle';
    const eyeTarget = low ? BODY.eyeLow : climbing ? 1.38 : BODY.eyeStand;
    this.eye = damp(this.eye, eyeTarget, low ? 17 : 11, dt);
    this.stepOffset = damp(this.stepOffset, 0, 13, dt);
    this.dip.update(dt);
    this.nod.update(dt);

    // Head bob follows the footfalls: lowest as each foot lands.
    const striding = (mode === 'ground' && speed > 1) || mode === 'wallrun';
    this.bobWeight = damp(this.bobWeight, striding && !reduced ? clamp(speed / MOVE.sprintSpeed, 0, 1) : 0, 9, dt);
    const phase = player.stride * Math.PI;
    const bobY = (Math.abs(Math.sin(phase)) - 0.62) * 0.075 * this.bobWeight;
    const bobX = Math.sin(phase) * 0.026 * this.bobWeight;

    let leanTarget = 0;
    let pitchOffset = this.nod.value * 0.14;
    if (mode === 'wallrun') leanTarget = -player.wallSide * 8.5 * DEG * (reduced ? 0.35 : 1);
    else if (!reduced) {
      leanTarget = -strafe * 1.15 * DEG * clamp(speed / MOVE.runSpeed, 0, 1);
      if (mode === 'slide') leanTarget += 2.6 * DEG;
    }
    this.lean = damp(this.lean, leanTarget, mode === 'wallrun' ? 9 : 7, dt);
    let roll = this.lean;

    if (player.motion) {
      const u = clamp(player.motion.time / player.motion.plan.duration, 0, 1);
      const swing = Math.sin(Math.PI * u) * (reduced ? 0.25 : 1);
      if (mode === 'vault') {
        roll += swing * 4.5 * DEG;
        pitchOffset -= swing * 6 * DEG;
      } else if (mode === 'mantle') {
        roll -= swing * 2.5 * DEG;
        pitchOffset -= swing * 9 * DEG;
      }
    }
    // A landing roll: the view dips forward and comes back up.
    if (this.tumble < 1) {
      this.tumble = Math.min(1, this.tumble + dt / 0.46);
      const curve = Math.sin(Math.PI * this.tumble) ** 2;
      pitchOffset -= curve * 34 * DEG;
      roll += curve * 7 * DEG;
    }

    this.roll = roll;
    this.pitch = clamp(pitch + pitchOffset, -89.5 * DEG, 89.5 * DEG);
    this.camera.position.set(
      at.x + Math.cos(yaw) * bobX,
      at.y + this.eye + this.stepOffset + this.dip.value * 0.55 + bobY,
      at.z - Math.sin(yaw) * bobX,
    );
    this.camera.rotation.set(this.pitch, yaw, roll, 'YXZ');

    const fast = clamp((speed - 6.4) / 5.2, 0, 1);
    this.rush = damp(this.rush, fast, 5, dt);
    const kick = (fast * 11 + (mode === 'wallrun' ? 3 : 0)) * (reduced ? 0.25 : 1);
    this.fovKick = damp(this.fovKick, kick, 5.5, dt);
    const fov = settings.fov + this.fovKick;
    if (Math.abs(this.camera.fov - fov) > 0.02) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
  }
}
