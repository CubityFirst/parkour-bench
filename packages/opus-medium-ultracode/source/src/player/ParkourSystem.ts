/**
 * Geometry queries for parkour moves: wall-run surfaces, vault targets, mantle ledges and
 * zipline attachment. These are pure functions over the CollisionWorld so the controller's
 * state machine stays readable.
 */
import { CollisionWorld, boxAt, type Collider } from '../world/CollisionWorld';
import { PHYS } from './PlayerPhysics';

export interface WallRunCandidate {
  collider: Collider;
  /** Unit wall normal (points from the wall toward the player), axis aligned. */
  nx: number;
  nz: number;
  /** Unit direction along the wall in the direction of travel. */
  tx: number;
  tz: number;
  /** +1 if the wall is on the player's right side, -1 if on the left. */
  side: number;
}

export interface VaultPlan {
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  /** Feet height at the top of the arc. */
  peakY: number;
  dirX: number;
  dirZ: number;
}

export interface MantlePlan {
  startX: number;
  startY: number;
  startZ: number;
  endX: number;
  endY: number;
  endZ: number;
  dirX: number;
  dirZ: number;
}

export interface Zipline {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
}

const tmp: Collider[] = [];

/**
 * Looks for a wall-run surface beside the player. Only colliders tagged `wallRun` qualify,
 * the wall must be tall enough to plant feet on, and the player must be travelling mostly
 * parallel to it.
 */
export function findWallRun(world: CollisionWorld, x: number, y: number, z: number, vx: number, vz: number, excludeId: number): WallRunCandidate | null {
  const speed = Math.hypot(vx, vz);
  if (speed < 0.1) return null;
  const dx = vx / speed;
  const dz = vz / speed;
  const r = PHYS.RADIUS;
  const p = PHYS.WALLRUN_PROBE;
  // Probe the four axis directions; pick the best parallel candidate.
  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  let best: WallRunCandidate | null = null;
  let bestPar = 0;
  for (const [ox, oz] of dirs) {
    // The probe is a thin slab just outside the player box on that side.
    const minX = ox > 0 ? x + r : ox < 0 ? x - r - p : x - r * 0.5;
    const maxX = ox > 0 ? x + r + p : ox < 0 ? x - r : x + r * 0.5;
    const minZ = oz > 0 ? z + r : oz < 0 ? z - r - p : z - r * 0.5;
    const maxZ = oz > 0 ? z + r + p : oz < 0 ? z - r : z + r * 0.5;
    const hits = world.query({ minX, maxX, minZ, maxZ, minY: y + 0.4, maxY: y + 1.5 }, tmp);
    for (const c of hits) {
      if (!c.tags.wallRun || c.id === excludeId) continue;
      if (c.maxY < y + 1.6) continue;
      const nx = -ox;
      const nz = -oz;
      const face = c.tags.wallRunNormal;
      if (face && (face.x !== nx || face.z !== nz)) continue;
      // Travel must be mostly along the wall, not into it.
      const into = dx * ox + dz * oz;
      const par = Math.abs(dx * oz - dz * ox); // |cross| = parallel component
      if (into > 0.75 || par < 0.6) continue;
      if (par > bestPar) {
        // Tangent along the wall in the travel direction.
        // Wall on ±X runs along Z, wall on ±Z runs along X.
        const tx = oz !== 0 ? Math.sign(dx) || 1 : 0;
        const tz = ox !== 0 ? Math.sign(dz) || 1 : 0;
        // Right-hand vector of the travel direction (dx,dz) is (-dz, dx).
        const rightX = -dz;
        const rightZ = dx;
        const side = rightX * ox + rightZ * oz > 0 ? 1 : -1;
        best = { collider: c, nx, nz, tx, tz, side };
        bestPar = par;
      }
    }
  }
  return best;
}

/** Is the wall still beside us during a wall run? */
export function wallStillThere(world: CollisionWorld, x: number, y: number, z: number, nx: number, nz: number, id: number): boolean {
  const r = PHYS.RADIUS;
  const p = PHYS.WALLRUN_PROBE + 0.1;
  const ox = -nx;
  const oz = -nz;
  const minX = ox > 0 ? x + r : ox < 0 ? x - r - p : x - r * 0.4;
  const maxX = ox > 0 ? x + r + p : ox < 0 ? x - r : x + r * 0.4;
  const minZ = oz > 0 ? z + r : oz < 0 ? z - r - p : z - r * 0.4;
  const maxZ = oz > 0 ? z + r + p : oz < 0 ? z - r : z + r * 0.4;
  const hits = world.query({ minX, maxX, minZ, maxZ, minY: y + 0.3, maxY: y + 1.5 }, tmp);
  return hits.some((c) => c.id === id);
}

/** Distance along a horizontal ray (ox,oz)+t*(dx,dz) to the near face of a collider's XZ rectangle. */
function rayEnterExit(c: Collider, ox: number, oz: number, dx: number, dz: number): [number, number] | null {
  let tmin = -Infinity;
  let tmax = Infinity;
  const slab = (o: number, d: number, lo: number, hi: number): boolean => {
    if (Math.abs(d) < 1e-6) return o > lo && o < hi;
    let t1 = (lo - o) / d;
    let t2 = (hi - o) / d;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    return tmin <= tmax;
  };
  if (!slab(ox, dx, c.minX, c.maxX)) return null;
  if (!slab(oz, dz, c.minZ, c.maxZ)) return null;
  return [tmin, tmax];
}

/**
 * Snap a facing direction to the dominant axis. Level geometry is axis aligned, so vaults
 * and mantles look and behave best when they move perpendicular to the obstacle face.
 */
function snapAxis(dx: number, dz: number): [number, number] {
  return Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
}

/**
 * Plans a vault over a low obstacle directly ahead. Fails (returns null) for tall walls,
 * deep platforms (those are climbed instead) or if there is no room to pass over / land.
 */
export function planVault(world: CollisionWorld, x: number, y: number, z: number, fdx: number, fdz: number): VaultPlan | null {
  const r = PHYS.RADIUS;
  const [dx, dz] = snapAxis(fdx, fdz);
  if (dx === 0 && dz === 0) return null;
  // Allow up to ~35° off-axis approach.
  if (Math.abs(fdx * dx + fdz * dz) < 0.8) return null;
  const reach = PHYS.VAULT_REACH;
  const minX = Math.min(x - r * 0.8, x + dx * (r + reach)) + (dx === 0 ? 0 : 0);
  const maxX = Math.max(x + r * 0.8, x + dx * (r + reach));
  const minZ = Math.min(z - r * 0.8, z + dz * (r + reach));
  const maxZ = Math.max(z + r * 0.8, z + dz * (r + reach));
  const hits = world.query({ minX, maxX, minZ, maxZ, minY: y + 0.1, maxY: y + PHYS.STAND_HEIGHT }, []);
  if (hits.length === 0 || hits.some((c) => c.tags.noClimb)) return null;

  // The obstacle top is the highest thing in the probe; it must be vault-sized.
  let top = -Infinity;
  for (const c of hits) top = Math.max(top, c.maxY);
  const h = top - y;
  if (h < PHYS.VAULT_MIN_HEIGHT || h > PHYS.VAULT_MAX_HEIGHT) return null;

  // Far side of the obstacle group along the vault direction.
  let near = Infinity;
  let far = -Infinity;
  for (const c of hits) {
    const t = rayEnterExit(c, x, z, dx, dz);
    if (!t) continue;
    near = Math.min(near, t[0]);
    far = Math.max(far, t[1]);
  }
  if (!Number.isFinite(far)) return null;
  if (near > r + reach) return null;
  if (far - Math.max(near, 0) > PHYS.VAULT_MAX_DEPTH) return null;

  const endDist = far + r + 0.15;
  const ex = x + dx * endDist;
  const ez = z + dz * endDist;

  // Clearance: a low-profile box sweeping over the obstacle top must be free.
  const sweep = {
    minX: Math.min(x, ex) - r * 0.9,
    maxX: Math.max(x, ex) + r * 0.9,
    minZ: Math.min(z, ez) - r * 0.9,
    maxZ: Math.max(z, ez) + r * 0.9,
    minY: top + 0.05,
    maxY: top + 0.12 + PHYS.STAND_HEIGHT,
  };
  if (world.blocked(sweep)) return null;

  // Landing: find floor below the landing spot (may be lower — vaulting off a ledge is allowed).
  // Landing must have floor within a short drop — never vault a parapet into the void.
  const ground = world.groundBelow(ex - r, ex + r, ez - r, ez + r, top, 2.5);
  if (!ground) return null;
  const ey = ground.y + 1e-4;
  if (world.blocked(boxAt(ex, ey + 0.01, ez, r, PHYS.STAND_HEIGHT))) return null;

  return { startX: x, startY: y, startZ: z, endX: ex, endY: ey, endZ: ez, peakY: top + 0.12, dirX: dx, dirZ: dz };
}

/**
 * Plans a mantle onto a ledge in front of the player whose top is within arm reach.
 * `requireClose` restricts it to ledges whose face is within MANTLE_REACH.
 */
export function planMantle(world: CollisionWorld, x: number, y: number, z: number, fdx: number, fdz: number, height: number): MantlePlan | null {
  const r = PHYS.RADIUS;
  const [dx, dz] = snapAxis(fdx, fdz);
  if (dx === 0 && dz === 0) return null;
  if (Math.abs(fdx * dx + fdz * dz) < 0.6) return null;
  const reach = PHYS.MANTLE_REACH;
  const probe = {
    minX: Math.min(x - r * 0.7, x + dx * (r + reach)),
    maxX: Math.max(x + r * 0.7, x + dx * (r + reach)),
    minZ: Math.min(z - r * 0.7, z + dz * (r + reach)),
    maxZ: Math.max(z + r * 0.7, z + dz * (r + reach)),
    minY: y + PHYS.MANTLE_MIN_HEIGHT - 0.05,
    maxY: y + PHYS.MANTLE_MAX_HEIGHT,
  };
  // Overhangs (floating ducts, pipes) are not ledges: their underside is above our feet.
  const hits = world.query(probe, []).filter((c) => !c.tags.noClimb && c.minY <= y + PHYS.STEP_HEIGHT);
  if (hits.length === 0) return null;
  // The ledge is the highest top within reach; anything rising above our reach means a wall.
  let top = -Infinity;
  let ledge: Collider | null = null;
  for (const c of hits) {
    if (c.maxY > top) {
      top = c.maxY;
      ledge = c;
    }
  }
  if (!ledge) return null;
  const h = top - y;
  if (h < PHYS.MANTLE_MIN_HEIGHT || h > PHYS.MANTLE_MAX_HEIGHT) return null;
  const t = rayEnterExit(ledge, x, z, dx, dz);
  if (!t) return null;
  const faceDist = Math.max(0, t[0]);
  if (faceDist > r + reach) return null;

  const endDist = faceDist + r + 0.2;
  const ex = x + dx * endDist;
  const ez = z + dz * endDist;
  const ey = top + 1e-4;
  // Must be able to at least crouch on top, and the climb path above our head must be free.
  if (world.blocked(boxAt(ex, ey + 0.01, ez, r, PHYS.SLIDE_HEIGHT))) return null;
  // Something must actually support us there (rejects thin parapets/rails with a drop behind).
  if (!world.groundBelow(ex - 0.1, ex + 0.1, ez - 0.1, ez + 0.1, ey + 0.01, 0.05)) return null;
  const column = boxAt(x, y + height - 0.05, z, r * 0.9, Math.max(0.1, top + PHYS.SLIDE_HEIGHT - (y + height - 0.05)));
  if (top + PHYS.SLIDE_HEIGHT > y + height && world.blocked(column)) return null;

  return { startX: x, startY: y, startZ: z, endX: ex, endY: ey, endZ: ez, dirX: dx, dirZ: dz };
}

/**
 * Closest zipline whose cable passes within grabbing distance of the player's hands.
 * Returns the parameter t along the cable.
 */
export function findZipline(lines: Zipline[], x: number, y: number, z: number): { line: Zipline; t: number } | null {
  const hx = x;
  const hy = y + PHYS.ZIP_HANG;
  const hz = z;
  let best: { line: Zipline; t: number } | null = null;
  let bestD: number = PHYS.ZIP_ATTACH_DIST;
  for (const l of lines) {
    const abx = l.bx - l.ax;
    const aby = l.by - l.ay;
    const abz = l.bz - l.az;
    const len2 = abx * abx + aby * aby + abz * abz;
    let t = ((hx - l.ax) * abx + (hy - l.ay) * aby + (hz - l.az) * abz) / len2;
    if (t < -0.02 || t > 0.85) continue;
    t = Math.max(0, t);
    const px = l.ax + abx * t;
    const py = l.ay + aby * t;
    const pz = l.az + abz * t;
    const d = Math.hypot(px - hx, (py - hy) * 0.8, pz - hz);
    if (d < bestD) {
      bestD = d;
      best = { line: l, t };
    }
  }
  return best;
}
