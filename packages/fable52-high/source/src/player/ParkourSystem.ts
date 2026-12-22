import { CollisionWorld, COLLISION_EPS, type Collider } from '../world/CollisionWorld';
import { MOVE } from './MovementConfig';
import type { Body, PlayerPhysics } from './PlayerPhysics';

/** A wall face the player can run along. The normal points from the wall toward the player. */
export interface WallContact {
  collider: Collider;
  nx: number;
  nz: number;
  /** Gap between the player's box and the wall face. */
  gap: number;
}

/** An obstacle top the player can get onto or over. */
export interface Ledge {
  /** Distance travelled along the probe direction before the body would be blocked. */
  dist: number;
  top: number;
}

/** A pre-validated scripted move (vault over / climb onto). Collision is ignored while it plays. */
export interface ScriptedMove {
  kind: 'vault' | 'climb';
  t: number;
  duration: number;
  sx: number;
  sy: number;
  sz: number;
  ex: number;
  ey: number;
  ez: number;
  peakY: number;
  dirX: number;
  dirZ: number;
  exitSpeed: number;
  exitDucked: boolean;
}

const EPS = COLLISION_EPS;
const PROBE_STEP = 0.08;

/** Geometry queries for the parkour moves: wall detection, ledge detection and move planning. */
export class ParkourSystem {
  private readonly list: Collider[] = [];

  constructor(
    private readonly world: CollisionWorld,
    private readonly physics: PlayerPhysics,
  ) {}

  /**
   * Finds the closest runnable wall face beside the body.
   * When `onlyNx/onlyNz` are given, only faces with that normal are considered
   * (used to keep following the wall we are already running on).
   */
  findWall(body: Body, reach: number, onlyNx = 0, onlyNz = 0): WallContact | null {
    const r = MOVE.radius;
    const pad = r + reach + 0.05;
    const list = this.world.queryXZ(body.x - pad, body.z - pad, body.x + pad, body.z + pad, this.list);
    let best: WallContact | null = null;
    const restrict = onlyNx !== 0 || onlyNz !== 0;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!c.wallRun) continue;
      // The wall must cover the runner's body, not just the ankles.
      if (c.minY > body.y + 0.45 || c.maxY < body.y + 1.25) continue;
      const insideZ = body.z > c.minZ + 0.05 && body.z < c.maxZ - 0.05;
      const insideX = body.x > c.minX + 0.05 && body.x < c.maxX - 0.05;
      if (insideZ) {
        // Face at maxX (normal +x) and face at minX (normal -x).
        const gapPos = body.x - r - c.maxX;
        if (gapPos >= -0.03 && gapPos <= reach && (!restrict || onlyNx === 1)) {
          if (best === null || gapPos < best.gap) best = { collider: c, nx: 1, nz: 0, gap: gapPos };
        }
        const gapNeg = c.minX - (body.x + r);
        if (gapNeg >= -0.03 && gapNeg <= reach && (!restrict || onlyNx === -1)) {
          if (best === null || gapNeg < best.gap) best = { collider: c, nx: -1, nz: 0, gap: gapNeg };
        }
      }
      if (insideX) {
        const gapPos = body.z - r - c.maxZ;
        if (gapPos >= -0.03 && gapPos <= reach && (!restrict || onlyNz === 1)) {
          if (best === null || gapPos < best.gap) best = { collider: c, nx: 0, nz: 1, gap: gapPos };
        }
        const gapNeg = c.minZ - (body.z + r);
        if (gapNeg >= -0.03 && gapNeg <= reach && (!restrict || onlyNz === -1)) {
          if (best === null || gapNeg < best.gap) best = { collider: c, nx: 0, nz: -1, gap: gapNeg };
        }
      }
    }
    return best;
  }

  /**
   * Probes forward along (dx, dz) for the first thing that would block the body and
   * reports the height of the surface on top of it. Returns null when the path is
   * clear, the obstacle is not climbable, or its top is outside [minH, maxH].
   */
  findLedge(body: Body, dx: number, dz: number, reach: number, minH: number, maxH: number): Ledge | null {
    const r = MOVE.radius;
    for (let d = PROBE_STEP; d <= reach + 1e-6; d += PROBE_STEP) {
      const px = body.x + dx * d;
      const pz = body.z + dz * d;
      const list = this.world.queryXZ(px - r, pz - r, px + r, pz + r, this.list);
      let top = -Infinity;
      let climbable = true;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (px + r <= c.minX + EPS || px - r >= c.maxX - EPS) continue;
        if (pz + r <= c.minZ + EPS || pz - r >= c.maxZ - EPS) continue;
        if (c.maxY <= body.y + minH || c.minY >= body.y + body.height - EPS) continue;
        if (!c.climb) climbable = false;
        if (c.maxY > top) top = c.maxY;
      }
      if (top === -Infinity) continue;
      if (!climbable) return null;
      // Anything stacked on top of the obstacle raises the surface we would stand on.
      for (let iter = 0; iter < 4; iter++) {
        let raised = false;
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (px + r <= c.minX + EPS || px - r >= c.maxX - EPS) continue;
          if (pz + r <= c.minZ + EPS || pz - r >= c.maxZ - EPS) continue;
          if (c.minY < top + MOVE.slideHeight - EPS && c.maxY > top + EPS) {
            if (!c.climb) return null;
            top = c.maxY;
            raised = true;
          }
        }
        if (!raised) break;
      }
      const h = top - body.y;
      if (h < minH || h > maxH) return null;
      return { dist: d, top };
    }
    return null;
  }

  /** Plans a climb onto the ledge: rise in place, then step forward onto the surface. */
  planClimb(body: Body, dx: number, dz: number, ledge: Ledge, speed: number): ScriptedMove | null {
    const r = MOVE.radius;
    const h = ledge.top - body.y;
    // The hands need clear air above the head to pull the body up.
    const riseTop = ledge.top + MOVE.slideHeight;
    if (
      riseTop > body.y + body.height &&
      this.world.overlapsAny(body.x - r, body.y + body.height, body.z - r, body.x + r, riseTop, body.z + r)
    ) {
      return null;
    }
    for (const extra of [0.4, 0.62]) {
      const ex = body.x + dx * (ledge.dist + extra);
      const ez = body.z + dz * (ledge.dist + extra);
      const supported = this.world.groundBelow(ex, ledge.top + 0.02, ez, r, 0.08) !== null;
      if (!supported) continue;
      let exitDucked = false;
      if (!this.physics.canOccupy(ex, ledge.top, ez, MOVE.standHeight)) {
        if (!this.physics.canOccupy(ex, ledge.top, ez, MOVE.slideHeight)) continue;
        exitDucked = true;
      }
      const small = h < 0.5;
      return {
        kind: 'climb',
        t: 0,
        duration: small ? 0.14 + h * 0.2 : 0.26 + h * 0.2,
        sx: body.x,
        sy: body.y,
        sz: body.z,
        ex,
        ey: ledge.top,
        ez,
        peakY: ledge.top,
        dirX: dx,
        dirZ: dz,
        exitSpeed: small ? Math.max(speed, 3.2) : Math.min(Math.max(speed * 0.72, 3.4), 7.4),
        exitDucked,
      };
    }
    return null;
  }

  /** Plans a vault over a low, shallow obstacle. Returns null if it is too tall or too deep. */
  planVault(body: Body, dx: number, dz: number, ledge: Ledge, speed: number): ScriptedMove | null {
    const h = ledge.top - body.y;
    if (h > MOVE.vaultMaxHeight) return null;
    const maxScan = ledge.dist + MOVE.vaultMaxDepth + MOVE.radius * 2 + 0.1;
    let landing = -1;
    for (let d = ledge.dist + 0.1; d <= maxScan; d += 0.1) {
      if (this.physics.canOccupy(body.x + dx * d, body.y, body.z + dz * d, MOVE.standHeight)) {
        landing = d + 0.08;
        break;
      }
    }
    if (landing < 0) return null;
    // The body tucks while passing over the top; make sure nothing hangs in the way.
    const clearY = ledge.top + 0.03;
    for (let d = ledge.dist; d < landing; d += 0.2) {
      if (!this.physics.canOccupy(body.x + dx * d, clearY, body.z + dz * d, MOVE.slideHeight)) return null;
    }
    const exitSpeed = Math.max(speed, 6.6);
    return {
      kind: 'vault',
      t: 0,
      duration: Math.min(0.58, Math.max(0.24, landing / exitSpeed)),
      sx: body.x,
      sy: body.y,
      sz: body.z,
      ex: body.x + dx * landing,
      ey: body.y,
      ez: body.z + dz * landing,
      peakY: ledge.top + 0.12,
      dirX: dx,
      dirZ: dz,
      exitSpeed,
      exitDucked: false,
    };
  }
}
