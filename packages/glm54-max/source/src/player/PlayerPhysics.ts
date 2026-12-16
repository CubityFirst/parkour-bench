/**
 * PlayerPhysics - moves the player's axis-aligned box through the static world.
 *
 * Design:
 *  - The player is an AABB (radius x height) whose position is the feet centre.
 *  - Movement is integrated with axis separation (X, Z, then Y) and sub-stepped
 *    so that no single sub-move exceeds 0.2 m. Since every wall is at least
 *    0.2 m thick and the player is 0.7 m wide, tunnelling is impossible.
 *  - Small ledges (<= STEP_HEIGHT) are climbed automatically ("step-up") which
 *    keeps momentum flowing across curbs, parapets and stair steps.
 *  - While walking, a short downward "snap" probe keeps the player glued to
 *    descending stairs and ramps instead of skipping into the air.
 *  - Ramps are wedges: they act as a height field under the player's centre and
 *    only block horizontally when entered above step height.
 */

import { CollisionWorld, aabb, wedgeContains, wedgeHeight } from '../world/CollisionWorld.ts';
import type { AABB, BoxCollider, WedgeCollider } from '../world/CollisionWorld.ts';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface WallHit {
  box: BoxCollider;
  /** Outward normal of the face that was hit (points toward the player). */
  nx: number;
  nz: number;
}

export interface PhysicsStepResult {
  grounded: boolean;
  landed: boolean;
  /** Downward speed (m/s, positive) at the moment of landing. */
  landSpeed: number;
  hitCeiling: boolean;
  /** Last wall that blocked horizontal movement during this move. */
  wallHit: WallHit | null;
  /** True when the player was automatically lifted onto a small step. */
  stepped: boolean;
  stepHeight: number;
}

export const STAND_HEIGHT = 1.8;
export const CROUCH_HEIGHT = 0.9;
export const PLAYER_RADIUS = 0.35;
export const STEP_HEIGHT = 0.55;
export const SNAP_DISTANCE = 0.45;
const EPS = 0.001;
const MAX_SUB_MOVE = 0.2;

export class PlayerPhysics {
  readonly world: CollisionWorld;

  pos: Vec3 = { x: 0, y: 0, z: 0 };
  vel: Vec3 = { x: 0, y: 0, z: 0 };

  height = STAND_HEIGHT;
  readonly radius = PLAYER_RADIUS;

  grounded = false;
  ground: BoxCollider | WedgeCollider | null = null;

  private readonly candidates: BoxCollider[] = [];
  private readonly boxScratch: AABB = aabb(0, 0, 0, 0, 0, 0);

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  /** Writes the player's AABB for a (possibly hypothetical) placement. */
  writeBox(out: AABB, x: number, y: number, z: number, height: number = this.height, shrink = 0): AABB {
    const r = this.radius - shrink;
    out.minX = x - r;
    out.maxX = x + r;
    out.minY = y;
    out.maxY = y + height;
    out.minZ = z - r;
    out.maxZ = z + r;
    return out;
  }

  /** First box overlapping a hypothetical placement, or null when the placement is free. */
  overlapAt(x: number, y: number, z: number, height: number = this.height, shrink = 0): BoxCollider | null {
    return this.world.overlapFirst(this.writeBox(this.boxScratch, x, y, z, height, shrink));
  }

  /** All boxes overlapping a hypothetical placement (returned in a fresh array). */
  overlapsAt(x: number, y: number, z: number, height: number = this.height, shrink = 0): BoxCollider[] {
    const out: BoxCollider[] = [];
    this.world.query(this.writeBox(this.boxScratch, x, y, z, height, shrink), out);
    return out;
  }

  /** Surface height of the ramp under a point, or null when there is none. */
  rampAt(x: number, z: number): { height: number; wedge: WedgeCollider } | null {
    for (const w of this.world.wedges) {
      if (wedgeContains(w, x, z)) return { height: wedgeHeight(w, x, z), wedge: w };
    }
    return null;
  }

  /**
   * Integrates velocity for one fixed step and resolves collisions.
   * `justJumped` disables ground snapping so a take-off is never cancelled.
   */
  move(dt: number, justJumped = false): PhysicsStepResult {
    const res: PhysicsStepResult = {
      grounded: false,
      landed: false,
      landSpeed: 0,
      hitCeiling: false,
      wallHit: null,
      stepped: false,
      stepHeight: 0,
    };

    const p = this.pos;
    const v = this.vel;
    const wasGrounded = this.grounded;
    const fallSpeed = Math.max(0, -v.y);

    const dx = v.x * dt;
    const dy = v.y * dt;
    const dz = v.z * dt;
    const largest = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
    const subSteps = Math.max(1, Math.ceil(largest / MAX_SUB_MOVE));

    this.grounded = false;
    this.ground = null;

    const allowStep = wasGrounded && !justJumped;
    for (let i = 0; i < subSteps; i++) {
      if (dx !== 0) this.moveHorizontal('x', dx / subSteps, allowStep, res);
      if (dz !== 0) this.moveHorizontal('z', dz / subSteps, allowStep, res);
      if (dy !== 0) {
        p.y += dy / subSteps;
        this.resolveVertical(dy, res);
      }
    }

    res.grounded = this.grounded;
    res.landed = this.grounded && !wasGrounded;
    res.landSpeed = res.landed ? fallSpeed : 0;

    if (!this.grounded && wasGrounded && !justJumped && v.y <= 0.01) {
      // Walking down stairs or along a descending ramp: keep contact if the ground is close.
      const savedY = p.y;
      p.y -= SNAP_DISTANCE;
      this.resolveVertical(-SNAP_DISTANCE, res);
      res.hitCeiling = false;
      if (!this.grounded) {
        p.y = savedY;
      } else {
        res.grounded = true;
        res.landed = false;
        res.landSpeed = 0;
      }
    }

    if (this.grounded && v.y < 0) v.y = 0;
    return res;
  }

  private moveHorizontal(axis: 'x' | 'z', d: number, allowStep: boolean, res: PhysicsStepResult): void {
    const p = this.pos;
    const v = this.vel;
    const before = p[axis];
    p[axis] += d;

    // Ramps only block when entered above step height (walking into their tall side).
    const ramp = this.rampAt(p.x, p.z);
    if (ramp && ramp.height - p.y > STEP_HEIGHT + 0.02) {
      p[axis] = before;
      v[axis] = 0;
      return;
    }

    const hit = this.resolveHorizontal(axis, d, res);
    if (!hit || !allowStep) return;

    const rise = hit.maxY - p.y;
    if (rise <= 0.001 || rise > STEP_HEIGHT) return;

    // Try to climb the obstacle: lift to its top, redo the move, keep it only if the way is clear.
    const savedY = p.y;
    const savedAxis = p[axis];
    p.y = hit.maxY + EPS;
    if (this.overlapAt(p.x, p.y, p.z)) {
      p.y = savedY;
      return;
    }
    p[axis] = savedAxis + d;
    const secondHit = this.resolveHorizontal(axis, d, res);
    if (secondHit) {
      p[axis] = savedAxis;
      p.y = savedY;
      if (res.wallHit && res.wallHit.box === hit) res.wallHit = { box: secondHit, nx: res.wallHit.nx, nz: res.wallHit.nz };
      return;
    }
    // Step-up succeeded: the original wall hit no longer applies.
    if (res.wallHit && res.wallHit.box === hit) res.wallHit = null;
    res.stepped = true;
    res.stepHeight = Math.max(res.stepHeight, rise);
  }

  /** Pushes the player out of boxes along one horizontal axis. Returns the tallest blocking box, if any. */
  private resolveHorizontal(axis: 'x' | 'z', d: number, res: PhysicsStepResult): BoxCollider | null {
    const p = this.pos;
    const r = this.radius;
    this.writeBox(this.boxScratch, p.x, p.y, p.z);
    this.world.query(this.boxScratch, this.candidates);
    let hit: BoxCollider | null = null;
    for (let i = 0; i < this.candidates.length; i++) {
      const b = this.candidates[i];
      if (axis === 'x') p.x = d > 0 ? Math.min(p.x, b.minX - r - EPS) : Math.max(p.x, b.maxX + r + EPS);
      else p.z = d > 0 ? Math.min(p.z, b.minZ - r - EPS) : Math.max(p.z, b.maxZ + r + EPS);
      if (!hit || b.maxY > hit.maxY) hit = b;
    }
    if (hit) {
      this.vel[axis] = 0;
      res.wallHit = { box: hit, nx: axis === 'x' ? (d > 0 ? -1 : 1) : 0, nz: axis === 'z' ? (d > 0 ? -1 : 1) : 0 };
    }
    return hit;
  }

  /** Resolves the player box vertically after a vertical move of `dy`. */
  private resolveVertical(dy: number, res: PhysicsStepResult): void {
    const p = this.pos;
    const v = this.vel;
    this.writeBox(this.boxScratch, p.x, p.y, p.z);
    this.world.query(this.boxScratch, this.candidates);

    if (dy <= 0) {
      let top = -Infinity;
      let best: BoxCollider | null = null;
      for (let i = 0; i < this.candidates.length; i++) {
        const b = this.candidates[i];
        if (b.maxY > top) {
          top = b.maxY;
          best = b;
        }
      }
      if (best) {
        p.y = top;
        this.grounded = true;
        this.ground = best;
        if (v.y < 0) v.y = 0;
      }
    } else {
      let bottom = Infinity;
      let best: BoxCollider | null = null;
      for (let i = 0; i < this.candidates.length; i++) {
        const b = this.candidates[i];
        if (b.minY < bottom) {
          bottom = b.minY;
          best = b;
        }
      }
      if (best) {
        p.y = bottom - this.height - EPS;
        if (v.y > 0) v.y = 0;
        res.hitCeiling = true;
      }
    }

    // Ramps form a height field under the player's centre.
    const ramp = this.rampAt(p.x, p.z);
    if (ramp) {
      const tolerance = dy <= 0 ? SNAP_DISTANCE + Math.max(0, -dy) : 0.02;
      const onBox = this.grounded ? ((this.ground as BoxCollider).maxY ?? -Infinity) : -Infinity;
      if (ramp.height > onBox + 1e-4 && p.y <= ramp.height + 1e-4 && p.y >= ramp.height - tolerance) {
        p.y = ramp.height;
        this.grounded = true;
        this.ground = ramp.wedge;
        if (v.y < 0) v.y = 0;
      }
    }
  }
}
