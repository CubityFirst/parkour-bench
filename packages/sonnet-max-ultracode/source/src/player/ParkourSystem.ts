/**
 * ParkourSystem - *detection and planning* for the three "contextual" moves:
 *
 *   wall run : probes left/right for a runnable (SurfaceFlag.WALL_RUN) face next to a fast airborne player.
 *   vault    : finds a low, thin obstacle in front, validates the far side and plans a path over it.
 *   mantle   : finds a ledge just above the hands (e.g. the player jumped slightly short and hit the
 *              building face under a roof edge) and plans a climb onto it.
 *
 * Vault and mantle are executed by PlayerController as *kinematic paths*: a short polyline of
 * keyframes validated for clearance up front, so the player can never clip through geometry and the
 * motion is identical at every frame rate. The planners return false when anything is blocked, which
 * is what keeps "vault through large walls" and "mantle into a ceiling" impossible.
 */
import { Vector3 } from 'three';
import { MANTLE, PLAYER, VAULT, WALL_RUN } from '../config';
import { SurfaceFlag, type AABB, type SolidBox } from '../types';
import { clamp, clamp01, lerp } from '../utils/math';
import { CollisionWorld, createRayHit, SKIN } from '../world/CollisionWorld';
import { PhysicsBody } from './PlayerPhysics';

/* -------------------------------------------------------------------------- */
/*  Kinematic path                                                             */
/* -------------------------------------------------------------------------- */

export type Ease = 'linear' | 'smooth' | 'in' | 'out';

function ease(kind: Ease, u: number): number {
  switch (kind) {
    case 'smooth':
      return u * u * (3 - 2 * u);
    case 'in':
      return u * u;
    case 'out':
      return 1 - (1 - u) * (1 - u);
    default:
      return u;
  }
}

interface Segment {
  toX: number;
  toY: number;
  toZ: number;
  duration: number;
  xz: Ease;
  y: Ease;
  /** Extra height (m) added as a sine bump across the segment. */
  bump: number;
}

/** A timed polyline the player is moved along while vaulting / mantling. */
export class KinematicPath {
  kind: 'vault' | 'mantle' = 'vault';
  /** Obstacle / ledge height above the feet (for events + camera). */
  height = 0;
  readonly start = new Vector3();
  readonly exitVelocity = new Vector3();
  elapsed = 0;
  total = 0;
  private readonly segments: Segment[] = [];
  private segCount = 0;

  reset(kind: 'vault' | 'mantle', start: Vector3): void {
    this.kind = kind;
    this.start.copy(start);
    this.elapsed = 0;
    this.total = 0;
    this.segCount = 0;
    this.height = 0;
    this.exitVelocity.set(0, 0, 0);
  }

  add(toX: number, toY: number, toZ: number, duration: number, xz: Ease, y: Ease, bump = 0): void {
    let seg = this.segments[this.segCount];
    if (!seg) {
      seg = { toX: 0, toY: 0, toZ: 0, duration: 0, xz: 'linear', y: 'linear', bump: 0 };
      this.segments[this.segCount] = seg;
    }
    seg.toX = toX;
    seg.toY = toY;
    seg.toZ = toZ;
    seg.duration = Math.max(1e-3, duration);
    seg.xz = xz;
    seg.y = y;
    seg.bump = bump;
    this.segCount++;
    this.total += seg.duration;
  }

  /** Stretch / squeeze every segment so the whole path lasts `duration` seconds. */
  fitDuration(duration: number): void {
    if (this.total <= 0) return;
    const k = duration / this.total;
    for (let i = 0; i < this.segCount; i++) this.segments[i].duration *= k;
    this.total = duration;
  }

  get progress(): number {
    return this.total > 0 ? clamp01(this.elapsed / this.total) : 1;
  }

  get done(): boolean {
    return this.elapsed >= this.total;
  }

  get endX(): number {
    return this.segCount ? this.segments[this.segCount - 1].toX : this.start.x;
  }
  get endY(): number {
    return this.segCount ? this.segments[this.segCount - 1].toY : this.start.y;
  }
  get endZ(): number {
    return this.segCount ? this.segments[this.segCount - 1].toZ : this.start.z;
  }

  /** Position at the current `elapsed` time. */
  sample(out: Vector3): Vector3 {
    let t = Math.min(this.elapsed, this.total);
    let fx = this.start.x;
    let fy = this.start.y;
    let fz = this.start.z;
    for (let i = 0; i < this.segCount; i++) {
      const s = this.segments[i];
      if (t <= s.duration || i === this.segCount - 1) {
        const u = clamp01(t / s.duration);
        const ux = ease(s.xz, u);
        const uy = ease(s.y, u);
        out.set(lerp(fx, s.toX, ux), lerp(fy, s.toY, uy) + s.bump * Math.sin(Math.PI * u), lerp(fz, s.toZ, ux));
        return out;
      }
      t -= s.duration;
      fx = s.toX;
      fy = s.toY;
      fz = s.toZ;
    }
    return out.copy(this.start);
  }
}

/* -------------------------------------------------------------------------- */
/*  Detection results                                                          */
/* -------------------------------------------------------------------------- */

export interface WallHit {
  /** -1: wall on the player's left, +1: on the right (relative to the direction of travel). */
  side: -1 | 1;
  /** Horizontal unit normal pointing from the wall toward the player. */
  nx: number;
  nz: number;
  /** Horizontal unit tangent along the wall, pointing in the direction of travel. */
  tx: number;
  tz: number;
  /** Gap between the player's side and the wall surface (m). */
  gap: number;
  box: SolidBox | null;
}

export function createWallHit(): WallHit {
  return { side: 1, nx: 0, nz: 0, tx: 0, tz: 0, gap: 0, box: null };
}

const COS_ENTRY = Math.cos((WALL_RUN.MAX_ENTRY_ANGLE_DEG * Math.PI) / 180);
/** Heights above the feet at which mantle probes look for the face of a ledge (high to low). */
const MANTLE_PROBE_HEIGHTS: readonly number[] = [1.7, 1.1, 0.6, 0.25];
const VAULT_POSE_HEIGHT = 1.2;

const isRunnable = (s: SolidBox): boolean => (s.flags & SurfaceFlag.WALL_RUN) !== 0;

/* -------------------------------------------------------------------------- */
/*  ParkourSystem                                                              */
/* -------------------------------------------------------------------------- */

export class ParkourSystem {
  private readonly ray = createRayHit();
  private readonly ray2 = createRayHit();
  private readonly tmp: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

  constructor(
    private readonly world: CollisionWorld,
    private readonly body: PhysicsBody,
  ) {}

  /* ------------------------------ wall running ------------------------------ */

  /**
   * Look for a runnable wall beside a fast airborne player. `velX/velZ` is the horizontal velocity.
   * Fills `out` and returns true when a wall run may start.
   */
  detectWall(velX: number, velZ: number, out: WallHit): boolean {
    const speed = Math.hypot(velX, velZ);
    if (speed < 1e-3) return false;
    const fx = velX / speed;
    const fz = velZ / speed;
    const rx = -fz;
    const rz = fx;
    const { pos, halfW } = this.body;
    const feetY = pos.y;
    let best = Infinity;
    let found = false;
    for (let k = 0; k < 2; k++) {
      const side = k === 0 ? -1 : 1;
      const dx = rx * side;
      const dz = rz * side;
      if (!this.world.raycast(pos.x, feetY + 1.0, pos.z, dx, 0, dz, halfW + WALL_RUN.DETECT_DIST, this.ray, isRunnable)) continue;
      const r = this.ray;
      if (r.ny !== 0 || !r.box) continue;
      // The wall must cover the player's whole body height.
      if (r.box.minY > feetY + 0.2 || r.box.maxY < feetY + PLAYER.STAND_HEIGHT - 0.1) continue;
      let tx = -r.nz;
      let tz = r.nx;
      if (tx * fx + tz * fz < 0) {
        tx = -tx;
        tz = -tz;
      }
      if (tx * fx + tz * fz < COS_ENTRY) continue; // approaching too head-on
      if (velX * r.nx + velZ * r.nz > 3.0) continue; // moving away from the wall
      if (r.distance < best) {
        best = r.distance;
        found = true;
        out.side = side as -1 | 1;
        out.nx = r.nx;
        out.nz = r.nz;
        out.tx = tx;
        out.tz = tz;
        out.gap = Math.max(0, r.distance - halfW);
        out.box = r.box;
      }
    }
    return found;
  }

  /**
   * While wall running: is the wall still there? Refreshes `hit.gap`. Returns false when it ended.
   * Casting along the stored normal (into the wall) keeps tracking exact on axis aligned faces.
   */
  trackWall(hit: WallHit): boolean {
    const { pos, halfW } = this.body;
    const len = halfW + WALL_RUN.DETECT_DIST + 0.2;
    if (!this.world.raycast(pos.x, pos.y + 1.0, pos.z, -hit.nx, 0, -hit.nz, len, this.ray2, isRunnable)) return false;
    const r = this.ray2;
    if (r.ny !== 0 || !r.box) return false;
    if (r.box.minY > pos.y + 0.2 || r.box.maxY < pos.y + PLAYER.STAND_HEIGHT - 0.1) return false;
    hit.gap = Math.max(0, r.distance - halfW);
    hit.box = r.box;
    return true;
  }

  /* --------------------------------- vaulting -------------------------------- */

  /**
   * Plan a vault over a low obstacle in direction (dirX, dirZ) (unit, horizontal). Returns true and fills
   * `path` when there is a valid obstacle (0.5-1.4 m high, at most 1.8 m deep, with headroom over it and
   * floor beyond it).
   */
  planVault(dirX: number, dirZ: number, speedH: number, path: KinematicPath): boolean {
    const { pos, halfW } = this.body;
    const world = this.world;
    const feetY = pos.y;
    const reach = VAULT.REACH + VAULT.REACH_PER_SPEED * speedH;

    if (!world.raycast(pos.x, feetY + 0.35, pos.z, dirX, 0, dirZ, halfW + reach, this.ray)) return false;
    const r = this.ray;
    const box = r.box;
    if (!box || r.ny !== 0 || (box.flags & SurfaceFlag.NO_GRAB)) return false;
    if (-(r.nx * dirX + r.nz * dirZ) < 0.5) return false; // not facing the obstacle

    const topY = box.maxY;
    const h = topY - feetY;
    if (h < VAULT.MIN_HEIGHT || h > VAULT.MAX_HEIGHT) return false;

    // Vault straight through the (axis aligned) face along its normal, keeping the player's lateral position.
    const vx = -r.nx;
    const vz = -r.nz;
    const faceDist = vx !== 0 ? Math.abs(r.x - pos.x) : Math.abs(r.z - pos.z); // centre -> face
    const gapNear = faceDist - halfW;
    // The player must actually overlap the obstacle laterally.
    const lat = vx !== 0 ? pos.z : pos.x;
    const latMin = vx !== 0 ? box.minZ : box.minX;
    const latMax = vx !== 0 ? box.maxZ : box.maxX;
    if (lat < latMin - halfW * 0.5 || lat > latMax + halfW * 0.5) return false;

    // Depth across the top: march until the surface stops being (about) as high as the face.
    let depth = -1;
    for (let d = 0.1; d <= VAULT.MAX_DEPTH + 0.5; d += 0.1) {
      const along = faceDist + d;
      const top = world.topAt(pos.x + vx * along, pos.z + vz * along, topY + 0.4, 2.5);
      if (!top || top.y < topY - 0.08) {
        depth = d - 0.05;
        break;
      }
      if (top.y > topY + 0.08) return false; // something taller behind it: a wall, not a hurdle
    }
    if (depth < 0 || depth > VAULT.MAX_DEPTH) return false;

    // Headroom for the (crouched) body while it travels over the top.
    const t = this.tmp;
    for (const s of [-halfW, depth * 0.5, depth + halfW]) {
      const along = faceDist + s;
      PhysicsBody.boundsAt(t, pos.x + vx * along, topY + 0.02, pos.z + vz * along, halfW, VAULT_POSE_HEIGHT);
      if (!world.isFree(t)) return false;
    }

    // Landing spot beyond the obstacle: standing room and a floor not too far below.
    let exitAlong = faceDist + depth + halfW + 0.2;
    let ex = pos.x + vx * exitAlong;
    let ez = pos.z + vz * exitAlong;
    let ground = world.topAt(ex, ez, topY + 0.3, 3.2);
    let free = false;
    if (ground) {
      PhysicsBody.boundsAt(t, ex, ground.y + SKIN, ez, halfW, PLAYER.STAND_HEIGHT);
      free = world.isFree(t);
    }
    if (!free) {
      exitAlong = faceDist + depth + halfW + 0.04;
      ex = pos.x + vx * exitAlong;
      ez = pos.z + vz * exitAlong;
      ground = world.topAt(ex, ez, topY + 0.3, 3.2);
      if (!ground) return false;
      PhysicsBody.boundsAt(t, ex, ground.y + SKIN, ez, halfW, PLAYER.STAND_HEIGHT);
      if (!world.isFree(t)) return false;
    }
    if (!ground) return false;

    // --- build the path --------------------------------------------------------
    path.reset('vault', pos);
    path.height = h;
    const clearY = topY + VAULT.CLEARANCE;
    const speed = Math.max(speedH, 4.5);
    const near = Math.max(0, gapNear - 0.02);
    const k1x = pos.x + vx * near;
    const k1z = pos.z + vz * near;
    const k2x = pos.x + vx * (faceDist + depth + halfW + 0.03);
    const k2z = pos.z + vz * (faceDist + depth + halfW + 0.03);
    const endY = ground.y + SKIN;

    const rise = Math.max(0.01, clearY - feetY);
    const t1 = Math.max(0.12, near / speed, clamp(Math.sqrt((2 * rise) / 26), 0.12, 0.3));
    const t2 = Math.max(0.08, Math.hypot(k2x - k1x, k2z - k1z) / (speed * 0.9));
    const fall = Math.max(0.01, clearY - endY);
    const t3 = Math.max(0.1, Math.hypot(ex - k2x, ez - k2z) / speed, Math.sqrt((2 * fall) / 34));
    path.add(k1x, clearY, k1z, t1, 'linear', 'out');
    path.add(k2x, clearY, k2z, t2, 'linear', 'linear', 0.05);
    path.add(ex, endY, ez, t3, 'linear', 'in');
    path.fitDuration(clamp(path.total, VAULT.MIN_DURATION, VAULT.MAX_DURATION));

    const exit = Math.max(speedH * VAULT.EXIT_KEEP, Math.min(VAULT.EXIT_MIN, speedH + 1.5));
    path.exitVelocity.set(vx * exit, 0, vz * exit);
    return true;
  }

  /* --------------------------------- mantling -------------------------------- */

  /**
   * Plan a mantle onto a ledge in direction (dirX, dirZ). The ledge top must be 0.65-2.15 m above the feet,
   * with standing room on it, support under it and a free column to climb through.
   */
  planMantle(dirX: number, dirZ: number, speedH: number, path: KinematicPath): boolean {
    const { pos, halfW } = this.body;
    const world = this.world;
    const feetY = pos.y;

    // Probe the face ahead at several heights (ledges lower than hand height must be found too, otherwise
    // the player would hit the face first and only grab once they have sunk far below the edge).
    // The nearest face wins; on a tie the higher probe does.
    const r = this.ray;
    let bestDist = Infinity;
    for (let i = 0; i < MANTLE_PROBE_HEIGHTS.length; i++) {
      if (!world.raycast(pos.x, feetY + MANTLE_PROBE_HEIGHTS[i], pos.z, dirX, 0, dirZ, halfW + MANTLE.REACH, this.ray2)) continue;
      const q = this.ray2;
      if (!q.box || q.ny !== 0 || (q.box.flags & SurfaceFlag.NO_GRAB)) continue;
      if (-(q.nx * dirX + q.nz * dirZ) < 0.5) continue;
      if (q.distance < bestDist - 0.02) {
        bestDist = q.distance;
        r.distance = q.distance;
        r.x = q.x;
        r.y = q.y;
        r.z = q.z;
        r.nx = q.nx;
        r.ny = q.ny;
        r.nz = q.nz;
        r.box = q.box;
      }
    }
    const box = bestDist < Infinity ? r.box : null;
    if (!box) return false;

    const vx = -r.nx;
    const vz = -r.nz;
    const faceDist = vx !== 0 ? Math.abs(r.x - pos.x) : Math.abs(r.z - pos.z);
    const gapNear = Math.max(0, faceDist - halfW);

    // Find the ledge top just beyond the face.
    const probeAlong = faceDist + 0.12;
    const px = pos.x + vx * probeAlong;
    const pz = pos.z + vz * probeAlong;
    const reachY = feetY + MANTLE.MAX_HEIGHT;
    if (world.isPointSolid(px, reachY + 0.36, pz)) return false; // wall continues above the reach: not a ledge
    const top = world.topAt(px, pz, reachY + 0.35, reachY + 0.35 - (feetY + MANTLE.MIN_HEIGHT));
    if (!top) return false;
    const topY = top.y;
    const rel = topY - feetY;
    if (rel < MANTLE.MIN_HEIGHT || rel > MANTLE.MAX_HEIGHT) return false;

    const t = this.tmp;
    // Standing room on top, with support under it.
    let along = faceDist + halfW + 0.12;
    let ex = pos.x + vx * along;
    let ez = pos.z + vz * along;
    PhysicsBody.boundsAt(t, ex, topY + SKIN, ez, halfW, PLAYER.STAND_HEIGHT);
    if (!world.isFree(t)) {
      along = faceDist + halfW * 0.6;
      ex = pos.x + vx * along;
      ez = pos.z + vz * along;
      PhysicsBody.boundsAt(t, ex, topY + SKIN, ez, halfW, PLAYER.STAND_HEIGHT);
      if (!world.isFree(t)) return false;
    }
    PhysicsBody.boundsAt(t, ex, topY + SKIN, ez, halfW, PLAYER.STAND_HEIGHT);
    const support = world.supportBelow(t, 0.08);
    if (!support || Math.abs(support.y - topY) > 0.08) return false;

    // Column to climb through, flush against the face (sampled; catches overhangs).
    const k1x = pos.x + vx * Math.max(0, gapNear - SKIN * 2);
    const k1z = pos.z + vz * Math.max(0, gapNear - SKIN * 2);
    const k1y = topY + 0.02;
    for (let i = 1; i <= 4; i++) {
      PhysicsBody.boundsAt(t, k1x, lerp(feetY, k1y, i / 4), k1z, halfW, PLAYER.STAND_HEIGHT);
      if (!world.isFree(t)) return false;
    }

    // --- build the path --------------------------------------------------------
    path.reset('mantle', pos);
    path.height = rel;
    const k = clamp01((rel - MANTLE.MIN_HEIGHT) / (MANTLE.MAX_HEIGHT - MANTLE.MIN_HEIGHT));
    path.add(k1x, k1y, k1z, lerp(0.24, 0.4, k), 'smooth', 'smooth');
    path.add(ex, topY + SKIN, ez, 0.2, 'out', 'smooth');
    path.fitDuration(clamp(path.total, MANTLE.MIN_DURATION, MANTLE.MAX_DURATION));

    const exit = Math.max(speedH * MANTLE.EXIT_KEEP, MANTLE.EXIT_MIN);
    path.exitVelocity.set(vx * exit, 0, vz * exit);
    return true;
  }
}
