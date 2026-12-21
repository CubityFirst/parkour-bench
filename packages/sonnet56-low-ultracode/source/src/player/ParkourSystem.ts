/** Pure queries that decide whether a wall run, vault, mantle or cable grab is possible. */
import { MOVE } from '../config.ts';
import { clamp, vec3, type Vec3 } from '../core/math.ts';
import { CollisionWorld, type Solid } from '../world/CollisionWorld.ts';
import type { Zipline } from '../world/Level.ts';

export interface WallContact { solid: Solid; nx: number; nz: number; }

/** A scripted body motion: a quadratic curve from `from` to `to` through `ctrl`. */
export interface Traversal { from: Vec3; ctrl: Vec3; to: Vec3; duration: number; }

const NORMALS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** A wall tall enough to run on, within reach on any of the four sides of the body. */
export function findWall(world: CollisionWorld, pos: Vec3): WallContact | null {
  const r = MOVE.radius;
  for (const [nx, nz] of NORMALS) {
    // probe a thin slab on the side of the body facing away from the normal, chest high
    const reach = MOVE.wallReach;
    const minX = nx === 0 ? pos.x - r * 0.5 : nx > 0 ? pos.x - r - reach : pos.x + r;
    const maxX = nx === 0 ? pos.x + r * 0.5 : nx > 0 ? pos.x - r : pos.x + r + reach;
    const minZ = nz === 0 ? pos.z - r * 0.5 : nz > 0 ? pos.z - r - reach : pos.z + r;
    const maxZ = nz === 0 ? pos.z + r * 0.5 : nz > 0 ? pos.z - r : pos.z + r + reach;
    const solid = world.overlap({ minX, maxX, minY: pos.y + 0.7, maxY: pos.y + 1.4, minZ, maxZ });
    // must extend well above and below the hands, so low units are not runnable
    if (solid && solid.kind !== 'duct' && solid.kind !== 'post' &&
        solid.max.y >= pos.y + 1.5 && solid.max.y - solid.min.y >= 3) {
      return { solid, nx, nz };
    }
  }
  return null;
}

/** Horizontal distance along unit (dx,dz) at which the body's centre ray enters a solid. */
function rayEnter(s: Solid, pos: Vec3, dx: number, dz: number, inflate: number): [number, number] | null {
  let near = -Infinity;
  let far = Infinity;
  for (const [o, d, lo, hi] of [
    [pos.x, dx, s.min.x - inflate, s.max.x + inflate],
    [pos.z, dz, s.min.z - inflate, s.max.z + inflate],
  ] as const) {
    if (Math.abs(d) < 1e-6) {
      if (o <= lo || o >= hi) return null;
      continue;
    }
    const a = (lo - o) / d;
    const b = (hi - o) / d;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return far > Math.max(near, 0) ? [near, far] : null;
}

/** A low, thin obstacle directly ahead with room to land beyond it. */
export function findVault(world: CollisionWorld, pos: Vec3, dx: number, dz: number, speed: number): Traversal | null {
  const reach = MOVE.vaultReach + speed * 0.08;
  let best: { solid: Solid; near: number; far: number } | null = null;
  for (const s of world.solids) {
    const rise = s.max.y - pos.y;
    if (rise < MOVE.vaultMinHeight || rise > MOVE.vaultMaxHeight || s.min.y > pos.y + 0.5) continue;
    const hit = rayEnter(s, pos, dx, dz, MOVE.radius * 0.6);
    if (!hit || hit[0] > reach || hit[0] < -0.1) continue;
    if (!best || hit[0] < best.near) best = { solid: s, near: hit[0], far: hit[1] };
  }
  if (!best || best.far - best.near > MOVE.vaultMaxDepth) return null;

  const top = best.solid.max.y;
  const land = best.far + MOVE.radius + 0.25;
  const to = vec3(pos.x + dx * land, pos.y, pos.z + dz * land);
  // the whole path over the top must be clear, and the landing must not be inside anything
  for (let t = 0; t <= land; t += 0.2) {
    const over = vec3(pos.x + dx * t, top + 0.02, pos.z + dz * t);
    if (!world.free(over, MOVE.radius, MOVE.slideHeight)) return null;
  }
  if (!world.free(to, MOVE.radius, MOVE.standHeight)) return null;

  const mid = land / 2;
  return {
    from: { ...pos },
    ctrl: vec3(pos.x + dx * mid, 2 * (top + 0.25) - pos.y, pos.z + dz * mid),
    to,
    duration: clamp(land / Math.max(speed, 6), 0.22, 0.45),
  };
}

/** A ledge in front of the body whose top is within arm's reach, with standing room on it. */
export function findMantle(
  world: CollisionWorld, pos: Vec3, dx: number, dz: number, maxRise: number = MOVE.mantleReach,
): Traversal | null {
  const r = MOVE.radius;
  const probeX = pos.x + dx * (r + 0.25);
  const probeZ = pos.z + dz * (r + 0.25);
  const hits = world.overlapAll({
    minX: probeX - r * 0.8, maxX: probeX + r * 0.8,
    minY: pos.y + 0.05, maxY: pos.y + MOVE.mantleReach,
    minZ: probeZ - r * 0.8, maxZ: probeZ + r * 0.8,
  });
  let ledge: Solid | null = null;
  for (const h of hits) if (!ledge || h.max.y > ledge.max.y) ledge = h;
  // run walls are not ledges: hauling up onto one would walk straight over the gap it guards
  if (!ledge || ledge.kind === 'duct' || ledge.kind === 'post' || ledge.kind === 'wall') return null;
  const top = ledge.max.y;
  if (top - pos.y > maxRise || top - pos.y < 0.05) return null;

  const to = vec3(pos.x + dx * (r * 2 + 0.3), top, pos.z + dz * (r * 2 + 0.3));
  const up = vec3(pos.x, top + 0.02, pos.z);
  if (!world.free(to, r, MOVE.slideHeight) || !world.free(up, r, MOVE.slideHeight)) return null;
  // the landing has to be on the ledge, not thin air past it
  if (!world.overlap({ minX: to.x - r, maxX: to.x + r, minY: top - 0.1, maxY: top - 0.01, minZ: to.z - r, maxZ: to.z + r })) return null;

  return {
    from: { ...pos },
    ctrl: vec3(pos.x, top + 0.35, pos.z),
    to,
    duration: MOVE.mantleTime * clamp((top - pos.y) / 1.6, 0.6, 1.15),
  };
}

/** Parameter (0..1) on a cable where the hands can grab it, or null. */
export function findCable(zip: Zipline, pos: Vec3): number | null {
  const ax = zip.end.x - zip.start.x;
  const ay = zip.end.y - zip.start.y;
  const az = zip.end.z - zip.start.z;
  const len2 = ax * ax + ay * ay + az * az;
  const hy = pos.y + MOVE.zipHang - 0.2;
  const t = clamp(((pos.x - zip.start.x) * ax + (hy - zip.start.y) * ay + (pos.z - zip.start.z) * az) / len2, 0, 1);
  if (t > 0.8) return null;
  const d = Math.hypot(zip.start.x + ax * t - pos.x, zip.start.y + ay * t - hy, zip.start.z + az * t - pos.z);
  return d <= MOVE.zipGrabRadius ? t : null;
}
