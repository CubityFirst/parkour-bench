import * as THREE from 'three';

/** Surface tags used by the parkour systems to decide what a box can be used for. */
export interface ColliderFlags {
  /** Vertical faces can be wall-run. */
  wallrun?: boolean;
  /** The box may be vaulted over (small obstacles). */
  vault?: boolean;
  /** Purely decorative blocker that should not be mantled (e.g. thin railings). */
  noMantle?: boolean;
}

export interface Collider extends ColliderFlags {
  id: number;
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export interface WallHit {
  collider: Collider;
  /** Unit normal pointing away from the wall, towards the player. */
  normal: THREE.Vector3;
  distance: number;
  /** Top of the wall in world space. */
  top: number;
}

const CELL = 10;

/**
 * Axis-aligned bounding-box world with a flat uniform grid for broad-phase lookups.
 * Every piece of level geometry the player can touch is registered here; the render
 * meshes are completely separate so visuals can be richer than the collision shape.
 */
export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private grid = new Map<string, number[]>();
  private nextId = 1;

  private static key(cx: number, cz: number): string {
    return cx + ':' + cz;
  }

  addBox(min: THREE.Vector3, max: THREE.Vector3, flags: ColliderFlags = {}): Collider {
    const c: Collider = { id: this.nextId++, min: min.clone(), max: max.clone(), ...flags };
    this.colliders.push(c);

    const x0 = Math.floor(c.min.x / CELL);
    const x1 = Math.floor(c.max.x / CELL);
    const z0 = Math.floor(c.min.z / CELL);
    const z1 = Math.floor(c.max.z / CELL);
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const k = CollisionWorld.key(x, z);
        let list = this.grid.get(k);
        if (!list) this.grid.set(k, (list = []));
        list.push(c.id - 1);
      }
    }
    return c;
  }

  /** Adds a box from centre + size (the form used by the level builder). */
  addCenteredBox(
    cx: number, cy: number, cz: number,
    sx: number, sy: number, sz: number,
    flags: ColliderFlags = {},
  ): Collider {
    return this.addBox(
      new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2),
      new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2),
      flags,
    );
  }

  /** All colliders whose AABB overlaps the query box. Results are de-duplicated. */
  query(min: THREE.Vector3, max: THREE.Vector3, out: Collider[] = []): Collider[] {
    out.length = 0;
    const x0 = Math.floor(min.x / CELL);
    const x1 = Math.floor(max.x / CELL);
    const z0 = Math.floor(min.z / CELL);
    const z1 = Math.floor(max.z / CELL);
    const seen = this.scratchSeen;
    seen.clear();
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const list = this.grid.get(CollisionWorld.key(x, z));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const idx = list[i];
          if (seen.has(idx)) continue;
          seen.add(idx);
          const c = this.colliders[idx];
          if (
            c.max.x > min.x && c.min.x < max.x &&
            c.max.y > min.y && c.min.y < max.y &&
            c.max.z > min.z && c.min.z < max.z
          ) out.push(c);
        }
      }
    }
    return out;
  }
  private scratchSeen = new Set<number>();

  /** True when the given box is free of geometry (used for headroom / mantle checks). */
  isFree(min: THREE.Vector3, max: THREE.Vector3): boolean {
    return this.query(min, max, this.scratchList).length === 0;
  }
  private scratchList: Collider[] = [];

  /**
   * Downward probe: highest surface under `point` within `maxDrop`.
   * Returns the surface Y, or null when there is nothing below.
   */
  groundBelow(x: number, y: number, z: number, radius: number, maxDrop: number): number | null {
    const min = new THREE.Vector3(x - radius, y - maxDrop, z - radius);
    const max = new THREE.Vector3(x + radius, y + 0.01, z + radius);
    const hits = this.query(min, max, this.scratchList);
    let best: number | null = null;
    for (const c of hits) {
      if (c.max.y <= y + 0.01 && (best === null || c.max.y > best)) best = c.max.y;
    }
    return best;
  }

  /**
   * Finds the closest usable vertical surface around the player.
   * Only near-flat axis-aligned faces are returned — corners are rejected so that the
   * wall-run never latches onto an ambiguous edge.
   */
  findWall(
    px: number, py: number, pz: number,
    radius: number, bandLow: number, bandHigh: number,
    maxDist: number, requireWallrun: boolean,
  ): WallHit | null {
    const r = radius + maxDist;
    const min = new THREE.Vector3(px - r, py + bandLow, pz - r);
    const max = new THREE.Vector3(px + r, py + bandHigh, pz + r);
    const hits = this.query(min, max, this.scratchList);

    let best: WallHit | null = null;
    for (const c of hits) {
      if (requireWallrun && !c.wallrun) continue;
      // The wall must actually span the probed vertical band.
      if (c.max.y < py + bandHigh - 0.05) continue;

      const cx = THREE.MathUtils.clamp(px, c.min.x, c.max.x);
      const cz = THREE.MathUtils.clamp(pz, c.min.z, c.max.z);
      let nx = px - cx;
      let nz = pz - cz;
      let dist = Math.hypot(nx, nz);

      if (dist < 1e-4) {
        // Player centre is inside the box footprint: pick the nearest face.
        const dL = px - c.min.x, dR = c.max.x - px;
        const dB = pz - c.min.z, dF = c.max.z - pz;
        const m = Math.min(dL, dR, dB, dF);
        nx = m === dL ? -1 : m === dR ? 1 : 0;
        nz = m === dB ? -1 : m === dF ? 1 : 0;
        dist = 0;
      } else {
        nx /= dist;
        nz /= dist;
        // Reject corner contacts — they produce diagonal normals that feel random.
        if (Math.abs(nx) > 0.35 && Math.abs(nz) > 0.35) continue;
        // Snap to the dominant axis so wall running is perfectly parallel.
        if (Math.abs(nx) >= Math.abs(nz)) { nx = Math.sign(nx); nz = 0; }
        else { nz = Math.sign(nz); nx = 0; }
      }

      const surfaceDist = Math.max(0, dist - radius);
      if (surfaceDist > maxDist) continue;
      if (!best || surfaceDist < best.distance) {
        best = {
          collider: c,
          normal: new THREE.Vector3(nx, 0, nz),
          distance: surfaceDist,
          top: c.max.y,
        };
      }
    }
    return best;
  }
}
