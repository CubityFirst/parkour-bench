/**
 * Static collision geometry: boxes that may be turned about the vertical axis,
 * plus ramps (boxes whose top slopes up towards local -z). The player is an
 * upright cylinder, which keeps every query a 2D circle-vs-rectangle test plus
 * a vertical interval check. That is simple, exact and has no edge cases with
 * internal edges or slivers. This module has no three.js or DOM dependency so
 * the physics can be tested in Node.
 */

export interface BoxCollider {
  readonly id: number;
  readonly cx: number;
  readonly cz: number;
  /** Half extents along the local axes. */
  readonly hx: number;
  readonly hz: number;
  readonly minY: number;
  readonly maxY: number;
  readonly cos: number;
  readonly sin: number;
  /** Top surface rises from minY at local +z to maxY at local -z. */
  readonly ramp: boolean;
  /** Tall flat surface the runner may wall-run on. */
  readonly wallRun: boolean;
  readonly surface: 'roof' | 'metal';
}

export interface BoxSpec {
  x: number;
  z: number;
  width: number;
  depth: number;
  minY: number;
  maxY: number;
  yaw?: number;
  ramp?: boolean;
  wallRun?: boolean;
  surface?: 'roof' | 'metal';
}

export interface RayHit {
  distance: number;
  /** Where the ray leaves the box again; gives the thickness of an obstacle. */
  exitDistance: number;
  normalX: number;
  normalZ: number;
  box: BoxCollider;
}

export interface GroundHit {
  y: number;
  box: BoxCollider;
}

/** Result of pushing the player's circle out of nearby walls. */
export interface PushResult {
  x: number;
  z: number;
  /** Up to four contact normals as consecutive x, z pairs. */
  normals: number[];
}

const CELL = 8;
const EPSILON = 1e-4;

export class CollisionWorld {
  readonly boxes: BoxCollider[] = [];
  private readonly cells = new Map<number, BoxCollider[]>();
  private readonly found: BoxCollider[] = [];
  private readonly visited: number[] = [];
  private queryStamp = 0;
  private readonly push: PushResult = { x: 0, z: 0, normals: [] };

  add(spec: BoxSpec): BoxCollider {
    const yaw = spec.yaw ?? 0;
    const box: BoxCollider = {
      id: this.boxes.length,
      cx: spec.x, cz: spec.z,
      hx: spec.width / 2, hz: spec.depth / 2,
      minY: spec.minY, maxY: spec.maxY,
      cos: Math.cos(yaw), sin: Math.sin(yaw),
      ramp: spec.ramp ?? false,
      wallRun: spec.wallRun ?? false,
      surface: spec.surface ?? 'roof',
    };
    this.boxes.push(box);
    this.visited.push(0);

    const reachX = Math.abs(box.cos) * box.hx + Math.abs(box.sin) * box.hz;
    const reachZ = Math.abs(box.sin) * box.hx + Math.abs(box.cos) * box.hz;
    this.forEachCell(box.cx - reachX, box.cx + reachX, box.cz - reachZ, box.cz + reachZ, (key) => {
      const cell = this.cells.get(key);
      if (cell) cell.push(box);
      else this.cells.set(key, [box]);
    });
    return box;
  }

  /** Highest surface under the circle with minY <= surface <= maxY. */
  groundAt(x: number, z: number, radius: number, minY: number, maxY: number): GroundHit | null {
    let best: GroundHit | null = null;
    for (const box of this.near(x, z, radius)) {
      const top = surfaceUnderCircle(box, x, z, radius);
      if (top === null || top < minY || top > maxY) continue;
      if (!best || top > best.y) best = { y: top, box };
    }
    return best;
  }

  /** Lowest underside above `fromY`, or Infinity. */
  ceilingAt(x: number, z: number, radius: number, fromY: number): number {
    let lowest = Infinity;
    for (const box of this.near(x, z, radius)) {
      if (box.minY < fromY || box.minY >= lowest) continue;
      if (surfaceUnderCircle(box, x, z, radius) !== null) lowest = box.minY;
    }
    return lowest;
  }

  /** True when an upright cylinder at this spot touches nothing. */
  isFree(x: number, z: number, radius: number, minY: number, maxY: number): boolean {
    for (const box of this.near(x, z, radius)) {
      if (maxY <= box.minY + EPSILON) continue;
      const top = surfaceUnderCircle(box, x, z, radius);
      if (top !== null && minY < top - EPSILON) return false;
    }
    return true;
  }

  /**
   * Pushes a circle out of every box that overlaps the vertical span
   * minY..maxY. Pass a raised minY to let the player step over low edges.
   * The returned object is reused by the next call.
   */
  pushOut(x: number, z: number, radius: number, minY: number, maxY: number): PushResult {
    const result = this.push;
    result.normals.length = 0;
    // A few passes settle corners where resolving one box moves into another.
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (const box of this.near(x, z, radius)) {
        if (maxY <= box.minY + EPSILON || minY >= box.maxY - EPSILON) continue;
        const dx = x - box.cx;
        const dz = z - box.cz;
        const localX = dx * box.cos - dz * box.sin;
        const localZ = dx * box.sin + dz * box.cos;
        const nearX = Math.min(box.hx, Math.max(-box.hx, localX));
        const nearZ = Math.min(box.hz, Math.max(-box.hz, localZ));
        if (box.ramp && minY >= rampHeight(box, nearZ) - EPSILON) continue;
        let offX = localX - nearX;
        let offZ = localZ - nearZ;
        const distanceSq = offX * offX + offZ * offZ;
        if (distanceSq >= radius * radius) continue;

        let depth: number;
        if (distanceSq > 1e-10) {
          const distance = Math.sqrt(distanceSq);
          offX /= distance;
          offZ /= distance;
          depth = radius - distance;
        } else {
          // Centre is inside the box: leave through the closest side.
          const outX = box.hx - Math.abs(localX);
          const outZ = box.hz - Math.abs(localZ);
          if (outX < outZ) {
            offX = localX < 0 ? -1 : 1;
            offZ = 0;
            depth = outX + radius;
          } else {
            offX = 0;
            offZ = localZ < 0 ? -1 : 1;
            depth = outZ + radius;
          }
        }
        const normalX = offX * box.cos + offZ * box.sin;
        const normalZ = -offX * box.sin + offZ * box.cos;
        x += normalX * depth;
        z += normalZ * depth;
        if (result.normals.length < 8) result.normals.push(normalX, normalZ);
        moved = true;
      }
      if (!moved) break;
    }
    result.x = x;
    result.z = z;
    return result;
  }

  /** Horizontal ray against the vertical sides of boxes. Direction must be unit length. */
  raycast(
    x: number, y: number, z: number, dirX: number, dirZ: number, maxDistance: number,
    accept?: (box: BoxCollider) => boolean,
  ): RayHit | null {
    let best: RayHit | null = null;
    const midX = x + dirX * maxDistance / 2;
    const midZ = z + dirZ * maxDistance / 2;
    for (const box of this.near(midX, midZ, maxDistance / 2)) {
      if (box.ramp || y <= box.minY || y >= box.maxY || (accept && !accept(box))) continue;
      const dx = x - box.cx;
      const dz = z - box.cz;
      const localX = dx * box.cos - dz * box.sin;
      const localZ = dx * box.sin + dz * box.cos;
      const localDirX = dirX * box.cos - dirZ * box.sin;
      const localDirZ = dirX * box.sin + dirZ * box.cos;

      let enter = -Infinity;
      let exit = Infinity;
      let axis = 0;
      if (Math.abs(localDirX) > 1e-9) {
        const a = (-box.hx - localX) / localDirX;
        const b = (box.hx - localX) / localDirX;
        enter = Math.min(a, b);
        exit = Math.max(a, b);
      } else if (Math.abs(localX) > box.hx) continue;
      if (Math.abs(localDirZ) > 1e-9) {
        const a = (-box.hz - localZ) / localDirZ;
        const b = (box.hz - localZ) / localDirZ;
        if (Math.min(a, b) > enter) {
          enter = Math.min(a, b);
          axis = 1;
        }
        exit = Math.min(exit, Math.max(a, b));
      } else if (Math.abs(localZ) > box.hz) continue;

      if (enter > exit || enter < 0 || enter > maxDistance || (best && enter >= best.distance)) continue;
      const localNormalX = axis === 0 ? -Math.sign(localDirX) : 0;
      const localNormalZ = axis === 1 ? -Math.sign(localDirZ) : 0;
      best = {
        distance: enter,
        exitDistance: exit,
        normalX: localNormalX * box.cos + localNormalZ * box.sin,
        normalZ: -localNormalX * box.sin + localNormalZ * box.cos,
        box,
      };
    }
    return best;
  }

  /** Slope of the surface at a point: rise per metre along the unit direction. */
  slopeAlong(box: BoxCollider, dirX: number, dirZ: number): number {
    if (!box.ramp) return 0;
    const localDirZ = dirX * box.sin + dirZ * box.cos;
    return -localDirZ * (box.maxY - box.minY) / (2 * box.hz);
  }

  private near(x: number, z: number, radius: number): BoxCollider[] {
    const found = this.found;
    found.length = 0;
    const stamp = ++this.queryStamp;
    this.forEachCell(x - radius, x + radius, z - radius, z + radius, (key) => {
      const cell = this.cells.get(key);
      if (!cell) return;
      for (const box of cell) {
        if (this.visited[box.id] === stamp) continue;
        this.visited[box.id] = stamp;
        found.push(box);
      }
    });
    return found;
  }

  private forEachCell(minX: number, maxX: number, minZ: number, maxZ: number, visit: (key: number) => void): void {
    const x1 = Math.floor(maxX / CELL);
    const z1 = Math.floor(maxZ / CELL);
    for (let cx = Math.floor(minX / CELL); cx <= x1; cx++) {
      for (let cz = Math.floor(minZ / CELL); cz <= z1; cz++) visit((cx + 4096) * 8192 + cz + 4096);
    }
  }
}

function rampHeight(box: BoxCollider, localZ: number): number {
  return box.minY + (box.maxY - box.minY) * (box.hz - localZ) / (2 * box.hz);
}

/** Top of the box under the circle, or null when the circle misses the box. */
function surfaceUnderCircle(box: BoxCollider, x: number, z: number, radius: number): number | null {
  const dx = x - box.cx;
  const dz = z - box.cz;
  const localX = dx * box.cos - dz * box.sin;
  const localZ = dx * box.sin + dz * box.cos;
  const nearX = Math.min(box.hx, Math.max(-box.hx, localX));
  const nearZ = Math.min(box.hz, Math.max(-box.hz, localZ));
  const offX = localX - nearX;
  const offZ = localZ - nearZ;
  if (offX * offX + offZ * offZ >= radius * radius) return null;
  return box.ramp ? rampHeight(box, nearZ) : box.maxY;
}
