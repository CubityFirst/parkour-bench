/**
 * Parkour detection and scripted traversal moves.
 *
 * Because every collider is an axis-aligned box, every wall face has a normal of
 * ±X or ±Z. Detection therefore works on faces:
 *  - findRunnableWall: a tall face beside the player, roughly parallel to the motion;
 *  - findVault:        a low obstacle (waist height) directly ahead with free space over it;
 *  - findLedge:        a platform top within reach ahead with room to stand on it.
 * Vaults and mantles are then played as short scripted paths (TraversalMove). Before a
 * move starts, every segment is checked against the world along the exact curve it plays
 * (pathClear), so it never passes through anything but its own obstacle and always ends in a
 * free spot. The own obstacle is exempt only on the way up: a late vault's rise cuts over its
 * front edge (up to about 0.6 m deep at the tallest vaultable obstacle, below the camera; see
 * the controller's startVault), and a mantle's climb can brush the ledge's edge (by a few
 * centimetres).
 */
import type * as THREE from 'three';
import { CONTACT_EPS, SurfaceFlag, type Collider, type CollisionWorld } from '../world/CollisionWorld';
import { fitsAt, TUNING, type KinematicBody } from './PlayerPhysics';

const list: Collider[] = [];
const pathList: Collider[] = [];

/**
 * How the feet height moves along a TraversalMove segment (x and z always move linearly):
 * 'out' rises fast then slows (1 - (1 - u)^2), 'in' falls slowly then fast (u^2), 'arch' is
 * linear plus a small hop of ARCH_HEIGHT * sin(pi * u).
 */
export type Ease = 'linear' | 'out' | 'in' | 'arch';
/** Height of the hop in the middle of an 'arch' segment (m). */
const ARCH_HEIGHT = 0.06;

function applyEase(e: Ease, t: number): number {
  switch (e) {
    case 'out':
      return 1 - (1 - t) * (1 - t);
    case 'in':
      return t * t;
    default:
      return t;
  }
}

/** Feet height at u (0..1) along a segment from height y0 to y1 with the given ease. */
function segmentY(ease: Ease, y0: number, y1: number, u: number): number {
  return y0 + (y1 - y0) * applyEase(ease, u) + (ease === 'arch' ? ARCH_HEIGHT * Math.sin(Math.PI * u) : 0);
}

/* ------------------------------------------------------------------------ */
/* Wall-run                                                                 */
/* ------------------------------------------------------------------------ */

export interface WallInfo {
  collider: Collider | null;
  /** Outward face normal (points from the wall toward the player). */
  nx: number;
  nz: number;
  /** Unit tangent along the wall, oriented with the player's motion. */
  tx: number;
  tz: number;
  /** -1 wall on the player's left, +1 on the right. */
  side: -1 | 1;
  /** Identifies the wall plane, so coplanar boxes count as one wall for lockouts. */
  planeKey: string;
  distance: number;
  /** |cos| between the motion and the wall tangent. */
  alignment: number;
}

export function createWallInfo(): WallInfo {
  return { collider: null, nx: 0, nz: 0, tx: 0, tz: 0, side: 1, planeKey: '', distance: 0, alignment: 0 };
}

export function copyWallInfo(from: WallInfo, to: WallInfo): void {
  to.collider = from.collider;
  to.nx = from.nx;
  to.nz = from.nz;
  to.tx = from.tx;
  to.tz = from.tz;
  to.side = from.side;
  to.planeKey = from.planeKey;
  to.distance = from.distance;
  to.alignment = from.alignment;
}

/**
 * Finds a runnable wall beside the body for motion direction (dirX, dirZ) (unit, horizontal).
 * A wall qualifies when it is tall enough to cover the body, within `wallProbe` of the
 * player's side, spans the player's centre along the tangent, and the motion is within
 * ~60 degrees of parallel. Locked wall planes (already used this jump) are skipped.
 * To start a run, a wall not marked as a run wall must rise well above the head, so jumping
 * past a box (an HVAC unit) never starts a pointless micro-run. `continuing` (the wall the
 * runner is already on) restricts the search to that wall's facing; the wall then only has
 * to cover the body, as for marked run walls.
 */
export function findRunnableWall(
  world: CollisionWorld,
  body: KinematicBody,
  dirX: number,
  dirZ: number,
  out: WallInfo,
  locked: ReadonlySet<string> | null,
  continuing?: { nx: number; nz: number },
): boolean {
  const p = body.pos;
  const r = body.radius;
  const probe = Math.max(TUNING.wallProbe, TUNING.wallMagnetProbe);
  world.query(
    p.x - r - probe,
    p.y + 0.3,
    p.z - r - probe,
    p.x + r + probe,
    p.y + body.height - 0.2,
    p.z + r + probe,
    list,
  );
  let found = false;
  let bestDist = Infinity;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (c.flags & SurfaceFlag.NoWallRun) continue;
    const runWall = (c.flags & SurfaceFlag.WallRun) !== 0;
    // Tall enough to cover the body: from at most knee height to at least head-ish height
    // (clearly above the head to start a run on a wall that is not a marked run wall).
    const minTop = runWall || continuing ? p.y + 1.3 : p.y + body.height + TUNING.wallRunPlainHeadroom;
    if (c.min[1] > p.y + 0.5 || c.max[1] < minTop) continue;
    // Marked run walls catch the player from further away (the run then pulls them in).
    const reach = runWall ? TUNING.wallMagnetProbe : TUNING.wallProbe;
    for (let face = 0; face < 4; face++) {
      let nx = 0;
      let nz = 0;
      let dist = 0;
      if (face === 0) {
        // Wall on the -X side of the player; its +X face points at us.
        dist = p.x - r - c.max[0];
        nx = 1;
      } else if (face === 1) {
        dist = c.min[0] - (p.x + r);
        nx = -1;
      } else if (face === 2) {
        dist = p.z - r - c.max[2];
        nz = 1;
      } else {
        dist = c.min[2] - (p.z + r);
        nz = -1;
      }
      if (dist < -CONTACT_EPS * 10 || dist > reach) continue;
      // The player's centre must be within the wall's extent along the tangent.
      if (nx !== 0) {
        if (p.z < c.min[2] - 0.05 || p.z > c.max[2] + 0.05) continue;
      } else if (p.x < c.min[0] - 0.05 || p.x > c.max[0] + 0.05) continue;
      if (continuing && (continuing.nx !== nx || continuing.nz !== nz)) continue;
      // Tangent oriented with the motion.
      let tx = -nz;
      let tz = nx;
      let dot = dirX * tx + dirZ * tz;
      if (dot < 0) {
        tx = -tx;
        tz = -tz;
        dot = -dot;
      }
      if (dot < TUNING.wallRunMinAlign) continue;
      const planeCoord = nx !== 0 ? (nx > 0 ? c.max[0] : c.min[0]) : nz > 0 ? c.max[2] : c.min[2];
      const key = `${nx !== 0 ? 'x' : 'z'}${nx + nz > 0 ? '+' : '-'}${planeCoord.toFixed(2)}`;
      if (locked && locked.has(key)) continue;
      if (dist < bestDist) {
        bestDist = dist;
        found = true;
        out.collider = c;
        out.nx = nx;
        out.nz = nz;
        out.tx = tx;
        out.tz = tz;
        // Right vector of the motion is (-dirZ, dirX); the wall lies toward -n.
        out.side = -nx * -dirZ + -nz * dirX > 0 ? 1 : -1;
        out.planeKey = key;
        out.distance = Math.max(0, dist);
        out.alignment = dot;
      }
    }
  }
  return found;
}

/* ------------------------------------------------------------------------ */
/* Ledges and vaults                                                        */
/* ------------------------------------------------------------------------ */

export interface LedgeInfo {
  collider: Collider | null;
  /** Height of the top surface. */
  topY: number;
  /** Axis (0 = X, 2 = Z) and sign of the climb direction. */
  axis: 0 | 2;
  sign: 1 | -1;
  /** Coordinate of the face along `axis`. */
  face: number;
  /** Feet target on top. */
  targetX: number;
  targetZ: number;
}

export function createLedgeInfo(): LedgeInfo {
  return { collider: null, topY: 0, axis: 0, sign: 1, face: 0, targetX: 0, targetZ: 0 };
}

/** Scratch points of the mantle path checked by findLedge: the hang point and the target on top. */
const ledgeFrom = { x: 0, y: 0, z: 0 };
const ledgeTo = { x: 0, y: 0, z: 0 };

function dominantAxis(fx: number, fz: number): { axis: 0 | 2; sign: 1 | -1 } {
  if (Math.abs(fx) >= Math.abs(fz)) return { axis: 0, sign: fx >= 0 ? 1 : -1 };
  return { axis: 2, sign: fz >= 0 ? 1 : -1 };
}

/**
 * Finds a ledge ahead (facing direction fx, fz) whose top is between minRise and
 * maxRise above the feet, deep enough to stand on, with room for the body on top
 * and nothing overhead or in the way along the climb.
 */
export function findLedge(
  world: CollisionWorld,
  body: KinematicBody,
  fx: number,
  fz: number,
  minRise: number,
  maxRise: number,
  reach: number,
  out: LedgeInfo,
): boolean {
  const p = body.pos;
  const r = body.radius;
  const { axis, sign } = dominantAxis(fx, fz);
  // The facing must actually point at the face (not just along the dominant axis).
  const facing = axis === 0 ? Math.abs(fx) : Math.abs(fz);
  if (facing < 0.55) return false;
  const along = axis === 0 ? p.x : p.z;
  const other = axis === 0 ? p.z : p.x;
  const front = along + sign * r;
  const lo = sign > 0 ? front - 0.05 : front - reach;
  const hi = sign > 0 ? front + reach : front + 0.05;
  if (axis === 0) world.query(lo, p.y + minRise - 0.05, other - r, hi, p.y + maxRise + 0.05, other + r, list);
  else world.query(other - r, p.y + minRise - 0.05, lo, other + r, p.y + maxRise + 0.05, hi, list);

  let found = false;
  let bestDist = Infinity;
  const crouchH = TUNING.crouchHeight;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (c.flags & SurfaceFlag.NoMantle) continue;
    const top = c.max[1];
    const rise = top - p.y;
    if (rise < minRise || rise > maxRise) continue;
    const near = sign > 0 ? c.min[axis] : c.max[axis];
    const dist = (near - front) * sign;
    if (dist < -0.05 || dist > reach) continue;
    const depth = c.max[axis] - c.min[axis];
    if (depth < TUNING.mantleMinDepth) continue;
    // The ledge must be under the player's hands (centre within the face extent).
    const oAxis = axis === 0 ? 2 : 0;
    if (other < c.min[oAxis] - 0.1 || other > c.max[oAxis] + 0.1) continue;
    const inset = Math.min(r + 0.3, depth * 0.5);
    const targetAlong = near + sign * inset;
    const tx = axis === 0 ? targetAlong : p.x;
    const tz = axis === 0 ? p.z : targetAlong;
    const y = top + 0.002;
    // Room on top for at least a crouch (the mantle ends crouched if standing does not fit).
    if (!fitsAt(world, tx, y, tz, r, crouchH)) continue;
    // Room to pull up: the body raised to the ledge height in front of the face.
    const hangAlong = near - sign * (r + 0.01);
    const hx = axis === 0 ? hangAlong : p.x;
    const hz = axis === 0 ? p.z : hangAlong;
    if (!fitsAt(world, hx, y, hz, r, crouchH)) continue;
    // And a clear path between the two (startMantle's pull-over): a parapet standing on the edge
    // leaves room in front of it and behind it, but the pull-up would pass straight through it.
    ledgeFrom.x = hx;
    ledgeFrom.y = top + 0.03;
    ledgeFrom.z = hz;
    ledgeTo.x = tx;
    ledgeTo.y = y;
    ledgeTo.z = tz;
    if (!pathClear(world, ledgeFrom, ledgeTo, r, crouchH, 'linear')) continue;
    // And the climb from where the body is now up to that hang point (startMantle's first
    // segment): only the ledge itself may be touched on the way, not a parapet beside the corner.
    if (!pathClear(world, p, ledgeFrom, r, crouchH, 'out', c)) continue;
    if (dist < bestDist) {
      bestDist = dist;
      found = true;
      out.collider = c;
      out.topY = top;
      out.axis = axis;
      out.sign = sign;
      out.face = near;
      out.targetX = tx;
      out.targetZ = tz;
    }
  }
  return found;
}

export interface VaultInfo {
  collider: Collider | null;
  axis: 0 | 2;
  sign: 1 | -1;
  topY: number;
  near: number;
  far: number;
  /** 'over' clears the obstacle, 'onto' lands on top of a deep one. */
  kind: 'over' | 'onto';
  /** Floor height behind the obstacle (over-vaults) or null when it drops into a gap. */
  landY: number | null;
}

export function createVaultInfo(): VaultInfo {
  return { collider: null, axis: 0, sign: 1, topY: 0, near: 0, far: 0, kind: 'over', landY: null };
}

/**
 * Finds a vaultable obstacle directly ahead: its top between vaultMinRise and
 * vaultMaxRise above the feet, standing on the floor (not an overhead duct), with
 * free space over it for the tucked body. Tall walls never qualify, so you cannot
 * vault "through" a wall. `exclude` skips one collider as a candidate (it still blocks space).
 */
export function findVault(
  world: CollisionWorld,
  body: KinematicBody,
  fx: number,
  fz: number,
  out: VaultInfo,
  exclude: Collider | null = null,
): boolean {
  const p = body.pos;
  const r = body.radius;
  const { axis, sign } = dominantAxis(fx, fz);
  const facing = axis === 0 ? Math.abs(fx) : Math.abs(fz);
  if (facing < 0.55) return false;
  const along = axis === 0 ? p.x : p.z;
  const other = axis === 0 ? p.z : p.x;
  const front = along + sign * r;
  const reach = TUNING.vaultReach;
  const lo = sign > 0 ? front - 0.05 : front - reach;
  const hi = sign > 0 ? front + reach : front + 0.05;
  if (axis === 0) world.query(lo, p.y - 0.1, other - r, hi, p.y + TUNING.vaultMaxRise + 0.05, other + r, list);
  else world.query(other - r, p.y - 0.1, lo, other + r, p.y + TUNING.vaultMaxRise + 0.05, hi, list);

  const oAxis = axis === 0 ? 2 : 0;
  const crouchH = TUNING.crouchHeight;
  let found = false;
  let bestDist = Infinity;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (c === exclude || c.flags & SurfaceFlag.NoVault) continue;
    const top = c.max[1];
    const rise = top - p.y;
    if (rise < TUNING.vaultMinRise || rise > TUNING.vaultMaxRise) continue;
    // Must rest near the feet (a floor obstacle), not hang overhead.
    if (c.min[1] > p.y + 0.35) continue;
    const near = sign > 0 ? c.min[axis] : c.max[axis];
    const far = sign > 0 ? c.max[axis] : c.min[axis];
    const dist = (near - front) * sign;
    if (dist < -0.05 || dist > reach) continue;
    if (other < c.min[oAxis] - 0.15 || other > c.max[oAxis] + 0.15) continue;
    const clearY = top + 0.06;
    const at = (a: number, y: number, h: number) =>
      axis === 0 ? fitsAt(world, a, y, other, r, h) : fitsAt(world, other, y, a, r, h);

    // Path start: body raised to clearance height right where it stands and in front of the face.
    if (!at(along, clearY, crouchH) || !at(near - sign * (r + 0.01), clearY, crouchH)) continue;

    let kind: 'over' | 'onto' | null = null;
    let landY: number | null = null;
    const depth = Math.abs(far - near);
    if (depth <= TUNING.vaultMaxDepth) {
      const exitAlong = far + sign * (r + 0.05);
      const mid = (near + far) * 0.5;
      if (at(mid, clearY, crouchH) && at(exitAlong, clearY, crouchH)) {
        kind = 'over';
        const ex = axis === 0 ? exitAlong : other;
        const ez = axis === 0 ? other : exitAlong;
        landY = world.floorBelow(ex, ez, r * 0.95, top + 0.05, 1.6);
        if (landY !== null && !fitsAt(world, ex, landY + 0.002, ez, r, crouchH)) landY = null;
      }
    }
    if (!kind) {
      // Deep or blocked behind: step up onto the top instead.
      const onto = near + sign * Math.min(r + 0.35, depth * 0.5);
      if (at(onto, top + 0.002, crouchH)) kind = 'onto';
    }
    if (!kind) continue;
    if (dist < bestDist) {
      bestDist = dist;
      found = true;
      out.collider = c;
      out.axis = axis;
      out.sign = sign;
      out.topY = top;
      out.near = near;
      out.far = far;
      out.kind = kind;
      out.landY = landY;
    }
  }
  return found;
}

/**
 * True if the body (radius r, height h, feet on the path) can follow a TraversalMove segment from
 * feet position `from` to `to` with the given ease without touching anything other than `ignore`.
 * The test is exact for the curve the move plays (see segmentY): x and z move linearly, so the
 * stretch of the segment over which the body's footprint overlaps a collider's is one interval of
 * u, and over that stretch the feet height spans the range between its values at the two ends
 * (y is monotone in u for 'linear', 'in' and 'out'; an 'arch' is concave, so its crest is added
 * when it lies inside the stretch). Touching (within CONTACT_EPS) does not count.
 */
export function pathClear(
  world: CollisionWorld,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  r: number,
  h: number,
  ease: Ease,
  ignore: Collider | null = null,
): boolean {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const dy = to.y - from.y;
  const top = Math.max(from.y, to.y) + (ease === 'arch' ? ARCH_HEIGHT : 0) + h;
  world.query(
    Math.min(from.x, to.x) - r,
    Math.min(from.y, to.y),
    Math.min(from.z, to.z) - r,
    Math.max(from.x, to.x) + r,
    top,
    Math.max(from.z, to.z) + r,
    pathList,
  );
  for (let i = 0; i < pathList.length; i++) {
    const c = pathList[i];
    if (c === ignore) continue;
    // The stretch [u0, u1] over which the footprints overlap on both x and z.
    let u0 = 0;
    let u1 = 1;
    for (let a = 0; a <= 2 && u0 < u1; a += 2) {
      const p0 = a === 0 ? from.x : from.z;
      const d = a === 0 ? dx : dz;
      const lo = c.min[a] - r + CONTACT_EPS;
      const hi = c.max[a] + r - CONTACT_EPS;
      if (Math.abs(d) < 1e-9) {
        if (p0 <= lo || p0 >= hi) u1 = u0;
      } else {
        const ua = (lo - p0) / d;
        const ub = (hi - p0) / d;
        u0 = Math.max(u0, Math.min(ua, ub));
        u1 = Math.min(u1, Math.max(ua, ub));
      }
    }
    if (u0 >= u1) continue;
    // The feet height over that stretch.
    let yLo = segmentY(ease, from.y, to.y, u0);
    let yHi = segmentY(ease, from.y, to.y, u1);
    if (yLo > yHi) {
      const t = yLo;
      yLo = yHi;
      yHi = t;
    }
    if (ease === 'arch') {
      // The crest, where the slope dy + pi * ARCH_HEIGHT * cos(pi * u) is zero.
      const k = -dy / (Math.PI * ARCH_HEIGHT);
      if (k > -1 && k < 1) {
        const uc = Math.acos(k) / Math.PI;
        if (uc > u0 && uc < u1) yHi = Math.max(yHi, segmentY(ease, from.y, to.y, uc));
      }
    }
    if (yLo < c.max[1] - CONTACT_EPS && yHi + h > c.min[1] + CONTACT_EPS) return false;
  }
  return true;
}

/* ------------------------------------------------------------------------ */
/* Scripted traversal path                                                  */
/* ------------------------------------------------------------------------ */

interface Segment {
  duration: number;
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  ease: Ease;
}

/**
 * A short scripted movement (vault, mantle): piecewise segments, linear in XZ,
 * eased in Y. Every segment is checked with pathClear before the move starts, so it
 * is applied without collision checks; the controller hands back to physics at the end.
 */
export class TraversalMove {
  time = 0;
  duration = 0;
  /** Velocity handed back to the physics when the move ends. */
  readonly exitVel = { x: 0, y: 0, z: 0 };
  /** Whether the move ends standing on a floor (else airborne). */
  endGrounded = true;
  private readonly segments: Segment[] = [];
  private count = 0;
  private cx = 0;
  private cy = 0;
  private cz = 0;

  /** Starts a new path at the feet position (x, y, z). */
  begin(x: number, y: number, z: number): void {
    this.time = 0;
    this.duration = 0;
    this.count = 0;
    this.cx = x;
    this.cy = y;
    this.cz = z;
  }

  /** Appends a segment from the current end point to (x, y, z). */
  to(x: number, y: number, z: number, duration: number, ease: Ease): void {
    let s = this.segments[this.count];
    if (!s) {
      s = { duration: 0, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, ease: 'linear' };
      this.segments.push(s);
    }
    s.duration = Math.max(1e-3, duration);
    s.x0 = this.cx;
    s.y0 = this.cy;
    s.z0 = this.cz;
    s.x1 = x;
    s.y1 = y;
    s.z1 = z;
    s.ease = ease;
    this.count++;
    this.duration += s.duration;
    this.cx = x;
    this.cy = y;
    this.cz = z;
  }

  /** 0..1 progress. */
  get progress(): number {
    return this.duration > 0 ? Math.min(1, this.time / this.duration) : 1;
  }

  sample(t: number, out: THREE.Vector3): void {
    let acc = 0;
    for (let i = 0; i < this.count; i++) {
      const s = this.segments[i];
      if (t <= acc + s.duration || i === this.count - 1) {
        const u = Math.min(1, Math.max(0, (t - acc) / s.duration));
        out.x = s.x0 + (s.x1 - s.x0) * u;
        out.z = s.z0 + (s.z1 - s.z0) * u;
        out.y = segmentY(s.ease, s.y0, s.y1, u);
        return;
      }
      acc += s.duration;
    }
    out.set(this.cx, this.cy, this.cz);
  }
}

/* ---------------------------------------------------------------------- */
/* Ziplines                                                               */
/* ---------------------------------------------------------------------- */

/** A straight cable from a high anchor to a low one, with precomputed direction. */
export class Zipline {
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
  /** Unit direction from start to end. */
  readonly dx: number;
  readonly dy: number;
  readonly dz: number;
  readonly length: number;
  /** sin of the downhill angle (> 0 when the end is lower). */
  readonly slopeSin: number;

  constructor(start: readonly [number, number, number], end: readonly [number, number, number]) {
    this.sx = start[0];
    this.sy = start[1];
    this.sz = start[2];
    const ex = end[0] - start[0];
    const ey = end[1] - start[1];
    const ez = end[2] - start[2];
    this.length = Math.hypot(ex, ey, ez);
    this.dx = ex / this.length;
    this.dy = ey / this.length;
    this.dz = ez / this.length;
    this.slopeSin = -this.dy;
  }

  /** Distance along the cable of the point closest to (x, y, z), clamped to the cable. */
  closestParam(x: number, y: number, z: number): number {
    const t = (x - this.sx) * this.dx + (y - this.sy) * this.dy + (z - this.sz) * this.dz;
    return Math.max(0, Math.min(this.length, t));
  }

  pointX(s: number): number {
    return this.sx + this.dx * s;
  }

  pointY(s: number): number {
    return this.sy + this.dy * s;
  }

  pointZ(s: number): number {
    return this.sz + this.dz * s;
  }
}
