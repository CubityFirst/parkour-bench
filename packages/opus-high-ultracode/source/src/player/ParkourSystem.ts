/**
 * ParkourSystem – geometric queries for the parkour moves.
 *
 * All world geometry is axis-aligned boxes, so every query here is a handful
 * of AABB overlap tests. The functions are pure: they inspect the world and
 * return a plan (or null); the PlayerController decides whether to execute it.
 */
import { CollisionWorld, Solid, SolidFlags, makeBox } from '../world/CollisionWorld';
import { PlayerPhysics, STAND_HEIGHT } from './PlayerPhysics';

export interface WallContact {
  /** Wall normal on the XZ plane (points away from the wall, toward the player). */
  nx: number;
  nz: number;
  /** -1 = wall on the player's left, +1 = on the right (relative to travel direction). */
  side: -1 | 1;
  /** Gap between the player's collider and the wall face. */
  distance: number;
  solid: Solid;
}

export interface ActionPlan {
  kind: 'vault' | 'mantle';
  /** Start / end feet positions. */
  sx: number;
  sy: number;
  sz: number;
  ex: number;
  ey: number;
  ez: number;
  /** Height of the obstacle top (vault arc apex reference). */
  topY: number;
  duration: number;
  /** Horizontal exit direction. */
  dirX: number;
  dirZ: number;
  /** Distance from the player's centre to the obstacle / ledge front face. */
  reach: number;
}

/** Tuning for move detection. */
export const PARKOUR = {
  /** How far beside the player walls are detected for wall running (forgiving). */
  wallProbe: 1.35,
  /** Vault: obstacle top must be between these heights above the feet. */
  vaultMin: 0.35,
  vaultMax: 1.3,
  /** Vault: max obstacle depth that can be vaulted over (deeper ones are climbed onto). */
  vaultMaxDepth: 2.4,
  /** How far ahead (from the collider front) obstacles are detected. */
  vaultReach: 1.25,
  /** Ledge grab: ledge must be between these heights above the feet. */
  ledgeMin: 0.45,
  ledgeMax: 2.15,
  ledgeReach: 0.75,
} as const;

const tmp = makeBox();
const hits: Solid[] = [];

/**
 * Looks for a runnable wall beside the player. `dirX/dirZ` is the normalised
 * horizontal travel direction. Only solids flagged WALLRUN qualify.
 */
export function findWall(phys: PlayerPhysics, dirX: number, dirZ: number, maxAlong = 0.75, onlyNormal?: { nx: number; nz: number }): WallContact | null {
  const p = phys.pos;
  const r = phys.radius;
  const probe = PARKOUR.wallProbe;
  let best: WallContact | null = null;

  // Four axis directions; n = normal of the wall face we would touch.
  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const [ox, oz] of dirs) {
    const nx = -ox;
    const nz = -oz;
    if (onlyNormal && (onlyNormal.nx !== nx || onlyNormal.nz !== nz)) continue;
    // Travel must be mostly parallel to the wall face.
    const into = dirX * ox + dirZ * oz;
    if (Math.abs(into) > maxAlong) continue;

    tmp.minY = p.y + 0.35;
    tmp.maxY = p.y + 1.45;
    if (ox !== 0) {
      tmp.minX = ox > 0 ? p.x + r - 0.02 : p.x - r - probe;
      tmp.maxX = ox > 0 ? p.x + r + probe : p.x - r + 0.02;
      tmp.minZ = p.z - r * 0.6;
      tmp.maxZ = p.z + r * 0.6;
    } else {
      tmp.minZ = oz > 0 ? p.z + r - 0.02 : p.z - r - probe;
      tmp.maxZ = oz > 0 ? p.z + r + probe : p.z - r + 0.02;
      tmp.minX = p.x - r * 0.6;
      tmp.maxX = p.x + r * 0.6;
    }
    const found = phys.world.query(tmp, hits);
    for (const s of found) {
      if (!(s.flags & SolidFlags.WALLRUN)) continue;
      // Wall must cover the whole body height (not a low obstacle).
      if (s.minY > p.y + 0.3 || s.maxY < p.y + 1.6) continue;
      const face = ox > 0 ? s.minX : ox < 0 ? s.maxX : oz > 0 ? s.minZ : s.maxZ;
      const distance = ox !== 0 ? Math.abs(face - (p.x + ox * r)) : Math.abs(face - (p.z + oz * r));
      // Which side of the travel direction is the wall on? right = (-dirZ, dirX)
      const rightDot = ox * -dirZ + oz * dirX;
      const side: -1 | 1 = rightDot >= 0 ? 1 : -1;
      if (!best || distance < best.distance) best = { nx, nz, side, distance, solid: s };
    }
  }
  return best;
}

/** True when an axis-aligned column (feet at y, given height) is free. */
function columnFree(world: CollisionWorld, x: number, z: number, y: number, height: number, radius: number): boolean {
  tmp.minX = x - radius;
  tmp.maxX = x + radius;
  tmp.minZ = z - radius;
  tmp.maxZ = z + radius;
  tmp.minY = y;
  tmp.maxY = y + height;
  return !world.blocked(tmp);
}

/** Highest solid top inside a thin column between y0 and y1, or -Infinity. */
function columnTop(world: CollisionWorld, x: number, z: number, y0: number, y1: number, radius: number, excludeFlags = 0): number {
  tmp.minX = x - radius;
  tmp.maxX = x + radius;
  tmp.minZ = z - radius;
  tmp.maxZ = z + radius;
  tmp.minY = y0;
  tmp.maxY = y1;
  const found = world.query(tmp, hits);
  let top = -Infinity;
  for (const s of found) {
    if (s.flags & excludeFlags) continue;
    if (s.maxY > top) top = s.maxY;
  }
  return top;
}

/**
 * Plans a vault over a low obstacle in front of the player, or a climb onto a
 * low, deep obstacle. Returns null if nothing vaultable is in reach or the
 * path is not clear (which is what prevents vaulting through big walls).
 */
export function planVault(phys: PlayerPhysics, dirX: number, dirZ: number, speed: number): ActionPlan | null {
  const world = phys.world;
  const p = phys.pos;
  const r = phys.radius;
  const feet = p.y;

  // 1) Find the obstacle: march forward in small steps looking for a solid in the vault band.
  let frontDist = -1;
  let top = -Infinity;
  for (let d = r; d <= r + PARKOUR.vaultReach; d += 0.08) {
    const x = p.x + dirX * d;
    const z = p.z + dirZ * d;
    // Railings / ducts (NO_MANTLE) are not vault targets.
    const t = columnTop(world, x, z, feet + 0.05, feet + 2.6, 0.12, SolidFlags.NO_MANTLE);
    if (t > -Infinity) {
      frontDist = d;
      top = t;
      break;
    }
  }
  if (frontDist < 0) return null;
  const rise = top - feet;
  if (rise < PARKOUR.vaultMin || rise > PARKOUR.vaultMax) return null;

  // 2) Measure the obstacle depth by marching across the top.
  let depth = 0;
  let farDist = frontDist;
  let maxTop = top;
  for (let d = frontDist; d <= frontDist + 3.2; d += 0.1) {
    const x = p.x + dirX * d;
    const z = p.z + dirZ * d;
    const t = columnTop(world, x, z, feet + 0.25, feet + 2.6, 0.12, SolidFlags.NO_MANTLE);
    if (t < feet + PARKOUR.vaultMin - 0.1) break; // past the obstacle
    if (t > feet + PARKOUR.vaultMax + 0.05) return null; // runs into something tall: not vaultable
    maxTop = Math.max(maxTop, t);
    farDist = d;
    depth = d - frontDist;
  }
  top = maxTop;

  // Clearance above the obstacle for the whole body arc (crouched-ish body: 1.0 m).
  const steps = Math.ceil((farDist - frontDist) / 0.2) + 1;
  for (let i = 0; i <= steps; i++) {
    const d = frontDist + ((farDist - frontDist) * i) / steps;
    if (!columnFree(world, p.x + dirX * d, p.z + dirZ * d, top + 0.04, 1.05, r * 0.85)) return null;
  }
  // Clearance for the body rising in place before going over.
  if (!columnFree(world, p.x, p.z, feet + 0.02, Math.max(STAND_HEIGHT, top + 1.05 - feet), r * 0.9)) return null;

  if (depth <= PARKOUR.vaultMaxDepth) {
    // Vault over: land beyond the obstacle.
    const land = farDist + 0.12 + r + 0.25;
    const ex = p.x + dirX * land;
    const ez = p.z + dirZ * land;
    // Ground beyond. It may be a little lower (we then fall the rest of the way),
    // but never vault into empty space – that would throw players off buildings.
    const g = columnTop(world, ex, ez, feet - 6, top - 0.02, r * 0.9);
    if (g === -Infinity || g < feet - 1.5) return null;
    let ey = feet;
    if (g > -Infinity && g > feet - 0.5) ey = g + 0.002;
    if (!columnFree(world, ex, ez, ey + 0.002, STAND_HEIGHT, r)) {
      return null;
    }
    const dist = land;
    const duration = Math.min(0.5, Math.max(0.3, 0.22 + dist / Math.max(6, speed + 2)));
    return { kind: 'vault', sx: p.x, sy: feet, sz: p.z, ex, ey, ez, topY: top, duration, dirX, dirZ, reach: frontDist };
  }

  // Deep obstacle: climb on top of it (step-up mantle).
  const onto = frontDist + r + 0.3;
  const ex = p.x + dirX * onto;
  const ez = p.z + dirZ * onto;
  if (!columnFree(world, ex, ez, top + 0.002, STAND_HEIGHT, r)) return null;
  return {
    kind: 'mantle',
    sx: p.x,
    sy: feet,
    sz: p.z,
    ex,
    ey: top + 0.002,
    ez,
    topY: top,
    duration: 0.28 + rise * 0.12,
    dirX,
    dirZ,
    reach: frontDist,
  };
}

/**
 * Plans a ledge grab / mantle: a ledge within arm's reach in front of the
 * player with standing room on top.
 */
export function planLedge(phys: PlayerPhysics, dirX: number, dirZ: number): ActionPlan | null {
  const world = phys.world;
  const p = phys.pos;
  const r = phys.radius;
  const feet = p.y;

  let frontDist = -1;
  let top = -Infinity;
  for (let d = r; d <= r + PARKOUR.ledgeReach; d += 0.06) {
    const t = columnTop(world, p.x + dirX * d, p.z + dirZ * d, feet + 0.2, feet + PARKOUR.ledgeMax + 0.4, 0.1, SolidFlags.NO_MANTLE);
    if (t > -Infinity) {
      frontDist = d;
      top = t;
      break;
    }
  }
  if (frontDist < 0) return null;
  const rise = top - feet;
  if (rise < PARKOUR.ledgeMin || rise > PARKOUR.ledgeMax) return null;
  // The top must be deep enough to stand on (no mantling onto thin parapets or posts):
  // sample from the face to the end point, every sample must find the ledge surface.
  const endDist = frontDist + r + 0.3;
  for (let d = frontDist + 0.05; d <= endDist + 0.001; d += 0.1) {
    const t = columnTop(world, p.x + dirX * d, p.z + dirZ * d, top - 0.3, top + 0.01, 0.08, SolidFlags.NO_MANTLE);
    if (t < top - 0.05) return null;
  }
  // The ledge must be the actual top: nothing directly above it within body height.
  const ex = p.x + dirX * endDist;
  const ez = p.z + dirZ * endDist;
  if (!columnFree(world, ex, ez, top + 0.002, STAND_HEIGHT, r)) return null;
  // Path: rise in place to the ledge height (body above head must be free), then move forward.
  if (!columnFree(world, p.x, p.z, feet + 0.02, top - feet + STAND_HEIGHT * 0.6, r * 0.9)) return null;
  const midX = p.x + dirX * (frontDist + 0.05);
  const midZ = p.z + dirZ * (frontDist + 0.05);
  if (!columnFree(world, midX, midZ, top + 0.02, STAND_HEIGHT * 0.6, r * 0.9)) return null;

  return {
    kind: 'mantle',
    sx: p.x,
    sy: feet,
    sz: p.z,
    ex,
    ey: top + 0.002,
    ez,
    topY: top,
    duration: 0.3 + Math.max(0, rise) * 0.11,
    dirX,
    dirZ,
    reach: frontDist,
  };
}

/** Smoothstep helper used for scripted motion. */
export function smooth(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/**
 * Evaluates the scripted feet position of a vault/mantle at progress t (0..1).
 */
export function evalAction(plan: ActionPlan, t: number, out: { x: number; y: number; z: number }): void {
  if (plan.kind === 'vault') {
    // Horizontal: linear, so forward momentum reads continuous through the vault.
    out.x = plan.sx + (plan.ex - plan.sx) * t;
    out.z = plan.sz + (plan.ez - plan.sz) * t;
    // Vertical: rise to just above the top by ~40%, hold over the obstacle, then drop to exit height.
    const apex = plan.topY + 0.06;
    if (t < 0.4) {
      out.y = plan.sy + (apex - plan.sy) * smooth(t / 0.4);
    } else if (t < 0.7) {
      out.y = apex;
    } else {
      out.y = apex + (plan.ey - apex) * smooth((t - 0.7) / 0.3);
    }
  } else {
    // Mantle: rise mostly in place (with a little forward drift), then roll forward onto the top.
    const riseEnd = 0.6;
    if (t < riseEnd) {
      const k = smooth(t / riseEnd);
      out.y = plan.sy + (plan.ey - plan.sy) * k;
      out.x = plan.sx + (plan.ex - plan.sx) * 0.08 * k;
      out.z = plan.sz + (plan.ez - plan.sz) * 0.08 * k;
    } else {
      const k = smooth((t - riseEnd) / (1 - riseEnd));
      out.y = plan.ey;
      out.x = plan.sx + (plan.ex - plan.sx) * (0.08 + 0.92 * k);
      out.z = plan.sz + (plan.ez - plan.sz) * (0.08 + 0.92 * k);
    }
  }
}
