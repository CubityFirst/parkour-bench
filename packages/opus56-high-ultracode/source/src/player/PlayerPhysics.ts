import type { BoxCollider, CollisionWorld } from '../world/CollisionWorld.ts';
import { TUNING } from './Tuning.ts';

/** Longest distance moved between collision checks; well below the body radius. */
const MAX_MOVE = 0.12;
/** How far the feet follow the floor down over steps and ramps. */
const SNAP_DOWN = 0.4;
/** Widest overlap with a corner that is slipped past instead of hit. */
const CORNER_SLIP = 0.32;
/** In the air there is no way to correct a line, so be more generous. */
const CORNER_SLIP_AIR = 0.6;
const CORNER_TURNS = [0, 0.17, 0.34];
const CORNER_MIN_SPEED = 4;

/**
 * The runner's body as an upright cylinder: position (of the feet), velocity,
 * and collision response. Knows nothing about input or parkour moves.
 */
export class PlayerPhysics {
  x = 0;
  y = 0;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  height: number = TUNING.standHeight;
  grounded = false;
  /** Box the runner stands on while grounded. */
  ground: BoxCollider | null = null;
  /** Downward speed at the most recent touch-down. */
  impact = 0;
  /** Normal of the wall hit during the last move, or zero. */
  wallX = 0;
  wallZ = 0;

  readonly world: CollisionWorld;

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  get speed(): number {
    return Math.hypot(this.vx, this.vz);
  }

  teleport(x: number, y: number, z: number): void {
    this.x = x;
    this.y = y;
    this.z = z;
    this.vx = this.vy = this.vz = 0;
    this.height = TUNING.standHeight;
    this.grounded = false;
    this.ground = null;
    this.impact = 0;
    this.wallX = this.wallZ = 0;
  }

  /**
   * Moves by velocity * dt and resolves collisions. Returns true on the step
   * the runner touches down.
   */
  move(dt: number): boolean {
    this.wallX = this.wallZ = 0;
    const distance = Math.max(this.speed, Math.abs(this.vy)) * dt;
    const steps = Math.max(1, Math.ceil(distance / MAX_MOVE));
    let landed = false;
    for (let i = 0; i < steps; i++) {
      this.moveHorizontal(dt / steps);
      landed = this.moveVertical(dt / steps) || landed;
    }
    return landed;
  }

  /** True when there is room for a body of `height` at the current position. */
  hasRoom(height: number): boolean {
    // Slightly narrower than the body, so touching a wall never counts as blocked.
    return this.world.isFree(this.x, this.z, TUNING.radius - 0.03, this.y + TUNING.stepHeight, this.y + height);
  }

  private moveHorizontal(dt: number): void {
    const step = this.grounded ? TUNING.stepHeight : this.vy <= 0 ? TUNING.airStepHeight : 0.02;
    const pushed = this.world.pushOut(
      this.x + this.vx * dt, this.z + this.vz * dt, TUNING.radius, this.y + step, this.y + this.height);
    this.x = pushed.x;
    this.z = pushed.z;
    if (pushed.normals.length > 0 && this.slipPastCorner(pushed.normals[0], pushed.normals[1], this.y + step, dt)) return;
    for (let i = 0; i < pushed.normals.length; i += 2) {
      const nx = pushed.normals[i];
      const nz = pushed.normals[i + 1];
      const into = this.vx * nx + this.vz * nz;
      if (into >= 0) continue;
      this.vx -= nx * into;
      this.vz -= nz * into;
      this.wallX = nx;
      this.wallZ = nz;
    }
  }

  /**
   * Clipping the last few centimetres of a corner should not stop a sprint.
   * If a small sidestep would clear the obstacle, shift sideways and keep the
   * velocity. Returns false for real walls, which are handled normally.
   */
  private slipPastCorner(normalX: number, normalZ: number, minY: number, dt: number): boolean {
    const speed = this.speed;
    if (speed < CORNER_MIN_SPEED) return false;
    const headX = this.vx / speed;
    const headZ = this.vz / speed;
    // Skimming along a wall needs no help.
    if (headX * normalX + headZ * normalZ > -0.35) return false;
    const maxY = this.y + this.height;
    const slim = TUNING.radius - 0.02;
    const slip = this.grounded ? CORNER_SLIP : CORNER_SLIP_AIR;
    for (const turn of CORNER_TURNS) {
      for (const side of [1, -1]) {
        // Sidestep, and if needed bend the run a little to the same side.
        const cos = Math.cos(turn * side);
        const sin = Math.sin(turn * side);
        const dirX = headX * cos - headZ * sin;
        const dirZ = headX * sin + headZ * cos;
        const offsetX = -headZ * side * slip;
        const offsetZ = headX * side * slip;
        const clear = [0, 0.6, 1.2].every((ahead) => this.world.isFree(
          this.x + offsetX + dirX * ahead, this.z + offsetZ + dirZ * ahead, slim, minY, maxY));
        if (!clear) continue;
        const shift = Math.min(1, speed * dt / slip);
        this.x += offsetX * shift;
        this.z += offsetZ * shift;
        this.vx = dirX * speed;
        this.vz = dirZ * speed;
        return true;
      }
    }
    return false;
  }

  private moveVertical(dt: number): boolean {
    const wasGrounded = this.grounded;
    const targetY = this.y + this.vy * dt;

    if (this.vy > 0) {
      const ceiling = this.world.ceilingAt(this.x, this.z, TUNING.radius - 0.03, this.y + this.height * 0.6);
      if (targetY + this.height > ceiling) {
        this.y = Math.max(this.y, ceiling - this.height);
        this.vy = 0;
      } else {
        this.y = targetY;
      }
      this.leaveGround();
      return false;
    }

    const step = wasGrounded ? TUNING.stepHeight : TUNING.airStepHeight;
    const reach = wasGrounded ? SNAP_DOWN : 0;
    const hit = this.world.groundAt(this.x, this.z, TUNING.footRadius, targetY - reach, this.y + step);
    if (!hit) {
      this.y = targetY;
      this.leaveGround();
      return false;
    }
    this.y = hit.y;
    this.ground = hit.box;
    this.grounded = true;
    if (wasGrounded) {
      this.vy = 0;
      return false;
    }
    this.impact = -this.vy;
    this.vy = 0;
    return true;
  }

  private leaveGround(): void {
    this.grounded = false;
    this.ground = null;
  }
}
