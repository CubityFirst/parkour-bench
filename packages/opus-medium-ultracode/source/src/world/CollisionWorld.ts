/**
 * Axis-aligned box collision world.
 *
 * All solid level geometry is described by AABBs. That keeps the collision maths exact and
 * cheap, and fits the clean, rectilinear architecture of the level. A uniform XZ grid makes
 * broad-phase queries O(1) per cell.
 *
 * The player is also an AABB (feet-anchored), moved with axis-separated sweeps in small
 * sub-steps so that even 30+ m/s motion cannot tunnel through a 0.2 m thin collider.
 */

export interface ColliderTags {
  /** Red wall-run surface: wall running is only allowed against these. */
  wallRun?: boolean;
  /** If set, only the face with this outward normal (x/z) is runnable. */
  wallRunNormal?: { x: number; z: number };
  /** Slide-under obstacle: never treated as a ledge or vault target. */
  noClimb?: boolean;
  /** Low obstacle that can be vaulted with E. */
  vault?: boolean;
  /** Debug label. */
  name?: string;
}

export interface Collider {
  id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  tags: ColliderTags;
}

export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface MoveResult {
  hitX: boolean;
  hitY: boolean;
  hitZ: boolean;
  /** Landed on something while moving down. */
  grounded: boolean;
  /** Bumped a ceiling while moving up. */
  ceiling: boolean;
  /** Collider stood on (if grounded). */
  ground: Collider | null;
  /** Colliders hit horizontally during this move. */
  wallHits: Collider[];
  /** Amount the player was stepped up onto a small ledge (0 if none). */
  steppedUp: number;
}

const CELL = 8;
const EPS = 1e-4;

export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private grid = new Map<string, Collider[]>();
  private nextId = 1;
  /** Query stamp used to de-duplicate colliders spanning multiple cells. */
  private stamp = 0;
  private stamps = new Map<number, number>();

  add(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, tags: ColliderTags = {}): Collider {
    const c: Collider = {
      id: this.nextId++,
      minX: Math.min(minX, maxX),
      minY: Math.min(minY, maxY),
      minZ: Math.min(minZ, maxZ),
      maxX: Math.max(minX, maxX),
      maxY: Math.max(minY, maxY),
      maxZ: Math.max(minZ, maxZ),
      tags,
    };
    this.colliders.push(c);
    const x0 = Math.floor(c.minX / CELL);
    const x1 = Math.floor(c.maxX / CELL);
    const z0 = Math.floor(c.minZ / CELL);
    const z1 = Math.floor(c.maxZ / CELL);
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const k = `${x},${z}`;
        let list = this.grid.get(k);
        if (!list) {
          list = [];
          this.grid.set(k, list);
        }
        list.push(c);
      }
    }
    return c;
  }

  /** All colliders overlapping the box (strictly, with a tiny epsilon). */
  query(b: AABB, out: Collider[] = []): Collider[] {
    out.length = 0;
    this.stamp++;
    const x0 = Math.floor(b.minX / CELL);
    const x1 = Math.floor(b.maxX / CELL);
    const z0 = Math.floor(b.minZ / CELL);
    const z1 = Math.floor(b.maxZ / CELL);
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const list = this.grid.get(`${x},${z}`);
        if (!list) continue;
        for (const c of list) {
          if (this.stamps.get(c.id) === this.stamp) continue;
          this.stamps.set(c.id, this.stamp);
          if (overlaps(c, b)) out.push(c);
        }
      }
    }
    return out;
  }

  /** True if the box intersects any solid collider. */
  blocked(b: AABB): boolean {
    return this.query(b, scratchList).length > 0;
  }

  /**
   * Highest collider top under the XZ footprint within [fromY - maxDrop, fromY + EPS].
   * Returns null if nothing is found.
   */
  groundBelow(minX: number, maxX: number, minZ: number, maxZ: number, fromY: number, maxDrop: number): { y: number; c: Collider } | null {
    const list = this.query({ minX, maxX, minZ, maxZ, minY: fromY - maxDrop, maxY: fromY + 0.01 }, scratchList);
    let best: { y: number; c: Collider } | null = null;
    for (const c of list) {
      if (c.maxY <= fromY + 0.01 && (!best || c.maxY > best.y)) best = { y: c.maxY, c };
    }
    return best;
  }

  /**
   * Moves a feet-anchored AABB (half width `r`, height `h`) by `delta`, resolving collisions.
   * Motion is split into sub-steps no longer than `r * 0.8` to prevent tunnelling, and each
   * sub-step is resolved axis by axis (Y, then X, then Z).
   *
   * `stepHeight` > 0 allows automatically stepping onto low ledges while grounded.
   */
  move(pos: { x: number; y: number; z: number }, r: number, h: number, dx: number, dy: number, dz: number, stepHeight: number): MoveResult {
    const res: MoveResult = {
      hitX: false,
      hitY: false,
      hitZ: false,
      grounded: false,
      ceiling: false,
      ground: null,
      wallHits: [],
      steppedUp: 0,
    };
    const dist = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
    const maxStep = Math.max(0.05, r * 0.8);
    const n = Math.max(1, Math.ceil(dist / maxStep));
    const sx = dx / n;
    const sy = dy / n;
    const sz = dz / n;
    for (let i = 0; i < n; i++) {
      if (!res.hitY) this.moveAxis(pos, r, h, 1, sy, res, 0);
      if (!res.hitX) this.moveAxis(pos, r, h, 0, sx, res, stepHeight);
      if (!res.hitZ) this.moveAxis(pos, r, h, 2, sz, res, stepHeight);
    }
    return res;
  }

  private moveAxis(pos: { x: number; y: number; z: number }, r: number, h: number, axis: 0 | 1 | 2, d: number, res: MoveResult, stepHeight: number): void {
    if (d === 0) return;
    const box = boxAt(pos.x, pos.y, pos.z, r, h);
    if (axis === 0) {
      box.minX += d;
      box.maxX += d;
    } else if (axis === 1) {
      box.minY += d;
      box.maxY += d;
    } else {
      box.minZ += d;
      box.maxZ += d;
    }
    const hits = this.query(box, scratchList);
    if (hits.length === 0) {
      if (axis === 0) pos.x += d;
      else if (axis === 1) pos.y += d;
      else pos.z += d;
      return;
    }

    if (axis === 1) {
      if (d < 0) {
        // Landing: snap feet to the highest top we intersect.
        let top = -Infinity;
        let ground: Collider | null = null;
        for (const c of hits) {
          if (c.maxY > top) {
            top = c.maxY;
            ground = c;
          }
        }
        pos.y = Math.max(pos.y + d, top + EPS);
        res.grounded = true;
        res.ground = ground;
      } else {
        let bottom = Infinity;
        for (const c of hits) bottom = Math.min(bottom, c.minY);
        pos.y = Math.min(pos.y + d, bottom - h - EPS);
        res.ceiling = true;
      }
      res.hitY = true;
      return;
    }

    // Horizontal: try to step up onto a low ledge first.
    if (stepHeight > 0) {
      let top = -Infinity;
      for (const c of hits) top = Math.max(top, c.maxY);
      const rise = top - pos.y;
      if (rise > 0 && rise <= stepHeight) {
        const up = boxAt(pos.x, top + EPS, pos.z, r, h);
        if (axis === 0) {
          up.minX += d;
          up.maxX += d;
        } else {
          up.minZ += d;
          up.maxZ += d;
        }
        if (!this.blocked(up)) {
          pos.y = top + EPS;
          if (axis === 0) pos.x += d;
          else pos.z += d;
          res.steppedUp = Math.max(res.steppedUp, rise);
          return;
        }
      }
    }

    // Slide flush against the nearest face.
    if (axis === 0) {
      if (d > 0) {
        let face = Infinity;
        for (const c of hits) face = Math.min(face, c.minX);
        pos.x = Math.min(pos.x + d, face - r - EPS);
      } else {
        let face = -Infinity;
        for (const c of hits) face = Math.max(face, c.maxX);
        pos.x = Math.max(pos.x + d, face + r + EPS);
      }
      res.hitX = true;
    } else {
      if (d > 0) {
        let face = Infinity;
        for (const c of hits) face = Math.min(face, c.minZ);
        pos.z = Math.min(pos.z + d, face - r - EPS);
      } else {
        let face = -Infinity;
        for (const c of hits) face = Math.max(face, c.maxZ);
        pos.z = Math.max(pos.z + d, face + r + EPS);
      }
      res.hitZ = true;
    }
    for (const c of hits) if (!res.wallHits.includes(c)) res.wallHits.push(c);
  }

  /**
   * If the AABB currently overlaps geometry (e.g. after a teleport), push it out along the
   * axis of least penetration. Returns true if it moved.
   */
  depenetrate(pos: { x: number; y: number; z: number }, r: number, h: number): boolean {
    let moved = false;
    for (let iter = 0; iter < 4; iter++) {
      const hits = this.query(boxAt(pos.x, pos.y, pos.z, r, h), []);
      if (hits.length === 0) break;
      const c = hits[0];
      const pushes = [
        { a: 'x', v: c.minX - r - EPS - pos.x },
        { a: 'x', v: c.maxX + r + EPS - pos.x },
        { a: 'z', v: c.minZ - r - EPS - pos.z },
        { a: 'z', v: c.maxZ + r + EPS - pos.z },
        { a: 'y', v: c.maxY + EPS - pos.y },
      ];
      pushes.sort((p, q) => Math.abs(p.v) - Math.abs(q.v));
      const p = pushes[0];
      if (p.a === 'x') pos.x += p.v;
      else if (p.a === 'z') pos.z += p.v;
      else pos.y += p.v;
      moved = true;
    }
    return moved;
  }
}

const scratchList: Collider[] = [];

export function boxAt(x: number, y: number, z: number, r: number, h: number): AABB {
  return { minX: x - r, maxX: x + r, minY: y, maxY: y + h, minZ: z - r, maxZ: z + r };
}

function overlaps(a: AABB, b: AABB): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY && a.minZ < b.maxZ && a.maxZ > b.minZ;
}
