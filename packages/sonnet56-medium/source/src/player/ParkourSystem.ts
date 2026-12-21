/** Detection for the contextual moves: wall runs, vaults, mantles and cable grabs. */
import type { Box, CollisionWorld, Vec3 } from '../world/CollisionWorld';
import { TUNE, type PlayerBody } from './PlayerPhysics';

export interface WallContact {
  box: Box;
  /** Outward normal of the wall face. */
  nx: number;
  nz: number;
  /** Coordinate of the face on the normal axis. */
  face: number;
  key: string;
}

export interface Traversal {
  from: Vec3;
  /** Point between start and end that the body passes through (keeps it out of geometry). */
  via: Vec3;
  to: Vec3;
  duration: number;
  exitSpeed: number;
  dirX: number;
  dirZ: number;
}

export interface Zipline {
  a: Vec3;
  b: Vec3;
}

const H = TUNE.halfWidth;

/** Find a runnable wall face right beside the player. */
export function findWall(world: CollisionWorld, body: PlayerBody, reach = 0.55): WallContact | null {
  const { x, y, z } = body.pos;
  let best: WallContact | null = null;
  let bestGap = reach;
  for (const box of world.boxes) {
    if (!box.runnable || box.maxY < y + 0.9 || box.minY > y + 0.6) continue;
    const consider = (nx: number, nz: number, face: number, gap: number) => {
      if (gap > -0.08 && gap < bestGap) {
        bestGap = gap;
        best = { box, nx, nz, face, key: `${box.id}:${nx}:${nz}` };
      }
    };
    if (z > box.minZ && z < box.maxZ) {
      consider(-1, 0, box.minX, box.minX - (x + H));
      consider(1, 0, box.maxX, x - H - box.maxX);
    }
    if (x > box.minX && x < box.maxX) {
      consider(0, -1, box.minZ, box.minZ - (z + H));
      consider(0, 1, box.maxZ, z - H - box.maxZ);
    }
  }
  return best;
}

/** Distance along (dx,dz) until the player box would enter `box`, with entry/exit. */
function rayBox(x: number, z: number, dx: number, dz: number, box: Box): [number, number] | null {
  let near = -Infinity;
  let far = Infinity;
  for (const [o, d, min, max] of [
    [x, dx, box.minX - H, box.maxX + H],
    [z, dz, box.minZ - H, box.maxZ + H],
  ] as const) {
    if (Math.abs(d) < 1e-6) {
      if (o <= min || o >= max) return null;
      continue;
    }
    const t1 = (min - o) / d;
    const t2 = (max - o) / d;
    near = Math.max(near, Math.min(t1, t2));
    far = Math.min(far, Math.max(t1, t2));
  }
  return near <= far && far > 0 ? [near, far] : null;
}

/** A low, thin obstacle directly ahead that can be hopped over. */
export function findVault(world: CollisionWorld, body: PlayerBody, dirX: number, dirZ: number): Traversal | null {
  const { x, y, z } = body.pos;
  const reach = 1.1 + body.horizontalSpeed * 0.08;
  for (const box of world.boxes) {
    const rise = box.maxY - y;
    if (rise < 0.4 || rise > 1.45 || box.minY > y + 0.6) continue;
    const hit = rayBox(x, z, dirX, dirZ, box);
    if (!hit) continue;
    const [near, far] = hit;
    if (near > reach || near < -0.3) continue;
    // Too deep to clear in one move: that is a ledge, not a vault.
    if (far - near > 2.8) continue;
    const dist = far + 0.35;
    const to = { x: x + dirX * dist, y, z: z + dirZ * dist };
    const top = box.maxY + 0.06;
    if (!world.isFree(to.x, to.y + 0.01, to.z, H, TUNE.standHeight)) continue;
    const via = { x: x + dirX * ((near + far) / 2), y: top, z: z + dirZ * ((near + far) / 2) };
    // Tucked body must fit all the way across the top.
    let clear = true;
    for (let i = 0; i <= 6 && clear; i++) {
      const t = near + ((far - near) * i) / 6;
      clear = world.isFree(x + dirX * t, top, z + dirZ * t, H, TUNE.slideHeight);
    }
    if (!clear) continue;
    const speed = Math.max(body.horizontalSpeed, 7);
    return {
      from: { x, y, z }, via, to,
      duration: Math.min(0.55, Math.max(0.24, dist / speed)),
      exitSpeed: speed, dirX, dirZ,
    };
  }
  return null;
}

/** A platform edge within arm's reach that the player is trying to get onto. */
export function findMantle(world: CollisionWorld, body: PlayerBody, dirX: number, dirZ: number): Traversal | null {
  const { x, y, z } = body.pos;
  for (const box of world.boxes) {
    const rise = box.maxY - y;
    if (rise < 0.3 || rise > 2.05 || box.minY > y + 1.6) continue;
    const hit = rayBox(x, z, dirX, dirZ, box);
    if (!hit) continue;
    const [near] = hit;
    if (near > 0.45 || near < -0.15) continue;
    const top = box.maxY + 0.002;
    const to = { x: x + dirX * (near + 0.55), y: top, z: z + dirZ * (near + 0.55) };
    if (!world.isFree(to.x, to.y, to.z, H, TUNE.slideHeight)) continue;
    // Room to pull straight up, then forward.
    if (!world.isFree(x, top, z, H, TUNE.slideHeight)) continue;
    if (world.overlap(x - H, y + body.height, z - H, x + H, top + TUNE.slideHeight, z + H)) continue;
    return {
      from: { x, y, z }, via: { x, y: top, z }, to,
      duration: 0.2 + rise * 0.11,
      exitSpeed: Math.max(4.5, body.horizontalSpeed * 0.75), dirX, dirZ,
    };
  }
  return null;
}

/** Closest point on a cable to the player's raised hands. */
export function findZip(zips: Zipline[], body: PlayerBody): { index: number; t: number } | null {
  const hx = body.pos.x, hy = body.pos.y + TUNE.hangHeight, hz = body.pos.z;
  for (let index = 0; index < zips.length; index++) {
    const { a, b } = zips[index];
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const len2 = dx * dx + dy * dy + dz * dz;
    const t = Math.max(0, Math.min(1, ((hx - a.x) * dx + (hy - a.y) * dy + (hz - a.z) * dz) / len2));
    if (t > 0.8) continue;
    const d = Math.hypot(hx - a.x - dx * t, hy - a.y - dy * t, hz - a.z - dz * t);
    if (d < 1.35) return { index, t };
  }
  return null;
}
