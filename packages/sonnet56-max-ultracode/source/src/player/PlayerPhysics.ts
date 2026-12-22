/**
 * Kinematic box-versus-world movement. The player is an axis-aligned box whose origin is at the feet.
 * Motion is resolved one axis at a time in sub-steps of at most `MAX_STEP`, which is smaller than the
 * box half width and the thinnest level geometry, so nothing can be tunnelled through.
 */
import { type Vec3, vec3, copyVec } from '../core/math.ts';
import { type CollisionWorld, EPS } from '../world/CollisionWorld.ts';
import type { Solid } from '../world/types.ts';
import { TUNING } from './tuning.ts';

const MAX_STEP = 0.2;
/** How far the feet probe below to count as standing. */
const GROUND_PROBE = 0.04;
/** How far a grounded player is pulled down to stay attached when walking down small steps. */
const SNAP_DOWN = 0.32;

export interface Contacts {
  /** Sign of the surface normal hit on each horizontal axis (0 = none). */
  hitX: number;
  hitZ: number;
  hitCeiling: boolean;
  /** Downward speed at the moment of touching ground this step (0 = no new contact). */
  impactSpeed: number;
  /** Height climbed by auto step-up this step, for camera smoothing. */
  steppedUp: number;
}

export class PlayerPhysics {
  readonly world: CollisionWorld;
  position: Vec3 = vec3();
  velocity: Vec3 = vec3();
  height: number = TUNING.standHeight;
  grounded = false;
  /** The solid currently supporting the player, if any. */
  ground: Solid | null = null;

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  reset(position: Vec3): void {
    this.position = copyVec(position);
    this.velocity = vec3();
    this.height = TUNING.standHeight;
    this.grounded = false;
    this.ground = null;
    this.refreshGround();
  }

  /** True if a box of `height` with feet at (x, y, z) would not intersect anything. */
  isFree(x: number, y: number, z: number, height: number = this.height): boolean {
    const r = TUNING.halfWidth;
    return !this.world.isBlocked(x - r, y, z - r, x + r, y + height, z + r);
  }

  /** The highest solid directly supporting a footprint at (x, y, z), within `depth` below it. */
  findGround(x: number, y: number, z: number, depth: number): { top: number; solid: Solid } | null {
    const r = TUNING.halfWidth;
    const hits = this.world.query(x - r, y - depth, z - r, x + r, y + EPS * 2, z + r);
    let best: { top: number; solid: Solid } | null = null;
    for (const solid of hits) {
      if (solid.max.y > y + EPS * 2) continue;
      if (!best || solid.max.y > best.top) best = { top: solid.max.y, solid };
    }
    return best;
  }

  /** Re-evaluate `grounded` without moving. */
  refreshGround(): void {
    if (this.velocity.y > 0.01) {
      this.grounded = false;
      this.ground = null;
      return;
    }
    const found = this.findGround(this.position.x, this.position.y, this.position.z, GROUND_PROBE);
    this.grounded = found !== null;
    this.ground = found ? found.solid : null;
    if (found) this.position.y = found.top;
  }

  /**
   * Advance by velocity * dt.
   * `allowStep` lets the box climb low lips (both on the ground and when skimming an edge in the air).
   */
  move(dt: number, allowStep = true): Contacts {
    const contacts: Contacts = { hitX: 0, hitZ: 0, hitCeiling: false, impactSpeed: 0, steppedUp: 0 };
    const v = this.velocity;
    const wasGrounded = this.grounded;
    const largest = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) * dt;
    const steps = Math.max(1, Math.ceil(largest / MAX_STEP));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.moveHorizontal('x', v.x * h, allowStep, contacts);
      this.moveHorizontal('z', v.z * h, allowStep, contacts);
      this.moveVertical(v.y * h, contacts);
    }

    this.refreshGround();
    if (!this.grounded && wasGrounded && v.y <= 0) {
      const found = this.findGround(this.position.x, this.position.y, this.position.z, SNAP_DOWN);
      if (found && this.isFree(this.position.x, found.top, this.position.z)) {
        this.position.y = found.top;
        v.y = 0;
        this.grounded = true;
        this.ground = found.solid;
      }
    }
    return contacts;
  }

  private moveHorizontal(axis: 'x' | 'z', delta: number, allowStep: boolean, contacts: Contacts): void {
    if (delta === 0) return;
    const p = this.position;
    const before = p[axis];
    p[axis] += delta;
    const r = TUNING.halfWidth;
    const hits = this.world.query(p.x - r, p.y, p.z - r, p.x + r, p.y + this.height, p.z + r);
    if (hits.length === 0) return;

    if (allowStep) {
      let top = -Infinity;
      for (const s of hits) top = Math.max(top, s.max.y);
      const rise = top - p.y;
      if (rise > 0 && rise <= TUNING.stepHeight && this.isFree(p.x, top, p.z)) {
        p.y = top;
        contacts.steppedUp += rise;
        if (this.velocity.y < 0) this.velocity.y = 0;
        return;
      }
    }

    if (delta > 0) {
      let limit = Infinity;
      for (const s of hits) limit = Math.min(limit, s.min[axis] - r);
      p[axis] = Math.max(before, Math.min(p[axis], limit));
    } else {
      let limit = -Infinity;
      for (const s of hits) limit = Math.max(limit, s.max[axis] + r);
      p[axis] = Math.min(before, Math.max(p[axis], limit));
    }
    this.velocity[axis] = 0;
    if (axis === 'x') contacts.hitX = -Math.sign(delta);
    else contacts.hitZ = -Math.sign(delta);
  }

  private moveVertical(delta: number, contacts: Contacts): void {
    if (delta === 0) return;
    const p = this.position;
    const before = p.y;
    p.y += delta;
    const r = TUNING.halfWidth;
    const hits = this.world.query(p.x - r, p.y, p.z - r, p.x + r, p.y + this.height, p.z + r);
    if (hits.length === 0) return;

    if (delta < 0) {
      let top = -Infinity;
      for (const s of hits) top = Math.max(top, s.max.y);
      p.y = Math.min(before, Math.max(p.y, top));
      contacts.impactSpeed = Math.max(contacts.impactSpeed, -this.velocity.y);
    } else {
      let bottom = Infinity;
      for (const s of hits) bottom = Math.min(bottom, s.min.y - this.height);
      p.y = Math.max(before, Math.min(p.y, bottom));
      contacts.hitCeiling = true;
    }
    this.velocity.y = 0;
  }
}
