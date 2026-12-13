import { Vec3 } from '../core/Vec3.ts';
import { STEP_HEIGHT } from '../core/Constants.ts';

/* ------------------------------------------------------------------ flags */

/** Blocks movement. Every collider has this. */
export const F_SOLID = 1 << 0;
/** Vertical faces of this box may be wall-run. */
export const F_WALLRUN = 1 << 1;
/** Explicitly excluded from the vault/mantle probes (e.g. thin railings you
 *  should jump, not climb). */
export const F_NO_CLIMB = 1 << 2;
/** Purely decorative collider the player can brush past (currently unused by
 *  the level, reserved so props can be made non-solid without deleting them). */
export const F_PASSTHROUGH = 1 << 3;

export const DEFAULT_FLAGS = F_SOLID | F_WALLRUN;

export interface Collider {
  id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  flags: number;
  /** Human readable name, used by the head-less tests and the debug overlay. */
  tag: string;
}

export interface WallContact {
  /** Unit normal pointing away from the wall, towards the player. */
  nx: number;
  nz: number;
  collider: Collider;
}

export interface MoveResult {
  grounded: boolean;
  groundCollider: Collider | null;
  /** True when the head hit something this step. */
  ceiling: boolean;
  walls: WallContact[];
  /** Length of the displacement that was actually absorbed by geometry. */
  blocked: boolean;
  /** True when a step-up was used to climb a small lip. */
  stepped: boolean;
}

export interface RayHit {
  distance: number;
  collider: Collider;
  /** Surface normal of the face that was hit. */
  nx: number;
  ny: number;
  nz: number;
}

/* --------------------------------------------------------------- the world */

const CELL = 8;
const EPS = 1e-4;
/** Tolerance used when deciding if the player is standing on something. */
const GROUND_TOLERANCE = 0.06;

export class CollisionWorld {
  readonly colliders: Collider[] = [];

  private grid = new Map<number, number[]>();
  private built = false;
  private nextId = 1;

  /** Scratch buffers - avoids allocation in the hot path. */
  private scratch: number[] = [];
  private scratchWalls: WallContact[] = [];

  addBox(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    flags: number = DEFAULT_FLAGS,
    tag = 'box',
  ): Collider {
    const c: Collider = {
      id: this.nextId++,
      minX: Math.min(minX, maxX),
      minY: Math.min(minY, maxY),
      minZ: Math.min(minZ, maxZ),
      maxX: Math.max(minX, maxX),
      maxY: Math.max(minY, maxY),
      maxZ: Math.max(minZ, maxZ),
      flags,
      tag,
    };
    this.colliders.push(c);
    this.built = false;
    return c;
  }

  /** Convenience: add a box from its centre and full size. */
  addBoxCS(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    flags: number = DEFAULT_FLAGS,
    tag = 'box',
  ): Collider {
    return this.addBox(
      cx - sx / 2,
      cy - sy / 2,
      cz - sz / 2,
      cx + sx / 2,
      cy + sy / 2,
      cz + sz / 2,
      flags,
      tag,
    );
  }

  clear(): void {
    this.colliders.length = 0;
    this.grid.clear();
    this.built = false;
    this.nextId = 1;
  }

  /** Builds the broad-phase. Must be called after the level is populated. */
  build(): void {
    this.grid.clear();
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (c.flags & F_PASSTHROUGH) continue;
      const x0 = Math.floor(c.minX / CELL);
      const x1 = Math.floor(c.maxX / CELL);
      const z0 = Math.floor(c.minZ / CELL);
      const z1 = Math.floor(c.maxZ / CELL);
      for (let x = x0; x <= x1; x++) {
        for (let z = z0; z <= z1; z++) {
          const key = this.key(x, z);
          let bucket = this.grid.get(key);
          if (!bucket) {
            bucket = [];
            this.grid.set(key, bucket);
          }
          bucket.push(i);
        }
      }
    }
    this.built = true;
  }

  private key(cx: number, cz: number): number {
    // Cantor-ish pairing that tolerates negatives.
    return (cx + 4096) * 16384 + (cz + 4096);
  }

  /**
   * Collects indices of colliders whose AABB overlaps the given region.
   * Results are written into `out` (cleared first) and de-duplicated.
   */
  queryRegion(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    out: number[],
  ): number[] {
    out.length = 0;
    if (!this.built) this.build();
    const x0 = Math.floor(minX / CELL);
    const x1 = Math.floor(maxX / CELL);
    const z0 = Math.floor(minZ / CELL);
    const z1 = Math.floor(maxZ / CELL);
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        const bucket = this.grid.get(this.key(x, z));
        if (!bucket) continue;
        for (let b = 0; b < bucket.length; b++) {
          const idx = bucket[b];
          const c = this.colliders[idx];
          if (
            c.maxX <= minX ||
            c.minX >= maxX ||
            c.maxY <= minY ||
            c.minY >= maxY ||
            c.maxZ <= minZ ||
            c.minZ >= maxZ
          ) {
            continue;
          }
          if (out.indexOf(idx) === -1) out.push(idx);
        }
      }
    }
    return out;
  }

  /** Returns the colliders overlapping an axis aligned region. */
  overlapBox(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    mask = F_SOLID,
  ): Collider[] {
    const idx = this.queryRegion(minX, minY, minZ, maxX, maxY, maxZ, this.scratch);
    const result: Collider[] = [];
    for (let i = 0; i < idx.length; i++) {
      const c = this.colliders[idx[i]];
      if ((c.flags & mask) === mask) result.push(c);
    }
    return result;
  }

  /**
   * True when a standing/crouching player box at `feet` would not intersect
   * anything - used to decide whether it is safe to stand up after a slide.
   */
  boxFits(feetX: number, feetY: number, feetZ: number, radius: number, height: number): boolean {
    const idx = this.queryRegion(
      feetX - radius,
      feetY + EPS,
      feetZ - radius,
      feetX + radius,
      feetY + height - EPS,
      feetZ + radius,
      this.scratch,
    );
    for (let i = 0; i < idx.length; i++) {
      if (this.colliders[idx[i]].flags & F_SOLID) return false;
    }
    return true;
  }

  /** Classic slab ray/AABB test against the whole world. */
  raycast(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxDist: number,
    mask = F_SOLID,
  ): RayHit | null {
    const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (len < 1e-9) return null;
    const ux = dx / len;
    const uy = dy / len;
    const uz = dz / len;
    const ex = ox + ux * maxDist;
    const ey = oy + uy * maxDist;
    const ez = oz + uz * maxDist;

    const idx = this.queryRegion(
      Math.min(ox, ex) - EPS,
      Math.min(oy, ey) - EPS,
      Math.min(oz, ez) - EPS,
      Math.max(ox, ex) + EPS,
      Math.max(oy, ey) + EPS,
      Math.max(oz, ez) + EPS,
      this.scratch,
    );

    let best: RayHit | null = null;
    for (let i = 0; i < idx.length; i++) {
      const c = this.colliders[idx[i]];
      if ((c.flags & mask) !== mask) continue;

      let tmin = 0;
      let tmax = maxDist;
      let hitAxis = -1;
      let hitSign = 0;

      // X slab
      for (let axis = 0; axis < 3; axis++) {
        const o = axis === 0 ? ox : axis === 1 ? oy : oz;
        const u = axis === 0 ? ux : axis === 1 ? uy : uz;
        const lo = axis === 0 ? c.minX : axis === 1 ? c.minY : c.minZ;
        const hi = axis === 0 ? c.maxX : axis === 1 ? c.maxY : c.maxZ;
        if (Math.abs(u) < 1e-9) {
          if (o < lo || o > hi) {
            tmin = Infinity;
            break;
          }
          continue;
        }
        let t1 = (lo - o) / u;
        let t2 = (hi - o) / u;
        let sign = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          sign = 1;
        }
        if (t1 > tmin) {
          tmin = t1;
          hitAxis = axis;
          hitSign = sign;
        }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) {
          tmin = Infinity;
          break;
        }
      }

      if (!Number.isFinite(tmin) || tmin < 0 || tmin > maxDist) continue;
      if (best && tmin >= best.distance) continue;

      best = {
        distance: tmin,
        collider: c,
        nx: hitAxis === 0 ? hitSign : 0,
        ny: hitAxis === 1 ? hitSign : 0,
        nz: hitAxis === 2 ? hitSign : 0,
      };
    }
    return best;
  }

  /* ------------------------------------------------------------- movement */

  /**
   * Moves an axis aligned player box by `delta`, resolving against the world.
   *
   * `pos` is the FEET position (centre of the bottom face) and is mutated in
   * place. The move is swept in small sub-steps so that high speeds cannot
   * tunnel through thin geometry.
   */
  moveBox(
    pos: Vec3,
    radius: number,
    height: number,
    delta: Vec3,
    wasGrounded: boolean,
    allowStepUp = true,
  ): MoveResult {
    const walls = this.scratchWalls;
    walls.length = 0;
    const result: MoveResult = {
      grounded: false,
      groundCollider: null,
      ceiling: false,
      walls,
      blocked: false,
      stepped: false,
    };

    const dist = delta.length();
    // Sub-step so that a fast player cannot pass through a thin wall.
    const maxStep = Math.min(radius, height * 0.5, 0.18);
    const steps = Math.max(1, Math.min(64, Math.ceil(dist / maxStep)));
    const sx = delta.x / steps;
    const sy = delta.y / steps;
    const sz = delta.z / steps;

    for (let s = 0; s < steps; s++) {
      // --- vertical ------------------------------------------------------
      if (sy !== 0) {
        pos.y += sy;
        const r = this.resolveAxis(pos, radius, height, 1, sy);
        if (r !== 0) {
          if (sy < 0) {
            result.grounded = true;
            result.groundCollider = this.lastHit;
          } else {
            result.ceiling = true;
          }
          result.blocked = true;
        }
      }

      // --- horizontal ----------------------------------------------------
      if (sx !== 0 || sz !== 0) {
        const beforeX = pos.x;
        const beforeZ = pos.z;
        // Contacts recorded from here on belong to this sub-step only; if a
        // step-up succeeds we have to retract the one we climbed.
        const wallMark = walls.length;

        if (sx !== 0) {
          pos.x += sx;
          if (this.resolveAxis(pos, radius, height, 0, sx) !== 0) {
            this.pushWall(walls, -Math.sign(sx), 0, this.lastHit!);
            result.blocked = true;
          }
        }
        if (sz !== 0) {
          pos.z += sz;
          if (this.resolveAxis(pos, radius, height, 2, sz) !== 0) {
            this.pushWall(walls, 0, -Math.sign(sz), this.lastHit!);
            result.blocked = true;
          }
        }

        // Step-up: if we were on the ground and got stopped, try again from a
        // slightly raised position so small lips do not kill the player's run.
        const movedX = pos.x - beforeX;
        const movedZ = pos.z - beforeZ;
        const wantedLen = Math.hypot(sx, sz);
        const gotLen = Math.hypot(movedX, movedZ);
        if (
          allowStepUp &&
          (wasGrounded || result.grounded) &&
          gotLen < wantedLen - 1e-5 &&
          wantedLen > 1e-6
        ) {
          const saveX = pos.x;
          const saveZ = pos.z;
          const saveY = pos.y;
          pos.x = beforeX;
          pos.z = beforeZ;
          pos.y = saveY + STEP_HEIGHT;
          // Only attempt the step if there is headroom.
          if (this.boxFits(pos.x, pos.y, pos.z, radius, height)) {
            if (sx !== 0) {
              pos.x += sx;
              this.resolveAxis(pos, radius, height, 0, sx);
            }
            if (sz !== 0) {
              pos.z += sz;
              this.resolveAxis(pos, radius, height, 2, sz);
            }
            const stepLen = Math.hypot(pos.x - beforeX, pos.z - beforeZ);
            if (stepLen > gotLen + 1e-4) {
              // Drop back down onto the new surface.
              pos.y -= STEP_HEIGHT;
              if (this.resolveAxis(pos, radius, height, 1, -STEP_HEIGHT) !== 0) {
                result.grounded = true;
                result.groundCollider = this.lastHit;
                result.stepped = true;
                // The lip we just climbed is now the floor, not a wall. Leaving
                // it in `walls` makes the caller cancel the player's velocity
                // into a surface they successfully stepped onto, which reads as
                // sprinting into an invisible brick wall at every kerb.
                // Only this sub-step's contacts for that exact collider are
                // dropped, so a genuine wall hit on the other axis survives.
                for (let w = walls.length - 1; w >= wallMark; w--) {
                  if (walls[w].collider === result.groundCollider) walls.splice(w, 1);
                }
              }
            } else {
              pos.x = saveX;
              pos.z = saveZ;
              pos.y = saveY;
            }
          } else {
            pos.x = saveX;
            pos.z = saveZ;
            pos.y = saveY;
          }
        }
      }
    }

    // --- ground probe ------------------------------------------------------
    // Even when the vertical delta was zero we still need to know whether the
    // player is standing on something.
    if (!result.grounded) {
      const g = this.groundUnder(pos, radius, GROUND_TOLERANCE);
      if (g && delta.y <= 1e-6) {
        result.grounded = true;
        result.groundCollider = g;
        pos.y = g.maxY;
      }
    }

    return result;
  }

  /** Finds the collider directly beneath the player's feet, within `tol`. */
  groundUnder(pos: Vec3, radius: number, tol: number): Collider | null {
    const idx = this.queryRegion(
      pos.x - radius,
      pos.y - tol,
      pos.z - radius,
      pos.x + radius,
      pos.y + EPS,
      pos.z + radius,
      this.scratch,
    );
    let best: Collider | null = null;
    for (let i = 0; i < idx.length; i++) {
      const c = this.colliders[idx[i]];
      if (!(c.flags & F_SOLID)) continue;
      if (c.maxY > pos.y + EPS) continue;
      if (c.maxY < pos.y - tol) continue;
      if (!best || c.maxY > best.maxY) best = c;
    }
    return best;
  }

  /**
   * Drops the player straight down to find the floor below (used for respawn
   * snapping and for the head-less reachability tests).
   */
  floorBelow(x: number, y: number, z: number, radius: number, maxDrop: number): number | null {
    const idx = this.queryRegion(
      x - radius,
      y - maxDrop,
      z - radius,
      x + radius,
      y + EPS,
      z + radius,
      this.scratch,
    );
    let best: number | null = null;
    for (let i = 0; i < idx.length; i++) {
      const c = this.colliders[idx[i]];
      if (!(c.flags & F_SOLID)) continue;
      if (c.maxY > y + EPS) continue;
      if (best === null || c.maxY > best) best = c.maxY;
    }
    return best;
  }

  private lastHit: Collider | null = null;

  /**
   * Pushes the player box out of anything it overlaps along one axis.
   * Returns the correction that was applied (0 when nothing was hit).
   */
  private resolveAxis(
    pos: Vec3,
    radius: number,
    height: number,
    axis: 0 | 1 | 2,
    dir: number,
  ): number {
    const idx = this.queryRegion(
      pos.x - radius,
      pos.y,
      pos.z - radius,
      pos.x + radius,
      pos.y + height,
      pos.z + radius,
      this.scratch,
    );
    let correction = 0;
    this.lastHit = null;
    let bestPenetration = 0;

    for (let i = 0; i < idx.length; i++) {
      const c = this.colliders[idx[i]];
      if (!(c.flags & F_SOLID)) continue;

      // Re-test overlap: an earlier correction in this same loop may already
      // have moved us out of this box.
      if (
        pos.x + radius <= c.minX ||
        pos.x - radius >= c.maxX ||
        pos.y + height <= c.minY ||
        pos.y >= c.maxY ||
        pos.z + radius <= c.minZ ||
        pos.z - radius >= c.maxZ
      ) {
        continue;
      }

      let push = 0;
      if (axis === 0) {
        push = dir > 0 ? c.minX - (pos.x + radius) : c.maxX - (pos.x - radius);
        pos.x += push;
      } else if (axis === 1) {
        push = dir > 0 ? c.minY - (pos.y + height) : c.maxY - pos.y;
        pos.y += push;
      } else {
        push = dir > 0 ? c.minZ - (pos.z + radius) : c.maxZ - (pos.z - radius);
        pos.z += push;
      }
      correction += push;
      if (Math.abs(push) >= bestPenetration) {
        bestPenetration = Math.abs(push);
        this.lastHit = c;
      }
    }
    return correction;
  }

  private pushWall(list: WallContact[], nx: number, nz: number, collider: Collider): void {
    for (let i = 0; i < list.length; i++) {
      if (list[i].collider === collider && list[i].nx === nx && list[i].nz === nz) return;
    }
    list.push({ nx, nz, collider });
  }
}
