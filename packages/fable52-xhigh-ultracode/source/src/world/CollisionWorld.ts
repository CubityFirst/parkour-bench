/**
 * Static collision world: a set of axis-aligned boxes behind a uniform XZ grid broadphase.
 *
 * Every collider registers in each grid cell its footprint covers, so a query only looks
 * at the handful of boxes near the player. Queries are allocation-free: results go into
 * caller-provided scratch arrays, and a per-query stamp makes sure a box that spans several
 * cells is still tested only once.
 *
 * Plain data and maths only (no DOM, no WebGL): runs unchanged in Node.
 */
import type { AABB, ColliderSpec, Part } from './types';

export interface Collider extends AABB {
  readonly id: number;
  /** `ColliderFlags` bit set. */
  readonly flags: number;
}

export interface RayHit {
  distance: number;
  collider: Collider;
  /** Surface normal at the hit point. */
  nx: number;
  ny: number;
  nz: number;
}

/** Where a moving box first touches the world (filled in by `CollisionWorld.sweepBounds`). */
export interface SweepHit {
  /** 0..1 fraction of the displacement travelled before contact. */
  fraction: number;
  collider: Collider | null;
  /** Normal of the face that was hit. */
  nx: number;
  ny: number;
  nz: number;
}

export function createSweepHit(): SweepHit {
  return { fraction: 1, collider: null, nx: 0, ny: 0, nz: 0 };
}

/** Grid cell edge in metres: a little larger than the player's reach in one tick. */
const CELL_SIZE = 4;
/** Boxes covering more cells than this (street planes...) skip the grid and are tested by every query. */
const MAX_CELLS_PER_COLLIDER = 4096;
/** Queries covering more cells than this simply walk the whole collider list. */
const MAX_CELLS_PER_QUERY = 4096;
/** Cell coordinates are clamped to +-CELL_LIMIT so (x, z) packs exactly into one number key. */
const CELL_LIMIT = 32767;
const CELL_KEY_STRIDE = 65536;
/** A swept box may start this deep (metres) inside a face and still count as touching it. */
const SWEEP_CONTACT_SLACK = 1e-4;

function cellCoord(value: number): number {
  const cell = Math.floor(value / CELL_SIZE);
  return cell < -CELL_LIMIT ? -CELL_LIMIT : cell > CELL_LIMIT ? CELL_LIMIT : cell;
}

function cellKey(cellX: number, cellZ: number): number {
  return (cellX + CELL_LIMIT) * CELL_KEY_STRIDE + (cellZ + CELL_LIMIT);
}

class StaticBox implements Collider {
  /** Number of the last query that visited this box. */
  stamp = 0;

  constructor(
    readonly id: number,
    readonly flags: number,
    public minX: number,
    public minY: number,
    public minZ: number,
    public maxX: number,
    public maxY: number,
    public maxZ: number,
  ) {}
}

export class CollisionWorld {
  private readonly boxes: StaticBox[] = [];
  private readonly cells = new Map<number, StaticBox[]>();
  private readonly oversized: StaticBox[] = [];
  private queryStamp = 0;
  private readonly scratch: Collider[] = [];

  // Cell range that contains at least one collider: lets long rays stop early.
  private gridMinX = Infinity;
  private gridMaxX = -Infinity;
  private gridMinZ = Infinity;
  private gridMaxZ = -Infinity;

  // Best ray hit so far (kept in fields so `raycast` needs no closure).
  private rayDistance = 0;
  private rayBox: StaticBox | null = null;
  private rayAxis = 0;

  /** Builds the world from every part with `collide: true` plus the collision-only boxes. */
  static fromBlueprint(blueprint: {
    parts: readonly Part[];
    colliders: readonly ColliderSpec[];
  }): CollisionWorld {
    const world = new CollisionWorld();
    for (const part of blueprint.parts) {
      if (!part.collide) continue;
      const halfX = Math.abs(part.sx) / 2;
      const halfY = Math.abs(part.sy) / 2;
      const halfZ = Math.abs(part.sz) / 2;
      world.addBox(
        {
          minX: part.x - halfX,
          minY: part.y - halfY,
          minZ: part.z - halfZ,
          maxX: part.x + halfX,
          maxY: part.y + halfY,
          maxZ: part.z + halfZ,
        },
        part.flags ?? 0,
      );
    }
    for (const spec of blueprint.colliders) world.addBox(spec, spec.flags ?? 0);
    return world;
  }

  get colliders(): readonly Collider[] {
    return this.boxes;
  }

  addBox(box: AABB, flags = 0): Collider {
    const collider = new StaticBox(
      this.boxes.length,
      flags,
      Math.min(box.minX, box.maxX),
      Math.min(box.minY, box.maxY),
      Math.min(box.minZ, box.maxZ),
      Math.max(box.minX, box.maxX),
      Math.max(box.minY, box.maxY),
      Math.max(box.minZ, box.maxZ),
    );
    this.boxes.push(collider);

    const cellMinX = cellCoord(collider.minX);
    const cellMaxX = cellCoord(collider.maxX);
    const cellMinZ = cellCoord(collider.minZ);
    const cellMaxZ = cellCoord(collider.maxZ);
    if ((cellMaxX - cellMinX + 1) * (cellMaxZ - cellMinZ + 1) > MAX_CELLS_PER_COLLIDER) {
      this.oversized.push(collider);
      return collider;
    }
    for (let cellX = cellMinX; cellX <= cellMaxX; cellX++) {
      for (let cellZ = cellMinZ; cellZ <= cellMaxZ; cellZ++) {
        const key = cellKey(cellX, cellZ);
        const bucket = this.cells.get(key);
        if (bucket) bucket.push(collider);
        else this.cells.set(key, [collider]);
      }
    }
    this.gridMinX = Math.min(this.gridMinX, cellMinX);
    this.gridMaxX = Math.max(this.gridMaxX, cellMaxX);
    this.gridMinZ = Math.min(this.gridMinZ, cellMinZ);
    this.gridMaxZ = Math.max(this.gridMaxZ, cellMaxZ);
    return collider;
  }

  /**
   * Hot-path query. Writes every collider overlapping the bounds (touching faces do not
   * count) into `out` from index 0 and returns how many were written. `out.length` is
   * never reduced, so a reused scratch array stops allocating once it has grown.
   */
  collect(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: Collider[],
  ): number {
    let count = 0;
    const cellMinX = cellCoord(minX);
    const cellMaxX = cellCoord(maxX);
    const cellMinZ = cellCoord(minZ);
    const cellMaxZ = cellCoord(maxZ);

    if ((cellMaxX - cellMinX + 1) * (cellMaxZ - cellMinZ + 1) > MAX_CELLS_PER_QUERY) {
      const all = this.boxes;
      for (let i = 0; i < all.length; i++) {
        const box = all[i];
        if (
          box.minX < maxX && box.maxX > minX &&
          box.minY < maxY && box.maxY > minY &&
          box.minZ < maxZ && box.maxZ > minZ
        ) {
          out[count++] = box;
        }
      }
      return count;
    }

    const oversized = this.oversized;
    for (let i = 0; i < oversized.length; i++) {
      const box = oversized[i];
      if (
        box.minX < maxX && box.maxX > minX &&
        box.minY < maxY && box.maxY > minY &&
        box.minZ < maxZ && box.maxZ > minZ
      ) {
        out[count++] = box;
      }
    }

    const stamp = ++this.queryStamp;
    for (let cellX = cellMinX; cellX <= cellMaxX; cellX++) {
      for (let cellZ = cellMinZ; cellZ <= cellMaxZ; cellZ++) {
        const bucket = this.cells.get(cellKey(cellX, cellZ));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const box = bucket[i];
          if (box.stamp === stamp) continue;
          box.stamp = stamp;
          if (
            box.minX < maxX && box.maxX > minX &&
            box.minY < maxY && box.maxY > minY &&
            box.minZ < maxZ && box.maxZ > minZ
          ) {
            out[count++] = box;
          }
        }
      }
    }
    return count;
  }

  /** True when any collider overlaps the bounds (touching faces do not count). */
  overlapsBounds(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
  ): boolean {
    const cellMinX = cellCoord(minX);
    const cellMaxX = cellCoord(maxX);
    const cellMinZ = cellCoord(minZ);
    const cellMaxZ = cellCoord(maxZ);
    const useGrid = (cellMaxX - cellMinX + 1) * (cellMaxZ - cellMinZ + 1) <= MAX_CELLS_PER_QUERY;

    const direct = useGrid ? this.oversized : this.boxes;
    for (let i = 0; i < direct.length; i++) {
      const box = direct[i];
      if (
        box.minX < maxX && box.maxX > minX &&
        box.minY < maxY && box.maxY > minY &&
        box.minZ < maxZ && box.maxZ > minZ
      ) {
        return true;
      }
    }
    if (!useGrid) return false;

    for (let cellX = cellMinX; cellX <= cellMaxX; cellX++) {
      for (let cellZ = cellMinZ; cellZ <= cellMaxZ; cellZ++) {
        const bucket = this.cells.get(cellKey(cellX, cellZ));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const box = bucket[i];
          if (
            box.minX < maxX && box.maxX > minX &&
            box.minY < maxY && box.maxY > minY &&
            box.minZ < maxZ && box.maxZ > minZ
          ) {
            return true;
          }
        }
      }
    }
    return false;
  }

  /**
   * Sweeps a box along a displacement and reports the first collider it touches.
   * Colliders the box already overlaps at the start are ignored (a box resting against
   * a face still hits it at fraction 0). Returns false, with `out.fraction` = 1, on a miss.
   */
  sweepBounds(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    dx: number,
    dy: number,
    dz: number,
    out: SweepHit,
  ): boolean {
    out.fraction = 1;
    out.collider = null;
    out.nx = 0;
    out.ny = 0;
    out.nz = 0;

    const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (!(length > 0)) return false;
    // Rounding can leave a resting box a hair inside the face it touches: still a contact.
    const contactSlack = SWEEP_CONTACT_SLACK / length;

    const candidates = this.scratch;
    const count = this.collect(
      Math.min(minX, minX + dx),
      Math.min(minY, minY + dy),
      Math.min(minZ, minZ + dz),
      Math.max(maxX, maxX + dx),
      Math.max(maxY, maxY + dy),
      Math.max(maxZ, maxZ + dz),
      candidates,
    );

    for (let i = 0; i < count; i++) {
      const box = candidates[i];
      // Slab test per axis: the fraction interval during which the two boxes overlap on it.
      let enter = -Infinity;
      let exit = Infinity;
      let enterAxis = 0;

      if (dx > 0) {
        enter = (box.minX - maxX) / dx;
        exit = (box.maxX - minX) / dx;
      } else if (dx < 0) {
        enter = (box.maxX - minX) / dx;
        exit = (box.minX - maxX) / dx;
      } else if (maxX <= box.minX || minX >= box.maxX) {
        continue;
      }

      let axisEnter = -Infinity;
      let axisExit = Infinity;
      if (dy > 0) {
        axisEnter = (box.minY - maxY) / dy;
        axisExit = (box.maxY - minY) / dy;
      } else if (dy < 0) {
        axisEnter = (box.maxY - minY) / dy;
        axisExit = (box.minY - maxY) / dy;
      } else if (maxY <= box.minY || minY >= box.maxY) {
        continue;
      }
      if (axisEnter > enter) {
        enter = axisEnter;
        enterAxis = 1;
      }
      if (axisExit < exit) exit = axisExit;

      axisEnter = -Infinity;
      axisExit = Infinity;
      if (dz > 0) {
        axisEnter = (box.minZ - maxZ) / dz;
        axisExit = (box.maxZ - minZ) / dz;
      } else if (dz < 0) {
        axisEnter = (box.maxZ - minZ) / dz;
        axisExit = (box.minZ - maxZ) / dz;
      } else if (maxZ <= box.minZ || minZ >= box.maxZ) {
        continue;
      }
      if (axisEnter > enter) {
        enter = axisEnter;
        enterAxis = 2;
      }
      if (axisExit < exit) exit = axisExit;

      // A clearly negative entry means the boxes overlap before the sweep starts: not this query's business.
      if (enter < -contactSlack || enter >= exit) continue;
      if (enter < 0) enter = 0;
      if (enter >= out.fraction) continue;
      out.fraction = enter;
      out.collider = box;
      out.nx = enterAxis === 0 ? (dx > 0 ? -1 : 1) : 0;
      out.ny = enterAxis === 1 ? (dy > 0 ? -1 : 1) : 0;
      out.nz = enterAxis === 2 ? (dz > 0 ? -1 : 1) : 0;
    }
    return out.collider !== null;
  }

  /**
   * Nearest hit along a ray. The direction does not need to be normalised; `maxDistance`
   * is in metres. Boxes that contain the origin are ignored.
   */
  raycast(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDistance: number,
  ): RayHit | null {
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (!(length > 0) || !(maxDistance > 0)) return null;
    const dirX = dx / length;
    const dirY = dy / length;
    const dirZ = dz / length;

    this.rayDistance = maxDistance;
    this.rayBox = null;
    this.rayAxis = 0;

    for (let i = 0; i < this.oversized.length; i++) {
      this.testRay(this.oversized[i], ox, oy, oz, dirX, dirY, dirZ);
    }

    // Walk the grid cells the ray passes through, nearest first (2D DDA in the XZ plane).
    const stamp = ++this.queryStamp;
    let cellX = Math.floor(ox / CELL_SIZE);
    let cellZ = Math.floor(oz / CELL_SIZE);
    const stepX = dirX > 0 ? 1 : -1;
    const stepZ = dirZ > 0 ? 1 : -1;
    const deltaX = dirX !== 0 ? CELL_SIZE / Math.abs(dirX) : Infinity;
    const deltaZ = dirZ !== 0 ? CELL_SIZE / Math.abs(dirZ) : Infinity;
    let nextX =
      dirX !== 0 ? ((dirX > 0 ? (cellX + 1) * CELL_SIZE : cellX * CELL_SIZE) - ox) / dirX : Infinity;
    let nextZ =
      dirZ !== 0 ? ((dirZ > 0 ? (cellZ + 1) * CELL_SIZE : cellZ * CELL_SIZE) - oz) / dirZ : Infinity;

    for (;;) {
      if (cellX >= -CELL_LIMIT && cellX <= CELL_LIMIT && cellZ >= -CELL_LIMIT && cellZ <= CELL_LIMIT) {
        const bucket = this.cells.get(cellKey(cellX, cellZ));
        if (bucket) {
          for (let i = 0; i < bucket.length; i++) {
            const box = bucket[i];
            if (box.stamp === stamp) continue;
            box.stamp = stamp;
            this.testRay(box, ox, oy, oz, dirX, dirY, dirZ);
          }
        }
      }
      // A hit closer than the far border of this cell cannot be beaten by a later cell.
      if (this.rayDistance <= Math.min(nextX, nextZ)) break;
      if (nextX < nextZ) {
        cellX += stepX;
        nextX += deltaX;
        if (stepX > 0 ? cellX > this.gridMaxX : cellX < this.gridMinX) break;
      } else {
        cellZ += stepZ;
        nextZ += deltaZ;
        if (stepZ > 0 ? cellZ > this.gridMaxZ : cellZ < this.gridMinZ) break;
      }
    }

    const hitBox = this.rayBox;
    if (!hitBox) return null;
    const axis = this.rayAxis;
    const sign = (axis === 0 ? dirX : axis === 1 ? dirY : dirZ) > 0 ? -1 : 1;
    return {
      distance: this.rayDistance,
      collider: hitBox,
      nx: axis === 0 ? sign : 0,
      ny: axis === 1 ? sign : 0,
      nz: axis === 2 ? sign : 0,
    };
  }

  /** Ray / box slab test; keeps the nearest entry point in the `ray*` fields. */
  private testRay(
    box: StaticBox,
    ox: number,
    oy: number,
    oz: number,
    dirX: number,
    dirY: number,
    dirZ: number,
  ): void {
    let enter = -Infinity;
    let exit = Infinity;
    let enterAxis = 0;

    if (dirX !== 0) {
      const a = (box.minX - ox) / dirX;
      const b = (box.maxX - ox) / dirX;
      enter = Math.min(a, b);
      exit = Math.max(a, b);
    } else if (ox <= box.minX || ox >= box.maxX) {
      return;
    }
    if (dirY !== 0) {
      const a = (box.minY - oy) / dirY;
      const b = (box.maxY - oy) / dirY;
      const near = Math.min(a, b);
      if (near > enter) {
        enter = near;
        enterAxis = 1;
      }
      exit = Math.min(exit, Math.max(a, b));
    } else if (oy <= box.minY || oy >= box.maxY) {
      return;
    }
    if (dirZ !== 0) {
      const a = (box.minZ - oz) / dirZ;
      const b = (box.maxZ - oz) / dirZ;
      const near = Math.min(a, b);
      if (near > enter) {
        enter = near;
        enterAxis = 2;
      }
      exit = Math.min(exit, Math.max(a, b));
    } else if (oz <= box.minZ || oz >= box.maxZ) {
      return;
    }

    if (enter < 0 || enter > exit || enter >= this.rayDistance) return;
    this.rayDistance = enter;
    this.rayBox = box;
    this.rayAxis = enterAxis;
  }
}
