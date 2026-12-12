/**
 * Swept AABB movement against the static box world.
 *
 * The player is a vertical box (`radius` half-extent on X/Z, `height` tall,
 * anchored at the feet). Movement is integrated in small sub-steps and resolved
 * one axis at a time — simple, allocation-free, and impossible to tunnel
 * through at the speeds this game reaches.
 */

import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';

export interface MoveResult {
  grounded: boolean;
  /** Collider index of the surface being stood on, -1 if airborne. */
  groundIndex: number;
  groundTop: number;
  hitCeiling: boolean;
  hitWall: boolean;
  /** Outward normal of the last wall that was hit this move. */
  wallNormal: THREE.Vector3;
  wallIndex: number;
  steppedUp: boolean;
  /** Downward speed at the instant of touchdown (0 if no landing happened). */
  impactSpeed: number;
}

/** Largest distance travelled in one collision sub-step. */
const MAX_SUBSTEP = 0.2;
const SKIN = 0.0005;

export class PlayerPhysics {
  private readonly min = new THREE.Vector3();
  private readonly max = new THREE.Vector3();
  private readonly scratch: number[] = [];
  private readonly scratch2: number[] = [];

  readonly result: MoveResult = {
    grounded: false,
    groundIndex: -1,
    groundTop: -Infinity,
    hitCeiling: false,
    hitWall: false,
    wallNormal: new THREE.Vector3(),
    wallIndex: -1,
    steppedUp: false,
    impactSpeed: 0,
  };

  constructor(private readonly world: CollisionWorld) {}

  private setBox(pos: THREE.Vector3, radius: number, height: number): void {
    this.min.set(pos.x - radius, pos.y, pos.z - radius);
    this.max.set(pos.x + radius, pos.y + height, pos.z + radius);
  }

  /** True when the box at `pos` intersects anything solid. */
  blocked(pos: THREE.Vector3, radius: number, height: number, yOffset = 0): boolean {
    this.min.set(pos.x - radius, pos.y + yOffset, pos.z - radius);
    this.max.set(pos.x + radius, pos.y + yOffset + height, pos.z + radius);
    return this.world.query(this.min, this.max, this.scratch2).length > 0;
  }

  /** Vertical clearance above the feet, capped at `maxCheck`. */
  headroom(pos: THREE.Vector3, radius: number, from: number, maxCheck: number): number {
    this.min.set(pos.x - radius, pos.y + from, pos.z - radius);
    this.max.set(pos.x + radius, pos.y + from + maxCheck, pos.z + radius);
    const hits = this.world.query(this.min, this.max, this.scratch2);
    let lowest = pos.y + from + maxCheck;
    for (const i of hits) {
      const c = this.world.colliders[i];
      if (c.min.y < lowest) lowest = c.min.y;
    }
    return lowest - (pos.y + from);
  }

  /**
   * Integrates `vel` over `dt`, writing the resolved position back into `pos`
   * and cancelling velocity components that ran into geometry.
   */
  move(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    dt: number,
    radius: number,
    height: number,
    stepHeight: number,
    wasGrounded: boolean,
  ): MoveResult {
    const r = this.result;
    r.grounded = false;
    r.groundIndex = -1;
    r.groundTop = -Infinity;
    r.hitCeiling = false;
    r.hitWall = false;
    r.wallIndex = -1;
    r.steppedUp = false;
    r.impactSpeed = 0;
    r.wallNormal.set(0, 0, 0);

    const dx = vel.x * dt, dy = vel.y * dt, dz = vel.z * dt;
    const dist = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
    const steps = Math.min(10, Math.max(1, Math.ceil(dist / MAX_SUBSTEP)));
    const sx = dx / steps, sy = dy / steps, sz = dz / steps;

    for (let s = 0; s < steps; s++) {
      // ---- vertical ------------------------------------------------------
      if (sy !== 0) {
        pos.y += sy;
        this.setBox(pos, radius, height);
        const hits = this.world.query(this.min, this.max, this.scratch);
        if (hits.length) {
          if (sy <= 0) {
            let top = -Infinity, idx = -1;
            for (const i of hits) {
              const c = this.world.colliders[i];
              if (c.max.y > top) { top = c.max.y; idx = i; }
            }
            if (idx >= 0) {
              pos.y = top;
              if (vel.y < 0) r.impactSpeed = Math.max(r.impactSpeed, -vel.y);
              vel.y = 0;
              r.grounded = true;
              r.groundIndex = idx;
              r.groundTop = top;
            }
          } else {
            let bottom = Infinity;
            for (const i of hits) {
              const c = this.world.colliders[i];
              if (c.min.y < bottom) bottom = c.min.y;
            }
            if (bottom < Infinity) {
              pos.y = bottom - height - SKIN;
              vel.y = Math.min(vel.y, 0);
              r.hitCeiling = true;
            }
          }
        }
      }

      // ---- horizontal ----------------------------------------------------
      if (sx !== 0) this.resolveAxis(pos, vel, sx, 0, radius, height, stepHeight, wasGrounded || r.grounded, r);
      if (sz !== 0) this.resolveAxis(pos, vel, 0, sz, radius, height, stepHeight, wasGrounded || r.grounded, r);
    }

    // ---- ground probe ------------------------------------------------------
    // Catches the "walking along a flat roof" case where vy was already zeroed.
    if (!r.grounded && vel.y <= 0.001) {
      this.min.set(pos.x - radius, pos.y - 0.08, pos.z - radius);
      this.max.set(pos.x + radius, pos.y + 0.02, pos.z + radius);
      const hits = this.world.query(this.min, this.max, this.scratch);
      let top = -Infinity, idx = -1;
      for (const i of hits) {
        const c = this.world.colliders[i];
        if (c.max.y <= pos.y + 0.02 && c.max.y > top) { top = c.max.y; idx = i; }
      }
      if (idx >= 0) {
        r.grounded = true;
        r.groundIndex = idx;
        r.groundTop = top;
        pos.y = top;
        if (vel.y < 0) vel.y = 0;
      }
    }

    return r;
  }

  /**
   * Moves along a single horizontal axis and pushes out of whatever it hits.
   * Small obstacles (kerbs, ledges, ramp steps) are stepped over instead.
   */
  private resolveAxis(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    sx: number,
    sz: number,
    radius: number,
    height: number,
    stepHeight: number,
    grounded: boolean,
    r: MoveResult,
  ): void {
    const startY = pos.y;
    pos.x += sx;
    pos.z += sz;
    this.setBox(pos, radius, height);
    const hits = this.world.query(this.min, this.max, this.scratch);
    if (hits.length === 0) return;

    // Try to step up onto the obstacle first.
    if (grounded && stepHeight > 0) {
      let top = -Infinity;
      for (const i of hits) {
        const c = this.world.colliders[i];
        if (c.max.y > top) top = c.max.y;
      }
      const rise = top - startY;
      if (rise > 0 && rise <= stepHeight) {
        const testY = top + SKIN;
        this.min.set(pos.x - radius, testY, pos.z - radius);
        this.max.set(pos.x + radius, testY + height, pos.z + radius);
        if (this.world.query(this.min, this.max, this.scratch2).length === 0) {
          pos.y = testY;
          r.steppedUp = true;
          r.grounded = true;
          r.groundTop = top;
          if (vel.y < 0) vel.y = 0;
          return;
        }
      }
    }

    // Otherwise slide along the surface.
    let push = 0;
    let bestIdx = -1;
    for (const i of hits) {
      const c = this.world.colliders[i];
      if (sx > 0) {
        const p = c.min.x - radius - SKIN - pos.x;
        if (p < push) { push = p; bestIdx = i; }
      } else if (sx < 0) {
        const p = c.max.x + radius + SKIN - pos.x;
        if (p > push) { push = p; bestIdx = i; }
      } else if (sz > 0) {
        const p = c.min.z - radius - SKIN - pos.z;
        if (p < push) { push = p; bestIdx = i; }
      } else {
        const p = c.max.z + radius + SKIN - pos.z;
        if (p > push) { push = p; bestIdx = i; }
      }
    }

    if (sx !== 0) {
      pos.x += push;
      vel.x = 0;
      r.wallNormal.set(sx > 0 ? -1 : 1, 0, 0);
    } else {
      pos.z += push;
      vel.z = 0;
      r.wallNormal.set(0, 0, sz > 0 ? -1 : 1);
    }
    r.hitWall = true;
    r.wallIndex = bestIdx;
  }
}
