import { Vector3, type PerspectiveCamera } from 'three';
import { clamp, damp, DEG, inverseLerp, lerp, saturate, smoothstep, Spring, wrapAngle } from '../core/math.ts';
import type { PlayerController, PlayerEvent } from './PlayerController.ts';
import { RUN } from './tuning.ts';

/** Eye height above the feet, in metres. */
export const EYE = { stand: 1.64, crouch: 0.76, slide: 0.66 } as const;

/** Vertical field of view, in degrees. */
const FOV = { rest: 66, sprint: 73.5, momentum: 76.5, fastest: 83 } as const;
const MAX_PITCH = 88 * DEG;
/** Wider than this sideways and ultra-wide screens would look like a fisheye. */
const MAX_HORIZONTAL_FOV = 118 * DEG;

/** How much of each effect remains in each camera setting. */
interface MotionScale {
  bob: number;
  tilt: number;
  impact: number;
  zoom: number;
  streaks: number;
}
const FULL: MotionScale = { bob: 1, tilt: 1, impact: 1, zoom: 1, streaks: 1 };
const REDUCED: MotionScale = { bob: 0, tilt: 0.12, impact: 0.25, zoom: 0.15, streaks: 0 };

/** Everything that is interpolated between two simulation ticks. */
interface Pose {
  x: number;
  y: number;
  z: number;
  side: number;
  pitch: number;
  roll: number;
  fov: number;
  streaks: number;
}
const newPose = (): Pose => ({ x: 0, y: 0, z: 0, side: 0, pitch: 0, roll: 0, fov: FOV.rest, streaks: 0 });
const POSE_KEYS = Object.keys(newPose()) as (keyof Pose)[];

/**
 * Turns what the body does into what the eyes see. All motion is worked out
 * once per simulation tick and blended in between, so it looks the same at any
 * frame rate. Mouse look skips that blending and is always up to date.
 */
export class FirstPersonCamera {
  yaw = 0;
  pitch = 0;
  /** Set for players who prefer a calm camera. */
  reducedMotion = false;

  /** Eye position of the current frame, without head bob. */
  readonly eye = new Vector3();
  /** Point on screen that the speed streaks run away from, 0..1. */
  readonly streakFocus = { x: 0.5, y: 0.5 };
  streaks = 0;

  private readonly player: PlayerController;
  private readonly before = newPose();
  private readonly now = newPose();

  private readonly height = new Spring(3.4, 1);
  private readonly impact = new Spring(2.5, 0.6);
  private readonly tilt = new Spring(2.1, 0.8);
  private readonly nudge = new Spring(3, 0.7);
  private stepOffset = 0;
  private bob = 0;
  private strafe = 0;
  private turning = 0;
  private lastYaw = 0;
  private slide = 0;
  private riding = 0;
  private fov: number = FOV.rest;
  private readonly heading = new Vector3();

  constructor(player: PlayerController) {
    this.player = player;
    this.reset(0);
  }

  /** Looks along `yaw` with every effect at rest, for a fresh start. */
  reset(yaw: number): void {
    this.yaw = yaw;
    this.pitch = -2 * DEG;
    this.lastYaw = yaw;
    this.height.reset(EYE.stand);
    this.impact.reset();
    this.tilt.reset();
    this.nudge.reset();
    this.stepOffset = 0;
    this.bob = 0;
    this.strafe = 0;
    this.turning = 0;
    this.slide = 0;
    this.riding = 0;
    this.fov = FOV.rest;
    this.update(1 / 120);
    Object.assign(this.before, this.now);
  }

  look(yaw: number, pitch: number): void {
    this.yaw = wrapAngle(this.yaw + yaw);
    this.pitch = clamp(this.pitch + pitch, -MAX_PITCH, MAX_PITCH);
  }

  /** Kicks the springs. Strength is what PlayerController reports, 0..1. */
  react(event: PlayerEvent, strength: number): void {
    switch (event) {
      case 'jump':
      case 'wallJump':
        this.impact.velocity += 0.5;
        break;
      case 'land': {
        // Sliding into a landing swallows most of it.
        const softened = this.player.state === 'slide' ? 0.35 : 1;
        this.impact.velocity -= (0.35 + 3.4 * strength) * softened;
        break;
      }
      case 'bump':
        this.nudge.velocity -= 1.1 * strength;
        break;
      case 'zipline':
        this.impact.velocity -= 2;
        break;
      case 'vault':
        this.nudge.velocity += 0.25;
        break;
    }
  }

  /** Advances all camera motion by one simulation tick. */
  update(dt: number): void {
    const { player, now } = this;
    const { body, state } = player;
    const motion = this.reducedMotion ? REDUCED : FULL;
    Object.assign(this.before, now);

    const speed = body.planarSpeed;
    const right = { x: Math.cos(this.yaw), z: -Math.sin(this.yaw) };
    const pace = saturate(speed / RUN.sprintSpeed);

    // --- height ---------------------------------------------------------
    // Steps and ledges are climbed in an instant; the eyes follow smoothly.
    this.stepOffset = damp(this.stepOffset - body.stepDelta, 0, 13, dt);
    let stance: number = player.crouched ? EYE.crouch : EYE.stand;
    if (state === 'slide') stance = EYE.slide;
    if (state === 'mantle') stance = EYE.stand - 0.62 * smoothstep(0.15, 0.7, player.moveProgress);
    const height = this.height.update(stance, dt);
    // Knees come up over an obstacle, so the head travels in a flatter line.
    const hop = state === 'vault' ? Math.sin(Math.PI * player.moveProgress) : 0;
    const dip = this.impact.update(0, dt) * motion.impact;

    // --- head bob -------------------------------------------------------
    const onFeet = (state === 'ground' && body.grounded) || state === 'wallrun';
    this.bob = damp(this.bob, onFeet && speed > 0.6 ? 0.3 + 0.7 * pace : 0, 9, dt);
    // Lowest just after a foot comes down; sideways once every two steps.
    const phase = player.stride - 0.16;
    const lift = -Math.cos(phase * 2 * Math.PI) * 0.027 * this.bob * motion.bob;
    const sway = Math.sin(phase * Math.PI) * 0.02 * this.bob * motion.bob;

    // --- lean -----------------------------------------------------------
    const lateral = (body.velocity.x * right.x + body.velocity.z * right.z) / RUN.walkSpeed;
    this.strafe = damp(this.strafe, clamp(lateral, -1, 1), 8, dt);
    const turned = wrapAngle(this.yaw - this.lastYaw) / dt;
    this.lastYaw = this.yaw;
    this.turning = damp(this.turning, clamp(turned, -5, 5) * pace, 6, dt);
    this.slide = damp(this.slide, state === 'slide' ? 1 : 0, 9, dt);
    this.riding = damp(this.riding, state === 'zipline' ? 1 : 0, 4, dt);
    // On a wall the feet push in and the head leans out.
    const wall = this.tilt.update(state === 'wallrun' ? player.wallSide * 10 * DEG : 0, dt);
    const hang =
      state === 'zipline'
        ? Math.sin(player.stateTime * 2.3) * (0.6 + 1.4 * Math.exp(-player.stateTime)) * DEG
        : 0;

    const roll =
      -this.strafe * 1.3 * DEG +
      this.turning * 0.42 * DEG +
      wall +
      hang +
      hop * 4.5 * DEG +
      this.slide * 1.8 * DEG;
    const pitch = -hop * 8 * DEG * Math.cos(Math.PI * player.moveProgress * 0.5) - this.riding * 3 * DEG;

    now.x = body.position.x;
    now.z = body.position.z;
    now.y = body.position.y + this.stepOffset + height - hop * 0.6 + dip + lift;
    now.side = sway;
    now.roll = roll * motion.tilt + sway * 0.24 * motion.bob;
    now.pitch =
      pitch * motion.tilt +
      dip * 0.36 +
      lift * 0.16 +
      this.nudge.update(0, dt) * 0.35 * motion.impact +
      this.slide * 0.8 * DEG * motion.tilt;

    // --- speed ----------------------------------------------------------
    const travel = body.velocity.length();
    const fast = state === 'zipline' ? travel : speed;
    let fov: number = lerp(FOV.rest, FOV.sprint, smoothstep(RUN.walkSpeed * 0.75, RUN.sprintSpeed, fast));
    fov = lerp(fov, FOV.momentum, inverseLerp(RUN.sprintSpeed, RUN.sprintSpeed + RUN.momentumBonus, fast));
    fov = lerp(fov, FOV.fastest, inverseLerp(12, 17.5, fast));
    this.fov = damp(this.fov, fov, fov > this.fov ? 4.5 : 3, dt);
    now.fov = lerp(FOV.rest + 2, this.fov, motion.zoom);
    const rush = 0.035 * smoothstep(8.6, 11.2, fast) + 0.06 * smoothstep(11.5, 17.5, fast);
    now.streaks = damp(now.streaks, rush * motion.streaks, 5, dt);
  }

  /** Places the camera for one frame, `alpha` of the way between two ticks. */
  apply(camera: PerspectiveCamera, alpha: number): void {
    const pose = SCRATCH;
    for (const key of POSE_KEYS) pose[key] = lerp(this.before[key], this.now[key], alpha);

    this.eye.set(pose.x, pose.y, pose.z);
    camera.position.set(
      pose.x + Math.cos(this.yaw) * pose.side,
      pose.y,
      pose.z - Math.sin(this.yaw) * pose.side,
    );
    camera.rotation.set(clamp(this.pitch + pose.pitch, -89 * DEG, 89 * DEG), this.yaw, pose.roll, 'YXZ');

    const widest = (2 * Math.atan(Math.tan(MAX_HORIZONTAL_FOV / 2) / camera.aspect)) / DEG;
    camera.fov = Math.min(pose.fov, widest);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    this.aimStreaks(camera, pose.streaks);
  }

  /** Streaks run away from the direction of travel, and fade when looking aside. */
  private aimStreaks(camera: PerspectiveCamera, strength: number): void {
    const { velocity } = this.player.body;
    const length = velocity.length();
    this.streaks = 0;
    if (strength < 0.002 || length < 1) return;
    this.heading.copy(velocity).divideScalar(length).transformDirection(camera.matrixWorldInverse);
    const ahead = -this.heading.z;
    if (ahead < 0.35) return;
    const scale = Math.tan((camera.fov * DEG) / 2) * ahead;
    this.streakFocus.x = clamp(0.5 + (0.5 * this.heading.x) / (scale * camera.aspect), 0.1, 0.9);
    this.streakFocus.y = clamp(0.5 + (0.5 * this.heading.y) / scale, 0.25, 0.75);
    this.streaks = strength * smoothstep(0.35, 0.8, ahead);
  }
}

const SCRATCH = newPose();
