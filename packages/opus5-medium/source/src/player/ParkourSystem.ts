import * as THREE from 'three';
import type { CollisionWorld, Collider } from '../world/CollisionWorld';

export interface ScriptedMove {
  kind: 'vault' | 'mantle';
  start: THREE.Vector3;
  apex: THREE.Vector3;
  end: THREE.Vector3;
  duration: number;
  /** Horizontal speed to hand back to the physics body when the move finishes. */
  exitSpeed: number;
}

export interface WallRunCandidate {
  collider: Collider;
  normal: THREE.Vector3;
  tangent: THREE.Vector3;
  /** -1 = wall on the player's left, +1 = wall on the right. */
  side: number;
  top: number;
}

const _min = new THREE.Vector3();
const _max = new THREE.Vector3();
const _probeMin = new THREE.Vector3();
const _probeMax = new THREE.Vector3();
const _hits: Collider[] = [];

/** Highest collider top in a thin vertical column between yMin and yMax. */
function columnTop(world: CollisionWorld, x: number, z: number, yMin: number, yMax: number): number | null {
  _min.set(x - 0.16, yMin, z - 0.16);
  _max.set(x + 0.16, yMax, z + 0.16);
  const hits = world.query(_min, _max, _hits);
  let top: number | null = null;
  for (const c of hits) {
    if (c.max.y <= yMax + 0.001 && (top === null || c.max.y > top)) top = c.max.y;
  }
  return top;
}

/** True when a player-sized box fits at (x, y, z). */
function fits(world: CollisionWorld, x: number, y: number, z: number, radius: number, height: number): boolean {
  _probeMin.set(x - radius + 0.02, y + 0.03, z - radius + 0.02);
  _probeMax.set(x + radius - 0.02, y + height - 0.05, z + radius - 0.02);
  return world.isFree(_probeMin, _probeMax);
}

/**
 * Looks for a low obstacle directly ahead that can be vaulted.
 * The obstacle must have a reachable top, clear air above it, and a far side within
 * reach — anything deeper is a building, which is mantled instead of vaulted.
 */
export function detectVault(
  world: CollisionWorld,
  pos: THREE.Vector3,
  forward: THREE.Vector3,
  radius: number,
  height: number,
  speed: number,
): ScriptedMove | null {
  const minTop = pos.y + 0.32;
  const maxTop = pos.y + 1.42;
  const step = 0.22;
  const maxDepth = 2.6;

  let nearDist: number | null = null;
  let farDist: number | null = null;
  let obstacleTop = -Infinity;

  for (let d = radius + 0.1; d <= maxDepth; d += step) {
    const x = pos.x + forward.x * d;
    const z = pos.z + forward.z * d;
    const top = columnTop(world, x, z, pos.y - 0.2, maxTop + 0.4);

    if (nearDist === null) {
      if (top !== null && top >= minTop && top <= maxTop) {
        nearDist = d;
        obstacleTop = top;
      } else if (top !== null && top > maxTop) {
        return null; // a full wall: not a vault
      }
    } else {
      if (top === null || top < obstacleTop - 0.3) { farDist = d; break; }
      if (top > maxTop) return null;
      obstacleTop = Math.max(obstacleTop, top);
    }
  }

  if (nearDist === null || farDist === null) return null;

  // Enough air above the obstacle to swing over it?
  const midD = (nearDist + farDist) * 0.5;
  const midX = pos.x + forward.x * midD;
  const midZ = pos.z + forward.z * midD;
  if (!fits(world, midX, obstacleTop + 0.05, midZ, radius * 0.8, 1.0)) return null;

  // Where do we land on the other side?
  const landD = farDist + 0.55;
  const landX = pos.x + forward.x * landD;
  const landZ = pos.z + forward.z * landD;
  const landTop = columnTop(world, landX, landZ, pos.y - 3.0, obstacleTop - 0.05);
  const endY = landTop !== null ? landTop : pos.y;
  if (!fits(world, landX, endY, landZ, radius, height)) return null;

  const depth = farDist - nearDist;
  return {
    kind: 'vault',
    start: pos.clone(),
    apex: new THREE.Vector3(midX, obstacleTop + 0.28, midZ),
    end: new THREE.Vector3(landX, endY, landZ),
    duration: THREE.MathUtils.clamp(0.24 + depth * 0.07, 0.24, 0.42),
    exitSpeed: Math.max(speed * 0.96, 6.4),
  };
}

/**
 * Ledge recovery: when the player is just below the lip of a roof, pull them up.
 * Works both from a jump that fell slightly short and from standing under a ledge.
 */
export function detectMantle(
  world: CollisionWorld,
  pos: THREE.Vector3,
  forward: THREE.Vector3,
  radius: number,
  height: number,
  speed: number,
): ScriptedMove | null {
  const reach = radius + 0.42;
  const x = pos.x + forward.x * reach;
  const z = pos.z + forward.z * reach;

  const top = columnTop(world, x, z, pos.y - 0.35, pos.y + 2.1);
  if (top === null) return null;
  if (top < pos.y + 0.15 || top > pos.y + 2.0) return null;

  // Standing room on top of the ledge, both at the lip and one step in.
  if (!fits(world, x, top, z, radius, height)) return null;
  const inX = pos.x + forward.x * (reach + 0.5);
  const inZ = pos.z + forward.z * (reach + 0.5);
  if (!fits(world, inX, top, inZ, radius, height * 0.9)) return null;

  return {
    kind: 'mantle',
    start: pos.clone(),
    apex: new THREE.Vector3(
      pos.x + forward.x * (radius + 0.1),
      top + 0.18,
      pos.z + forward.z * (radius + 0.1),
    ),
    end: new THREE.Vector3(inX, top + 0.02, inZ),
    duration: THREE.MathUtils.clamp(0.26 + (top - pos.y) * 0.1, 0.26, 0.46),
    exitSpeed: Math.max(speed * 0.7, 3.2),
  };
}

/**
 * Finds a wall beside the player that can be run on.
 * Requires the player to be travelling roughly parallel to the surface, which keeps
 * the attach moment predictable instead of snapping on when brushing a corner.
 */
export function detectWallRun(
  world: CollisionWorld,
  pos: THREE.Vector3,
  radius: number,
  velocity: THREE.Vector3,
  forward: THREE.Vector3,
  right: THREE.Vector3,
  minSpeed: number,
): WallRunCandidate | null {
  const horizSpeed = Math.hypot(velocity.x, velocity.z);
  if (horizSpeed < minSpeed) return null;

  const hit = world.findWall(pos.x, pos.y, pos.z, radius, 0.45, 1.55, 0.42, true);
  if (!hit) return null;
  // The wall needs to extend above head height, otherwise it is a ledge to mantle.
  if (hit.top < pos.y + 1.7) return null;

  const n = hit.normal;
  const vdx = velocity.x / horizSpeed;
  const vdz = velocity.z / horizSpeed;
  const intoWall = vdx * n.x + vdz * n.z; // negative = moving towards the wall
  if (intoWall > 0.25) return null;       // moving away from it
  if (intoWall < -0.82) return null;      // running straight at it

  // Tangent along the wall, oriented with the player's travel direction.
  const tangent = new THREE.Vector3(-n.z, 0, n.x);
  if (tangent.x * vdx + tangent.z * vdz < 0) tangent.multiplyScalar(-1);

  // The player has to be looking roughly where they are going.
  if (forward.x * tangent.x + forward.z * tangent.z < 0.1) return null;

  const side = right.x * n.x + right.z * n.z > 0 ? -1 : 1;
  return { collider: hit.collider, normal: n.clone(), tangent, side, top: hit.top };
}
