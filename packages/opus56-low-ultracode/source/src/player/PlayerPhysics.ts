import { Vector3 } from 'three';
import type { Aabb, CollisionWorld, Solid } from '../world/CollisionWorld.ts';

export const BODY = {
  halfWidth: 0.32,
  standHeight: 1.8,
  crouchHeight: 0.9,
  /** Kerbs up to this height are walked over without losing speed. */
  stepHeight: 0.42,
} as const;

/** Longest distance the body may travel between two overlap tests. */
const MAX_SUBSTEP = 0.12;

/**
 * The player's body: a box standing on `pos` (feet centre) that is moved one
 * axis at a time through the collision world.
 */
export class PlayerPhysics {
  readonly pos = new Vector3();
  readonly vel = new Vector3();
  height: number = BODY.standHeight;
  grounded = false;
  ground: Solid | null = null;
  /** Downward speed of the most recent landing, consumed by the controller. */
  impact = 0;
  /** Vertical distance the feet were lifted by steps, consumed by the camera. */
  stepLift = 0;

  private readonly world: CollisionWorld;
  private readonly box: Aabb = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  reset(pos: Vector3): void {
    this.pos.copy(pos);
    this.vel.set(0, 0, 0);
    this.height = BODY.standHeight;
    this.grounded = false;
    this.ground = null;
    this.impact = 0;
    this.stepLift = 0;
  }

  /** The body's box if its feet were at the given point. */
  boxAt(x: number, y: number, z: number, height = this.height): Aabb {
    const b = this.box;
    b.minX = x - BODY.halfWidth; b.maxX = x + BODY.halfWidth;
    b.minY = y; b.maxY = y + height;
    b.minZ = z - BODY.halfWidth; b.maxZ = z + BODY.halfWidth;
    return b;
  }

  fits(x: number, y: number, z: number, height = this.height): boolean {
    return this.world.isFree(this.boxAt(x, y, z, height));
  }

  /** Grow back to standing height, only when nothing is overhead. */
  tryStand(): boolean {
    if (this.height >= BODY.standHeight) return true;
    if (!this.fits(this.pos.x, this.pos.y, this.pos.z, BODY.standHeight)) return false;
    this.height = BODY.standHeight;
    return true;
  }

  crouch(): void {
    this.height = BODY.crouchHeight;
  }

  /** Integrate velocity for dt with collision. Sub-steps rule out tunnelling. */
  move(dt: number): void {
    const wasGrounded = this.grounded;
    const longest = Math.max(Math.abs(this.vel.x), Math.abs(this.vel.y), Math.abs(this.vel.z)) * dt;
    const steps = Math.max(1, Math.ceil(longest / MAX_SUBSTEP));
    const h = dt / steps;
    this.grounded = false;
    this.ground = null;
    for (let i = 0; i < steps; i++) {
      this.moveSide('x', this.vel.x * h);
      this.moveSide('z', this.vel.z * h);
      this.moveVertical(this.vel.y * h);
    }
    if (!this.grounded && wasGrounded && this.vel.y <= 0) this.snapDown();
  }

  private moveSide(axis: 'x' | 'z', delta: number): void {
    if (delta === 0) return;
    const p = this.pos;
    p[axis] += delta;
    const hits = this.world.query(this.boxAt(p.x, p.y, p.z));
    if (hits.length === 0) return;

    let top = -Infinity;
    let face = p[axis];
    for (const s of hits) {
      top = Math.max(top, s.maxY);
      const lo = axis === 'x' ? s.minX : s.minZ;
      const hi = axis === 'x' ? s.maxX : s.maxZ;
      face = delta > 0 ? Math.min(face, lo - BODY.halfWidth) : Math.max(face, hi + BODY.halfWidth);
    }

    // Step over kerbs. Also applies in the air, so a landing that clips the lip
    // of a roof by a few centimetres is forgiven, and a take-off half way up a
    // springboard is not stopped by its next step.
    const lift = top - p.y;
    if (lift <= BODY.stepHeight && this.fits(p.x, top, p.z)) {
      p.y = top;
      this.stepLift += lift;
      return;
    }
    p[axis] = face;
    this.vel[axis] = 0;
  }

  private moveVertical(delta: number): void {
    const p = this.pos;
    p.y += delta;
    const hits = this.world.query(this.boxAt(p.x, p.y, p.z));
    if (hits.length > 0) {
      if (delta <= 0) {
        let floor = hits[0];
        for (const s of hits) if (s.maxY > floor.maxY) floor = s;
        this.land(floor);
      } else {
        for (const s of hits) p.y = Math.min(p.y, s.minY - this.height);
        this.vel.y = 0;
      }
    }
  }

  private land(floor: Solid): void {
    this.pos.y = floor.maxY;
    if (this.vel.y < 0) this.impact = Math.max(this.impact, -this.vel.y);
    this.vel.y = 0;
    this.grounded = true;
    this.ground = floor;
  }

  /** Stay glued to the floor when walking down small steps. */
  private snapDown(): void {
    const p = this.pos;
    const b = this.boxAt(p.x, p.y - BODY.stepHeight, p.z, BODY.stepHeight);
    let floor: Solid | null = null;
    for (const s of this.world.query(b)) {
      if (s.maxY <= p.y + 1e-3 && (!floor || s.maxY > floor.maxY)) floor = s;
    }
    if (!floor) return;
    this.stepLift += floor.maxY - p.y;
    this.pos.y = floor.maxY;
    this.vel.y = 0;
    this.grounded = true;
    this.ground = floor;
  }
}
