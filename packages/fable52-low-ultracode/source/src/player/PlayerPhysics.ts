import type * as THREE from 'three';
import { TUNING } from '../config';
import type { Collider, ICollisionWorld } from '../types';

/** Contact tolerance: boxes touching within this distance do not count as overlapping. */
export const EPS = 1e-4;

const MAX_SUBSTEPS = 64;
/** Grounded bodies are glued to floors that are at most this far below the feet. */
const SNAP_DOWN = TUNING.stepHeight + 0.05;

/**
 * Integration + collision for the player's axis-aligned box.
 *
 * The box is moved one axis at a time and clamped against the faces it was
 * in front of before the move (a swept test per axis). Every move is cut into
 * substeps no longer than radius/2, so thin colliders cannot be tunnelled.
 */
export class PlayerPhysics {
  /** Results of the last move(). */
  onGround = false;
  hitCeiling = false;
  hitWall = false;
  /** Downward speed at the moment the feet touched down during the last move(). */
  landSpeed = 0;
  groundCollider: Collider | null = null;

  private readonly scratch: Collider[] = [];
  private groundedMove = false;

  constructor(private readonly world: ICollisionWorld) {}

  /** True if a player box of the given height with feet at (x, y, z) touches nothing. */
  boxFree(x: number, y: number, z: number, height: number): boolean {
    const r = TUNING.radius - EPS;
    return !this.world.overlaps(x - r, y + EPS, z - r, x + r, y + height - EPS, z + r);
  }

  /** True if there is any collider within `distance` below the feet. */
  groundWithin(pos: THREE.Vector3, distance: number): boolean {
    const r = TUNING.radius - EPS;
    return this.world.overlaps(pos.x - r, pos.y - distance, pos.z - r, pos.x + r, pos.y - EPS, pos.z + r);
  }

  /**
   * Move the box by velocity * dt.
   * @param grounded  true: horizontal move + snap to the floor (velocity.y ignored).
   *                  false: full 3D move; onGround is set when the feet hit a floor.
   * @param stepHeight ledges up to this height in the way are stepped onto (0 disables).
   */
  move(pos: THREE.Vector3, vel: THREE.Vector3, height: number, dt: number, grounded: boolean, stepHeight: number): void {
    this.onGround = false;
    this.hitCeiling = false;
    this.hitWall = false;
    this.landSpeed = 0;
    this.groundCollider = null;
    this.groundedMove = grounded;

    if (!this.boxFree(pos.x, pos.y, pos.z, height)) this.depenetrate(pos, height);

    const vy = grounded ? 0 : vel.y;
    const longest = Math.max(Math.abs(vel.x), Math.abs(vy), Math.abs(vel.z)) * dt;
    let steps = Math.ceil(longest / (TUNING.radius * 0.5));
    if (steps < 1) steps = 1;
    else if (steps > MAX_SUBSTEPS) steps = MAX_SUBSTEPS;
    const sdt = dt / steps;

    for (let i = 0; i < steps; i++) {
      // Velocity is re-read every substep: a blocked axis stays blocked.
      if (vel.x !== 0) this.moveX(pos, vel, height, vel.x * sdt, stepHeight);
      if (vel.z !== 0) this.moveZ(pos, vel, height, vel.z * sdt, stepHeight);
      if (!grounded && vel.y !== 0) this.moveY(pos, vel, height, vel.y * sdt);
    }

    if (grounded) this.snapDown(pos);
  }

  private moveX(pos: THREE.Vector3, vel: THREE.Vector3, height: number, d: number, stepHeight: number): void {
    const r = TUNING.radius;
    const oldX = pos.x;
    const newX = oldX + d;
    const list = this.world.query(
      newX - r + EPS, pos.y + EPS, pos.z - r + EPS,
      newX + r - EPS, pos.y + height - EPS, pos.z + r - EPS,
      this.scratch,
    );
    let limit = newX;
    let hit = false;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (d > 0) {
        if (oldX + r <= c.minX + EPS) {
          const cand = c.minX - r;
          if (cand < limit) limit = cand;
          hit = true;
        }
      } else if (oldX - r >= c.maxX - EPS) {
        const cand = c.maxX + r;
        if (cand > limit) limit = cand;
        hit = true;
      }
    }
    if (!hit) {
      pos.x = newX;
      return;
    }
    if (stepHeight > 0 && this.tryStep(pos, vel, height, newX, pos.z, stepHeight)) return;
    pos.x = limit;
    vel.x = 0;
    this.hitWall = true;
  }

  private moveZ(pos: THREE.Vector3, vel: THREE.Vector3, height: number, d: number, stepHeight: number): void {
    const r = TUNING.radius;
    const oldZ = pos.z;
    const newZ = oldZ + d;
    const list = this.world.query(
      pos.x - r + EPS, pos.y + EPS, newZ - r + EPS,
      pos.x + r - EPS, pos.y + height - EPS, newZ + r - EPS,
      this.scratch,
    );
    let limit = newZ;
    let hit = false;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (d > 0) {
        if (oldZ + r <= c.minZ + EPS) {
          const cand = c.minZ - r;
          if (cand < limit) limit = cand;
          hit = true;
        }
      } else if (oldZ - r >= c.maxZ - EPS) {
        const cand = c.maxZ + r;
        if (cand > limit) limit = cand;
        hit = true;
      }
    }
    if (!hit) {
      pos.z = newZ;
      return;
    }
    if (stepHeight > 0 && this.tryStep(pos, vel, height, pos.x, newZ, stepHeight)) return;
    pos.z = limit;
    vel.z = 0;
    this.hitWall = true;
  }

  private moveY(pos: THREE.Vector3, vel: THREE.Vector3, height: number, d: number): void {
    const r = TUNING.radius;
    const oldY = pos.y;
    const newY = oldY + d;
    const list = this.world.query(
      pos.x - r + EPS, newY + EPS, pos.z - r + EPS,
      pos.x + r - EPS, newY + height - EPS, pos.z + r - EPS,
      this.scratch,
    );
    if (d < 0) {
      let limit = newY;
      let ground: Collider | null = null;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (oldY >= c.maxY - EPS && c.maxY > limit) {
          limit = c.maxY;
          ground = c;
        }
      }
      if (ground) {
        pos.y = limit;
        if (!this.onGround) this.landSpeed = -vel.y;
        vel.y = 0;
        this.onGround = true;
        this.groundCollider = ground;
      } else {
        pos.y = newY;
      }
    } else {
      let limit = newY;
      let hit = false;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (oldY + height <= c.minY + EPS) {
          const cand = c.minY - height;
          if (cand < limit) limit = cand;
          hit = true;
        }
      }
      pos.y = limit;
      if (hit) {
        vel.y = 0;
        this.hitCeiling = true;
      }
    }
  }

  /**
   * Step onto a low ledge: the box must fit when lifted by stepHeight both where
   * it is and at the target, and there must be a floor under the target.
   */
  private tryStep(pos: THREE.Vector3, vel: THREE.Vector3, height: number, tx: number, tz: number, stepHeight: number): boolean {
    const r = TUNING.radius;
    const liftedY = pos.y + stepHeight;
    if (!this.boxFree(pos.x, liftedY, pos.z, height)) return false;
    if (!this.boxFree(tx, liftedY, tz, height)) return false;

    const list = this.world.query(
      tx - r + EPS, pos.y + EPS, tz - r + EPS,
      tx + r - EPS, liftedY + EPS, tz + r - EPS,
      this.scratch,
    );
    let top = -Infinity;
    let ground: Collider | null = null;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.maxY <= liftedY + EPS && c.maxY > top) {
        top = c.maxY;
        ground = c;
      }
    }
    if (!ground || top <= pos.y + EPS) return false;

    pos.x = tx;
    pos.z = tz;
    pos.y = top;
    if (!this.groundedMove) {
      // Airborne toe-clip: counts as a landing on the ledge.
      if (!this.onGround) this.landSpeed = Math.max(0, -vel.y);
      vel.y = 0;
    }
    this.onGround = true;
    this.groundCollider = ground;
    return true;
  }

  /** Glue a grounded body to the floor below (walking down small steps); clears onGround at edges. */
  private snapDown(pos: THREE.Vector3): void {
    const r = TUNING.radius;
    const list = this.world.query(
      pos.x - r + EPS, pos.y - SNAP_DOWN, pos.z - r + EPS,
      pos.x + r - EPS, pos.y + EPS, pos.z + r - EPS,
      this.scratch,
    );
    let top = -Infinity;
    let ground: Collider | null = null;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.maxY <= pos.y + 2 * EPS && c.maxY > top) {
        top = c.maxY;
        ground = c;
      }
    }
    if (ground) {
      pos.y = top;
      this.onGround = true;
      this.groundCollider = ground;
    } else {
      this.onGround = false;
      this.groundCollider = null;
    }
  }

  /** Safety net: if the box ever starts inside geometry, push it out along the shallowest axis. */
  private depenetrate(pos: THREE.Vector3, height: number): void {
    const r = TUNING.radius;
    for (let iter = 0; iter < 8; iter++) {
      const list = this.world.query(
        pos.x - r + EPS, pos.y + EPS, pos.z - r + EPS,
        pos.x + r - EPS, pos.y + height - EPS, pos.z + r - EPS,
        this.scratch,
      );
      if (list.length === 0) return;
      const c = list[0];
      const pxPos = c.maxX - (pos.x - r); // push +X
      const pxNeg = pos.x + r - c.minX; // push -X
      const pzPos = c.maxZ - (pos.z - r);
      const pzNeg = pos.z + r - c.minZ;
      const pyPos = c.maxY - pos.y; // push up
      const pyNeg = pos.y + height - c.minY; // push down
      let best = pyPos;
      let axis = 0;
      if (pxPos < best) { best = pxPos; axis = 1; }
      if (pxNeg < best) { best = pxNeg; axis = 2; }
      if (pzPos < best) { best = pzPos; axis = 3; }
      if (pzNeg < best) { best = pzNeg; axis = 4; }
      if (pyNeg < best) { best = pyNeg; axis = 5; }
      switch (axis) {
        case 0: pos.y += best; break;
        case 1: pos.x += best; break;
        case 2: pos.x -= best; break;
        case 3: pos.z += best; break;
        case 4: pos.z -= best; break;
        default: pos.y -= best; break;
      }
    }
  }
}
