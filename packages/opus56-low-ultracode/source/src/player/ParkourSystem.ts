import { Vector3 } from 'three';
import type { CollisionWorld, Solid } from '../world/CollisionWorld.ts';
import type { Cable } from '../world/Level.ts';
import { BODY, type PlayerPhysics } from './PlayerPhysics.ts';
import { TUNING, type PlayerInput } from './PlayerTypes.ts';

const AXES = [
  new Vector3(1, 0, 0), new Vector3(-1, 0, 0),
  new Vector3(0, 0, 1), new Vector3(0, 0, -1),
] as const;

/** Lowest / highest obstacle top (above the feet) that E will vault. */
const VAULT_MIN = 0.3;
const VAULT_MAX = 1.4;
/** Obstacles deeper than this are climbed onto instead of cleared. */
const VAULT_MAX_DEPTH = 2.4;
/** Highest ledge (above the feet) the hands can catch while airborne. */
const MANTLE_REACH = 2.15;
/** How far from the body's side a wall still catches the player. */
const WALL_REACH = 1.6;
const WALL_PULL = 5;
/** Posts and narrow blocks are not walls. */
const WALL_MIN_LENGTH = 3;

/** A committed two-phase move: rise to the lip, then travel across the top. */
interface ScriptedMove {
  kind: 'vault' | 'mantle';
  from: Vector3;
  lip: Vector3;
  to: Vector3;
  riseTime: number;
  crossTime: number;
  time: number;
  exitSpeed: number;
  dir: Vector3;
}

export interface WallContact {
  normal: Vector3;
  /** Coordinate of the wall plane along its normal axis, identifies the wall. */
  plane: number;
}

/** Detects and drives the special moves. The controller decides when to ask. */
export class ParkourSystem {
  scripted: ScriptedMove | null = null;
  wall: WallContact | null = null;
  wallTime = 0;
  cable: Cable | null = null;
  cableDistance = 0;
  cableSpeed = 0;

  private lastWall: WallContact | null = null;
  private wallRunsThisAir = 0;
  private cableCooldown = 0;
  private readonly world: CollisionWorld;
  private readonly body: PlayerPhysics;
  private readonly cables: readonly Cable[];

  constructor(world: CollisionWorld, body: PlayerPhysics, cables: readonly Cable[]) {
    this.world = world;
    this.body = body;
    this.cables = cables;
  }

  reset(): void {
    this.scripted = null;
    this.wall = null;
    this.cable = null;
    this.cableCooldown = 0;
    this.touchGround();
  }

  /** Touching the ground re-arms wall running. */
  touchGround(): void {
    this.lastWall = null;
    this.wallRunsThisAir = 0;
  }

  tick(dt: number): void {
    this.cableCooldown = Math.max(0, this.cableCooldown - dt);
  }

  // ---------------------------------------------------------------- climbing

  /** Try to vault whatever is directly ahead. */
  tryVault(facing: Vector3, speed: number): boolean {
    const reach = 0.9 + Math.min(speed, 12) * 0.11;
    const target = this.findLip(facing, reach, VAULT_MIN, VAULT_MAX);
    if (!target) return false;
    const { dir, solid, lip, depth } = target;
    const across = depth <= VAULT_MAX_DEPTH ? depth + BODY.halfWidth * 2 + 0.1 : 0.9;
    return this.startClimb('vault', dir, solid, lip, across, Math.max(speed, 6));
  }

  /** Try to catch a ledge while airborne. */
  tryMantle(facing: Vector3, speed: number): boolean {
    if (this.body.vel.y > 5) return false;
    const target = this.findLip(facing, 0.45, BODY.stepHeight, MANTLE_REACH);
    if (!target) return false;
    return this.startClimb('mantle', target.dir, target.solid, target.lip, 0.75, Math.max(speed * 0.8, 4.5));
  }

  /** Find the first climbable box along the dominant facing axis. */
  private findLip(
    facing: Vector3, reach: number, minRise: number, maxRise: number,
  ): { dir: Vector3; solid: Solid; lip: Vector3; depth: number } | null {
    const dir = AXES.reduce((a, b) => (b.dot(facing) > a.dot(facing) ? b : a));
    if (dir.dot(facing) < 0.6) return null;
    const p = this.body.pos;
    for (let d = 0.05; d <= reach + 1e-6; d += 0.1) {
      // Probe from just above step height, so floors and kerbs are ignored.
      const probe = this.body.boxAt(p.x + dir.x * d, p.y + minRise, p.z + dir.z * d, 1.1);
      const hits = this.world.query(probe);
      if (hits.length === 0) continue;
      let solid = hits[0];
      for (const s of hits) if (s.maxY > solid.maxY) solid = s;
      const rise = solid.maxY - p.y;
      if (solid.noGrab || rise < minRise || rise > maxRise) return null;
      const near = dir.x !== 0 ? (dir.x > 0 ? solid.minX : -solid.maxX) : (dir.z > 0 ? solid.minZ : -solid.maxZ);
      const far = dir.x !== 0 ? (dir.x > 0 ? solid.maxX : -solid.minX) : (dir.z > 0 ? solid.maxZ : -solid.minZ);
      const here = p.x * dir.x + p.z * dir.z;
      const toLip = Math.max(0, near - BODY.halfWidth - here - 0.005);
      const lip = new Vector3(p.x + dir.x * toLip, solid.maxY + 0.02, p.z + dir.z * toLip);
      return { dir, solid, lip, depth: far - near };
    }
    return null;
  }

  private startClimb(
    kind: 'vault' | 'mantle', dir: Vector3, solid: Solid, lip: Vector3, across: number, speed: number,
  ): boolean {
    const body = this.body;
    const h = BODY.crouchHeight;
    const rise = lip.y - body.pos.y;
    const approach = Math.hypot(lip.x - body.pos.x, lip.z - body.pos.z);

    // The whole swept path has to be clear: up to the lip, then across the top.
    if (!body.fits(body.pos.x, body.pos.y, body.pos.z, Math.max(h, rise + h))) return false;
    for (let d = 0; d < approach; d += 0.3) {
      if (!body.fits(body.pos.x + dir.x * d, lip.y, body.pos.z + dir.z * d, h)) return false;
    }
    for (let d = 0; d <= across; d += 0.3) {
      if (!body.fits(lip.x + dir.x * d, lip.y, lip.z + dir.z * d, h)) return false;
    }
    const to = lip.clone().addScaledVector(dir, across);
    if (!body.fits(to.x, to.y, to.z, h)) return false;

    // The rise is quick, but never teleports when starting right at the face.
    const riseRate = kind === 'vault' ? 8 : 6;
    this.scripted = {
      kind, dir: dir.clone(), from: body.pos.clone(), lip, to,
      riseTime: Math.max(approach / speed, (solid.maxY - body.pos.y) / riseRate, 0.05),
      crossTime: across / speed,
      time: 0,
      exitSpeed: speed,
    };
    body.height = h;
    body.grounded = false;
    this.touchGround();
    return true;
  }

  /** Advance the current climb. Returns true once it is complete. */
  stepScripted(dt: number): boolean {
    const m = this.scripted;
    if (!m) return true;
    m.time += dt;
    const { pos, vel } = this.body;
    if (m.time < m.riseTime) {
      const t = m.time / m.riseTime;
      pos.lerpVectors(m.from, m.lip, t);
      // Rise ahead of the horizontal motion so the shins clear the edge.
      pos.y = m.from.y + (m.lip.y - m.from.y) * Math.sin(t * Math.PI * 0.5);
    } else {
      const t = Math.min(1, (m.time - m.riseTime) / m.crossTime);
      pos.lerpVectors(m.lip, m.to, t);
    }
    vel.copy(m.dir).multiplyScalar(m.exitSpeed);
    if (m.time < m.riseTime + m.crossTime) return false;
    this.scripted = null;
    return true;
  }

  // ------------------------------------------------------------- wall running

  /** Tall wall touching the given side of the body, if any. */
  private probeWall(normal: Vector3, reach: number): WallContact | null {
    const p = this.body.pos;
    const b = this.body.boxAt(p.x - normal.x * reach, p.y + 0.3, p.z - normal.z * reach, 1.2);
    for (const s of this.world.query(b)) {
      if (s.noGrab || s.minY > p.y + 0.3 || s.maxY < p.y + 1.5) continue;
      if ((normal.x !== 0 ? s.maxZ - s.minZ : s.maxX - s.minX) < WALL_MIN_LENGTH) continue;
      const plane = normal.x !== 0 ? (normal.x > 0 ? s.maxX : s.minX) : (normal.z > 0 ? s.maxZ : s.minZ);
      // The body must be outside the face, not beyond a corner of the box.
      const gap = (p.x * normal.x + p.z * normal.z) - plane * (normal.x + normal.z) - BODY.halfWidth;
      if (gap < -0.02) continue;
      return { normal, plane };
    }
    return null;
  }

  tryWallRun(input: PlayerInput, look: Vector3, wish: Vector3): boolean {
    const v = this.body.vel;
    if (input.forward <= 0 || this.wallRunsThisAir >= 3 || v.y < -11) return false;
    const speed = Math.hypot(v.x, v.z);
    if (speed < TUNING.wallRunMinSpeed) return false;
    for (const normal of AXES) {
      const into = -(v.x * normal.x + v.z * normal.z);
      if (into < -0.6 || wish.dot(normal) > 0.35) continue; // moving or steering away
      const along = Math.sqrt(Math.max(0, speed * speed - into * into));
      if (along < TUNING.wallRunMinSpeed * 0.8) continue;
      if (Math.abs(look.dot(normal)) > 0.8) continue; // facing the wall: climb, don't run
      const wall = this.probeWall(normal, WALL_REACH);
      if (!wall) continue;
      const last = this.lastWall;
      if (last && last.normal === normal && Math.abs(last.plane - wall.plane) < 0.6) continue;

      // Redirect all horizontal speed along the wall so entry keeps momentum.
      const tx = v.x + normal.x * into;
      const tz = v.z + normal.z * into;
      const k = Math.max(speed * 0.97, 7.5) / Math.hypot(tx, tz);
      v.set(tx * k, v.y < -5 ? v.y * 0.5 : Math.min(3.6, Math.max(1.8, v.y)), tz * k);
      this.wall = wall;
      this.lastWall = wall;
      this.wallTime = 0;
      this.wallRunsThisAir++;
      return true;
    }
    return false;
  }

  /** Advance the wall run. Returns false when it has ended. */
  stepWallRun(dt: number, input: PlayerInput): boolean {
    const wall = this.wall;
    if (!wall) return false;
    const { body } = this;
    this.wallTime += dt;
    body.vel.y -= TUNING.wallRunGravity * dt;
    // Pull the body onto the face; collision stops it there.
    body.vel.x = wall.normal.x !== 0 ? -wall.normal.x * WALL_PULL : body.vel.x;
    body.vel.z = wall.normal.z !== 0 ? -wall.normal.z * WALL_PULL : body.vel.z;
    body.move(dt);
    const along = Math.abs(wall.normal.x !== 0 ? body.vel.z : body.vel.x);
    const over =
      body.grounded || this.wallTime > TUNING.wallRunTime || along < 3.5 ||
      input.forward < 0 || !this.probeWall(wall.normal, WALL_REACH + 0.1);
    if (over) {
      // Drop the pull, or running off the end would fling the body sideways.
      if (wall.normal.x !== 0) body.vel.x = 0;
      else body.vel.z = 0;
      this.wall = null;
    }
    return !over;
  }

  /** Kick away from a wall, keeping the speed along it. */
  wallJump(wall: WallContact): void {
    const v = this.body.vel;
    if (wall.normal.x !== 0) v.x = wall.normal.x * TUNING.wallJumpOut;
    else v.z = wall.normal.z * TUNING.wallJumpOut;
    v.y = TUNING.wallJumpUp;
    this.wall = null;
  }

  // ------------------------------------------------------------------ cables

  /** Catch a cable automatically when the hands pass close to it. */
  tryCable(): boolean {
    if (this.cableCooldown > 0) return false;
    const { pos, vel } = this.body;
    const hand = new Vector3(pos.x, pos.y + TUNING.hangHeight, pos.z);
    for (const c of this.cables) {
      const d = hand.clone().sub(c.from).dot(c.dir);
      if (d < 0 || d > c.length * 0.8) continue;
      const nearest = c.from.clone().addScaledVector(c.dir, d);
      if (Math.hypot(nearest.x - hand.x, nearest.z - hand.z) > 1 || Math.abs(nearest.y - hand.y) > 0.9) continue;
      if (vel.dot(c.dir) < 1) continue; // only when heading down the line
      this.cable = c;
      this.cableDistance = d;
      this.cableSpeed = Math.max(6, vel.dot(c.dir));
      this.body.grounded = false;
      this.body.height = BODY.standHeight;
      this.touchGround();
      return true;
    }
    return false;
  }

  /** Ride the cable. Returns false when it lets go at the end. */
  stepCable(dt: number): boolean {
    const c = this.cable;
    if (!c) return false;
    const { pos, vel } = this.body;
    this.cableSpeed = Math.min(TUNING.cableMaxSpeed, this.cableSpeed + TUNING.cableAccel * dt);
    this.cableDistance += this.cableSpeed * dt;
    const target = c.from.clone().addScaledVector(c.dir, Math.min(this.cableDistance, c.length));
    target.y -= TUNING.hangHeight;
    // Ease the body under the line instead of snapping to it.
    const ease = 1 - Math.exp(-14 * dt);
    const flow = c.dir.clone().multiplyScalar(this.cableSpeed * dt);
    pos.add(flow).lerp(target, ease);
    vel.copy(c.dir).multiplyScalar(this.cableSpeed);
    if (this.cableDistance >= c.length) {
      this.releaseCable(0);
      return false;
    }
    return true;
  }

  /** Letting go is only allowed once the landing roof is within reach. */
  get canReleaseCable(): boolean {
    return this.cable !== null && this.cableDistance > this.cable.length * 0.68;
  }

  releaseCable(up: number): void {
    this.cable = null;
    this.cableCooldown = 0.8;
    this.body.vel.y = up;
    // Arrive fast, but at a speed the landing roof can absorb.
    const v = this.body.vel;
    const s = Math.hypot(v.x, v.z);
    if (s > 13) { v.x *= 13 / s; v.z *= 13 / s; }
  }
}
