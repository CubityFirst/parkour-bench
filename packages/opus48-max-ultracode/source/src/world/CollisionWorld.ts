import * as THREE from 'three';
import type { LevelBox } from './levelTypes';

export interface Collider {
  min: THREE.Vector3;
  max: THREE.Vector3;
  type: string;
  id: string;
  /** Tall enough + not a rail -> eligible as a wall-run surface. */
  runnable: boolean;
}

export interface RayHit {
  dist: number;
  nx: number;
  nz: number;
  collider: Collider;
}

const EPS = 1e-4;

/**
 * Static AABB collision world. The player is treated as a vertical cylinder
 * (radius + flat caps) resolved against these boxes in PlayerPhysics; this
 * class owns the geometry and the shared spatial queries used by the physics
 * and parkour systems. The level is small (~40 solid boxes) so a linear scan
 * with cheap AABB rejection is more than fast enough at 120 Hz.
 */
export class CollisionWorld {
  readonly colliders: Collider[] = [];

  build(boxes: LevelBox[], runnableMinHeight: number): void {
    for (const b of boxes) {
      if (!b.solid) continue;
      this.addAABB(
        b.x - b.w / 2,
        b.y - b.h / 2,
        b.z - b.d / 2,
        b.x + b.w / 2,
        b.y + b.h / 2,
        b.z + b.d / 2,
        b.type,
        b.id,
        runnableMinHeight,
      );
    }
  }

  addAABB(
    minx: number,
    miny: number,
    minz: number,
    maxx: number,
    maxy: number,
    maxz: number,
    type: string,
    id: string,
    runnableMinHeight: number,
  ): void {
    this.colliders.push({
      min: new THREE.Vector3(minx, miny, minz),
      max: new THREE.Vector3(maxx, maxy, maxz),
      type,
      id,
      runnable: maxy - miny >= runnableMinHeight && type !== 'rail',
    });
  }

  /** Colliders overlapping the AABB [min,max]. Fills and returns `out`. */
  overlaps(min: THREE.Vector3, max: THREE.Vector3, out: Collider[]): Collider[] {
    out.length = 0;
    const cs = this.colliders;
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      if (c.max.x <= min.x || c.min.x >= max.x) continue;
      if (c.max.y <= min.y || c.min.y >= max.y) continue;
      if (c.max.z <= min.z || c.min.z >= max.z) continue;
      out.push(c);
    }
    return out;
  }

  /**
   * Highest solid top under (x,z) whose top lies in [yTop - maxDrop, yTop + 0.05],
   * with the footprint expanded by `radius`. Used for ground-snap and mantle
   * landing probes. Returns the top Y and collider, or null.
   */
  highestGroundUnder(
    x: number,
    z: number,
    yTop: number,
    maxDrop: number,
    radius: number,
  ): { y: number; collider: Collider } | null {
    let best: Collider | null = null;
    let bestY = -Infinity;
    for (const c of this.colliders) {
      if (x < c.min.x - radius || x > c.max.x + radius) continue;
      if (z < c.min.z - radius || z > c.max.z + radius) continue;
      const top = c.max.y;
      if (top > yTop + 0.05) continue;
      if (top < yTop - maxDrop) continue;
      if (top > bestY) {
        bestY = top;
        best = c;
      }
    }
    return best ? { y: bestY, collider: best } : null;
  }

  /** True if the vertical column at (x,z) is clear of solids between yLo..yHi. */
  columnClear(x: number, z: number, yLo: number, yHi: number, radius: number): boolean {
    for (const c of this.colliders) {
      if (x < c.min.x - radius || x > c.max.x + radius) continue;
      if (z < c.min.z - radius || z > c.max.z + radius) continue;
      if (c.max.y <= yLo + EPS || c.min.y >= yHi - EPS) continue;
      return false;
    }
    return true;
  }

  /**
   * Nearest solid face hit by a horizontal ray in XZ from `origin` along the
   * (unit) direction (dirX,dirZ), up to maxDist, considering only boxes whose
   * vertical span overlaps [yLo,yHi]. Returns distance, the box's outward face
   * normal (pointing back toward the origin side) and the collider.
   */
  rayXZ(
    origin: THREE.Vector3,
    dirX: number,
    dirZ: number,
    maxDist: number,
    yLo: number,
    yHi: number,
  ): RayHit | null {
    let best: RayHit | null = null;
    let bestT = maxDist;
    const ox = origin.x;
    const oz = origin.z;
    for (const c of this.colliders) {
      if (c.max.y <= yLo || c.min.y >= yHi) continue;

      let txe: number;
      let txx: number;
      let nxs = 0;
      if (Math.abs(dirX) < 1e-8) {
        if (ox < c.min.x || ox > c.max.x) continue;
        txe = -Infinity;
        txx = Infinity;
      } else {
        const face1 = dirX > 0 ? c.min.x : c.max.x;
        const face2 = dirX > 0 ? c.max.x : c.min.x;
        txe = (face1 - ox) / dirX;
        txx = (face2 - ox) / dirX;
        nxs = dirX > 0 ? -1 : 1;
      }

      let tze: number;
      let tzx: number;
      let nzs = 0;
      if (Math.abs(dirZ) < 1e-8) {
        if (oz < c.min.z || oz > c.max.z) continue;
        tze = -Infinity;
        tzx = Infinity;
      } else {
        const face1 = dirZ > 0 ? c.min.z : c.max.z;
        const face2 = dirZ > 0 ? c.max.z : c.min.z;
        tze = (face1 - oz) / dirZ;
        tzx = (face2 - oz) / dirZ;
        nzs = dirZ > 0 ? -1 : 1;
      }

      const entry = Math.max(txe, tze);
      const exit = Math.min(txx, tzx);
      if (entry > exit || exit < 0) continue;
      if (entry > bestT) continue;
      const t = entry < 0 ? 0 : entry;
      if (t > bestT) continue;
      bestT = t;
      if (txe >= tze) {
        best = { dist: t, nx: nxs, nz: 0, collider: c };
      } else {
        best = { dist: t, nx: 0, nz: nzs, collider: c };
      }
    }
    return best;
  }
}
