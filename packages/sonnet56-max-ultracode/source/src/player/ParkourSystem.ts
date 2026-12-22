/**
 * Read-only geometric queries behind the parkour moves: which wall can be run, what can be vaulted or
 * climbed, and which zipline is within reach. The controller decides when to act on them.
 */
import { type Vec3, vec3, clamp } from '../core/math.ts';
import { rayBox } from '../world/CollisionWorld.ts';
import type { Solid, Zipline } from '../world/types.ts';
import type { PlayerPhysics } from './PlayerPhysics.ts';
import { TUNING } from './tuning.ts';

export interface WallContact {
  solid: Solid;
  /** Outward surface normal (axis aligned, horizontal). */
  nx: number;
  nz: number;
  gap: number;
  /** World coordinate of the face along its normal axis; identifies the wall plane. */
  plane: number;
}

export interface VaultPlan {
  solid: Solid;
  to: Vec3;
  /** Feet height at the top of the arc. */
  apexY: number;
  /** True when the obstacle is too deep to clear and the player ends up standing on it. */
  onto: boolean;
  /** Whether the landing has footing (otherwise the player continues falling). */
  grounded: boolean;
}

export interface MantlePlan {
  solid: Solid;
  to: Vec3;
  height: number;
  /** How far ahead the body would touch the ledge face. */
  distance: number;
  /** Only a crouched body fits on top. */
  crouched: boolean;
}

export interface ZipContact {
  line: Zipline;
  /** Distance travelled along the cable. */
  s: number;
  length: number;
}

const R = TUNING.halfWidth;

/** Runnable wall faces touching the player's sides, nearest first. */
export function findWalls(physics: PlayerPhysics, reach: number = TUNING.wallRunReach): WallContact[] {
  const p = physics.position;
  const candidates = physics.world.query(
    p.x - R - reach,
    p.y + 0.3,
    p.z - R - reach,
    p.x + R + reach,
    p.y + Math.min(physics.height, 1.4),
    p.z + R + reach,
  );
  const out: WallContact[] = [];
  for (const solid of candidates) {
    if (!solid.runnable) continue;
    // A wall has to cover the torso, not just clip the ankles or the head.
    if (solid.max.y < p.y + 1.0 || solid.min.y > p.y + 0.5) continue;
    const overlapZ = p.z > solid.min.z - 0.15 && p.z < solid.max.z + 0.15;
    const overlapX = p.x > solid.min.x - 0.15 && p.x < solid.max.x + 0.15;
    const consider = (gap: number, nx: number, nz: number, plane: number, overlap: boolean): void => {
      if (overlap && gap >= -0.08 && gap <= reach) out.push({ solid, nx, nz, gap, plane });
    };
    consider(p.x - R - solid.max.x, 1, 0, solid.max.x, overlapZ);
    consider(solid.min.x - (p.x + R), -1, 0, solid.min.x, overlapZ);
    consider(p.z - R - solid.max.z, 0, 1, solid.max.z, overlapX);
    consider(solid.min.z - (p.z + R), 0, -1, solid.min.z, overlapX);
  }
  return out.sort((a, b) => a.gap - b.gap);
}

/** Identifies a wall plane so the same surface cannot be run twice without touching ground. */
export const wallKey = (wall: { nx: number; nz: number; plane: number }): string =>
  `${wall.nx},${wall.nz},${wall.plane.toFixed(1)}`;

/** Nearest obstacle in front of the player that can be vaulted over (or onto). */
export function findVault(physics: PlayerPhysics, fx: number, fz: number, speed: number): VaultPlan | null {
  const p = physics.position;
  const maxDistance = TUNING.vaultReach + R + Math.min(speed, 12) * 0.09;
  let best: { solid: Solid; distance: number; exit: number; ox: number; oz: number } | null = null;

  // Probe at several heights and across the body width so narrow or off-centre obstacles register.
  for (const lateral of [0, -0.28, 0.28]) {
    const ox = p.x - fz * lateral;
    const oz = p.z + fx * lateral;
    for (const height of [0.45, 0.8, 1.15]) {
      const hit = physics.world.raycast(ox, p.y + height, oz, fx, 0, fz, maxDistance);
      if (hit && (!best || hit.distance < best.distance - 0.01)) {
        best = { solid: hit.solid, distance: hit.distance, exit: hit.exit, ox, oz };
      }
    }
  }
  if (!best || best.solid.noVault) return null;
  const solid = best.solid;
  const top = solid.max.y - p.y;
  if (top < TUNING.vaultMinHeight || top > TUNING.vaultMaxHeight) return null;

  // Room to swing the body over the obstacle.
  const overX = p.x + fx * (best.distance + 0.15);
  const overZ = p.z + fz * (best.distance + 0.15);
  if (!physics.isFree(overX, solid.max.y + 0.02, overZ, TUNING.crouchHeight)) return null;

  const depth = best.exit - best.distance;
  if (depth <= TUNING.vaultMaxDepth) {
    for (const margin of [R + 0.25, R + 0.6, R + 1.0]) {
      const x = p.x + fx * (best.exit + margin);
      const z = p.z + fz * (best.exit + margin);
      const floor = physics.findGround(x, solid.max.y - 0.05, z, solid.max.y - p.y + 3.5);
      if (floor && floor.top > p.y + 0.45) continue;
      const y = floor ? floor.top : p.y;
      if (!physics.isFree(x, y, z, TUNING.standHeight)) continue;
      return { solid, to: vec3(x, y, z), apexY: solid.max.y + 0.12, onto: false, grounded: floor !== null };
    }
    if (depth < 0.9) return null;
  }

  // Too deep to clear: hop up onto it instead.
  const x = p.x + fx * (best.distance + R + 0.3);
  const z = p.z + fz * (best.distance + R + 0.3);
  const y = solid.max.y;
  if (!physics.findGround(x, y + 0.001, z, 0.05)) return null;
  if (!physics.isFree(x, y, z, TUNING.crouchHeight)) return null;
  return { solid, to: vec3(x, y, z), apexY: y + 0.12, onto: true, grounded: true };
}

/** A ledge in the movement direction that the hands can reach. */
export function findMantle(physics: PlayerPhysics, fx: number, fz: number): MantlePlan | null {
  const p = physics.position;
  const reach = TUNING.mantleReach;
  const candidates = physics.world.query(
    Math.min(p.x, p.x + fx * reach) - R - 0.05,
    p.y + TUNING.mantleMinHeight,
    Math.min(p.z, p.z + fz * reach) - R - 0.05,
    Math.max(p.x, p.x + fx * reach) + R + 0.05,
    p.y + TUNING.mantleMaxHeight,
    Math.max(p.z, p.z + fz * reach) + R + 0.05,
  );

  let best: { solid: Solid; distance: number; normalShare: number } | null = null;
  for (const solid of candidates) {
    if (solid.noMantle) continue;
    const height = solid.max.y - p.y;
    if (height < TUNING.mantleMinHeight || height > TUNING.mantleMaxHeight) continue;
    // Distance until the body touches the box: ray against the box grown by the body half width.
    const hit = rayBox(
      p.x,
      0.5,
      p.z,
      fx,
      0,
      fz,
      { x: solid.min.x - R, y: 0, z: solid.min.z - R },
      { x: solid.max.x + R, y: 1, z: solid.max.z + R },
    );
    if (!hit || hit.exit < 0 || hit.enter > reach || hit.enter < -0.12) continue;
    // Which face is being approached decides how far forward clears the edge.
    const ex = p.x + fx * hit.enter;
    const ez = p.z + fz * hit.enter;
    const onXFace = Math.abs(ex - (solid.min.x - R)) < 0.02 || Math.abs(ex - (solid.max.x + R)) < 0.02;
    const onZFace = Math.abs(ez - (solid.min.z - R)) < 0.02 || Math.abs(ez - (solid.max.z + R)) < 0.02;
    const normalShare = onXFace && !onZFace ? Math.abs(fx) : onZFace && !onXFace ? Math.abs(fz) : 1;
    // Glancing approaches are not a grab.
    if (normalShare < 0.45) continue;
    if (!best || hit.enter < best.distance) best = { solid, distance: hit.enter, normalShare };
  }
  if (!best) return null;

  const solid = best.solid;
  const advance = Math.max(0, best.distance) + clamp((2 * R + 0.06) / best.normalShare, 0, 1.6);
  const x = p.x + fx * advance;
  const z = p.z + fz * advance;
  // A parapet sits on the very roof edge being grabbed: come up onto such a low lip rather than
  // refusing the grab because the body does not fit beside it at roof height.
  let y = solid.max.y;
  for (const lip of physics.world.query(x - R, y, z - R, x + R, y + TUNING.stepHeight, z + R)) {
    if (!lip.noMantle && lip.max.y - solid.max.y <= TUNING.stepHeight) y = Math.max(y, lip.max.y);
  }
  if (!physics.findGround(x, y + 0.001, z, 0.05)) return null;
  const standing = physics.isFree(x, y, z, TUNING.standHeight);
  if (!standing && !physics.isFree(x, y, z, TUNING.crouchHeight)) return null;
  // Nothing overhead between here and the top of the ledge.
  if (!physics.isFree(p.x, p.y, p.z, y - p.y + TUNING.crouchHeight)) return null;
  // Coming up onto a lip is a longer pull from further down, so also refuse one that would swing the
  // body through something beside the landing. A graze of a few centimetres does not count.
  if (y > solid.max.y) {
    const r = R - 0.1;
    for (const t of [0.25, 0.5, 0.75]) {
      const cx = p.x + (x - p.x) * t;
      const cz = p.z + (z - p.z) * t;
      if (physics.world.isBlocked(cx - r, y + TUNING.stepHeight, cz - r, cx + r, y + TUNING.crouchHeight, cz + r)) return null;
    }
  }
  return { solid, to: vec3(x, y, z), height: y - p.y, distance: Math.max(0, best.distance), crouched: !standing };
}

/** Closest cable within reach of the player's raised hands. */
export function findZipline(physics: PlayerPhysics, lines: readonly Zipline[]): ZipContact | null {
  const p = physics.position;
  const hx = p.x;
  const hy = p.y + TUNING.zipHang;
  const hz = p.z;
  let best: (ZipContact & { distance: number }) | null = null;
  for (const line of lines) {
    const dx = line.to.x - line.from.x;
    const dy = line.to.y - line.from.y;
    const dz = line.to.z - line.from.z;
    const length = Math.hypot(dx, dy, dz);
    if (length < 0.01) continue;
    const t = clamp(((hx - line.from.x) * dx + (hy - line.from.y) * dy + (hz - line.from.z) * dz) / (length * length), 0, 1);
    const distance = Math.hypot(hx - (line.from.x + dx * t), hy - (line.from.y + dy * t), hz - (line.from.z + dz * t));
    if (distance > TUNING.zipGrabRadius) continue;
    const s = t * length;
    if (s > length - 2.5) continue;
    if (!best || distance < best.distance) best = { line, s, length, distance };
  }
  return best;
}
