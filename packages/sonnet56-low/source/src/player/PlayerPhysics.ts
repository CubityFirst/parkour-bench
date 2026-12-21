/** Body state plus collision-resolved integration. */
import { CollisionWorld, HALF_WIDTH } from '../world/CollisionWorld.ts';

export const STAND_HEIGHT = 1.8;
export const SLIDE_HEIGHT = 0.9;
export const WALK_SPEED = 5.5;
export const SPRINT_SPEED = 9.5;
export const CROUCH_SPEED = 3;
export const GRAVITY = 24;
export const JUMP_SPEED = 8.4;
export const STEP_HEIGHT = 0.4;

export class PlayerPhysics {
  x = 0; y = 0; z = 0;
  vx = 0; vy = 0; vz = 0;
  height = STAND_HEIGHT;
  grounded = false;
  world: CollisionWorld;

  constructor(world: CollisionWorld) { this.world = world; }

  get speed(): number { return Math.hypot(this.vx, this.vz); }

  teleport(x: number, y: number, z: number): void {
    this.x = x; this.y = y; this.z = z;
    this.vx = this.vy = this.vz = 0;
    this.height = STAND_HEIGHT;
    this.grounded = true;
  }

  canStand(): boolean {
    return this.world.free(this.x, this.y, this.z, STAND_HEIGHT);
  }

  /** Moves one fixed step. Sub-steps so fast motion cannot tunnel through thin geometry. */
  integrate(dt: number): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(this.vx), Math.abs(this.vy), Math.abs(this.vz)) * dt / 0.2));
    const h = dt / n;
    const wasGrounded = this.grounded;
    this.grounded = false;
    for (let i = 0; i < n; i++) {
      this.moveHorizontal('x', this.vx * h, wasGrounded);
      this.moveHorizontal('z', this.vz * h, wasGrounded);
      this.moveVertical(this.vy * h);
    }
  }

  private moveHorizontal(axis: 'x' | 'z', delta: number, canStep: boolean): void {
    if (delta === 0) return;
    this[axis] += delta;
    for (let guard = 0; guard < 4; guard++) {
      const b = this.world.overlap(this.x, this.y, this.z, this.height);
      if (!b) return;
      const rise = b.maxY - this.y;
      if (canStep && rise <= STEP_HEIGHT && this.world.free(this.x, b.maxY, this.z, this.height)) {
        this.y = b.maxY;
        continue;
      }
      const min = axis === 'x' ? b.minX : b.minZ;
      const max = axis === 'x' ? b.maxX : b.maxZ;
      this[axis] = delta > 0 ? min - HALF_WIDTH : max + HALF_WIDTH;
      if (axis === 'x') this.vx = 0; else this.vz = 0;
    }
  }

  private moveVertical(delta: number): void {
    this.y += delta;
    for (let guard = 0; guard < 4; guard++) {
      const b = this.world.overlap(this.x, this.y, this.z, this.height);
      if (!b) return;
      if (delta <= 0) { this.y = b.maxY; this.grounded = true; }
      else this.y = b.minY - this.height;
      this.vy = 0;
    }
  }
}
