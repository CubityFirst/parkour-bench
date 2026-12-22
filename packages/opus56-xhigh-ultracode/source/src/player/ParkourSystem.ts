import type { CollisionWorld } from '../world/CollisionWorld';
import type { Collider, Vec3, Zipline } from '../world/types';
import { clamp, remap01, saturate, smoothstep } from '../util/math';
import { TUNING } from './tuning';

const RADIUS = TUNING.body.radius;
/** How far a wall may be from the body axis to count as "still there" during a wall run. */
const FOLLOW_REACH = TUNING.wallRun.reachToward + 0.3;
/** Heights above the feet at which obstacles are looked for when the runner is stuck. */
const KNEE = 0.3;
const HEAD = 1.4;

/** Number of points along a vault that are tested against the world. */
const VAULT_CHECKS = 20;
const MANTLE_CHECKS = 10;

export interface WallContact {
  collider: Collider;
  /** Horizontal unit normal pointing away from the wall. */
  nx: number;
  nz: number;
  /** Distance from the body axis to the wall surface. */
  distance: number;
}

/** What kind of move gets the runner past the thing in front of him. */
export type Obstacle = 'hop' | 'vault' | 'slide' | 'climb';

export interface VaultPlan {
  start: Vec3;
  dirX: number;
  dirZ: number;
  /** Distances along the direction, measured from the start. */
  farEdge: number;
  length: number;
  topY: number;
  endY: number;
  /** Sideways correction to the right, eased in on the way up, to fit past something beside the obstacle. */
  shift: number;
  /** Speed along the direction at the start, and across the obstacle. */
  entrySpeed: number;
  speed: number;
  /** The way up: where it ends and how long it takes. */
  riseEnd: number;
  riseTime: number;
  duration: number;
  /** True if the obstacle is too deep to clear and the move ends on top of it. */
  onto: boolean;
}

/** A point on the path of a vault: distance along it, offset to the right and feet height. */
export interface VaultPose {
  distance: number;
  side: number;
  y: number;
}

export interface LedgePlan {
  start: Vec3;
  /** Where the feet end up. */
  end: Vec3;
  rise: number;
  /** Horizontal unit direction from the runner to the ledge, and the free space in between. */
  dirX: number;
  dirZ: number;
  gap: number;
  /** Horizontal distance from start to end, and the part of it that is covered on the way up. */
  reach: number;
  approach: number;
}

/** A point on the path of a mantle: horizontal distance and height gained since the start. */
export interface MantlePose {
  distance: number;
  height: number;
}

export interface ZipContact {
  line: Zipline;
  /** Position along the cable in metres. */
  along: number;
  length: number;
}

/**
 * Looks at the geometry around the runner and answers "what can I do here?".
 * It only reads the world: PlayerController decides when to use an opportunity and moves the body.
 */
export class ParkourSystem {
  constructor(
    private readonly world: CollisionWorld,
    private readonly ziplines: readonly Zipline[],
  ) {}

  /**
   * Sideways shift (+ right) that lets the body pass a corner it is about to graze, or 0 if the way is
   * free or properly blocked. Only things reaching above `clearance` over the feet count.
   */
  findSlip(pos: Vec3, dirX: number, dirZ: number, distance: number, clearance: number): number {
    const { radius, standHeight } = TUNING.body;
    const y = pos.y + clearance;
    const height = Math.max(0.2, standHeight - clearance);
    const isFree = (shift: number): boolean => {
      for (let i = 1; i <= 3; i++) {
        const d = (distance * i) / 3;
        if (this.world.overlaps(pos.x + dirX * d - dirZ * shift, y, pos.z + dirZ * d + dirX * shift, radius, height)) {
          return false;
        }
      }
      return true;
    };
    if (isFree(0)) return 0;
    for (let shift = 0.06; shift <= TUNING.slip.maxShift; shift += 0.06) {
      if (isFree(shift)) return shift;
      if (isFree(-shift)) return -shift;
    }
    return 0;
  }

  /**
   * Finds a wall beside the runner. `dirX/dirZ` is the direction of travel; the wall has to be tall
   * enough at chest height, vertical, and roughly parallel to the movement. Panels made for wall runs
   * are found from further away than ordinary walls. Distances are measured from the body axis.
   */
  findWall(pos: Vec3, dirX: number, dirZ: number): WallContact | null {
    const { reachToward, guideReach } = TUNING.wallRun;
    let best: WallContact | null = null;
    for (const side of [1, -1]) {
      // Right of the direction of travel is (-dirZ, dirX).
      const sx = -dirZ * side;
      const sz = dirX * side;
      // Three rays: straight sideways, and leaning forward to catch walls we are heading into.
      for (const lean of [0, 0.7, 1.6]) {
        const len = Math.hypot(1, lean);
        const rx = (sx + dirX * lean) / len;
        const rz = (sz + dirZ * lean) / len;
        const hit = this.world.raycast(pos.x, pos.y + 1.1, pos.z, rx, 0, rz, guideReach * len);
        if (!hit || hit.ny !== 0 || !hit.collider.wallRun) continue;
        const c = hit.collider;
        if (c.y1 < pos.y + TUNING.wallRun.minWallAbove || c.y0 > pos.y + 0.5) continue;
        const nx = hit.nx;
        const nz = hit.nz;
        const distance = Math.abs((pos.x - hit.x) * nx + (pos.z - hit.z) * nz);
        if (distance > (c.guide ? guideReach : reachToward) || (best && distance >= best.distance)) continue;
        // Moving away from this wall already?
        if (dirX * nx + dirZ * nz > 0.35) continue;
        // The leaning rays look ahead: only commit once the wall is really next to the runner.
        if (!this.followWall(pos, nx, nz, distance + 0.3)) continue;
        best = { collider: c, nx, nz, distance };
      }
    }
    return best;
  }

  /** Checks that a wall we are running on still continues beside the runner. */
  followWall(pos: Vec3, nx: number, nz: number, reach = FOLLOW_REACH): WallContact | null {
    const hit = this.world.raycast(pos.x, pos.y + 0.9, pos.z, -nx, 0, -nz, reach);
    if (!hit || hit.ny !== 0 || !hit.collider.wallRun) return null;
    if (hit.nx * nx + hit.nz * nz < 0.94) return null;
    if (hit.collider.y1 < pos.y + 1.0) return null;
    return { collider: hit.collider, nx: hit.nx, nz: hit.nz, distance: hit.distance };
  }

  /** The obstacle right in front of the runner, or null if the way is free or there is no way past it. */
  obstacleAhead(pos: Vec3, dirX: number, dirZ: number): Obstacle | null {
    const reach = RADIUS + 0.5;
    const low = this.world.raycast(pos.x, pos.y + KNEE, pos.z, dirX, 0, dirZ, reach);
    if (low) {
      const rise = low.collider.y1 - pos.y;
      if (!low.collider.climb || low.collider.shape !== 'box') return null;
      if (rise <= TUNING.vault.maxHeight) {
        // Behind a parapet there is only the street.
        if (!this.findVault(pos, dirX, dirZ, 0, TUNING.vault.minSpeed)) return null;
        return rise <= TUNING.stumble.maxHeight ? 'hop' : 'vault';
      }
      // A jump lifts the hands by more than a metre.
      return rise <= TUNING.mantle.maxRise + 1 ? 'climb' : null;
    }
    const high = this.world.raycast(pos.x, pos.y + HEAD, pos.z, dirX, 0, dirZ, reach);
    return high && high.collider.y0 > pos.y + TUNING.body.slideHeight ? 'slide' : null;
  }

  /**
   * Plans a vault over a waist-high obstacle ahead, to be crossed at `exitSpeed`. If the straight line
   * is blocked by something beside the obstacle, slightly shifted lines are tried as well.
   */
  findVault(pos: Vec3, dirX: number, dirZ: number, speed: number, exitSpeed: number): VaultPlan | null {
    const reach = RADIUS + TUNING.vault.baseReach + speed * TUNING.vault.lookAhead;
    const ahead = this.world.raycast(pos.x, pos.y + 0.3, pos.z, dirX, 0, dirZ, reach) !== null;
    for (const shift of TUNING.vault.shifts) {
      // Nothing straight ahead: only an obstacle that the body would bump into counts.
      if (!ahead && Math.abs(shift) > RADIUS) break;
      const plan = this.planVault(pos, dirX, dirZ, speed, exitSpeed, shift);
      if (plan) return plan;
    }
    return null;
  }

  /**
   * One candidate line. The complete path is checked against the world, so a vault can never pass
   * through a wall, end inside something or carry the runner over a parapet into the street.
   */
  private planVault(
    pos: Vec3,
    dirX: number,
    dirZ: number,
    speed: number,
    exitSpeed: number,
    shift: number,
  ): VaultPlan | null {
    const cfg = TUNING.vault;
    // Right of the direction is (-dirZ, dirX).
    const x0 = pos.x - dirZ * shift;
    const z0 = pos.z + dirX * shift;
    const reach = RADIUS + cfg.baseReach + speed * cfg.lookAhead;
    let nearEdge = Infinity;
    let facing = 1;
    let obstacle: Collider | null = null;
    for (const h of [0.3, 0.7, 1.15]) {
      const hit = this.world.raycast(x0, pos.y + h, z0, dirX, 0, dirZ, reach);
      if (!hit || hit.distance >= nearEdge) continue;
      const cosine = -(dirX * hit.nx + dirZ * hit.nz);
      if (hit.ny !== 0 || cosine < cfg.minFacing) continue;
      nearEdge = hit.distance;
      facing = cosine;
      obstacle = hit.collider;
    }
    if (!obstacle || !obstacle.climb || obstacle.shape !== 'box') return null;
    const topY = obstacle.y1;
    const rise = topY - pos.y;
    if (rise < cfg.minHeight || rise > cfg.maxHeight) return null;

    // Walk along the direction until nothing of this height is underfoot any more.
    let farEdge = -1;
    for (let s = nearEdge; s <= nearEdge + cfg.maxDepth + 0.6; s += 0.1) {
      const support = this.world.supportBelow(
        x0 + dirX * s,
        z0 + dirZ * s,
        0.12,
        topY + 0.3,
        pos.y + TUNING.body.stepHeight,
      );
      if (!support && s > nearEdge + 0.15) {
        farEdge = s;
        break;
      }
    }

    const onto = farEdge < 0;
    if (onto) farEdge = nearEdge + RADIUS + 0.55;
    // Clearances are measured square to the edges, so they get longer when crossing at an angle.
    const length = onto ? farEdge : farEdge + (RADIUS + 0.12) / facing;
    // Starting right in front of the obstacle, the way up takes its time instead of popping up.
    const riseEnd = Math.max(0.1, nearEdge - 0.1 / facing);
    const riseTime = Math.max(riseEnd / exitSpeed, cfg.riseTimeBase + cfg.riseTimePerMetre * rise);
    const plan: VaultPlan = {
      start: { x: pos.x, y: pos.y, z: pos.z },
      dirX,
      dirZ,
      farEdge,
      length,
      topY,
      endY: onto ? topY : topY - 0.04,
      shift,
      entrySpeed: speed,
      speed: exitSpeed,
      riseEnd,
      riseTime,
      duration: riseTime + (length - riseEnd) / exitSpeed,
      onto,
    };
    for (let i = 0; i <= VAULT_CHECKS; i++) {
      const pose = vaultPose(plan, (plan.duration * i) / VAULT_CHECKS);
      const x = pos.x + dirX * pose.distance - dirZ * pose.side;
      const z = pos.z + dirZ * pose.distance + dirX * pose.side;
      // The legs are tucked in on the way up; at the end the whole body has to fit.
      const slack = i === VAULT_CHECKS ? 0.01 : 0.06;
      if (this.world.overlaps(x, pose.y + 0.06, z, RADIUS - slack, cfg.clearHeight)) return null;
    }
    const exit = { x: x0 + dirX * length, y: plan.endY, z: z0 + dirZ * length };
    return onto || this.hasLanding(exit, cfg.maxDrop) ? plan : null;
  }

  /** Is there anything to land on within `maxDrop` metres below the feet? */
  hasLanding(pos: Vec3, maxDrop: number): boolean {
    return this.world.supportBelow(pos.x, pos.z, RADIUS, pos.y, pos.y - maxDrop) !== null;
  }

  /** Finds a ledge in front of the runner, at most `maxRise` above the feet, with room on top. */
  findLedge(pos: Vec3, dirX: number, dirZ: number, bodyHeight: number, maxRise: number): LedgePlan | null {
    const cfg = TUNING.mantle;
    const range = RADIUS + cfg.reach;
    let best: LedgePlan | null = null;
    // Copy: the nested queries below re-use the broad-phase buffer.
    const candidates = [...this.world.near(pos.x, pos.z, range)];
    for (const c of candidates) {
      if (!c.climb || c.shape !== 'box') continue;
      const rise = c.y1 - pos.y;
      if (rise < cfg.minRise || rise > maxRise || c.y0 > pos.y + bodyHeight) continue;
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const lx = dx * c.cos - dz * c.sin;
      const lz = dx * c.sin + dz * c.cos;
      const px = clamp(lx, -c.hw, c.hw);
      const pz = clamp(lz, -c.hd, c.hd);
      const ox = px - lx;
      const oz = pz - lz;
      const dist = Math.hypot(ox, oz);
      if (dist > range || dist < 1e-4) continue;
      // Direction towards the ledge in world space.
      const tx = (ox * c.cos + oz * c.sin) / dist;
      const tz = (-ox * c.sin + oz * c.cos) / dist;
      if (tx * dirX + tz * dirZ < 0.55) continue;
      if (best && c.y1 >= best.end.y) continue;

      // Head for a point just inside the edge: the shorter the way over, the better the run continues.
      const inset = dist + cfg.inset;
      const gap = Math.max(0, dist - RADIUS);
      const plan: LedgePlan = {
        start: { x: pos.x, y: pos.y, z: pos.z },
        end: { x: pos.x + tx * inset, y: c.y1, z: pos.z + tz * inset },
        rise,
        dirX: tx,
        dirZ: tz,
        gap,
        reach: inset,
        approach: gap,
      };
      if (!this.isMantleFree(plan)) {
        // Something sticks out below the ledge: go straight up first.
        plan.approach = 0;
        if (!this.isMantleFree(plan)) continue;
      }
      best = plan;
    }
    return best;
  }

  private isMantleFree(plan: LedgePlan): boolean {
    for (let i = 0; i <= MANTLE_CHECKS; i++) {
      const pose = mantlePose(plan, i / MANTLE_CHECKS, 0);
      const x = plan.start.x + plan.dirX * pose.distance;
      const z = plan.start.z + plan.dirZ * pose.distance;
      if (this.world.overlaps(x, plan.start.y + pose.height + 0.05, z, RADIUS - 0.05, TUNING.body.slideHeight)) {
        return false;
      }
    }
    return true;
  }

  /** A zip-line cable the raised hands can catch. Generous sideways, so nobody has to aim. */
  findZipline(pos: Vec3): ZipContact | null {
    const hx = pos.x;
    const hy = pos.y + TUNING.zip.hang;
    const hz = pos.z;
    for (const line of this.ziplines) {
      const dx = line.to.x - line.from.x;
      const dy = line.to.y - line.from.y;
      const dz = line.to.z - line.from.z;
      const length = Math.hypot(dx, dy, dz);
      const along = ((hx - line.from.x) * dx + (hy - line.from.y) * dy + (hz - line.from.z) * dz) / length;
      if (along < 0.2 || along > length * 0.85) continue;
      const k = along / length;
      const gx = hx - (line.from.x + dx * k);
      const gy = hy - (line.from.y + dy * k);
      const gz = hz - (line.from.z + dz * k);
      const reach = Math.hypot(Math.hypot(gx, gz) / TUNING.zip.grabSideways, gy / TUNING.zip.grabHeight);
      if (reach <= 1) return { line, along, length };
    }
    return null;
  }
}

const vaultPoseResult: VaultPose = { distance: 0, side: 0, y: 0 };

/**
 * Path of a vault over time: up to the near edge, level across the top, dropping behind it. A vault from
 * a good distance keeps its speed throughout; one that was started late slows down for a moment while
 * the body comes up. The returned object is shared.
 */
export function vaultPose(plan: VaultPlan, time: number): VaultPose {
  const pose = vaultPoseResult;
  const crest = plan.topY + 0.04;
  if (time < plan.riseTime) {
    const t = time / plan.riseTime;
    // Slopes at both ends of the rise, relative to its average speed.
    const from = Math.min(3, (plan.entrySpeed * plan.riseTime) / plan.riseEnd);
    const to = (plan.speed * plan.riseTime) / plan.riseEnd;
    // A cubic Hermite curve meets both speeds. It would run backwards for slopes above 3; that close to
    // the obstacle the runner has practically stopped, so a power curve that starts from rest fits.
    pose.distance =
      plan.riseEnd * (to <= 3 ? t * t * (3 - 2 * t) + from * t * (1 - t) * (1 - t) - to * t * t * (1 - t) : Math.pow(t, to));
    pose.side = plan.shift * smoothstep(t);
    pose.y = plan.start.y + (crest - plan.start.y) * Math.sin((t * Math.PI) / 2);
    return pose;
  }
  pose.distance = Math.min(plan.length, plan.riseEnd + (time - plan.riseTime) * plan.speed);
  pose.side = plan.shift;
  const drop = saturate((pose.distance - plan.farEdge) / Math.max(1e-6, plan.length - plan.farEdge));
  pose.y = crest + (plan.endY - crest) * drop * drop;
  return pose;
}

const mantlePoseResult: MantlePose = { distance: 0, height: 0 };
/** Share of a mantle that is spent on the way up. */
const MANTLE_UP = 0.68;

/**
 * Path of a mantle for t = 0..1. Up first, then over, so the body does not cut through the corner. The way
 * up may start with the speed of the jump (`lift`, in metres per mantle duration), the way over ends with
 * the speed of the run. The returned object is shared.
 */
export function mantlePose(plan: LedgePlan, t: number, lift: number): MantlePose {
  const pose = mantlePoseResult;
  const u = saturate(t / MANTLE_UP);
  const slope = Math.min(lift * MANTLE_UP, plan.rise * 1.5);
  // Cubic Hermite curve from the initial slope to rest.
  pose.height = plan.rise * u * u * (3 - 2 * u) + slope * u * (1 - u) * (1 - u);
  pose.distance =
    plan.approach * Math.sin(saturate(t / 0.45) * (Math.PI / 2)) +
    (plan.reach - plan.approach) * Math.pow(remap01(t, 0.5, 1), 1.5);
  return pose;
}
