import { CollisionWorld, COLLISION_EPS, type Collider } from '../world/CollisionWorld';
import { MOVE } from './MovementConfig';

/** The player's collision body: an axis-aligned box standing on its feet position. */
export interface Body {
  x: number;
  y: number; // feet
  z: number;
  vx: number;
  vy: number;
  vz: number;
  height: number;
}

export interface HorizontalResult {
  hitX: Collider | null;
  hitZ: Collider | null;
  /** Total height gained by stepping onto low ledges during this move. */
  stepped: number;
}

export interface VerticalResult {
  ground: Collider | null;
  ceiling: Collider | null;
}

const TOUCH = 1e-4;
const EPS = COLLISION_EPS;

/**
 * Swept axis-by-axis movement against the static collision world.
 * Each axis is resolved as a 1D sweep, so no speed can tunnel through a collider.
 */
export class PlayerPhysics {
  private readonly list: Collider[] = [];

  constructor(readonly world: CollisionWorld) {}

  canOccupy(x: number, y: number, z: number, height: number): boolean {
    const r = MOVE.radius;
    return !this.world.overlapsAny(x - r, y, z - r, x + r, y + height, z + r);
  }

  moveHorizontal(body: Body, dx: number, dz: number, allowStep: boolean): HorizontalResult {
    const result: HorizontalResult = { hitX: null, hitZ: null, stepped: 0 };
    if (dx !== 0) result.hitX = this.sweepHorizontal(body, 0, dx, allowStep, result);
    if (dz !== 0) result.hitZ = this.sweepHorizontal(body, 2, dz, allowStep, result);
    return result;
  }

  private sweepHorizontal(
    body: Body,
    axis: 0 | 2,
    delta: number,
    allowStep: boolean,
    result: HorizontalResult,
  ): Collider | null {
    const r = MOVE.radius;
    const dir = delta > 0 ? 1 : -1;
    const minY = body.y;
    const maxY = body.y + body.height;
    const pos = axis === 0 ? body.x : body.z;
    const other = axis === 0 ? body.z : body.x;
    const lead = pos + dir * r;
    const end = lead + delta;
    const lo = Math.min(lead, end) - TOUCH;
    const hi = Math.max(lead, end) + TOUCH;
    const list =
      axis === 0
        ? this.world.queryXZ(lo, other - r, hi, other + r, this.list)
        : this.world.queryXZ(other - r, lo, other + r, hi, this.list);

    let allowed = Math.abs(delta);
    let hit: Collider | null = null;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.maxY <= minY + EPS || c.minY >= maxY - EPS) continue;
      const cOtherMin = axis === 0 ? c.minZ : c.minX;
      const cOtherMax = axis === 0 ? c.maxZ : c.maxX;
      if (other + r <= cOtherMin + EPS || other - r >= cOtherMax - EPS) continue;
      const face = axis === 0 ? (dir > 0 ? c.minX : c.maxX) : dir > 0 ? c.minZ : c.maxZ;
      const dist = (face - lead) * dir;
      if (dist < -TOUCH) continue; // behind us or already overlapping: never trap the player
      if (dist < allowed - 1e-9 || (hit !== null && dist <= allowed + 1e-9 && c.maxY > hit.maxY)) {
        allowed = Math.max(0, Math.min(allowed, dist));
        hit = c;
      }
    }

    if (hit !== null && allowStep) {
      const rise = hit.maxY - body.y;
      if (rise > 0 && rise <= MOVE.stepHeight) {
        const nx = axis === 0 ? body.x + delta : body.x;
        const nz = axis === 2 ? body.z + delta : body.z;
        const headroomFree = !this.world.overlapsAny(
          body.x - r,
          maxY,
          body.z - r,
          body.x + r,
          maxY + rise,
          body.z + r,
        );
        if (headroomFree && this.canOccupy(nx, hit.maxY, nz, body.height)) {
          body.x = nx;
          body.z = nz;
          body.y = hit.maxY;
          result.stepped += rise;
          return null;
        }
      }
    }

    if (axis === 0) body.x += dir * allowed;
    else body.z += dir * allowed;
    return hit;
  }

  moveVertical(body: Body, dy: number): VerticalResult {
    const result: VerticalResult = { ground: null, ceiling: null };
    if (dy === 0) return result;
    const r = MOVE.radius;
    const dir = dy > 0 ? 1 : -1;
    const lead = dir > 0 ? body.y + body.height : body.y;
    const list = this.world.queryXZ(body.x - r, body.z - r, body.x + r, body.z + r, this.list);
    let allowed = Math.abs(dy);
    let hit: Collider | null = null;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (body.x + r <= c.minX + EPS || body.x - r >= c.maxX - EPS) continue;
      if (body.z + r <= c.minZ + EPS || body.z - r >= c.maxZ - EPS) continue;
      const face = dir > 0 ? c.minY : c.maxY;
      const dist = (face - lead) * dir;
      if (dist < -TOUCH) continue;
      if (dist < allowed) {
        allowed = Math.max(0, dist);
        hit = c;
      }
    }
    body.y += dir * allowed;
    if (hit !== null) {
      if (dir < 0) result.ground = hit;
      else result.ceiling = hit;
    }
    return result;
  }

  /** Highest supporting surface within `maxDrop` below the feet, or null. */
  groundBelow(body: Body, maxDrop: number): number | null {
    return this.world.groundBelow(body.x, body.y + 0.02, body.z, MOVE.radius, maxDrop + 0.02);
  }

  /**
   * Safety net: if the body ever ends up inside geometry, push it out along the
   * shallowest axis. With swept movement this should not normally trigger.
   */
  depenetrate(body: Body): boolean {
    const r = MOVE.radius;
    let moved = false;
    for (let iter = 0; iter < 3; iter++) {
      const list = this.world.queryXZ(body.x - r, body.z - r, body.x + r, body.z + r, this.list);
      let pushed = false;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        const px1 = body.x + r - c.minX; // push -x
        const px2 = c.maxX - (body.x - r); // push +x
        const pz1 = body.z + r - c.minZ;
        const pz2 = c.maxZ - (body.z - r);
        const py1 = body.y + body.height - c.minY; // push down
        const py2 = c.maxY - body.y; // push up
        const tol = 1e-3;
        if (px1 <= tol || px2 <= tol || pz1 <= tol || pz2 <= tol || py1 <= tol || py2 <= tol) continue;
        let best = px1;
        let ax = 0;
        let sign = -1;
        if (px2 < best) { best = px2; ax = 0; sign = 1; }
        if (pz1 < best) { best = pz1; ax = 2; sign = -1; }
        if (pz2 < best) { best = pz2; ax = 2; sign = 1; }
        if (py2 < best) { best = py2; ax = 1; sign = 1; }
        if (py1 < best) { best = py1; ax = 1; sign = -1; }
        if (ax === 0) body.x += sign * best;
        else if (ax === 2) body.z += sign * best;
        else body.y += sign * best;
        pushed = true;
        moved = true;
        break;
      }
      if (!pushed) break;
    }
    return moved;
  }
}
