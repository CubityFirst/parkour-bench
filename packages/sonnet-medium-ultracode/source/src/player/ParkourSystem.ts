import { Box, CollisionWorld } from '../world/CollisionWorld';
import { MANTLE, PLAYER, VAULT, WALL } from './Config';
import { PlayerPhysics } from './PlayerPhysics';

/**
 * ParkourSystem - the *detection and planning* half of the parkour moves.
 *
 * It answers questions such as "is there a runnable wall next to me?",
 * "can I vault what is in front of me, and where would I land?" and "is there
 * a ledge I can mantle?". The PlayerController owns the state machine and
 * performs the moves based on the plans returned here.
 */

export interface WallInfo {
  box: Box;
  /** unit normal pointing from the wall towards the player (XZ) */
  nx: number;
  nz: number;
  dist: number;
}

export type ScriptedKind = 'vault' | 'mantle';

/** A pre-validated, scripted movement (start -> end) that ignores collisions while playing. */
export interface ScriptedMove {
  kind: ScriptedKind;
  sx: number; sy: number; sz: number;
  ex: number; ey: number; ez: number;
  /** height of the obstacle top (feet height while on top of it) */
  top: number;
  dirX: number; dirZ: number;
  duration: number;
}

export class ParkourSystem {
  constructor(private readonly world: CollisionWorld) {}

  /** Nearest runnable wall face within reach of the player's sides, or null. */
  findWall(p: PlayerPhysics): WallInfo | null {
    const hw = PLAYER.halfWidth;
    const reach = WALL.reach;
    const cands = this.world.query(p.x - hw - reach - 0.1, p.z - hw - reach - 0.1, p.x + hw + reach + 0.1, p.z + hw + reach + 0.1);
    let best: WallInfo | null = null;
    for (let i = 0; i < cands.length; i++) {
      const b = cands[i];
      if (!b.runnable) continue;
      // the wall must cover the body from about the waist to above the head
      if (b.lo[1] > p.y + 0.5 || b.hi[1] < p.y + 1.4) continue;
      const zOverlap = p.z + hw > b.lo[2] + 0.1 && p.z - hw < b.hi[2] - 0.1;
      const xOverlap = p.x + hw > b.lo[0] + 0.1 && p.x - hw < b.hi[0] - 0.1;
      if (zOverlap) {
        const dPos = b.lo[0] - (p.x + hw); // wall on +x side
        if (dPos >= -0.05 && dPos <= reach && (!best || dPos < best.dist)) best = { box: b, nx: -1, nz: 0, dist: dPos };
        const dNeg = (p.x - hw) - b.hi[0]; // wall on -x side
        if (dNeg >= -0.05 && dNeg <= reach && (!best || dNeg < best.dist)) best = { box: b, nx: 1, nz: 0, dist: dNeg };
      }
      if (xOverlap) {
        const dPos = b.lo[2] - (p.z + hw);
        if (dPos >= -0.05 && dPos <= reach && (!best || dPos < best.dist)) best = { box: b, nx: 0, nz: -1, dist: dPos };
        const dNeg = (p.z - hw) - b.hi[2];
        if (dNeg >= -0.05 && dNeg <= reach && (!best || dNeg < best.dist)) best = { box: b, nx: 0, nz: 1, dist: dNeg };
      }
    }
    return best;
  }

  /**
   * Plan a vault over a small obstacle directly ahead. Only low (<= 1.45 m) and
   * shallow (<= 2.6 m) obstacles that rest on the player's level qualify, so big
   * walls and whole buildings are never "vaulted through".
   */
  planVault(p: PlayerPhysics, dirX: number, dirZ: number, speed: number): ScriptedMove | null {
    const hw = PLAYER.halfWidth;
    const hits = this.world.rayXZ(p.x, p.z, dirX, dirZ, VAULT.reach, hw, p.y + 0.05, p.y + 1.6);
    for (const h of hits) {
      const b = h.box;
      const top = b.hi[1];
      const height = top - p.y;
      if (height < VAULT.minHeight || height > VAULT.maxHeight) continue;
      if (b.lo[1] > p.y + 0.4) continue; // floating overhead things are not vaultable
      const faceDist = h.tEnter + hw;
      const depth = h.tExit - faceDist;
      if (depth > VAULT.maxDepth || depth <= 0) continue;
      const exitDist = h.tExit + hw + 0.12;
      const ex = p.x + dirX * exitDist, ez = p.z + dirZ * exitDist;
      const topY = top + 0.01;
      // clear to travel over the obstacle and to stand beyond it
      const midDist = (faceDist + h.tExit) / 2;
      if (p.overlapsAt(p.x + dirX * midDist, topY, p.z + dirZ * midDist, PLAYER.standHeight)) continue;
      if (p.overlapsAt(ex, topY, ez, PLAYER.standHeight)) continue;
      const total = exitDist;
      const duration = Math.min(VAULT.maxDuration, Math.max(VAULT.minDuration, total / Math.max(speed, 6.5)));
      return { kind: 'vault', sx: p.x, sy: p.y, sz: p.z, ex, ey: topY, ez, top: topY, dirX, dirZ, duration };
    }
    return null;
  }

  /**
   * Plan a ledge mantle: the ledge top must be 0.55 - 1.95 m above the feet, the
   * face must be basically touching, and there must be a supported, clear spot to
   * stand on top and a clear vertical path up the face.
   */
  planMantle(p: PlayerPhysics, dirX: number, dirZ: number, reach: number = MANTLE.reach): ScriptedMove | null {
    const hw = PLAYER.halfWidth;
    const hits = this.world.rayXZ(p.x, p.z, dirX, dirZ, reach + 0.05, hw, p.y + 0.05, p.y + MANTLE.maxHeight + 1.0);
    for (const h of hits) {
      const b = h.box;
      const top = b.hi[1];
      const height = top - p.y;
      if (height < MANTLE.minHeight || height > MANTLE.maxHeight) continue;
      if (b.lo[1] > p.y + 0.5) continue; // it must reach down to our level (a real face to climb)
      if (h.tEnter > reach) continue;
      const faceDist = h.tEnter + hw;
      const standDist = faceDist + hw + 0.25;
      const ex = p.x + dirX * standDist, ez = p.z + dirZ * standDist;
      const topY = top + 0.01;
      if (p.overlapsAt(p.x, topY, p.z, PLAYER.standHeight)) continue; // overhang above the climb path
      if (p.overlapsAt(ex, topY, ez, PLAYER.standHeight)) continue; // blocked on top
      // something solid must be under the destination
      if (!this.world.overlaps([ex - 0.12, top - 0.06, ez - 0.12], [ex + 0.12, top - 0.001, ez + 0.12])) continue;
      return {
        kind: 'mantle', sx: p.x, sy: p.y, sz: p.z, ex, ey: topY, ez, top: topY,
        dirX, dirZ, duration: MANTLE.duration + Math.max(0, height - 1) * 0.12,
      };
    }
    return null;
  }
}
