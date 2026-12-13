import * as THREE from 'three';

/**
 * An axis-aligned solid box in the world with parkour metadata.
 */
export interface Collider {
  min: THREE.Vector3;
  max: THREE.Vector3;
  /** Can the player wall-run on this surface? (building sides, red walls) */
  wallRunnable: boolean;
  /** Can the player vault this obstacle? (AC units, ducts, railings) */
  vaultable: boolean;
  /** Optional tag used for level-specific logic (e.g. 'finish'). */
  tag?: string;
}

export interface ColliderOptions {
  wallRunnable?: boolean;
  vaultable?: boolean;
  tag?: string;
}

/**
 * Static AABB collision world.
 *
 * The level is small enough (a few hundred boxes) that a brute-force
 * broadphase with cheap rejects is faster in practice than building a grid,
 * and it is trivially robust. All queries take an AABB and return overlapping
 * colliders.
 */
export class CollisionWorld {
  public colliders: Collider[] = [];

  public add(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    opts: ColliderOptions = {}
  ): Collider {
    const c: Collider = {
      min: new THREE.Vector3(Math.min(minX, maxX), Math.min(minY, maxY), Math.min(minZ, maxZ)),
      max: new THREE.Vector3(Math.max(minX, maxX), Math.max(minY, maxY), Math.max(minZ, maxZ)),
      wallRunnable: opts.wallRunnable ?? false,
      vaultable: opts.vaultable ?? false,
      tag: opts.tag,
    };
    this.colliders.push(c);
    return c;
  }

  /** Box convenience: centered on (x, z), top surface at topY. */
  public addTopBox(
    x: number,
    z: number,
    width: number,
    depth: number,
    topY: number,
    height: number,
    opts: ColliderOptions = {}
  ): Collider {
    return this.add(
      x - width / 2,
      topY - height,
      z - depth / 2,
      x + width / 2,
      topY,
      z + depth / 2,
      opts
    );
  }

  public overlapsAABB(
    c: Collider,
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number
  ): boolean {
    return (
      c.min.x < maxX &&
      c.max.x > minX &&
      c.min.y < maxY &&
      c.max.y > minY &&
      c.min.z < maxZ &&
      c.max.z > minZ
    );
  }

  /** All colliders overlapping the given AABB. */
  public query(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: Collider[] = []
  ): Collider[] {
    out.length = 0;
    for (const c of this.colliders) {
      if (this.overlapsAABB(c, minX, minY, minZ, maxX, maxY, maxZ)) out.push(c);
    }
    return out;
  }

  /** True if any collider overlaps the given AABB. */
  public anyOverlap(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number
  ): boolean {
    for (const c of this.colliders) {
      if (this.overlapsAABB(c, minX, minY, minZ, maxX, maxY, maxZ)) return true;
    }
    return false;
  }

  /**
   * Find the highest floor surface under the given horizontal rectangle,
   * searching downward from `fromY`. Returns null when nothing is found.
   */
  public groundBelow(
    x: number,
    z: number,
    halfW: number,
    fromY: number,
    maxDepth: number
  ): number | null {
    let best: number | null = null;
    for (const c of this.colliders) {
      if (
        c.min.x < x + halfW &&
        c.max.x > x - halfW &&
        c.min.z < z + halfW &&
        c.max.z > z - halfW
      ) {
        const top = c.max.y;
        if (top <= fromY + 0.001 && top >= fromY - maxDepth) {
          if (best === null || top > best) best = top;
        }
      }
    }
    return best;
  }

  /**
   * Is there clear space for a box of the given size at this position?
   * Used for standing up from a slide and for step-up validation.
   */
  public isSpaceClear(
    x: number,
    y: number,
    z: number,
    halfW: number,
    height: number
  ): boolean {
    return !this.anyOverlap(x - halfW, y, z - halfW, x + halfW, y + height, z + halfW);
  }

  /**
   * Sample a vertical line of points against colliders — used by parkour
   * probes (wall detection in front of / beside the player).
   * Returns the first collider hit, or null.
   */
  public rayBoxHit(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dz: number,
    dist: number,
    heights: number[]
  ): Collider | null {
    for (const h of heights) {
      const px = ox + dx * dist;
      const pz = oz + dz * dist;
      const py = oy + h;
      for (const c of this.colliders) {
        if (px > c.min.x && px < c.max.x && pz > c.min.z && pz < c.max.z && py > c.min.y && py < c.max.y) {
          return c;
        }
      }
    }
    return null;
  }
}