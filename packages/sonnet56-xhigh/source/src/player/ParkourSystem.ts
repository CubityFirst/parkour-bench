/**
 * Read-only geometry probes for the parkour moves. Nothing here changes the
 * player; PlayerController decides what to do with the answers.
 */
import { Vector3 } from 'three';
import { BODY, MOVE } from '../config.ts';
import { CollisionWorld, type Solid } from '../world/CollisionWorld.ts';
import { isFree } from './PlayerPhysics.ts';

const HW = BODY.halfWidth;
const found: Solid[] = [];

export interface WallContact {
  /** Unit normal pointing out of the wall, toward the player. */
  nx: number;
  nz: number;
  /** Gap between the body and the wall face. */
  dist: number;
  /** Identifies the wall plane so the same wall cannot be chained forever. */
  plane: string;
}

export interface VaultPlan {
  end: Vector3;
  /** Height of the obstacle's top surface. */
  top: number;
  /** True when the obstacle is too deep to clear and is climbed onto instead. */
  climbOn: boolean;
}

export interface LedgePlan {
  end: Vector3;
  top: number;
  /** Collision height that fits on top of the ledge. */
  height: number;
}

const WALL_DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** Finds runnable wall faces within reach of the body. */
export function findWalls(world: CollisionWorld, pos: Vector3, height: number): WallContact[] {
  const contacts: WallContact[] = [];
  const reach = MOVE.wallReach;
  const chest = pos.y + Math.min(1.1, height * 0.65);
  for (const [dx, dz] of WALL_DIRECTIONS) {
    world.query(
      pos.x - HW + Math.min(0, dx * reach),
      pos.y + 0.35,
      pos.z - HW + Math.min(0, dz * reach),
      pos.x + HW + Math.max(0, dx * reach),
      pos.y + height - 0.3,
      pos.z + HW + Math.max(0, dz * reach),
      found,
    );
    let best: WallContact | null = null;
    for (const s of found) {
      if (!s.runnable) continue;
      let dist: number;
      let coord: number;
      if (dx > 0) {
        coord = s.minX;
        dist = coord - (pos.x + HW);
      } else if (dx < 0) {
        coord = s.maxX;
        dist = pos.x - HW - coord;
      } else if (dz > 0) {
        coord = s.minZ;
        dist = coord - (pos.z + HW);
      } else {
        coord = s.maxZ;
        dist = pos.z - HW - coord;
      }
      if (dist < -0.02 || dist > reach) continue;
      // The face has to be level with the body's centre, not just clip a corner.
      if (dx !== 0 && (pos.z < s.minZ || pos.z > s.maxZ)) continue;
      if (dz !== 0 && (pos.x < s.minX || pos.x > s.maxX)) continue;
      if (chest < s.minY || chest > s.maxY) continue;
      if (!best || dist < best.dist) {
        best = { nx: -dx, nz: -dz, dist, plane: `${dx},${dz}@${coord.toFixed(1)}` };
      }
    }
    if (best) contacts.push(best);
  }
  return contacts;
}

/**
 * Looks for a low obstacle straight ahead. Returns null for tall walls, for
 * gaps with no headroom and for anything that cannot be landed past safely.
 */
export function findVault(
  world: CollisionWorld,
  pos: Vector3,
  dirX: number,
  dirZ: number,
  speed: number,
): VaultPlan | null {
  const reach = 0.75 + speed * 0.13;
  let hit = -1;
  let top = -Infinity;
  for (let d = 0; d <= reach; d += 0.1) {
    const x = pos.x + dirX * d;
    const z = pos.z + dirZ * d;
    world.query(x - HW, pos.y + 0.12, z - HW, x + HW, pos.y + BODY.standHeight, z + HW, found);
    if (found.length === 0) continue;
    for (const s of found) {
      if (s.noMantle || s.minY > pos.y + MOVE.vaultMaxHeight) return null;
      top = Math.max(top, s.maxY);
    }
    hit = d;
    break;
  }
  if (hit < 0) return null;
  const rise = top - pos.y;
  if (rise < MOVE.vaultMinHeight || rise > MOVE.vaultMaxHeight) return null;

  const at = (d: number, y: number): Vector3 => new Vector3(pos.x + dirX * d, y, pos.z + dirZ * d);
  const farthest = hit + MOVE.vaultMaxDepth + HW * 2;
  for (let e = hit + 0.1; e <= farthest; e += 0.1) {
    // The space above the obstacle must be open the whole way across.
    const over = at(e, top + 0.02);
    if (!isFree(world, over.x, over.y, over.z, BODY.lowHeight)) return null;
    const down = at(e, pos.y + 0.02);
    if (!isFree(world, down.x, down.y, down.z, BODY.standHeight)) continue;
    const roomy = at(e + 0.35, pos.y + 0.02);
    const end = isFree(world, roomy.x, roomy.y, roomy.z, BODY.standHeight) ? roomy : down;
    end.y = pos.y;
    return { end, top, climbOn: false };
  }

  const onTop = at(hit + 0.65, top + 0.002);
  if (!isFree(world, onTop.x, onTop.y, onTop.z, BODY.standHeight)) return null;
  return { end: onTop, top, climbOn: true };
}

/** Looks for a ledge the hands can reach while airborne. */
export function findLedge(
  world: CollisionWorld,
  pos: Vector3,
  dirX: number,
  dirZ: number,
): LedgePlan | null {
  const px = pos.x + dirX * 0.3;
  const pz = pos.z + dirZ * 0.3;
  const limit = pos.y + MOVE.ledgeMaxReach;
  world.query(px - HW, pos.y + 0.05, pz - HW, px + HW, limit, pz + HW, found);
  if (found.length === 0) return null;

  let top = -Infinity;
  for (const s of found) {
    if (s.noMantle || s.maxY > limit) return null;
    top = Math.max(top, s.maxY);
  }
  if (top - pos.y < MOVE.ledgeMinReach) return null;

  const end = new Vector3(pos.x + dirX * 0.78, top + 0.002, pos.z + dirZ * 0.78);
  // There has to be something to stand on.
  if (isFree(world, end.x, top - 0.12, end.z, 0.1)) return null;
  let height: number;
  if (isFree(world, end.x, end.y, end.z, BODY.standHeight)) height = BODY.standHeight;
  else if (isFree(world, end.x, end.y, end.z, BODY.lowHeight)) height = BODY.lowHeight;
  else return null;

  // Headroom to rise, then a clear path forward over the edge.
  if (!isFree(world, pos.x, pos.y, pos.z, top - pos.y + BODY.lowHeight)) return null;
  for (let k = 0.25; k < 1; k += 0.25) {
    const x = pos.x + (end.x - pos.x) * k;
    const z = pos.z + (end.z - pos.z) * k;
    if (!isFree(world, x, top + 0.002, z, BODY.lowHeight)) return null;
  }
  return { end, top, height };
}
