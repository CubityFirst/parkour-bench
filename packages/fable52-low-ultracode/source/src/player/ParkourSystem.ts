import type * as THREE from 'three';
import { TUNING } from '../config';
import type { Collider, ICollisionWorld } from '../types';
import { EPS, PlayerPhysics } from './PlayerPhysics';

/** Collider height used while the body is tucked over a vault obstacle. */
export const VAULT_BODY_HEIGHT = 1.3;
/** How far the feet clear the top of a vaulted obstacle. */
const VAULT_CLEARANCE = 0.12;
/** Horizontal speed the player leaves a mantle with. */
const MANTLE_EXIT_SPEED = 3.5;

const MAX_FACES = 16;
const MAX_LEDGES = 12;
const MAX_LOCKS = 8;

/** A wall face the player can run along. The normal points from the wall to the player. */
export interface WallInfo {
  collider: Collider | null;
  nx: number;
  nz: number;
  /** World coordinate of the face along its normal axis. */
  plane: number;
  /** Unit direction of travel along the wall. */
  tx: number;
  tz: number;
  side: -1 | 1;
  /** Speed along the wall on entry. */
  speed: number;
}

export function createWallInfo(): WallInfo {
  return { collider: null, nx: 0, nz: 0, plane: 0, tx: 0, tz: 0, side: 1, speed: 0 };
}

/** A kinematic move (vault over, or mantle onto, an obstacle). */
export interface MovePlan {
  kind: 'vault' | 'mantle';
  sx: number; sy: number; sz: number;
  ex: number; ey: number; ez: number;
  /** Vault: feet height while crossing the obstacle. */
  apexY: number;
  /** Vault: curve fractions where the climb ends / the descent starts. */
  sA: number;
  sB: number;
  /** Exit direction (unit, horizontal). */
  dirX: number;
  dirZ: number;
  /** Horizontal length of the move. */
  dist: number;
  duration: number;
  exitSpeed: number;
}

export function createMovePlan(): MovePlan {
  return {
    kind: 'vault',
    sx: 0, sy: 0, sz: 0, ex: 0, ey: 0, ez: 0,
    apexY: 0, sA: 0.3, sB: 0.7, dirX: 0, dirZ: -1,
    dist: 0, duration: TUNING.vaultTime, exitSpeed: 0,
  };
}

function smooth(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

/**
 * Detection and planning for wall runs, vaults and mantles. Holds no player
 * state except the list of walls that are locked until the next touchdown.
 */
export class ParkourSystem {
  // Wall faces near the player (scratch, refilled by scanFaces).
  private faceCount = 0;
  private readonly faceCollider: (Collider | null)[] = new Array<Collider | null>(MAX_FACES).fill(null);
  private readonly faceNx = new Float64Array(MAX_FACES);
  private readonly faceNz = new Float64Array(MAX_FACES);
  private readonly facePlane = new Float64Array(MAX_FACES);
  private readonly faceGap = new Float64Array(MAX_FACES);

  // Obstacle faces in front of the player (scratch, refilled by collectLedges).
  private readonly ledgeCollider: (Collider | null)[] = new Array<Collider | null>(MAX_LEDGES).fill(null);
  private readonly ledgeNx = new Float64Array(MAX_LEDGES);
  private readonly ledgeNz = new Float64Array(MAX_LEDGES);
  private readonly ledgeGap = new Float64Array(MAX_LEDGES);

  // Walls used since the last touchdown.
  private lockCount = 0;
  private readonly lockCollider: (Collider | null)[] = new Array<Collider | null>(MAX_LOCKS).fill(null);
  private readonly lockNx = new Float64Array(MAX_LOCKS);
  private readonly lockNz = new Float64Array(MAX_LOCKS);
  private readonly lockPlane = new Float64Array(MAX_LOCKS);

  private readonly scratch: Collider[] = [];
  private readonly candidate: MovePlan = createMovePlan();

  constructor(
    private readonly world: ICollisionWorld,
    private readonly physics: PlayerPhysics,
  ) {}

  // ------------------------------------------------------------ wall running

  /** Forbid re-grabbing this wall (and any coplanar segment of it) until clearWallLocks(). */
  lockWall(wall: WallInfo): void {
    const i = this.lockCount < MAX_LOCKS ? this.lockCount++ : MAX_LOCKS - 1;
    this.lockCollider[i] = wall.collider;
    this.lockNx[i] = wall.nx;
    this.lockNz[i] = wall.nz;
    this.lockPlane[i] = wall.plane;
  }

  clearWallLocks(): void {
    for (let i = 0; i < this.lockCount; i++) this.lockCollider[i] = null;
    this.lockCount = 0;
  }

  private isLocked(c: Collider | null, nx: number, nz: number, plane: number): boolean {
    for (let i = 0; i < this.lockCount; i++) {
      if (this.lockCollider[i] === c) return true;
      if (this.lockNx[i] === nx && this.lockNz[i] === nz && Math.abs(this.lockPlane[i] - plane) < 0.05) return true;
    }
    return false;
  }

  /**
   * Collect the vertical faces of wall-run colliders beside the player: the
   * face must be within radius + wallRunDetect, span the player's centre
   * sideways and cover the upper body vertically.
   */
  private scanFaces(pos: THREE.Vector3): void {
    const r = TUNING.radius;
    const reach = TUNING.wallRunDetect;
    const lo = pos.y + 0.9;
    const hi = pos.y + 1.1;
    const list = this.world.query(
      pos.x - r - reach, lo, pos.z - r - reach,
      pos.x + r + reach, hi, pos.z + r + reach,
      this.scratch,
    );
    let n = 0;
    for (let i = 0; i < list.length && n < MAX_FACES - 1; i++) {
      const c = list[i];
      if (!c.wallRun || c.minY > lo || c.maxY < hi) continue;
      if (pos.z >= c.minZ && pos.z <= c.maxZ) {
        let gap = c.minX - (pos.x + r); // wall on the +X side
        if (gap >= -0.05 && gap <= reach) {
          this.faceCollider[n] = c; this.faceNx[n] = -1; this.faceNz[n] = 0;
          this.facePlane[n] = c.minX; this.faceGap[n] = gap; n++;
        }
        gap = pos.x - r - c.maxX; // wall on the -X side
        if (gap >= -0.05 && gap <= reach && n < MAX_FACES) {
          this.faceCollider[n] = c; this.faceNx[n] = 1; this.faceNz[n] = 0;
          this.facePlane[n] = c.maxX; this.faceGap[n] = gap; n++;
        }
      }
      if (n >= MAX_FACES - 1) break;
      if (pos.x >= c.minX && pos.x <= c.maxX) {
        let gap = c.minZ - (pos.z + r);
        if (gap >= -0.05 && gap <= reach) {
          this.faceCollider[n] = c; this.faceNx[n] = 0; this.faceNz[n] = -1;
          this.facePlane[n] = c.minZ; this.faceGap[n] = gap; n++;
        }
        gap = pos.z - r - c.maxZ;
        if (gap >= -0.05 && gap <= reach && n < MAX_FACES) {
          this.faceCollider[n] = c; this.faceNx[n] = 0; this.faceNz[n] = 1;
          this.facePlane[n] = c.maxZ; this.faceGap[n] = gap; n++;
        }
      }
    }
    this.faceCount = n;
  }

  /**
   * Find a wall to start running on. The player must be travelling roughly
   * along the wall (not head-on, not leaving it). Fills `out` for the nearest
   * usable face.
   */
  findWall(pos: THREE.Vector3, vx: number, vz: number, out: WallInfo): boolean {
    const speed = Math.sqrt(vx * vx + vz * vz);
    if (speed < TUNING.wallRunMinSpeed) return false;
    this.scanFaces(pos);

    let bestGap = Infinity;
    let found = false;
    for (let i = 0; i < this.faceCount; i++) {
      const nx = this.faceNx[i];
      const nz = this.faceNz[i];
      const c = this.faceCollider[i];
      if (this.faceGap[i] >= bestGap) continue;
      if (this.isLocked(c, nx, nz, this.facePlane[i])) continue;

      const vn = vx * nx + vz * nz; // > 0 = moving away from the wall
      const tvx = vx - vn * nx;
      const tvz = vz - vn * nz;
      const vt = Math.sqrt(tvx * tvx + tvz * tvz);
      if (vn > 1.0) continue; // leaving the wall
      if (vt < speed * 0.5 || vt < 1e-3) continue; // too head-on

      bestGap = this.faceGap[i];
      found = true;
      out.collider = c;
      out.nx = nx;
      out.nz = nz;
      out.plane = this.facePlane[i];
      out.tx = tvx / vt;
      out.tz = tvz / vt;
      // Right-hand vector of the travel direction is (-tz, tx); the wall lies along -n.
      out.side = (-nx) * (-out.tz) + (-nz) * out.tx > 0 ? 1 : -1;
      // Glancing entries keep nearly all of their speed.
      out.speed = Math.max(vt, speed * 0.9);
    }
    return found;
  }

  /**
   * True while the wall being run on is still beside the player. Walls built
   * from several coplanar boxes are followed seamlessly.
   */
  continueWall(pos: THREE.Vector3, wall: WallInfo): boolean {
    this.scanFaces(pos);
    let ok = false;
    for (let i = 0; i < this.faceCount; i++) {
      if (this.faceNx[i] !== wall.nx || this.faceNz[i] !== wall.nz) continue;
      if (Math.abs(this.facePlane[i] - wall.plane) > 0.05) continue;
      if (this.faceCollider[i] === wall.collider) return true;
      if (!ok) {
        ok = true;
        wall.collider = this.faceCollider[i];
      }
    }
    return ok;
  }

  // ------------------------------------------------------- vault and mantle

  /**
   * Collect obstacle faces in front of the player (direction dx, dz) whose top
   * edge is minH..maxH above the feet and within `reach` of the body.
   * minFacing = cosine of the largest allowed angle between the direction and
   * the face (1 = exactly head-on).
   */
  private collectLedges(
    pos: THREE.Vector3, height: number, dx: number, dz: number,
    reach: number, minH: number, maxH: number, minFacing: number,
  ): number {
    const r = TUNING.radius;
    const lat = r * 0.6;
    const list = this.world.query(
      pos.x - r - reach, pos.y + EPS, pos.z - r - reach,
      pos.x + r + reach, pos.y + maxH + EPS, pos.z + r + reach,
      this.scratch,
    );
    let n = 0;
    for (let i = 0; i < list.length && n < MAX_LEDGES; i++) {
      const c = list[i];
      const h = c.maxY - pos.y;
      if (h < minH - 1e-3 || h > maxH + 1e-3) continue;
      if (c.minY >= pos.y + height) continue;

      let nx = 0;
      let nz = 0;
      let gap = Infinity;
      if (pos.z > c.minZ - lat && pos.z < c.maxZ + lat) {
        if (dx >= minFacing) {
          const g = c.minX - (pos.x + r);
          if (g >= -0.06 && g <= reach) { gap = g; nx = -1; nz = 0; }
        } else if (-dx >= minFacing) {
          const g = pos.x - r - c.maxX;
          if (g >= -0.06 && g <= reach) { gap = g; nx = 1; nz = 0; }
        }
      }
      if (pos.x > c.minX - lat && pos.x < c.maxX + lat) {
        if (dz >= minFacing) {
          const g = c.minZ - (pos.z + r);
          if (g >= -0.06 && g <= reach && g < gap) { gap = g; nx = 0; nz = -1; }
        } else if (-dz >= minFacing) {
          const g = pos.z - r - c.maxZ;
          if (g >= -0.06 && g <= reach && g < gap) { gap = g; nx = 0; nz = 1; }
        }
      }
      if (gap === Infinity) continue;
      this.ledgeCollider[n] = c;
      this.ledgeNx[n] = nx;
      this.ledgeNz[n] = nz;
      this.ledgeGap[n] = gap;
      n++;
    }
    return n;
  }

  /**
   * Plan a vault or mantle for the obstacle in front of the player.
   *  - Vault (cross over): top <= vaultMaxHeight above the feet, face within
   *    vaultGapMax, obstacle no deeper than vaultMaxDepth and a free landing.
   *  - Mantle (climb on top): when allowed and there is standing room on top.
   * Every end position is validated with the collision world before it is
   * returned, so the kinematic move can never finish inside geometry.
   */
  plan(
    pos: THREE.Vector3, height: number, dx: number, dz: number,
    reach: number, maxH: number, minFacing: number,
    vaultGapMax: number, allowMantle: boolean, out: MovePlan,
  ): boolean {
    const minH = Math.min(TUNING.vaultMinHeight, TUNING.mantleMinHeight);
    const count = this.collectLedges(pos, height, dx, dz, reach, minH, maxH, minFacing);
    if (count === 0) return false;

    const cand = this.candidate;
    let bestGap = Infinity;
    let found = false;
    for (let i = 0; i < count; i++) {
      const gap = this.ledgeGap[i];
      if (gap >= bestGap) continue;
      const c = this.ledgeCollider[i] as Collider;
      const h = c.maxY - pos.y;
      let ok = false;
      if (h <= TUNING.vaultMaxHeight + 1e-3 && gap <= vaultGapMax) {
        ok = this.planVault(pos, dx, dz, c, cand);
      }
      if (!ok && allowMantle) {
        ok = this.planMantle(pos, c, this.ledgeNx[i], this.ledgeNz[i], cand);
      }
      if (!ok) continue;
      bestGap = gap;
      found = true;
      out.kind = cand.kind;
      out.sx = cand.sx; out.sy = cand.sy; out.sz = cand.sz;
      out.ex = cand.ex; out.ey = cand.ey; out.ez = cand.ez;
      out.apexY = cand.apexY; out.sA = cand.sA; out.sB = cand.sB;
      out.dirX = cand.dirX; out.dirZ = cand.dirZ;
      out.dist = cand.dist; out.duration = cand.duration; out.exitSpeed = cand.exitSpeed;
    }
    return found;
  }

  private planVault(pos: THREE.Vector3, dx: number, dz: number, c: Collider, out: MovePlan): boolean {
    const r = TUNING.radius;
    // Ray (the path of the body centre) against the obstacle's footprint grown
    // by the body radius: inside [tEnter, tExit] the body overlaps the obstacle.
    let tEnter = -Infinity;
    let tExit = Infinity;
    const minX = c.minX - r, maxX = c.maxX + r;
    const minZ = c.minZ - r, maxZ = c.maxZ + r;
    if (Math.abs(dx) < 1e-6) {
      if (pos.x <= minX || pos.x >= maxX) return false;
    } else {
      let t1 = (minX - pos.x) / dx;
      let t2 = (maxX - pos.x) / dx;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      if (t1 > tEnter) tEnter = t1;
      if (t2 < tExit) tExit = t2;
    }
    if (Math.abs(dz) < 1e-6) {
      if (pos.z <= minZ || pos.z >= maxZ) return false;
    } else {
      let t1 = (minZ - pos.z) / dz;
      let t2 = (maxZ - pos.z) / dz;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      if (t1 > tEnter) tEnter = t1;
      if (t2 < tExit) tExit = t2;
    }
    if (tExit < tEnter || tExit <= 0) return false;
    if (tEnter < 0) tEnter = 0;
    // Too deep to cross in one move: this is a platform, not a vault obstacle.
    if (tExit - tEnter > TUNING.vaultMaxDepth + 2 * r + 0.1) return false;

    const dist = tExit + 0.06;
    const ex = pos.x + dx * dist;
    const ez = pos.z + dz * dist;
    const top = c.maxY;

    // Far side must have standing room, at the starting level or level with the top.
    let ey = pos.y;
    if (!this.physics.boxFree(ex, ey, ez, TUNING.standHeight)) {
      ey = top + 0.01;
      if (!this.physics.boxFree(ex, ey, ez, TUNING.standHeight)) return false;
    }

    // The tucked body must fit over the whole obstacle (rejects tall walls,
    // stacked boxes and low ceilings).
    const apexY = top + VAULT_CLEARANCE;
    for (let k = 1; k <= 8; k++) {
      const f = k / 9;
      if (!this.physics.boxFree(pos.x + dx * dist * f, top + 0.03, pos.z + dz * dist * f, VAULT_BODY_HEIGHT)) return false;
    }
    // Room to rise where the player stands now.
    if (!this.physics.boxFree(pos.x, pos.y + 0.02, pos.z, apexY - pos.y + VAULT_BODY_HEIGHT)) return false;

    let sA = tEnter / dist;
    if (sA < 0.25) sA = 0.25; else if (sA > 0.45) sA = 0.45;
    let sB = (tExit - r) / dist;
    if (sB < sA + 0.1) sB = sA + 0.1; else if (sB > 0.8) sB = 0.8;

    out.kind = 'vault';
    out.sx = pos.x; out.sy = pos.y; out.sz = pos.z;
    out.ex = ex; out.ey = ey; out.ez = ez;
    out.apexY = Math.max(apexY, ey);
    out.sA = sA; out.sB = sB;
    out.dirX = dx; out.dirZ = dz;
    out.dist = dist;
    out.duration = TUNING.vaultTime;
    out.exitSpeed = 0;
    return true;
  }

  private planMantle(pos: THREE.Vector3, c: Collider, nx: number, nz: number, out: MovePlan): boolean {
    const r = TUNING.radius;
    const top = c.maxY;
    const inset = r + 0.05;
    let ex = pos.x;
    let ez = pos.z;
    if (nx !== 0) {
      ex = nx < 0 ? c.minX + inset : c.maxX - inset;
      ez = Math.min(Math.max(pos.z, c.minZ), c.maxZ);
    } else {
      ez = nz < 0 ? c.minZ + inset : c.maxZ - inset;
      ex = Math.min(Math.max(pos.x, c.minX), c.maxX);
    }
    const ey = top;
    // Standing room on top of the ledge.
    if (!this.physics.boxFree(ex, ey, ez, TUNING.standHeight)) return false;
    // Free column to rise through at the current position.
    if (!this.physics.boxFree(pos.x, pos.y + 0.02, pos.z, top - pos.y + TUNING.standHeight)) return false;

    const h = top - pos.y;
    let k = h / TUNING.mantleMaxHeight;
    if (k < 0) k = 0; else if (k > 1) k = 1;

    out.kind = 'mantle';
    out.sx = pos.x; out.sy = pos.y; out.sz = pos.z;
    out.ex = ex; out.ey = ey; out.ez = ez;
    out.apexY = ey;
    out.sA = 0.7; out.sB = 0.6;
    out.dirX = -nx; out.dirZ = -nz;
    out.dist = Math.sqrt((ex - pos.x) * (ex - pos.x) + (ez - pos.z) * (ez - pos.z));
    out.duration = TUNING.mantleTime * (0.55 + 0.45 * k); // short ledges are quicker
    out.exitSpeed = MANTLE_EXIT_SPEED;
    return true;
  }

  /** Position along a planned move at progress s (0..1). */
  sample(plan: MovePlan, s: number, out: THREE.Vector3): void {
    if (s <= 0) { out.set(plan.sx, plan.sy, plan.sz); return; }
    if (s >= 1) { out.set(plan.ex, plan.ey, plan.ez); return; }

    if (plan.kind === 'vault') {
      // Constant horizontal speed (momentum is felt as uninterrupted), with the
      // feet rising to clear the top, holding, then dropping to the far side.
      out.x = plan.sx + (plan.ex - plan.sx) * s;
      out.z = plan.sz + (plan.ez - plan.sz) * s;
      if (s < plan.sA) {
        out.y = plan.sy + (plan.apexY - plan.sy) * smooth(s / plan.sA);
      } else if (s <= plan.sB) {
        out.y = plan.apexY;
      } else {
        out.y = plan.apexY + (plan.ey - plan.apexY) * smooth((s - plan.sB) / (1 - plan.sB));
      }
      return;
    }

    // Mantle: pull up along the wall first, then swing forward onto the top.
    let u = s / plan.sA;
    if (u > 1) u = 1;
    const rise = 1 - (1 - u) * (1 - u);
    const fwd = smooth((s - plan.sB) / (1 - plan.sB));
    out.x = plan.sx + (plan.ex - plan.sx) * fwd;
    out.z = plan.sz + (plan.ez - plan.sz) * fwd;
    out.y = plan.sy + (plan.ey - plan.sy) * rise;
  }
}
