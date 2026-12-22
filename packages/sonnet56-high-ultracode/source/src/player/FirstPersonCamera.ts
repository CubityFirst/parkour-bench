/**
 * Turns the simulated player into a first-person view: eye height, head motion and field of
 * view. It only reads player state; nothing here feeds back into the simulation.
 */
import * as THREE from 'three';
import type { Settings } from '../game/GameState';
import { CollisionWorld } from '../world/CollisionWorld';
import { createLevel } from '../world/Level';
import type { Vec3 } from '../world/types';
import { clamp01, damp, smoothstep, Spring, StrideClock } from './motion';
import { TUNING } from './tuning';
import type { PlayerEvent, PlayerInput, PlayerState } from './types';

/** Eye height while the hands are busy with a vault or climb (the body box is crouched). */
const EYE_ON_OBSTACLE = 1.05;
const WALL_ROLL = 0.16;
/** How far the head moves away from the wall during a wall run. */
const WALL_LEAN = 0.07;
const ROLL_SECONDS = 0.6;
const MAX_VIEW_PITCH = 1.55;
/** Gap kept between the eye and the underside of a low duct (the near plane is 0.08). */
const CEILING_GAP = 0.12;
const MIN_EYE = 0.3;

/**
 * `settings.fov` is read as the horizontal angle of a 4:3 picture, so wider screens see more
 * to the sides. The default 78 gives 62.6 degrees vertical (about 94 horizontal at 16:9);
 * the slider range 65..100 maps to 51..84 degrees vertical.
 */
export function verticalFov(setting: number): number {
  const half = THREE.MathUtils.degToRad(setting / 2);
  return THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(half) * 0.75));
}

export class FirstPersonCamera {
  readonly camera = new THREE.PerspectiveCamera(verticalFov(78), 1, 0.08, 3000);

  /** Used only to keep the eye under overhead ducts while crouched. */
  private readonly world: CollisionWorld;
  private readonly stride = new StrideClock();
  private readonly dip = new Spring(13);
  private readonly nod = new Spring(11);
  private readonly tilt = new Spring(10);

  private eye: number = TUNING.eyeStand;
  /** Vertical offset that hides the instant jump of stepping over a kerb. */
  private step = 0;
  private lastFeetY = 0;
  private groundedTime = 0;
  private bobWeight = 0;
  private strafeRoll = 0;
  private wallRoll = 0;
  private fovBoost = 0;
  private zipWeight = 0;
  private zipTime = 0;
  private movePitch = 0;
  private moveRoll = 0;
  private rollTime = Infinity;
  private lastWallSide = 0;
  private snap = true;

  constructor(world: CollisionWorld = new CollisionWorld(createLevel().solids)) {
    this.world = world;
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  reset(): void {
    this.stride.reset();
    this.dip.reset();
    this.nod.reset();
    this.tilt.reset();
    this.step = 0;
    this.groundedTime = 0;
    this.bobWeight = 0;
    this.strafeRoll = 0;
    this.wallRoll = 0;
    this.fovBoost = 0;
    this.zipWeight = 0;
    this.zipTime = 0;
    this.movePitch = 0;
    this.moveRoll = 0;
    this.rollTime = Infinity;
    this.lastWallSide = 0;
    this.snap = true;
  }

  handle(event: PlayerEvent): void {
    switch (event.type) {
      case 'footstep':
        this.stride.footfall();
        break;
      case 'jump':
        this.nod.kick(-0.028);
        this.dip.kick(-0.035);
        break;
      case 'pad':
        this.nod.kick(-0.05);
        this.dip.kick(-0.08);
        break;
      case 'land': {
        // A roll has its own dip, so the landing one mostly steps aside.
        const scale = this.rollTime < 0.05 ? 0.3 : 1;
        const depth = Math.max(0.015, Math.min(0.24, (event.impact - 4) * 0.017)) * scale;
        this.dip.kick(-depth);
        this.nod.kick(-depth * 0.3);
        break;
      }
      case 'roll':
        this.rollTime = 0;
        break;
      case 'walljump':
        this.tilt.kick(this.lastWallSide * 0.05);
        this.nod.kick(-0.03);
        break;
      case 'slideStart':
        this.tilt.kick(0.04);
        this.nod.kick(-0.02);
        break;
      case 'zipStart':
        this.zipTime = 0;
        this.dip.kick(-0.09);
        break;
      case 'zipEnd':
        this.nod.kick(-0.035);
        break;
      default:
        break;
    }
  }

  /** `feet` is the (interpolated) position to draw from. A `dt` of 0 leaves motion frozen. */
  update(dt: number, state: PlayerState, _input: PlayerInput, settings: Settings, feet: Vec3): void {
    const speed = Math.hypot(state.vel.x, state.vel.z);
    const grounded = state.mode === 'ground' || state.mode === 'slide';
    const scripted = state.mode === 'vault' || state.mode === 'mantle';
    const crouched = state.height < TUNING.standHeight;
    const eyeTarget = scripted ? EYE_ON_OBSTACLE : crouched ? TUNING.eyeCrouch : TUNING.eyeStand;

    if (this.snap) {
      this.snap = false;
      this.eye = eyeTarget;
      this.lastFeetY = feet.y;
    }

    if (dt > 0) {
      // Drop quickly into a slide, rise a little more gently.
      this.eye = damp(this.eye, eyeTarget, eyeTarget < this.eye ? 17 : 11, dt);
      this.absorbSteps(dt, grounded, feet.y);
      this.advanceMotion(dt, state, speed);
    }

    this.compose(state, settings, feet, crouched);
  }

  /** Cancels sudden height changes while running so kerbs do not jolt the view. */
  private absorbSteps(dt: number, grounded: boolean, feetY: number): void {
    const rise = feetY - this.lastFeetY;
    this.lastFeetY = feetY;
    // Just after touching down, falling motion is still being interpolated: leave that alone.
    const isStep = grounded && (this.groundedTime > 0.05 || rise > 0.05) && Math.abs(rise) < 0.6;
    if (isStep) this.step = Math.max(-0.5, Math.min(0.5, this.step - rise));
    this.groundedTime = grounded ? this.groundedTime + dt : 0;
    this.step = damp(this.step, 0, 14, dt);
  }

  private advanceMotion(dt: number, state: PlayerState, speed: number): void {
    const { mode, vel, yaw } = state;
    if (state.wallSide !== 0) this.lastWallSide = state.wallSide;

    const running = (mode === 'ground' && speed > 1) || mode === 'wallrun';
    this.bobWeight = damp(this.bobWeight, running ? clamp01(speed / TUNING.runSpeed) : 0, 9, dt);
    if (running) this.stride.advance(speed, dt);

    const lateral = vel.x * Math.cos(yaw) - vel.z * Math.sin(yaw);
    const strafes = mode === 'ground' || mode === 'air';
    const strafeTarget = strafes ? -Math.max(-1, Math.min(1, lateral / TUNING.sprintSpeed)) * 0.022 : 0;
    this.strafeRoll = damp(this.strafeRoll, strafeTarget, 8, dt);

    // Positive roll tips the head left, which is away from a wall on the right.
    this.wallRoll = damp(this.wallRoll, state.wallSide * WALL_ROLL, state.wallSide ? 9 : 7, dt);

    const total = mode === 'zipline' ? Math.hypot(speed, vel.y) : speed;
    this.fovBoost = damp(this.fovBoost, smoothstep(5.5, 14, total) * 9, 4, dt);

    this.zipWeight = damp(this.zipWeight, mode === 'zipline' ? 1 : 0, 5, dt);
    this.zipTime += dt;

    const progress = state.moveProgress;
    const arc = Math.sin(Math.PI * progress);
    let pitch = 0;
    let roll = 0;
    if (mode === 'vault') {
      pitch = -0.11 * arc;
      roll = 0.065 * arc;
    } else if (mode === 'mantle') {
      pitch = -0.17 * Math.sin(Math.PI * smoothstep(0, 1, progress));
      roll = -0.04 * Math.sin(Math.PI * 2 * progress);
    }
    this.movePitch = damp(this.movePitch, pitch, 22, dt);
    this.moveRoll = damp(this.moveRoll, roll, 22, dt);

    this.dip.step(dt);
    this.nod.step(dt);
    this.tilt.step(dt);
    this.rollTime += dt;
  }

  private compose(state: PlayerState, settings: Settings, feet: Vec3, crouched: boolean): void {
    // Full strength, or nothing; the few effects that carry information are only reduced.
    const motion = settings.reducedMotion ? 0 : 1;
    const soft = settings.reducedMotion ? 0.2 : 1;

    const sprint = clamp01((Math.hypot(state.vel.x, state.vel.z) - TUNING.runSpeed) / 3.2);
    const phase = this.stride.phase * Math.PI;
    const bob = this.bobWeight * motion;
    const bobY = -Math.cos(phase * 2) * (0.02 + 0.022 * sprint) * bob;
    const bobX = Math.sin(phase) * (0.012 + 0.012 * sprint) * bob;
    const bobRoll = Math.sin(phase) * (0.002 + 0.003 * sprint) * bob;

    const zip = this.zipWeight * motion;
    const swayRoll = Math.sin(this.zipTime * 2.3) * 0.024 * zip;
    const swayX = Math.sin(this.zipTime * 2.3 + 1.2) * 0.03 * zip;
    const swayY = Math.sin(this.zipTime * 4.1) * 0.012 * zip;

    // A forward roll suggested by a deep, short nose-down swing rather than a full turn.
    const u = this.rollTime / ROLL_SECONDS;
    const tumble = u < 1 ? Math.sin(Math.PI * Math.pow(u, 0.8)) ** 2 : 0;
    const rollPitch = -0.95 * tumble * (settings.reducedMotion ? 0.12 : 1);
    const rollDip = -0.34 * tumble * soft;
    const rollTwist = u < 1 ? Math.sin(Math.PI * 2 * u) * 0.09 * motion : 0;

    let eye = this.eye + this.step + this.dip.value * soft + rollDip + bobY + swayY;
    eye = Math.max(MIN_EYE, eye);

    const lean = -(this.wallRoll / WALL_ROLL) * WALL_LEAN * motion;
    const side = bobX + swayX + lean;
    const x = feet.x + Math.cos(state.yaw) * side;
    const z = feet.z - Math.sin(state.yaw) * side;
    let y = feet.y + eye;
    if (crouched) y = Math.min(y, this.ceilingLimit(x, z, feet.y, state.vel));
    this.camera.position.set(x, y, z);

    const pitch = state.pitch + (this.nod.value + this.movePitch) * motion + rollPitch;
    const roll =
      (this.strafeRoll + this.tilt.value + this.moveRoll) * motion +
      this.wallRoll * (settings.reducedMotion ? 0.25 : 1) +
      bobRoll +
      swayRoll +
      rollTwist;
    this.camera.rotation.set(
      Math.max(-MAX_VIEW_PITCH, Math.min(MAX_VIEW_PITCH, pitch)),
      state.yaw,
      roll,
      'YXZ',
    );

    const fov = verticalFov(settings.fov) + this.fovBoost * motion;
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
  }

  /**
   * Highest the eye may be so it never enters an overhead duct. The eased eye height alone
   * could still be above the duct when a slide starts late, so the limit slopes down on the
   * approach and is strict underneath.
   */
  private ceilingLimit(x: number, z: number, feetY: number, vel: Vec3): number {
    const speed = Math.hypot(vel.x, vel.z);
    const reach = speed > 0.5 ? 1.2 : 0;
    const aheadX = x + (reach ? (vel.x / speed) * reach : 0);
    const aheadZ = z + (reach ? (vel.z / speed) * reach : 0);
    const lowest = feetY + TUNING.crouchHeight - 0.05;
    const solids = this.world.query({
      minX: Math.min(x, aheadX) - 0.2,
      maxX: Math.max(x, aheadX) + 0.2,
      minY: lowest,
      maxY: feetY + TUNING.standHeight + 0.3,
      minZ: Math.min(z, aheadZ) - 0.2,
      maxZ: Math.max(z, aheadZ) + 0.2,
    });
    let limit = Infinity;
    for (const solid of solids) {
      if (solid.minY < lowest) continue; // a wall or floor, not something overhead
      const gap = Math.hypot(
        Math.max(solid.minX - x, 0, x - solid.maxX),
        Math.max(solid.minZ - z, 0, z - solid.maxZ),
      );
      limit = Math.min(limit, solid.minY - CEILING_GAP + Math.max(0, gap - 0.16) * 1.1);
    }
    return limit;
  }
}
