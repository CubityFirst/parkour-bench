/**
 * Parkour queries and planners.
 *
 * Nothing in this file moves the player. Each function inspects the collision world and
 * answers one question:
 *
 *  - `findWall`     is there a wall beside the player that can be run along?
 *  - `planMantle`   is there a ledge in front that the player can pull up onto?
 *  - `planVault`    is there a low, thin obstacle in front that can be vaulted?
 *
 * Mantles and vaults are returned as a `KinematicMove`: a short list of waypoints that
 * has already been validated against the collision world. The controller simply plays
 * the move back, which is what makes these actions reliable: a move either has a clear,
 * pre-checked path or it does not start at all.
 */
import { TUNING } from './Tuning.ts';
import { SolidFlags } from '../world/CollisionWorld.ts';
import type { CollisionWorld, RayHit, Solid } from '../world/CollisionWorld.ts';
import type { Body } from './PlayerPhysics.ts';

const R = TUNING.radius;

// ------------------------------------------------------------------------------ walls

export interface WallContact {
  solid: Solid;
  /** Outward face normal (points from the wall towards the player). */
  nx: number;
  nz: number;
  /** Distance from the player's centre to the wall face. */
  dist: number;
}

const wallScratch: Solid[] = [];
const wallResult: WallContact = { solid: null as unknown as Solid, nx: 0, nz: 0, dist: 0 };

/**
 * Nearest runnable wall face beside the point. A face only counts while the player's
 * centre is alongside it (not past its end), and the wall must cover the player's body.
 * When `requireNx/requireNz` are given, only faces with that normal are considered, which
 * lets an active wall run continue seamlessly across flush wall segments.
 *
 * The returned object is reused between calls; copy what you need.
 */
export function findWall(
  world: CollisionWorld,
  x: number,
  y: number,
  z: number,
  reach: number,
  requireNx = 0,
  requireNz = 0,
): WallContact | null {
  const range = R + reach;
  world.query(x - range, z - range, x + range, z + range, wallScratch);
  const constrained = requireNx !== 0 || requireNz !== 0;
  let found = false;
  let bestDist = Infinity;

  for (let i = 0; i < wallScratch.length; i++) {
    const s = wallScratch[i];
    if (s.flags & SolidFlags.NoWallRun) continue;
    // The wall has to cover the body from the shins to above the shoulders.
    if (s.minY > y + 0.55 || s.maxY < y + 1.45) continue;

    const insideX = x >= s.minX && x <= s.maxX;
    const insideZ = z >= s.minZ && z <= s.maxZ;
    if (insideX === insideZ) continue; // diagonal to a corner, or inside the box

    let nx = 0;
    let nz = 0;
    let dist: number;
    if (insideX) {
      if (z < s.minZ) {
        nz = -1;
        dist = s.minZ - z;
      } else {
        nz = 1;
        dist = z - s.maxZ;
      }
    } else if (x < s.minX) {
      nx = -1;
      dist = s.minX - x;
    } else {
      nx = 1;
      dist = x - s.maxX;
    }
    if (dist > range) continue;
    if (constrained && nx * requireNx + nz * requireNz < 0.99) continue;
    if (dist < bestDist) {
      bestDist = dist;
      found = true;
      wallResult.solid = s;
      wallResult.nx = nx;
      wallResult.nz = nz;
      wallResult.dist = dist;
    }
  }
  return found ? wallResult : null;
}

// ------------------------------------------------------------------- kinematic moves

export type MoveKind = 'vault' | 'mantle' | 'climb';

/**
 * Vertical easing per segment: 0 = linear, 1 = smoothstep, 2 = ease-out, 3 = ease-in.
 * Horizontal motion along a segment is always linear, so a move never stutters.
 */
export type SegmentEase = 0 | 1 | 2 | 3;

export interface KinematicMove {
  kind: MoveKind;
  px: number[];
  py: number[];
  pz: number[];
  /** Duration of the segment from waypoint i to i + 1. */
  dur: number[];
  ease: SegmentEase[];
  seg: number;
  t: number;
  elapsed: number;
  total: number;
  exitVx: number;
  exitVy: number;
  exitVz: number;
  /** Horizontal direction of travel, for the camera and the arms. */
  dirX: number;
  dirZ: number;
  /** Height gained (mantle) or obstacle height (vault). */
  rise: number;
}

function createMove(kind: MoveKind, dirX: number, dirZ: number, rise: number): KinematicMove {
  return {
    kind,
    px: [],
    py: [],
    pz: [],
    dur: [],
    ease: [],
    seg: 0,
    t: 0,
    elapsed: 0,
    total: 0,
    exitVx: 0,
    exitVy: 0,
    exitVz: 0,
    dirX,
    dirZ,
    rise,
  };
}

function pushPoint(m: KinematicMove, x: number, y: number, z: number): void {
  m.px.push(x);
  m.py.push(y);
  m.pz.push(z);
}

function pushSegment(m: KinematicMove, duration: number, ease: SegmentEase): void {
  m.dur.push(duration);
  m.ease.push(ease);
  m.total += duration;
}

/** Vertical easing of a move segment (see `SegmentEase`). */
export function easeY(ease: SegmentEase, k: number): number {
  if (ease === 1) return k * k * (3 - 2 * k);
  if (ease === 2) return 1 - (1 - k) * (1 - k);
  if (ease === 3) return k * k;
  return k;
}

/**
 * True when the tucked body can follow segments [from, to) of the move without touching
 * anything. The path is sampled exactly as the controller will play it back.
 */
function segmentsClear(world: CollisionWorld, m: KinematicMove, from: number, to: number): boolean {
  const rr = R - 0.004;
  const tuck = TUNING.heightCrouch;
  for (let i = from; i < to; i++) {
    const dx = m.px[i + 1] - m.px[i];
    const dy = m.py[i + 1] - m.py[i];
    const dz = m.pz[i + 1] - m.pz[i];
    const n = Math.max(3, Math.ceil(Math.hypot(dx, dy, dz) / 0.05));
    for (let j = 1; j <= n; j++) {
      const k = j / n;
      const y = m.py[i] + dy * easeY(m.ease[i], k);
      if (world.overlapCylinder(m.px[i] + dx * k, y, m.pz[i] + dz * k, rr, tuck, 0.002)) return false;
    }
  }
  return true;
}

// ----------------------------------------------------------------------------- mantle

const ledgeScratch: Solid[] = [];

/**
 * Looks for a ledge directly in front of the body (in direction dirX/dirZ) whose top is
 * between step height and `maxRise` above the feet, and plans a pull-up onto it.
 *
 * `predictClear` lets the caller skip the mantle when the current jump arc is about to
 * carry the feet over the edge anyway (so a clean jump is never interrupted).
 */
export function planMantle(
  world: CollisionWorld,
  b: Body,
  dirX: number,
  dirZ: number,
  entrySpeed: number,
  kind: MoveKind,
  maxRise: number = TUNING.mantleMaxHeight,
  predictClear = false,
): KinematicMove | null {
  const probe = R + TUNING.mantleProbe;
  world.query(b.x - probe, b.z - probe, b.x + probe, b.z + probe, ledgeScratch);
  const bodyTop = b.y + b.height;

  let wall: Solid | null = null;
  let wallDist = Infinity;
  let nx = 0;
  let nz = 0;

  for (let i = 0; i < ledgeScratch.length; i++) {
    const s = ledgeScratch[i];
    if (s.flags & SolidFlags.NoClimb) continue;
    // Must be something the body actually runs into, and higher than a step.
    if (s.maxY <= b.y + TUNING.stepHeight || s.minY >= bodyTop) continue;

    const insideX = b.x >= s.minX && b.x <= s.maxX;
    const insideZ = b.z >= s.minZ && b.z <= s.maxZ;
    if (insideX === insideZ) continue;

    let fx = 0;
    let fz = 0;
    let dist: number;
    if (insideX) {
      if (b.z < s.minZ) {
        fz = -1;
        dist = s.minZ - b.z;
      } else {
        fz = 1;
        dist = b.z - s.maxZ;
      }
    } else if (b.x < s.minX) {
      fx = -1;
      dist = s.minX - b.x;
    } else {
      fx = 1;
      dist = b.x - s.maxX;
    }
    if (dist > probe) continue;
    if (-(dirX * fx + dirZ * fz) < 0.45) continue; // not heading into this face
    if (dist < wallDist - 1e-6 || (Math.abs(dist - wallDist) <= 1e-6 && wall && s.maxY > wall.maxY)) {
      wall = s;
      wallDist = dist;
      nx = fx;
      nz = fz;
    }
  }
  if (!wall) return null;

  // Point on the wall face closest to the player, and the standing spot just behind it.
  const faceX = nx !== 0 ? (nx < 0 ? wall.minX : wall.maxX) : b.x;
  const faceZ = nz !== 0 ? (nz < 0 ? wall.minZ : wall.maxZ) : b.z;
  const inset = R + 0.08;
  const standX = faceX - nx * inset;
  const standZ = faceZ - nz * inset;

  // Resolve stacked geometry (e.g. a parapet sitting on the roof edge): climb to the
  // lowest surface on which a crouched body actually fits.
  let top = wall.maxY;
  for (let i = 0; ; i++) {
    const blocker = world.overlapCylinder(standX, top + 0.002, standZ, R, TUNING.heightCrouch);
    if (!blocker) break;
    if (i >= 4 || blocker.maxY <= top + 1e-6 || blocker.flags & SolidFlags.NoClimb) return null;
    top = blocker.maxY;
  }

  const rise = top - b.y;
  if (rise <= TUNING.stepHeight || rise > maxRise) return null;

  // There has to be something to stand on up there. A thin railing has nothing behind
  // it, and being pulled over a safety rail into the street is never what was meant.
  if (!world.groundBelow(standX, standZ, R - 1e-3, top + 0.01, 0.03)) return null;

  if (predictClear) {
    // If the jump arc clears the edge by itself within the probe distance, leave it alone.
    const into = -(b.vx * nx + b.vz * nz);
    if (into > 0.5) {
      const tHit = Math.max(0, wallDist - R) / into;
      const yPred = b.y + b.vy * tHit - 0.5 * TUNING.gravity * tHit * tHit;
      if (yPred >= top - 0.02) return null;
    }
  }

  // The body rises straight up while hugging the face: that column has to be clear.
  const hugX = faceX + nx * (R + 0.004);
  const hugZ = faceZ + nz * (R + 0.004);
  if (world.overlapCylinder(hugX, b.y + 0.02, hugZ, R - 0.004, rise + TUNING.heightCrouch)) return null;

  const m = createMove(kind, -nx, -nz, rise);
  const slow = kind === 'climb' ? 1.25 : 1;
  pushPoint(m, b.x, b.y, b.z);
  pushPoint(m, hugX, top + 0.03, hugZ);
  pushSegment(m, (0.09 + 0.17 * rise) * slow, rise < 0.8 ? 2 : 1);
  pushPoint(m, standX, top, standZ);
  pushSegment(m, 0.12 * slow, 1);

  if (!segmentsClear(world, m, 0, m.dur.length)) return null;

  // Small hops keep nearly all of the speed; a full pull-up costs about half.
  const keep = Math.max(0.42, 1 - 0.27 * rise);
  const exitSpeed = Math.min(9.5, Math.max(2.8, entrySpeed * keep));
  m.exitVx = -nx * exitSpeed;
  m.exitVz = -nz * exitSpeed;
  m.exitVy = 0;
  return m;
}

// ------------------------------------------------------------------------------ vault

const FEELERS = [0, 0.22, -0.22];

/**
 * Plans a vault over a low, thin obstacle in front of the body. Returns null when the
 * obstacle is too tall, too deep, backed by a wall, or when there is no room above it.
 */
export function planVault(
  world: CollisionWorld,
  b: Body,
  dirX: number,
  dirZ: number,
  speed: number,
): KinematicMove | null {
  const reach = R + TUNING.vaultReachBase + TUNING.vaultReachPerSpeed * speed;
  const bandLo = b.y + TUNING.vaultMinHeight;
  const bandHi = b.y + 0.8;
  const sideX = -dirZ;
  const sideZ = dirX;

  let hit: RayHit | null = null;
  for (const off of FEELERS) {
    const h = world.raycastXZ(b.x + sideX * off, b.z + sideZ * off, dirX, dirZ, reach, bandLo, bandHi);
    if (h && (!hit || h.dist < hit.dist)) hit = h;
  }
  if (!hit) return null;
  if (hit.solid.flags & SolidFlags.NoClimb) return null;
  const facing = -(dirX * hit.nx + dirZ * hit.nz);
  if (facing < 0.55) return null; // glancing approach

  // March across the top of the obstacle to find its far side and its highest point.
  const limitY = b.y + TUNING.vaultMaxHeight;
  const stepLen = 0.1;
  const maxU = hit.dist + TUNING.vaultMaxDepth;
  let peak = -Infinity;
  let uFar = -1;
  for (let u = hit.dist + 0.02; u <= maxU + stepLen; u += stepLen) {
    let obstacle = false;
    for (const off of FEELERS) {
      const px = b.x + sideX * off + dirX * u;
      const pz = b.z + sideZ * off + dirZ * u;
      // Anything taller than a vault in the way (a real wall)?
      if (world.pointColumnBlocked(px, pz, limitY + 0.02, limitY + 0.06)) return null;
      const top = world.surfaceHeightAt(px, pz, limitY + 0.02);
      if (top > b.y + TUNING.stepHeight) {
        obstacle = true;
        if (top > peak) peak = top;
      }
    }
    if (!obstacle) {
      uFar = u;
      break;
    }
  }
  if (uFar < 0) return null; // too deep: the caller may climb onto it instead
  const rise = peak - b.y;
  if (rise < TUNING.vaultMinHeight || rise > TUNING.vaultMaxHeight) return null;

  // Take-off and touch-down points keep the body a hand's width clear of the obstacle's
  // faces, measured square to the face so that diagonal approaches work too.
  const face = hit.solid;
  const square =
    hit.nx !== 0 ? (hit.nx < 0 ? face.minX - b.x : b.x - face.maxX) : hit.nz < 0 ? face.minZ - b.z : b.z - face.maxZ;
  const uA = Math.max(0, (square - R - 0.03) / facing);
  const uB = uFar + (R + 0.06) / facing;
  const overY = peak + 0.08;
  const v = Math.min(TUNING.vaultMaxSpeed, Math.max(TUNING.vaultMinSpeed, speed));

  const m = createMove('vault', dirX, dirZ, rise);
  pushPoint(m, b.x, b.y, b.z);
  pushPoint(m, b.x + dirX * uA, overY, b.z + dirZ * uA);
  pushSegment(m, Math.max(uA / v, 0.06 + 0.075 * (overY - b.y)), 2);
  pushPoint(m, b.x + dirX * uB, overY, b.z + dirZ * uB);
  pushSegment(m, (uB - uA) / v, 0);
  // The approach and the pass over the top must be completely clear for the tucked body.
  if (!segmentsClear(world, m, 0, 2)) return null;

  const exitSpeed = Math.min(TUNING.vaultMaxSpeed, v + TUNING.vaultExitBoost);
  m.exitVx = dirX * exitSpeed;
  m.exitVz = dirZ * exitSpeed;
  m.exitVy = -1.2;

  // Touch-down: carry the speed through a short falling arc onto the floor beyond the
  // obstacle. If there is no floor there (or no room), the move simply ends above the
  // far edge and normal physics takes over.
  const probeX = b.x + dirX * (uB + 0.3);
  const probeZ = b.z + dirZ * (uB + 0.3);
  const ground = world.groundBelow(probeX, probeZ, R - 1e-3, b.y + TUNING.stepHeight, TUNING.stepHeight + 1.1);
  if (ground) {
    const landY = ground.maxY;
    const fall = Math.max(0, overY - landY);
    const tDrop = Math.max(0.07, 0.72 * Math.sqrt((2 * fall) / TUNING.gravity));
    const uL = uB + v * tDrop;
    const landX = b.x + dirX * uL;
    const landZ = b.z + dirZ * uL;
    if (world.groundBelow(landX, landZ, R - 1e-3, landY + 0.01, 0.02) !== null) {
      pushPoint(m, landX, landY, landZ);
      pushSegment(m, tDrop, 3);
      if (segmentsClear(world, m, 2, 3)) {
        m.exitVy = 0;
      } else {
        // Something is in the way of the landing: end above the far edge instead.
        m.px.pop();
        m.py.pop();
        m.pz.pop();
        m.total -= m.dur.pop()!;
        m.ease.pop();
      }
    }
  }
  return m;
}
