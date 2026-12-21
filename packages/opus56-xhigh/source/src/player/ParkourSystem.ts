import { TUNING, sprintSpeedFor } from './tuning.ts';
import type { RayHit, Solid } from '../world/CollisionWorld.ts';
import type { PlayerPhysics, Vec3 } from './PlayerPhysics.ts';

const { body: BODY, wallRun: WALL, vault: VAULT, mantle: MANTLE, zip: ZIP } = TUNING;

/** A cable to hang from. It sags a little and always runs from `a` down to `b`. */
export interface Zipline {
  a: Vec3;
  b: Vec3;
  sag: number;
}

/** A short scripted move: the body follows a curve and collisions are off. */
export interface ScriptedMove {
  kind: 'vault' | 'mantle';
  time: number;
  duration: number;
  from: Vec3;
  to: Vec3;
  dirX: number;
  dirZ: number;
  /** Highest point the feet must clear. */
  crest: number;
  exitSpeed: number;
  exitUp: number;
  /** How tall the obstacle is, for animation strength. */
  size: number;
}

export interface WallRunState {
  nx: number;
  nz: number;
  /** Direction of travel along the wall. */
  tx: number;
  tz: number;
  /** +1 when the wall is on the runner's right, -1 on the left. */
  side: 1 | -1;
  time: number;
  solid: Solid;
}

export interface ZipState {
  line: Zipline;
  /** Distance travelled from `a`, in metres. */
  s: number;
  length: number;
  speed: number;
}

const smooth = (t: number): number => t * t * (3 - 2 * t);
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

/** Point on the cable at parameter t (0 to 1). */
export function ziplinePoint(line: Zipline, t: number, out: Vec3): Vec3 {
  out.x = line.a.x + (line.b.x - line.a.x) * t;
  out.y = line.a.y + (line.b.y - line.a.y) * t - 4 * line.sag * t * (1 - t);
  out.z = line.a.z + (line.b.z - line.a.z) * t;
  return out;
}

/**
 * Finds and performs the contextual moves: vaults, ledge mantles, wall runs and
 * cable rides. The controller decides when a move may be tried; this class
 * decides whether the surroundings allow it and moves the body while it lasts.
 */
export class ParkourSystem {
  readonly ziplines: Zipline[] = [];
  wall: WallRunState | null = null;
  move: ScriptedMove | null = null;
  zip: ZipState | null = null;

  /** Walls used since the runner last touched the ground. */
  private readonly usedWalls: { nx: number; nz: number; offset: number }[] = [];
  private readonly body: PlayerPhysics;
  private readonly scratch: Vec3 = { x: 0, y: 0, z: 0 };

  constructor(body: PlayerPhysics) {
    this.body = body;
  }

  reset(): void {
    this.wall = null;
    this.move = null;
    this.zip = null;
    this.usedWalls.length = 0;
  }

  /** Touching the ground makes every wall available again. */
  refreshWalls(): void {
    this.usedWalls.length = 0;
  }

  // ---------------------------------------------------------------- vaulting

  /**
   * Looks for something to vault along a direction. Rays at three heights find
   * low rails as well as solid blocks; anything too tall, too deep or with no
   * room behind it is refused.
   */
  findVault(dirX: number, dirZ: number): { hit: RayHit; top: number; depth: number } | null {
    const { pos, world, speed } = this.body;
    const reach = VAULT.baseReach + speed * VAULT.reachPerSpeed;
    let hit: RayHit | null = null;
    for (const h of [0.3, 0.7, 1.15]) {
      const next = world.raycast(pos.x, pos.y + h, pos.z, dirX, 0, dirZ, reach, (s) => s.bottom < pos.y + 1.2);
      if (next && (!hit || next.distance < hit.distance)) hit = next;
    }
    if (!hit || !hit.solid.vault) return null;
    // Must be faced, not brushed past.
    if (-(hit.nx * dirX + hit.nz * dirZ) < 0.55) return null;
    const top = hit.solid.top;
    const rise = top - pos.y;
    if (rise < VAULT.minHeight || rise > VAULT.maxHeight) return null;

    const depth = this.depthThrough(hit.solid, dirX, dirZ);
    // The whole corridor over the obstacle has to be open.
    const end = hit.distance + Math.min(depth, VAULT.maxDepth) + BODY.radius + 0.15;
    for (let d = hit.distance; d <= end; d += 0.3) {
      if (!world.isFree(pos.x + dirX * d, pos.z + dirZ * d, BODY.radius * 0.7, top + 0.03, top + BODY.crouchHeight)) {
        return null;
      }
    }
    return { hit, top, depth };
  }

  tryVault(dirX: number, dirZ: number): boolean {
    const found = this.findVault(dirX, dirZ);
    if (!found) return false;
    const { pos, world, speed } = this.body;
    const { hit, top, depth } = found;
    const exitSpeed = Math.max(speed + VAULT.boost, VAULT.minSpeed);

    if (depth > VAULT.maxDepth) {
      // Too deep to clear in one go: hop on top and keep running.
      this.startMantle(hit, top, dirX, dirZ, Math.max(speed * MANTLE.exitSpeedLow, 5));
      return true;
    }

    const travel = hit.distance + depth + BODY.radius + 0.3;
    const endX = pos.x + dirX * travel;
    const endZ = pos.z + dirZ * travel;
    if (!world.isFree(endX, endZ, BODY.radius, pos.y + BODY.stepHeight, pos.y + BODY.standHeight)) {
      // Something stands right behind the obstacle: only land on top of it.
      if (depth < 0.6) return false;
      this.startMantle(hit, top, dirX, dirZ, 2);
      return true;
    }
    this.move = {
      kind: 'vault',
      time: 0,
      duration: travel / exitSpeed,
      from: { ...pos },
      // Finishing a little above the floor lets the runner drop into the next stride.
      to: { x: endX, y: pos.y + Math.min(0.3, (top - pos.y) * 0.3), z: endZ },
      dirX,
      dirZ,
      crest: top + 0.04,
      exitSpeed,
      exitUp: -1.2,
      size: top - pos.y,
    };
    return true;
  }

  /** How far a ray along `dir` travels inside a solid's footprint. */
  private depthThrough(s: Solid, dirX: number, dirZ: number): number {
    const ldx = Math.abs(dirX * s.cos - dirZ * s.sin);
    const ldz = Math.abs(dirX * s.sin + dirZ * s.cos);
    return Math.min(ldx > 1e-6 ? (2 * s.hx) / ldx : Infinity, ldz > 1e-6 ? (2 * s.hz) / ldz : Infinity);
  }

  // --------------------------------------------------------------- mantling

  /** Catches a ledge in front of an airborne runner and pulls them up. */
  tryMantle(dirX: number, dirZ: number): boolean {
    const { pos, vel, world, speed } = this.body;
    const reach = BODY.radius + MANTLE.reach + speed * 0.02;
    let best: RayHit | null = null;
    for (const h of [0.5, 0.95, 1.4, 1.8]) {
      const hit = world.raycast(pos.x, pos.y + h, pos.z, dirX, 0, dirZ, reach);
      if (!hit || !hit.solid.mantle) continue;
      if (-(hit.nx * dirX + hit.nz * dirZ) < 0.45) continue;
      const rise = hit.solid.top - pos.y;
      if (rise < MANTLE.minHeight || rise > MANTLE.maxHeight) continue;
      if (!best || hit.solid.top > best.solid.top) best = hit;
    }
    if (!best) return false;
    const top = best.solid.top;
    // If the feet will be over the lip by the time they get there, leave the
    // jump alone. If not, catch the ledge now, before the wall kills the speed.
    const closing = -(vel.x * best.nx + vel.z * best.nz);
    if (closing > 0.5) {
      const t = Math.max(0, best.distance - BODY.radius) / closing;
      const gravity = vel.y > 0 ? TUNING.air.gravityRise : TUNING.air.gravityFall;
      const feetThen = pos.y + vel.y * t - 0.5 * gravity * t * t;
      const step = vel.y - gravity * t < 2.5 ? BODY.stepHeight : 0.12;
      if (feetThen + step - 0.03 > top) return false;
    }
    const inX = pos.x + dirX * (best.distance + BODY.radius + 0.12);
    const inZ = pos.z + dirZ * (best.distance + BODY.radius + 0.12);
    if (!world.isFree(inX, inZ, BODY.radius * 0.8, top + 0.03, top + BODY.crouchHeight)) return false;
    // Nothing may hang over the edge between here and the top.
    if (!world.isFree(pos.x, pos.z, BODY.radius * 0.7, pos.y + 1.2, top + BODY.crouchHeight)) return false;
    const rise = clamp01((top - pos.y) / MANTLE.maxHeight);
    const keep = MANTLE.exitSpeedLow + (MANTLE.exitSpeedHigh - MANTLE.exitSpeedLow) * rise;
    this.startMantle(best, top, dirX, dirZ, Math.max(MANTLE.exitMin, speed * keep));
    return true;
  }

  private startMantle(hit: RayHit, top: number, dirX: number, dirZ: number, exitSpeed: number): void {
    const { pos } = this.body;
    const rise = Math.max(0.2, top - pos.y);
    const inward = hit.distance + BODY.radius + 0.14;
    this.move = {
      kind: 'mantle',
      time: 0,
      duration: MANTLE.baseTime + MANTLE.timePerMetre * rise,
      from: { ...pos },
      to: { x: pos.x + dirX * inward, y: top, z: pos.z + dirZ * inward },
      dirX,
      dirZ,
      crest: top,
      exitSpeed,
      exitUp: 0,
      size: rise,
    };
  }

  /** Advances a vault or mantle. Returns true once it is finished. */
  stepMove(dt: number): boolean {
    const m = this.move;
    if (!m) return true;
    const { pos, vel } = this.body;
    m.time += dt;
    const t = clamp01(m.time / m.duration);
    const beforeX = pos.x;
    const beforeZ = pos.z;

    if (m.kind === 'vault') {
      // Constant ground speed; height is a quick rise, a flat top and a drop.
      pos.x = m.from.x + (m.to.x - m.from.x) * t;
      pos.z = m.from.z + (m.to.z - m.from.z) * t;
      const up = smooth(clamp01(t / 0.36));
      const down = smooth(clamp01((t - 0.62) / 0.38));
      pos.y = m.from.y + (m.crest - m.from.y) * up + (m.to.y - m.crest) * down;
    } else {
      // Up first, then in over the edge.
      const up = smooth(clamp01(t / 0.72));
      const across = smooth(clamp01((t - 0.3) / 0.7));
      pos.x = m.from.x + (m.to.x - m.from.x) * across;
      pos.z = m.from.z + (m.to.z - m.from.z) * across;
      pos.y = m.from.y + (m.to.y - m.from.y) * up;
    }
    // Keep a sensible velocity during the move for camera, sound and HUD.
    vel.x = (pos.x - beforeX) / dt;
    vel.z = (pos.z - beforeZ) / dt;
    vel.y = 0;
    if (t < 1) return false;

    pos.x = m.to.x;
    pos.y = m.to.y;
    pos.z = m.to.z;
    vel.x = m.dirX * m.exitSpeed;
    vel.z = m.dirZ * m.exitSpeed;
    vel.y = m.exitUp;
    this.move = null;
    return true;
  }

  // ------------------------------------------------------------ wall running

  /** A wall counts only if it covers the runner from shin to chest. */
  private probeWall(dirX: number, dirZ: number, reach: number): RayHit | null {
    const { pos, world } = this.body;
    const low = world.raycast(pos.x, pos.y + 0.3, pos.z, dirX, 0, dirZ, reach, (s) => s.wallRun);
    if (!low) return null;
    const high = world.raycast(pos.x, pos.y + 1.45, pos.z, dirX, 0, dirZ, reach, (s) => s.wallRun);
    if (!high || Math.abs(high.distance - low.distance) > 0.1) return null;
    return low;
  }

  tryWallRun(): boolean {
    const { pos, vel, speed } = this.body;
    if (speed < WALL.minSpeed || vel.y < -9 || this.usedWalls.length >= WALL.maxChain) return false;
    const dx = vel.x / speed;
    const dz = vel.z / speed;
    let hit: RayHit | null = null;
    // Straight out to each side, plus slightly ahead for walls met at an angle.
    // The runner's right is (-dz, dx) for a heading of (dx, dz).
    for (const side of [1, -1]) {
      for (const lead of [0, 0.7]) {
        const rx = -dz * side + dx * lead;
        const rz = dx * side + dz * lead;
        const len = Math.hypot(rx, rz);
        const next = this.probeWall(rx / len, rz / len, BODY.radius + WALL.reach);
        if (next && (!hit || next.distance < hit.distance)) hit = next;
      }
    }
    if (!hit) return false;

    const { nx, nz } = hit;
    let tx = -nz;
    let tz = nx;
    let along = dx * tx + dz * tz;
    if (along < 0) {
      tx = -tx;
      tz = -tz;
      along = -along;
    }
    if (along < WALL.minAlong) return false;
    // Drifting away from the wall means the runner has other plans.
    if (dx * nx + dz * nz > 0.12) return false;

    // The same plane cannot be used twice in one flight, even if it is built
    // from several solids. This is what stops endless wall climbing.
    const offset = pos.x * nx + pos.z * nz - hit.distance;
    if (this.usedWalls.some((w) => w.nx * nx + w.nz * nz > 0.9 && Math.abs(w.offset - offset) < 1.5)) return false;
    this.usedWalls.push({ nx, nz, offset });

    this.wall = {
      nx, nz, tx, tz,
      side: -tz * nx + tx * nz < 0 ? 1 : -1,
      time: 0,
      solid: hit.solid,
    };
    const run = Math.min(WALL.maxSpeed, Math.max(speed, WALL.speed * 0.9));
    vel.x = tx * run;
    vel.z = tz * run;
    vel.y = Math.min(WALL.entryMaxLift, Math.max(WALL.entryMinLift, vel.y * 0.6 + WALL.entryLift));
    return true;
  }

  /** Keeps the runner on the wall. Returns false when the run is over. */
  stepWallRun(dt: number, momentum: number): boolean {
    const w = this.wall;
    if (!w) return false;
    const { pos, vel, world } = this.body;
    w.time += dt;
    const hit = this.probeWall(-w.nx, -w.nz, BODY.radius + WALL.reach + 0.15);
    if (!hit || w.time > WALL.maxTime) return false;
    // A wall across the path ends the run.
    if (world.raycast(pos.x, pos.y + 1, pos.z, w.tx, 0, w.tz, BODY.radius + 0.2)) return false;

    const top = Math.min(WALL.maxSpeed, Math.max(WALL.speed, sprintSpeedFor(momentum)));
    let speed = vel.x * w.tx + vel.z * w.tz;
    if (speed < WALL.minSpeed * 0.8) return false;
    if (speed < top) speed = Math.min(top, speed + WALL.accel * dt);

    const tired = clamp01((w.time - WALL.gripTime) / (WALL.maxTime - WALL.gripTime));
    vel.y -= (WALL.gravityStart + (WALL.gravityEnd - WALL.gravityStart) * tired) * dt;

    // Settle to a fixed stand-off, so the camera never touches the surface.
    const gap = hit.distance - (BODY.radius + 0.06);
    const settle = Math.max(-4, Math.min(4, gap * 12));
    vel.x = w.tx * speed - w.nx * settle;
    vel.z = w.tz * speed - w.nz * settle;
    return true;
  }

  /** Kicks off the wall: outward, upward and a little towards where the runner looks. */
  jumpFromWall(w: WallRunState, lookX: number, lookZ: number): void {
    const { vel } = this.body;
    const speed = Math.max(WALL.speed * 0.8, vel.x * w.tx + vel.z * w.tz);
    const away = Math.max(0, lookX * w.nx + lookZ * w.nz);
    const out = WALL.jumpOut + WALL.jumpLook * away;
    // Looking away from the wall trades some forward speed for distance.
    const forward = speed * (1 - 0.22 * away);
    vel.x = w.tx * forward + w.nx * out;
    vel.z = w.tz * forward + w.nz * out;
    vel.y = WALL.jumpUp;
    this.wall = null;
  }

  // ------------------------------------------------------------- cable rides

  tryZipline(radius: number = ZIP.grabRadius): boolean {
    const { pos, vel } = this.body;
    const hx = pos.x;
    const hy = pos.y + ZIP.hang;
    const hz = pos.z;
    for (const line of this.ziplines) {
      const dx = line.b.x - line.a.x;
      const dz = line.b.z - line.a.z;
      const flat2 = dx * dx + dz * dz;
      const t = ((hx - line.a.x) * dx + (hz - line.a.z) * dz) / flat2;
      if (t < 0 || t > 0.9) continue;
      const p = ziplinePoint(line, t, this.scratch);
      if (Math.hypot(hx - p.x, hy - p.y, hz - p.z) > radius) continue;
      const flat = Math.sqrt(flat2);
      const length = Math.hypot(flat, line.b.y - line.a.y);
      const along = (vel.x * dx + vel.z * dz) / flat;
      this.zip = { line, s: t * length, length, speed: Math.max(ZIP.startSpeed, along) };
      return true;
    }
    return false;
  }

  /** Slides along the cable. Returns false when the ride is over. */
  stepZipline(dt: number): boolean {
    const z = this.zip;
    if (!z) return false;
    const { pos, vel } = this.body;
    z.speed = Math.min(ZIP.maxSpeed, z.speed + ZIP.accel * dt);
    z.s += z.speed * dt;
    const t = Math.min(1, z.s / z.length);
    const p = ziplinePoint(z.line, t, this.scratch);
    // Ease onto the cable instead of snapping to it.
    const ease = 1 - Math.exp(-14 * dt);
    const goalY = p.y - ZIP.hang;
    const beforeY = pos.y;
    const dx = (z.line.b.x - z.line.a.x) / z.length;
    const dz = (z.line.b.z - z.line.a.z) / z.length;
    pos.x += dx * z.speed * dt;
    pos.z += dz * z.speed * dt;
    pos.x += (p.x - pos.x) * ease;
    pos.z += (p.z - pos.z) * ease;
    pos.y += (goalY - pos.y) * Math.max(ease, 0.2);
    vel.x = dx * z.speed;
    vel.z = dz * z.speed;
    vel.y = (pos.y - beforeY) / dt;
    return t < 1;
  }

  leaveZipline(): void {
    const { vel } = this.body;
    vel.x *= ZIP.exitKeep;
    vel.z *= ZIP.exitKeep;
    vel.y = ZIP.exitLift;
    this.zip = null;
  }
}
