import * as THREE from 'three';
import { clamp, damp, DEG, lerp, smoothstep, wrapAngle } from '../util/math';
import { DampedSpring } from './body/DampedSpring';
import { interpolatedStride } from './body/gait';
import type { PlayerController, PlayerEvent } from './PlayerController';
import { TUNING } from './tuning';

export interface CameraOptions {
  reducedMotion: boolean;
  /** Horizontal field of view at rest, for a 16:9 screen. */
  fov: number;
}

/** Everything the camera adds to the raw view. Metres and degrees; all of it eases back to zero. */
const FEEL = {
  bob: { vertical: 0.03, lateral: 0.01, roll: 0.3, wallShare: 0.6 },
  /** Lean while strafing, and per rad/s of turning at full sprint. */
  strafeRoll: 1.5,
  turnRoll: 0.75,
  maxTurnRoll: 2.2,
  /**
   * Wall run, in degrees. The feet are on the wall and the body hangs outwards, so the head leans
   * away from the wall and the horizon rises on the open side.
   */
  wallRoll: 8,
  wallOffset: 0.08,
  slideRoll: 2.6,
  slideNod: -2.6,
  vault: { eye: 0.86, roll: 4.5, pitch: -4 },
  mantle: { eye: 1.02, quickEye: 1.3, roll: 1.8, lookUp: 1.6, pitch: -3 },
  zip: { eye: 1.71, roll: 1.7, lateral: 0.045 },
  /** Extra horizontal field of view at sprint speed, and on top of that at zip-line speed. */
  sprintFov: 8.5,
  rushFov: 3.5,
  reducedFov: 2,
  /** How much lower the head is at full sprint. */
  sprintLean: 0.035,
  maxDip: 0.62,
} as const;

/** Lowest the eyes ever get above the feet. */
const MIN_EYE = 0.5;
const MAX_PITCH = 89.5 * DEG;

/**
 * Turns the runner's state into a view: eye height, bob, tilt, roll, impacts and field of view.
 *
 * The direction the player aims in is never touched. Roll does not move the aim, and pitch is only
 * ever added as a short nod (landing, vault, mantle, dropping into a slide) that returns to zero.
 */
export class FirstPersonCamera {
  /** 0..1, how strongly speed should be visible (used for the edge blur). */
  speedEffect = 0;

  private readonly eye = new DampedSpring(12);
  /** Eases the instant height change of walking up or down a small step. */
  private readonly step = new DampedSpring(15);
  /** A step taken in the newest physics step: the interpolated position has not fully climbed it yet. */
  private freshStep = 0;
  /** Knees: impacts push it down, take-offs lift it. Returns with one barely visible overshoot. */
  private readonly knees = new DampedSpring(12.5, 0.82);
  private readonly tilt = new DampedSpring(9.5);
  private readonly nod = new DampedSpring(10);
  /** Pitch and roll that follow the progress of a vault or mantle. */
  private readonly gesturePitch = new DampedSpring(18);
  private readonly gestureRoll = new DampedSpring(18);
  private readonly wallShift = new DampedSpring(9);
  private readonly sway = new DampedSpring(6);
  private wallNormalX = 0;
  private wallNormalZ = 0;
  private bobWeight = 0;
  private turnRate = 0;
  private lastYaw: number | null = null;
  private fovKick = 0;
  /** Which way the next mantle or slide leans; alternates so repeated moves differ. */
  private leanSide: 1 | -1 = 1;
  /** Whether the current mantle is the short hop onto a low ledge. */
  private quickMantle = false;

  constructor(readonly camera: THREE.PerspectiveCamera) {
    this.reset();
  }

  reset(): void {
    this.speedEffect = this.fovKick = this.bobWeight = this.turnRate = this.freshStep = 0;
    this.lastYaw = null;
    this.eye.reset(TUNING.body.eyeStand);
    for (const spring of [this.step, this.knees, this.tilt, this.nod, this.wallShift, this.sway]) spring.reset();
    this.gesturePitch.reset();
    this.gestureRoll.reset();
  }

  handleEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'land': {
        // Grows faster than the impact: a hop is a nudge, a long drop bends the knees deeply.
        const force = event.impact * event.impact;
        this.knees.velocity -= Math.min(11, 0.55 + force * 0.026);
        this.nod.kick(-Math.min(3.6, 0.35 + force * 0.0085));
        break;
      }
      case 'jump':
        this.knees.velocity += 0.95;
        this.nod.kick(0.7);
        break;
      case 'wallJump':
        this.knees.velocity += 0.7;
        this.tilt.velocity -= event.side * 22;
        break;
      case 'step':
        this.step.value -= this.freshStep;
        this.freshStep = event.height;
        break;
      case 'slideStart':
        this.nod.kick(FEEL.slideNod);
        this.leanSide = this.leanSide === 1 ? -1 : 1;
        break;
      case 'mantle':
        this.leanSide = this.leanSide === 1 ? -1 : 1;
        this.quickMantle = event.quick;
        // The arms take the weight for a moment before they pull.
        this.knees.velocity -= event.quick ? 0.4 : 1.5;
        break;
      case 'zipStart':
        this.knees.velocity -= 1.3;
        this.nod.kick(0.9);
        break;
      case 'zipEnd':
        this.knees.velocity -= 0.5;
        break;
    }
  }

  /**
   * @param alpha blend factor between the previous and the current physics step
   */
  update(dt: number, alpha: number, player: PlayerController, yaw: number, pitch: number, options: CameraOptions): void {
    const motion = options.reducedMotion ? 0 : 1;
    const { camera } = this;
    const { state, speed } = player;
    const p = player.position;
    const q = player.previousPosition;

    const eyeHeight = this.updateEyeHeight(dt, player);
    const step = this.updateStep(dt, alpha, p.y - q.y);
    const knees = this.knees.update(dt) * (motion ? 1 : 0.3);

    // Head bob: lowest just after a foot strikes, with a sharp bottom and a floating top. The two
    // feet are not quite equal, and the head sways a little over the foot that carries the weight.
    const running = (state === 'ground' && !player.crouched) || state === 'wallRun';
    const effort = running ? smoothstep(speed, 0.8, 10) * (state === 'wallRun' ? FEEL.bob.wallShare : 1) : 0;
    this.bobWeight = damp(this.bobWeight, effort * motion, running ? 7 : 11, dt);
    const stride = interpolatedStride(player, alpha);
    const beat = (stride - 0.13) * Math.PI * 2;
    const side = Math.cos(stride * Math.PI);
    const bounce = (-Math.cos(beat) - 0.18 * Math.cos(2 * beat)) * (1 + 0.12 * side);
    const bobUp = bounce * FEEL.bob.vertical * this.bobWeight;
    const bobRight = -side * FEEL.bob.lateral * this.bobWeight;
    const bobRoll = side * FEEL.bob.roll * this.bobWeight;

    // Hanging on the cable: a slow pendulum that builds up after the grab.
    const riding = state === 'zip';
    const sway = this.sway.update(dt, riding ? motion : 0);
    const swing = player.stateTime * 1.9;
    const swayRight = sway * Math.sin(swing) * FEEL.zip.lateral;
    const swayRoll = sway * Math.sin(swing + 0.5) * FEEL.zip.roll;

    if (state === 'wallRun') {
      this.wallNormalX = player.wallNormalX;
      this.wallNormalZ = player.wallNormalZ;
    }
    const wallShift = this.wallShift.update(dt, state === 'wallRun' ? FEEL.wallOffset * motion : 0);

    const right = bobRight + swayRight;
    camera.position.set(
      lerp(q.x, p.x, alpha) + Math.cos(yaw) * right + this.wallNormalX * wallShift,
      lerp(q.y, p.y, alpha) + step + Math.max(MIN_EYE, eyeHeight + bobUp + clamp(knees, -FEEL.maxDip, 0.2)),
      lerp(q.z, p.z, alpha) - Math.sin(yaw) * right + this.wallNormalZ * wallShift,
    );

    const tilt = this.tilt.update(dt, this.targetTilt(dt, player, yaw)) * motion;
    this.updateGesture(dt, player, motion);
    const nod = this.nod.update(dt) * motion + this.gesturePitch.value;
    const roll = tilt + this.gestureRoll.value + bobRoll + swayRoll;
    camera.rotation.set(clamp(pitch + nod * DEG, -MAX_PITCH, MAX_PITCH), yaw, roll * DEG, 'YXZ');

    this.updateSpeed(dt, player, options);
  }

  /** Standing, ducked or folded over an obstacle, always as one eased motion. */
  private updateEyeHeight(dt: number, player: PlayerController): number {
    const { state, moveProgress } = player;
    const { eyeStand, eyeSlide } = TUNING.body;
    // Leaning into a sprint brings the head a little closer to the ground.
    const lean = state === 'ground' ? smoothstep(player.speed, 4, TUNING.ground.sprintSpeed) * FEEL.sprintLean : 0;
    let target = eyeStand - lean;
    let frequency = this.eye.frequency;
    if (state === 'slide' || player.crouched) {
      target = eyeSlide;
      // Ducked at the very last moment? Then the head has to be out of the way sooner.
      const blocked = this.eye.value > eyeSlide + 0.15 && !player.physics.hasHeadroom(this.eye.value + 0.12);
      frequency = blocked ? 42 : 16;
    } else if (state === 'vault') {
      target = moveProgress < 0.7 ? FEEL.vault.eye : lerp(FEEL.vault.eye, eyeStand, 0.45);
      frequency = 17;
    } else if (state === 'mantle') {
      const low = this.quickMantle ? FEEL.mantle.quickEye : FEEL.mantle.eye;
      target = moveProgress < 0.72 ? low : eyeStand;
      frequency = moveProgress < 0.72 ? 19 : 14;
    } else if (state === 'zip') {
      target = FEEL.zip.eye;
    }
    return this.eye.update(dt, target, frequency);
  }

  /** Offset that turns the instant height change of a small step into a short glide. */
  private updateStep(dt: number, alpha: number, climbed: number): number {
    const offset = this.step.update(dt);
    if (this.freshStep === 0) return offset;
    if (climbed / this.freshStep > 0.5) return offset - this.freshStep * alpha;
    this.step.value -= this.freshStep;
    this.freshStep = 0;
    return this.step.value;
  }

  /** Roll in degrees; positive leans the head to the left. */
  private targetTilt(dt: number, player: PlayerController, yaw: number): number {
    if (this.lastYaw !== null && dt > 0) {
      const rate = wrapAngle(yaw - this.lastYaw) / dt;
      this.turnRate = damp(this.turnRate, rate, 12, dt);
    }
    this.lastYaw = yaw;

    const { state } = player;
    if (state === 'wallRun') return player.wallSide * FEEL.wallRoll;
    if (state === 'vault' || state === 'mantle' || state === 'zip') return 0;
    const pace = smoothstep(player.speed, 1, TUNING.ground.sprintSpeed);
    const grip = state === 'air' ? 0.5 : 1;
    const turn = clamp(this.turnRate * FEEL.turnRoll, -FEEL.maxTurnRoll, FEEL.maxTurnRoll) * pace;
    const slide = state === 'slide' ? this.leanSide * FEEL.slideRoll : 0;
    return (turn - player.strafeInput * FEEL.strafeRoll) * grip + slide;
  }

  /**
   * Vault: dive over the hands and lean left while the legs swing past on the right.
   * Mantle: glance up at the edge, then push over it.
   */
  private updateGesture(dt: number, player: PlayerController, motion: number): void {
    const { state, moveProgress: t } = player;
    let pitch = 0;
    let roll = 0;
    if (state === 'vault') {
      const arc = Math.sin(Math.PI * Math.min(1, t * 1.1));
      pitch = arc * FEEL.vault.pitch;
      roll = arc * FEEL.vault.roll;
    } else if (state === 'mantle') {
      const size = this.quickMantle ? 0.5 : 1;
      pitch = size * (t < 0.35 ? FEEL.mantle.lookUp : FEEL.mantle.pitch * Math.sin(Math.PI * Math.min(1, (t - 0.35) / 0.65)));
      roll = size * Math.sin(Math.PI * t) * FEEL.mantle.roll * this.leanSide;
    }
    this.gesturePitch.update(dt, pitch * motion);
    this.gestureRoll.update(dt, roll * motion);
  }

  /** Field of view and edge blur follow the speed, a little late, so acceleration can be felt. */
  private updateSpeed(dt: number, player: PlayerController, options: CameraOptions): void {
    const falling = Math.max(0, -player.velocity.y - 10) * 0.8;
    const speed = Math.hypot(player.speed, falling);
    const { sprintSpeed } = TUNING.ground;
    const sprint = smoothstep(speed, 5.4, sprintSpeed);
    const rush = smoothstep(speed, sprintSpeed, 16);
    const kick = options.reducedMotion ? sprint * FEEL.reducedFov : sprint * FEEL.sprintFov + rush * FEEL.rushFov;
    this.fovKick = damp(this.fovKick, kick, kick > this.fovKick ? 3.6 : 2.8, dt);
    this.speedEffect = damp(this.speedEffect, options.reducedMotion ? 0 : sprint * 0.45 + rush * 0.55, 4, dt);

    // The setting is horizontal at 16:9; keep the same vertical angle on other screens.
    const vertical = 2 * Math.atan(Math.tan(((options.fov + this.fovKick) * DEG) / 2) / (16 / 9));
    this.camera.fov = vertical / DEG;
    this.camera.updateProjectionMatrix();
  }
}
