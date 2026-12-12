import * as THREE from 'three';

/**
 * Axis-aligned collision box. The whole world is built from these, which keeps
 * collision resolution cheap, predictable and — most importantly for a parkour
 * game — *consistent*. Every surface the player can touch is one of these.
 */
export interface CollisionBox {
  min: THREE.Vector3;
  max: THREE.Vector3;
  /** Surface can be wall-run on (vertical faces). */
  wallrun: boolean;
  /** Surface is low enough / marked to be vaulted. */
  vault: boolean;
}

export interface MoveResult {
  grounded: boolean;
  hitCeiling: boolean;
  /** Set when a vertical face was hit while moving horizontally. */
  hitWall: boolean;
  /** Outward normal of the last wall hit (horizontal, unit length). */
  wallNormal: THREE.Vector3;
  /** Highest surface stood on this move (world Y), or -Infinity. */
  groundY: number;
}

export interface WallProbe {
  hit: boolean;
  /** Outward normal pointing from the wall toward the player. */
  normal: THREE.Vector3;
  distance: number;
  box: CollisionBox | null;
}

const CELL = 10;
const EPS = 1e-4;
/** How much vertical penetration counts as "standing on it" rather than "stuck in it". */
const SKIN = 0.02;

function key(ix: number, iz: number): string {
  return ix + ',' + iz;
}

/**
 * Broadphase: a flat uniform grid on the XZ plane. The level is a long ribbon
 * of rooftops, so a grid keeps per-frame candidate counts in the single digits.
 */
export class CollisionWorld {
  readonly boxes: CollisionBox[] = [];
  private grid = new Map<string, number[]>();

  add(
    min: THREE.Vector3,
    max: THREE.Vector3,
    opts: { wallrun?: boolean; vault?: boolean } = {}
  ): CollisionBox {
    const box: CollisionBox = {
      min: min.clone(),
      max: max.clone(),
      wallrun: !!opts.wallrun,
      vault: !!opts.vault,
    };
    const index = this.boxes.length;
    this.boxes.push(box);

    const x0 = Math.floor(box.min.x / CELL);
    const x1 = Math.floor(box.max.x / CELL);
    const z0 = Math.floor(box.min.z / CELL);
    const z1 = Math.floor(box.max.z / CELL);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const k = key(ix, iz);
        let cell = this.grid.get(k);
        if (!cell) {
          cell = [];
          this.grid.set(k, cell);
        }
        cell.push(index);
      }
    }
    return box;
  }

  /** Convenience: add from centre + size. */
  addBox(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    opts: { wallrun?: boolean; vault?: boolean } = {}
  ): CollisionBox {
    return this.add(
      new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2),
      new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2),
      opts
    );
  }

  /** Candidate boxes overlapping the given XZ-expanded AABB. */
  query(min: THREE.Vector3, max: THREE.Vector3, out: CollisionBox[]): CollisionBox[] {
    out.length = 0;
    const x0 = Math.floor(min.x / CELL);
    const x1 = Math.floor(max.x / CELL);
    const z0 = Math.floor(min.z / CELL);
    const z1 = Math.floor(max.z / CELL);
    const seen = new Set<number>();
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const cell = this.grid.get(key(ix, iz));
        if (!cell) continue;
        for (let i = 0; i < cell.length; i++) {
          const idx = cell[i];
          if (seen.has(idx)) continue;
          seen.add(idx);
          const b = this.boxes[idx];
          if (b.max.x <= min.x || b.min.x >= max.x) continue;
          if (b.max.y <= min.y || b.min.y >= max.y) continue;
          if (b.max.z <= min.z || b.min.z >= max.z) continue;
          out.push(b);
        }
      }
    }
    return out;
  }

  /**
   * Move an AABB (defined by its centre-bottom `pos`, horizontal `radius` and
   * `height`) by `delta`, resolving collisions axis by axis.
   *
   * Axis-separated resolution gives the classic "collide and slide" feel:
   * running into a wall at an angle preserves the tangential component of the
   * velocity, which is exactly what a momentum game wants. Large deltas are
   * substepped so that sprinting into a thin railing can never tunnel through.
   */
  moveAABB(
    pos: THREE.Vector3,
    radius: number,
    height: number,
    delta: THREE.Vector3
  ): MoveResult {
    const result: MoveResult = {
      grounded: false,
      hitCeiling: false,
      hitWall: false,
      wallNormal: new THREE.Vector3(),
      groundY: -Infinity,
    };

    // Substep so no single axis move exceeds a third of the player radius.
    const maxStep = Math.min(radius, height) * 0.4;
    const len = Math.max(Math.abs(delta.x), Math.abs(delta.y), Math.abs(delta.z));
    const steps = Math.max(1, Math.min(32, Math.ceil(len / maxStep)));
    const step = _v1.copy(delta).divideScalar(steps);

    for (let s = 0; s < steps; s++) {
      this.resolveAxis(pos, radius, height, 1, step.y, result);
      this.resolveAxis(pos, radius, height, 0, step.x, result);
      this.resolveAxis(pos, radius, height, 2, step.z, result);
    }
    return result;
  }

  /** axis: 0=x, 1=y, 2=z. */
  private resolveAxis(
    pos: THREE.Vector3,
    radius: number,
    height: number,
    axis: 0 | 1 | 2,
    amount: number,
    result: MoveResult
  ): void {
    if (amount === 0) return;

    if (axis === 0) pos.x += amount;
    else if (axis === 1) pos.y += amount;
    else pos.z += amount;

    const min = _v2.set(pos.x - radius, pos.y, pos.z - radius);
    const max = _v3.set(pos.x + radius, pos.y + height, pos.z + radius);
    const hits = this.query(min, max, _candidates);
    if (hits.length === 0) return;

    for (let i = 0; i < hits.length; i++) {
      const b = hits[i];
      // Re-test: an earlier push-out in this same loop may have freed us.
      if (
        pos.x + radius <= b.min.x + EPS ||
        pos.x - radius >= b.max.x - EPS ||
        pos.y + height <= b.min.y + EPS ||
        pos.y >= b.max.y - EPS ||
        pos.z + radius <= b.min.z + EPS ||
        pos.z - radius >= b.max.z - EPS
      ) {
        continue;
      }

      if (axis === 1) {
        if (amount < 0) {
          // Falling: land on top of the box.
          pos.y = b.max.y;
          result.grounded = true;
          if (b.max.y > result.groundY) result.groundY = b.max.y;
        } else {
          // Rising: bonk the underside.
          pos.y = b.min.y - height;
          result.hitCeiling = true;
        }
      } else if (axis === 0) {
        if (amount > 0) {
          pos.x = b.min.x - radius;
          result.wallNormal.set(-1, 0, 0);
        } else {
          pos.x = b.max.x + radius;
          result.wallNormal.set(1, 0, 0);
        }
        result.hitWall = true;
      } else {
        if (amount > 0) {
          pos.z = b.min.z - radius;
          result.wallNormal.set(0, 0, -1);
        } else {
          pos.z = b.max.z + radius;
          result.wallNormal.set(0, 0, 1);
        }
        result.hitWall = true;
      }
    }
  }

  /**
   * Ground test slightly below the feet — used for coyote time and to keep the
   * player glued to the roof when running over seams between two boxes.
   */
  groundCheck(
    pos: THREE.Vector3,
    radius: number,
    distance: number
  ): { hit: boolean; y: number } {
    const min = _v2.set(pos.x - radius, pos.y - distance, pos.z - radius);
    const max = _v3.set(pos.x + radius, pos.y + SKIN, pos.z + radius);
    const hits = this.query(min, max, _candidates);
    let best = -Infinity;
    for (let i = 0; i < hits.length; i++) {
      const top = hits[i].max.y;
      if (top <= pos.y + SKIN && top > best) best = top;
    }
    return { hit: best > -Infinity, y: best };
  }

  /** True when an AABB of the given size at `pos` is free of geometry. */
  isFree(pos: THREE.Vector3, radius: number, height: number): boolean {
    const min = _v2.set(pos.x - radius + EPS, pos.y + EPS, pos.z - radius + EPS);
    const max = _v3.set(pos.x + radius - EPS, pos.y + height - EPS, pos.z + radius - EPS);
    return this.query(min, max, _candidates).length === 0;
  }

  /**
   * Look for a wall-runnable vertical face to one side of the player.
   * `dir` is a horizontal unit vector pointing away from the player.
   */
  probeWall(
    pos: THREE.Vector3,
    radius: number,
    height: number,
    dir: THREE.Vector3,
    reach: number,
    requireWallrunTag: boolean
  ): WallProbe {
    const probe: WallProbe = {
      hit: false,
      normal: new THREE.Vector3(),
      distance: Infinity,
      box: null,
    };

    const r = radius + reach;
    // Sample the wall across the player's torso height so a knee-high crate
    // can never be mistaken for a wall-run surface.
    const yLow = pos.y + height * 0.35;
    const yHigh = pos.y + height * 0.95;

    const min = _v2.set(pos.x - r, yLow, pos.z - r);
    const max = _v3.set(pos.x + r, yHigh, pos.z + r);
    const hits = this.query(min, max, _candidates);

    for (let i = 0; i < hits.length; i++) {
      const b = hits[i];
      if (requireWallrunTag && !b.wallrun) continue;
      // Must be a tall surface: top well above the player's head.
      if (b.max.y < pos.y + height * 0.9) continue;

      // Closest point on the box in XZ.
      const cx = Math.min(Math.max(pos.x, b.min.x), b.max.x);
      const cz = Math.min(Math.max(pos.z, b.min.z), b.max.z);
      const dx = cx - pos.x;
      const dz = cz - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > r) continue;

      // The surface must lie in the requested direction.
      let nx: number;
      let nz: number;
      if (dist > 1e-4) {
        nx = dx / dist;
        nz = dz / dist;
      } else {
        nx = dir.x;
        nz = dir.z;
      }
      if (nx * dir.x + nz * dir.z < 0.55) continue;

      if (dist < probe.distance) {
        probe.hit = true;
        probe.distance = dist;
        // Snap the normal to the dominant face axis — prevents jittery normals
        // near box corners, which used to make wall-runs flick the camera.
        if (Math.abs(nx) > Math.abs(nz)) probe.normal.set(Math.sign(nx), 0, 0);
        else probe.normal.set(0, 0, Math.sign(nz));
        probe.normal.negate(); // point from wall toward player
        probe.box = b;
      }
    }
    return probe;
  }

  /**
   * Find a ledge/obstacle directly ahead whose top lies within [minUp, maxUp]
   * above the player's feet and which has clear space above it.
   * Returns the surface height, or null.
   */
  probeLedge(
    pos: THREE.Vector3,
    radius: number,
    standHeight: number,
    forward: THREE.Vector3,
    reach: number,
    minUp: number,
    maxUp: number,
    requireVaultTag: boolean
  ): { y: number; box: CollisionBox; landing: THREE.Vector3 } | null {
    const ahead = _v4.copy(forward).multiplyScalar(radius + reach).add(pos);
    const min = _v2.set(ahead.x - radius, pos.y + minUp - 0.5, ahead.z - radius);
    const max = _v3.set(ahead.x + radius, pos.y + maxUp + 0.5, ahead.z + radius);
    const hits = this.query(min, max, _candidates);

    let best: CollisionBox | null = null;
    let bestY = -Infinity;
    for (let i = 0; i < hits.length; i++) {
      const b = hits[i];
      if (requireVaultTag && !b.vault) continue;
      const top = b.max.y;
      const up = top - pos.y;
      if (up < minUp || up > maxUp) continue;
      if (top > bestY) {
        bestY = top;
        best = b;
      }
    }
    if (!best) return null;

    // Landing spot: just past the obstacle at its top height, and it must be clear.
    const landing = new THREE.Vector3(ahead.x, bestY + 0.02, ahead.z);
    const probeDepth = radius + reach + 0.6;
    landing.x = pos.x + forward.x * probeDepth;
    landing.z = pos.z + forward.z * probeDepth;
    if (!this.isFree(landing, radius * 0.9, standHeight * 0.9)) {
      // Try directly on top of the obstacle instead (mantle rather than vault-through).
      landing.x = pos.x + forward.x * (radius + reach);
      landing.z = pos.z + forward.z * (radius + reach);
      if (!this.isFree(landing, radius * 0.9, standHeight * 0.9)) return null;
    }
    return { y: bestY, box: best, landing };
  }
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _candidates: CollisionBox[] = [];
