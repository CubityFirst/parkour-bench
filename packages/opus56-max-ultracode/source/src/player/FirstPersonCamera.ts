import * as THREE from 'three';
import { Glide } from './Glide';
import { TUNING } from './tuning';
import type { PlayerEvent, PlayerState } from './PlayerState';

const DEG = Math.PI / 180;
/** The eyes never trail the feet by more than this, so they stay well clear of the floor. */
const MAX_LAG = 0.9;

/** A value pulled back to zero by a damped spring; nudging it makes a soft bump. */
class Spring {
  value = 0;
  private velocity = 0;

  constructor(private readonly stiffness: number, private readonly damping: number) {}

  push(impulse: number): void {
    this.velocity += impulse;
  }

  update(dt: number): void {
    // Two half steps keep stiff springs stable on slow frames.
    for (let i = 0; i < 2; i++) {
      this.velocity += (-this.stiffness * this.value - this.damping * this.velocity) * (dt / 2);
      this.value += this.velocity * (dt / 2);
    }
  }

  reset(): void {
    this.value = 0;
    this.velocity = 0;
  }
}

/** Exponential approach that behaves the same at any frame rate. */
function approach(current: number, target: number, rate: number, dt: number): number {
  return target + (current - target) * Math.exp(-rate * dt);
}

export interface CameraFrame {
  dt: number;
  /** The simulated body, for state. */
  body: PlayerState;
  /** Feet position and running cycle, interpolated between simulation steps. */
  x: number;
  y: number;
  z: number;
  stride: number;
  yaw: number;
  pitch: number;
  /** -1 to 1: how hard the player is strafing. */
  strafe: number;
  /** Clear height above the feet, up to whatever is overhead. */
  headroom: number;
}

/**
 * Places the view at the runner's eyes and layers small movements on top: head
 * bob, leaning, landing dips and a widening view at speed. Everything here is
 * cosmetic; aiming is always exactly where the mouse put it.
 */
export class FirstPersonCamera {
  /** Horizontal field of view on a 16:9 screen, in degrees. */
  baseFov = 96;
  /** 1 for the full effect, near 0 for the reduced-motion option. */
  motion = 1;
  /** 0 to 1: how fast it feels, for the edge blur and the widening view. */
  rush = 0;

  private readonly eyeHeight = new Glide(TUNING.body.eyeStand);
  private readonly roll = new Glide(0);
  /** How far the eyes still trail behind feet that went up or down quickly. */
  private readonly lag = new Glide(0);
  private bobAmount = 0;
  private fovBoost = 0;
  private readonly dip = new Spring(190, 19);
  private readonly nod = new Spring(150, 17);
  private readonly sway = new Spring(95, 13);
  /** Progress of the current vault or climb, 0..1, or -1 when there is none. */
  private moveTime = -1;
  private moveLength = 0;
  private moveKind: 'vault' | 'mantle' = 'vault';
  /** The side the supporting hand is on, which the head leans towards. */
  private moveSide = 1;

  constructor(readonly camera: THREE.PerspectiveCamera) {
    camera.rotation.order = 'YXZ';
  }

  /** Forgets all motion, for respawns and cuts. */
  reset(): void {
    this.eyeHeight.jumpTo(TUNING.body.eyeStand);
    this.roll.jumpTo(0);
    this.lag.jumpTo(0);
    this.bobAmount = 0;
    this.fovBoost = 0;
    this.rush = 0;
    this.dip.reset();
    this.nod.reset();
    this.sway.reset();
    this.moveTime = -1;
  }

  handle(event: PlayerEvent): void {
    switch (event.type) {
      case 'jump':
        this.dip.push(event.kind === 'launch' ? -1.1 : -0.55);
        this.nod.push(event.kind === 'launch' ? 0.5 : 0.24);
        if (event.kind === 'wall') this.sway.push(-Math.sign(this.roll.value || 1) * 0.5);
        break;
      case 'land': {
        const force = Math.min(1, event.impact / 20);
        this.dip.push(-(0.7 + 3.4 * force * force));
        this.nod.push(-(0.16 + (event.hard ? 1.5 : 0.75) * force * force));
        break;
      }
      case 'footstep':
        // A tiny kick on each contact stops the bob feeling like a sine wave.
        this.dip.push(-0.1 * Math.min(1, event.speed / 9));
        this.sway.push(event.side * 0.035);
        break;
      case 'slideStart':
        this.nod.push(0.35);
        break;
      case 'vault':
      case 'mantle':
        this.moveTime = 0;
        this.moveLength = event.duration + 0.18;
        this.moveKind = event.type;
        this.moveSide = event.side;
        break;
      case 'bump':
        this.nod.push(-0.5);
        this.dip.push(-0.4);
        break;
      case 'ziplineStart':
        this.dip.push(-1.2);
        break;
      default:
        break;
    }
  }

  update(frame: CameraFrame): void {
    const { dt, body, yaw, pitch, stride } = frame;
    const { camera, motion } = this;
    const speed = body.mode === 'zipline' ? Math.hypot(body.vx, body.vy, body.vz) : body.speed;

    // Eye height: quick down into a slide, a touch slower back up.
    const low = body.height < TUNING.body.standHeight - 0.01 && body.mode !== 'vault' && body.mode !== 'mantle';
    this.eyeHeight.update(low ? TUNING.body.eyeLow : TUNING.body.eyeStand, low ? 25 : 16, dt);

    // Steps, clipped edges, vaults and climbs move the feet almost at once; the eyes follow smoothly.
    this.lag.value = Math.max(-MAX_LAG, Math.min(MAX_LAG, this.lag.value + body.stepOffset));
    body.stepOffset = 0;
    this.lag.update(0, 18, dt);

    this.dip.update(dt);
    this.nod.update(dt);
    this.sway.update(dt);

    // Head bob follows the feet: down on each contact, side to side once per pair of steps.
    const running = body.mode === 'ground' || body.mode === 'wallrun' || body.mode === 'crouch';
    const bobTarget = running ? Math.min(1, body.speed / 9) : 0;
    this.bobAmount = approach(this.bobAmount, bobTarget, running ? 8 : 12, dt);
    const bobUp = -Math.abs(Math.cos(stride)) * 0.052 * this.bobAmount;
    const bobSide = Math.sin(stride) * 0.03 * this.bobAmount;

    // Lean: feet out to the wall while wall running, into the turn while strafing.
    let rollTarget = -frame.strafe * 1.1 * DEG * Math.min(1, speed / 6);
    if (body.mode === 'wallrun') rollTarget = body.wallSide * 9.5 * DEG;
    else if (body.mode === 'slide') rollTarget = -2.4 * DEG;
    this.roll.update(rollTarget, 14, dt);

    let movePitch = 0;
    let moveRoll = 0;
    let moveDrop = 0;
    if (this.moveTime >= 0) {
      this.moveTime += dt;
      const t = this.moveTime / this.moveLength;
      if (t >= 1) {
        this.moveTime = -1;
      } else {
        const swell = Math.sin(Math.PI * t);
        if (this.moveKind === 'vault') {
          movePitch = -4.5 * DEG * swell;
          moveRoll = -this.moveSide * 4.5 * DEG * swell;
          moveDrop = -0.22 * swell;
        } else {
          movePitch = (Math.sin(Math.PI * 2 * t) * 2.6 - 1.6 * swell) * DEG;
          moveRoll = -this.moveSide * 2.6 * DEG * swell;
          moveDrop = -0.16 * swell;
        }
      }
    }

    // Speed widens the view; it settles faster than it builds.
    const rushTarget = Math.min(1, Math.max(0, (speed - 6.2) / 6));
    this.rush = approach(this.rush, rushTarget, rushTarget > this.rush ? 3.2 : 4.5, dt);
    const fovTarget = this.rush * 11 + (body.mode === 'slide' ? 3 : 0);
    this.fovBoost = approach(this.fovBoost, fovTarget, 6, dt);

    // A slide can come so late that the view has not dropped yet: never let it cut through what is overhead.
    const highest = frame.headroom - 0.12;
    if (this.eyeHeight.value > highest) this.eyeHeight.jumpTo(highest);
    const eye = Math.min(
      frame.y + highest,
      frame.y + this.eyeHeight.value + this.lag.value + (bobUp + this.dip.value * 0.62 + moveDrop) * motion,
    );
    const right = (bobSide + this.sway.value * 0.05) * motion;
    camera.position.set(frame.x + Math.cos(yaw) * right, eye, frame.z - Math.sin(yaw) * right);
    camera.rotation.set(
      Math.min(1.54, Math.max(-1.54, pitch + (this.nod.value * 0.32 + movePitch) * motion)),
      yaw,
      (this.roll.value + moveRoll + this.sway.value * 0.06) * motion - bobSide * 0.09 * motion,
    );

    const horizontal = this.baseFov + this.fovBoost * (0.25 + 0.75 * motion);
    // The setting is horizontal at 16:9; keep the matching vertical angle on any shape of screen.
    const vertical = 2 * Math.atan(Math.tan((horizontal * DEG) / 2) / (16 / 9)) / DEG;
    if (Math.abs(camera.fov - vertical) > 0.005) {
      camera.fov = vertical;
      camera.updateProjectionMatrix();
    }
  }
}
