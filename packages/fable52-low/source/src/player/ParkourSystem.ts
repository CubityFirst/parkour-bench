/**
 * Parkour move detection: wall-run surfaces, vaults and ledge mantles.
 * Everything here is a query against the collision world; the moves themselves
 * are executed by PlayerPhysics.
 */
import type { CollisionWorld } from '../world/CollisionWorld.ts';
import type { Maneuver, PlayerPhysics } from './PlayerPhysics.ts';
import { TUNING as T } from './Tuning.ts';

export interface WallHit {
  /** Wall normal (points from the wall toward the player). */
  nx: number;
  nz: number;
  id: number;
}

const SIDE_NORMALS: ReadonlyArray<readonly [number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Looks for a tall vertical surface right next to the player.
 * (dirX, dirZ) is the travel direction; walls the player is heading straight into are ignored.
 * If onlyId >= 0 only that box counts (used to keep an ongoing wall run attached).
 */
export function findWall(
  p: PlayerPhysics, world: CollisionWorld, dirX: number, dirZ: number, excludeId: number, onlyId = -1,
): WallHit | null {
  const r = T.radius;
  const reach = T.wallRunReach;
  const y0 = p.y + 0.5;
  const y1 = p.y + 1.4;
  for (const [nx, nz] of SIDE_NORMALS) {
    if (Math.abs(nx * dirX + nz * dirZ) > 0.8) continue;
    // Thin probe volume on the side opposite to the normal.
    const cx = p.x - nx * (r + reach * 0.5);
    const cz = p.z - nz * (r + reach * 0.5);
    const hx = nx !== 0 ? reach * 0.5 : r - 0.05;
    const hz = nz !== 0 ? reach * 0.5 : r - 0.05;
    const hits = world.query(cx - hx, y0, cz - hz, cx + hx, y1, cz + hz);
    for (const b of hits) {
      if (b.id === excludeId || b.kind === 'railing') continue;
      if (onlyId >= 0 && b.id !== onlyId) continue;
      // The surface must cover the whole torso, otherwise it is a ledge, not a wall.
      if (b.minY <= y0 && b.maxY >= y1) return { nx, nz, id: b.id };
    }
  }
  return null;
}

function freeAt(world: CollisionWorld, x: number, y: number, z: number, h: number): boolean {
  const r = T.radius;
  return world.isFree(x - r, y, z - r, x + r, y + h, z + r);
}

/**
 * Vault: a low obstacle directly ahead. Prefers going over it; if there is no room
 * on the far side the player climbs on top instead. Tall walls are rejected.
 */
export function tryVault(p: PlayerPhysics, world: CollisionWorld, fx: number, fz: number): Maneuver | null {
  const r = 0.3;
  let top = -Infinity;
  let found = false;
  for (const d of [0.6, 1.0]) {
    const px = p.x + fx * d;
    const pz = p.z + fz * d;
    const hits = world.query(px - r, p.y + 0.3, pz - r, px + r, p.y + 1.75, pz + r);
    for (const b of hits) {
      found = true;
      if (b.maxY > top) top = b.maxY;
    }
    if (found) break;
  }
  if (!found) return null;
  const rise = top - p.y;
  if (rise < 0.3 || rise > T.vaultMaxRise) return null;

  const speed = Math.min(Math.max(Math.hypot(p.vx, p.vz), 7.5), 11.5);

  // Try to land on the far side.
  for (let d = 1.2; d <= 3.6; d += 0.2) {
    const qx = p.x + fx * d;
    const qz = p.z + fz * d;
    if (!freeAt(world, qx, p.y + 0.05, qz, T.standHeight)) continue;
    // The arc over the obstacle must be clear as well.
    let clear = true;
    for (let k = 1; k <= 4 && clear; k++) {
      const u = k / 5;
      clear = freeAt(world, p.x + fx * d * u, top + 0.06, p.z + fz * d * u, 0.9);
    }
    if (!clear) break;
    const peak = top + 0.2;
    return {
      kind: 'vault', t: 0, dur: Math.min(Math.max(d / speed, 0.28), 0.5),
      ax: p.x, ay: p.y, az: p.z,
      bx: p.x + fx * d * 0.5, by: 2 * peak - 0.5 * (p.y + p.y + 0.05), bz: p.z + fz * d * 0.5,
      cx: qx, cy: p.y + 0.05, cz: qz,
      exitVx: fx * speed, exitVz: fz * speed,
    };
  }

  // Otherwise climb onto it.
  for (const d of [0.9, 0.7]) {
    const qx = p.x + fx * d;
    const qz = p.z + fz * d;
    if (freeAt(world, qx, top + 0.01, qz, T.standHeight) && freeAt(world, p.x, top + 0.01, p.z, 0.9)) {
      return {
        kind: 'mantle', t: 0, dur: 0.3 + rise * 0.1,
        ax: p.x, ay: p.y, az: p.z,
        bx: p.x, by: top + 0.45, bz: p.z,
        cx: qx, cy: top + 0.01, cz: qz,
        exitVx: fx * 5, exitVz: fz * 5,
      };
    }
  }
  return null;
}

/**
 * Ledge recovery: the airborne player ran into a face whose top edge is within reach.
 * (nx, nz) is the normal of the face that was hit, top its upper edge.
 */
export function tryMantle(
  p: PlayerPhysics, world: CollisionWorld, nx: number, nz: number, top: number, speedBefore: number,
): Maneuver | null {
  const rise = top - p.y;
  if (rise < 0.3 || rise > T.mantleMaxRise) return null;
  const qx = p.x - nx * 0.65;
  const qz = p.z - nz * 0.65;
  if (!freeAt(world, qx, top + 0.01, qz, T.standHeight)) return null;
  // Room to pull the body up in front of the ledge.
  if (!freeAt(world, p.x, Math.max(top, p.y + p.height) + 0.01, p.z, 0.6)) return null;
  const exit = Math.min(Math.max(speedBefore * 0.7, 4), 7.5);
  return {
    kind: 'mantle', t: 0, dur: 0.26 + rise * 0.13,
    ax: p.x, ay: p.y, az: p.z,
    bx: p.x, by: top + 0.5, bz: p.z,
    cx: qx, cy: top + 0.01, cz: qz,
    exitVx: -nx * exit, exitVz: -nz * exit,
  };
}
