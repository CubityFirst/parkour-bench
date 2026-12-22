/**
 * Geometry probes for parkour moves (wall run, vault, ledge climb, zipline) and the
 * scripted motion paths that carry the player through a vault or climb.
 */
import type { CollisionWorld } from '../world/CollisionWorld';
import type { Box, Solid, Vec3, Zipline } from '../world/types';
import { bodyBox } from './PlayerPhysics';
import { TUNING } from './tuning';

export interface WallContact {
  solid: Solid;
  /** Outward wall normal (axis aligned). */
  nx: number;
  nz: number;
  /** Player-centre coordinate that puts the body flush against the wall. */
  flush: number;
  axis: 'x' | 'z';
  /** Identifies this face so it can't be re-used before touching the ground. */
  key: string;
}

const DIRECTIONS = [
  { axis: 'x', sign: 1 },
  { axis: 'x', sign: -1 },
  { axis: 'z', sign: 1 },
  { axis: 'z', sign: -1 },
] as const;

/** Finds runnable wall faces within reach of the player's sides, nearest first. */
export function findWalls(world: CollisionWorld, pos: Vec3, reach: number): WallContact[] {
  const found: { contact: WallContact; gap: number }[] = [];
  const r = TUNING.radius;
  for (const { axis, sign } of DIRECTIONS) {
    const probe = bodyBox(pos, TUNING.standHeight);
    probe.minY = pos.y + 0.5;
    probe.maxY = pos.y + 1.3;
    if (axis === 'x') {
      if (sign > 0) probe.maxX += reach;
      else probe.minX -= reach;
    } else if (sign > 0) probe.maxZ += reach;
    else probe.minZ -= reach;

    for (const solid of world.query(probe)) {
      if (!solid.runnable) continue;
      const face =
        axis === 'x' ? (sign > 0 ? solid.minX : solid.maxX) : sign > 0 ? solid.minZ : solid.maxZ;
      const gap = (face - pos[axis]) * sign - r;
      if (gap < -0.02 || gap > reach) continue;
      found.push({
        gap,
        contact: {
          solid,
          axis,
          nx: axis === 'x' ? -sign : 0,
          nz: axis === 'z' ? -sign : 0,
          flush: face - sign * (r + 0.001),
          key: `${solid.id}:${axis}${sign}`,
        },
      });
    }
  }
  return found.sort((a, b) => a.gap - b.gap).map((f) => f.contact);
}

export interface ScriptedMove {
  kind: 'vault' | 'mantle';
  start: Vec3;
  end: Vec3;
  /** Highest feet position along the path. */
  peakY: number;
  duration: number;
  elapsed: number;
  /** Horizontal velocity restored when the move ends. */
  exitX: number;
  exitZ: number;
}

interface Ahead {
  solid: Solid;
  axis: 'x' | 'z';
  sign: 1 | -1;
  near: number;
  far: number;
  distance: number;
}

/** The nearest solid in front of the player, within `reach`, between two heights above the feet. */
function solidAhead(
  world: CollisionWorld,
  pos: Vec3,
  dirX: number,
  dirZ: number,
  reach: number,
  fromY: number,
  toY: number,
): Ahead | null {
  const axis: 'x' | 'z' = Math.abs(dirX) >= Math.abs(dirZ) ? 'x' : 'z';
  const sign: 1 | -1 = (axis === 'x' ? dirX : dirZ) >= 0 ? 1 : -1;
  const probe: Box = bodyBox(pos, TUNING.standHeight, TUNING.radius * 0.9);
  probe.minY = pos.y + fromY;
  probe.maxY = pos.y + toY;
  const hi = axis === 'x' ? 'maxX' : 'maxZ';
  const lo = axis === 'x' ? 'minX' : 'minZ';
  const front = pos[axis] + sign * TUNING.radius;
  if (sign > 0) probe[hi] = front + reach;
  else probe[lo] = front - reach;

  let best: Ahead | null = null;
  for (const solid of world.query(probe)) {
    const near = sign > 0 ? solid[lo] : solid[hi];
    const far = sign > 0 ? solid[hi] : solid[lo];
    const distance = (near - front) * sign;
    if (distance < -0.3) continue;
    // Among equally near solids the tallest one decides what is possible.
    if (
      !best ||
      distance < best.distance - 0.01 ||
      (distance < best.distance + 0.01 && solid.maxY > best.solid.maxY)
    ) {
      best = { solid, axis, sign, near, far, distance };
    }
  }
  return best;
}

/** Plans a vault over (or a hop up onto) a low obstacle directly ahead. */
export function planVault(
  world: CollisionWorld,
  pos: Vec3,
  dirX: number,
  dirZ: number,
  speed: number,
): ScriptedMove | null {
  const ahead = solidAhead(
    world,
    pos,
    dirX,
    dirZ,
    TUNING.vaultReach,
    TUNING.vaultMinRise,
    TUNING.standHeight,
  );
  if (!ahead) return null;
  const { solid, axis, sign, near, far } = ahead;
  const top = solid.maxY;
  const rise = top - pos.y;
  if (rise < TUNING.vaultMinRise || rise > TUNING.vaultMaxRise) return null;

  const depth = Math.abs(far - near);
  const over = depth <= TUNING.vaultMaxDepth;
  const end: Vec3 = { ...pos };
  end[axis] = over ? far + sign * (TUNING.radius + 0.25) : near + sign * (TUNING.radius + 0.15);
  end.y = over ? pos.y : top + 0.001;
  // The far side may be a step up onto something else.
  if (over && !world.isFree(bodyBox(end, TUNING.crouchHeight))) return null;

  // The whole corridor above the obstacle must be clear, so walls can never be vaulted through.
  const corridor = bodyBox({ x: pos.x, y: top + 0.01, z: pos.z }, TUNING.crouchHeight);
  const lo = axis === 'x' ? 'minX' : 'minZ';
  const hi = axis === 'x' ? 'maxX' : 'maxZ';
  corridor[lo] = Math.min(corridor[lo], end[axis] - TUNING.radius);
  corridor[hi] = Math.max(corridor[hi], end[axis] + TUNING.radius);
  if (!world.isFree(corridor)) return null;

  const distance = Math.abs(end[axis] - pos[axis]);
  const exit = Math.max(speed, TUNING.vaultExitSpeed);
  return {
    kind: over ? 'vault' : 'mantle',
    start: { ...pos },
    end,
    peakY: top + 0.06,
    duration: Math.max(0.26, Math.min(0.46, distance / Math.max(speed, 6.5))),
    elapsed: 0,
    exitX: axis === 'x' ? sign * exit : 0,
    exitZ: axis === 'z' ? sign * exit : 0,
  };
}

/** Plans a ledge catch: the player is in the air just below a rooftop or platform edge. */
export function planMantle(
  world: CollisionWorld,
  pos: Vec3,
  velY: number,
  dirX: number,
  dirZ: number,
  speed: number,
  maxRise: number = TUNING.mantleMaxRise,
): ScriptedMove | null {
  const ahead = solidAhead(
    world,
    pos,
    dirX,
    dirZ,
    TUNING.mantleReach,
    0.2,
    TUNING.mantleMaxRise,
  );
  if (!ahead) return null;
  const { solid, axis, sign, near } = ahead;
  const top = solid.maxY;
  const rise = top - pos.y;
  if (rise < 0.28 || rise > maxRise) return null;
  // Don't steal momentum from a jump that is about to clear the obstacle anyway.
  if (velY > 0 && (velY * velY) / (2 * TUNING.gravity) > rise + 0.12) return null;

  const end: Vec3 = { x: pos.x, y: top + 0.001, z: pos.z };
  end[axis] = near + sign * (TUNING.radius + 0.12);
  if (!world.isFree(bodyBox(end, TUNING.crouchHeight))) return null;
  const column = bodyBox(pos, TUNING.crouchHeight);
  column.maxY = top + TUNING.crouchHeight;
  if (!world.isFree(column)) return null;

  const exit = Math.max(3.8, speed * (rise < 1.1 ? 0.85 : 0.55));
  return {
    kind: 'mantle',
    start: { ...pos },
    end,
    peakY: top + 0.001,
    duration: 0.2 + Math.min(1, rise / TUNING.mantleMaxRise) * 0.3,
    elapsed: 0,
    exitX: axis === 'x' ? sign * exit : 0,
    exitZ: axis === 'z' ? sign * exit : 0,
  };
}

const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Writes the player's position along a vault or climb path into `out`. */
export function sampleMove(move: ScriptedMove, out: Vec3): void {
  const u = clamp01(move.elapsed / move.duration);
  const { start, end, peakY } = move;
  if (move.kind === 'vault') {
    const h = u;
    out.x = mix(start.x, end.x, h);
    out.z = mix(start.z, end.z, h);
    if (u < 0.28) out.y = mix(start.y, peakY, easeOut(u / 0.28));
    else if (u < 0.76) out.y = peakY;
    else out.y = mix(peakY, end.y, ((u - 0.76) / 0.24) ** 2);
  } else {
    // Up first, then forward, so the body never passes through the ledge.
    const up = easeOut(clamp01(u / 0.65));
    const forward = easeInOut(clamp01((u - 0.45) / 0.55));
    out.x = mix(start.x, end.x, forward);
    out.z = mix(start.z, end.z, forward);
    out.y = mix(start.y, peakY, up);
  }
}

export interface ZipGrab {
  zipline: Zipline;
  /** Parameter along the cable, 0 at the top anchor. */
  t: number;
}

export function zipLength(zipline: Zipline): number {
  const { from, to } = zipline;
  return Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
}

/** Looks for a cable within reach of the player's hands. */
export function findZipline(ziplines: readonly Zipline[], pos: Vec3, radius: number): ZipGrab | null {
  const hx = pos.x;
  const hy = pos.y + TUNING.zipHang;
  const hz = pos.z;
  for (const zipline of ziplines) {
    const { from, to } = zipline;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dz = to.z - from.z;
    const t = clamp01(((hx - from.x) * dx + (hy - from.y) * dy + (hz - from.z) * dz) / (dx * dx + dy * dy + dz * dz));
    if (t > 0.7) continue;
    const distance = Math.hypot(from.x + dx * t - hx, from.y + dy * t - hy, from.z + dz * t - hz);
    if (distance <= radius) return { zipline, t };
  }
  return null;
}
