/** Special moves: vault, ledge mantle, wall run and cable ride. */
import type { Box, CollisionWorld } from '../world/CollisionWorld.ts';
import type { Zipline } from '../world/Level.ts';
import { PlayerPhysics, SLIDE_HEIGHT, STAND_HEIGHT } from './PlayerPhysics.ts';

export interface Traverse {
  kind: 'vault' | 'mantle';
  t: number; duration: number;
  fx: number; fy: number; fz: number;
  tx: number; ty: number; tz: number;
  lift: number;
  exitVx: number; exitVz: number;
}

export interface WallRun { box: Box; nx: number; nz: number; tx: number; tz: number; speed: number; time: number; }

export const WALL_RUN_TIME = 1.7;

export class ParkourSystem {
  traverse: Traverse | null = null;
  wall: WallRun | null = null;
  /** Distance fraction along the cable while riding, else null. */
  zip: number | null = null;
  private zipSpeed = 0;
  private lastWall: Box | null = null;
  private zipCooldown = 0;
  private body: PlayerPhysics;
  private world: CollisionWorld;
  private line: Zipline;

  constructor(body: PlayerPhysics, line: Zipline) {
    this.body = body;
    this.world = body.world;
    this.line = line;
  }

  reset(): void {
    this.traverse = null;
    this.wall = null;
    this.zip = null;
    this.lastWall = null;
    this.zipCooldown = 0;
  }

  /** Landing restores the ability to run any wall again. */
  onGrounded(): void { this.lastWall = null; }

  /** Vault over (or climb onto) a low obstacle straight ahead. */
  tryVault(fx: number, fz: number): boolean {
    const p = this.body, w = this.world;
    for (let d = 0.2; d <= 1.6; d += 0.1) {
      const hit = w.overlap(p.x + fx * d, p.y + 0.3, p.z + fz * d, 1.1, 0.2);
      if (!hit) continue;
      const rise = hit.maxY - p.y;
      if (rise < 0.3 || rise > 1.35) return false;
      const over = hit.maxY + 0.05;
      // Room to pass above the obstacle, otherwise it is really a wall.
      if (!w.free(p.x + fx * d, over, p.z + fz * d, SLIDE_HEIGHT)) return false;
      for (let e = d + 0.5; e <= d + 2.4; e += 0.1) {
        const x = p.x + fx * e, z = p.z + fz * e;
        if (!w.free(x, over, z, SLIDE_HEIGHT)) break;
        if (w.free(x, p.y + 0.02, z, STAND_HEIGHT)) {
          this.begin('vault', x, p.y + 0.02, z, rise + 0.1, 0.38, fx, fz);
          return true;
        }
      }
      // Too deep to clear: climb on top instead.
      const x = p.x + fx * (d + 0.5), z = p.z + fz * (d + 0.5);
      if (!w.free(x, over, z, STAND_HEIGHT)) return false;
      this.begin('mantle', x, over, z, 0, 0.36, fx, fz);
      return true;
    }
    return false;
  }

  /** Grab a roof edge that is just above the feet while airborne. */
  tryMantle(fx: number, fz: number): boolean {
    const p = this.body, w = this.world;
    const hit = w.overlap(p.x + fx * 0.45, p.y + 0.25, p.z + fz * 0.45, 1.65, 0.3);
    if (!hit || hit.run) return false;
    const rise = hit.maxY - p.y;
    if (rise <= 0.25 || rise > 1.9) return false;
    const x = p.x + fx * 0.85, z = p.z + fz * 0.85, y = hit.maxY + 0.02;
    // Must have headroom to rise, and a clear spot on top.
    if (!w.free(p.x, y, p.z, SLIDE_HEIGHT) || !w.free(x, y, z, STAND_HEIGHT)) return false;
    this.begin('mantle', x, y, z, 0, 0.22 + rise * 0.1, fx, fz);
    return true;
  }

  private begin(kind: 'vault' | 'mantle', tx: number, ty: number, tz: number, lift: number, duration: number, fx: number, fz: number): void {
    const p = this.body;
    const exit = Math.max(kind === 'vault' ? 6 : 4.5, p.speed);
    this.traverse = { kind, t: 0, duration, fx: p.x, fy: p.y, fz: p.z, tx, ty, tz, lift, exitVx: fx * exit, exitVz: fz * exit };
    this.wall = null;
    p.height = STAND_HEIGHT;
    p.vx = p.vy = p.vz = 0;
  }

  stepTraverse(dt: number): void {
    const m = this.traverse!, p = this.body;
    m.t = Math.min(1, m.t + dt / m.duration);
    const t = m.t;
    if (m.kind === 'vault') {
      p.x = m.fx + (m.tx - m.fx) * t;
      p.z = m.fz + (m.tz - m.fz) * t;
      p.y = m.fy + (m.ty - m.fy) * t + Math.sin(Math.PI * t) * m.lift;
    } else {
      // Up first, then forward, so the body never passes through the ledge.
      const up = Math.min(1, t / 0.6), along = Math.max(0, (t - 0.6) / 0.4);
      p.y = m.fy + (m.ty - m.fy) * (up * (2 - up));
      p.x = m.fx + (m.tx - m.fx) * along;
      p.z = m.fz + (m.tz - m.fz) * along;
    }
    if (t >= 1) {
      p.vx = m.exitVx; p.vz = m.exitVz; p.vy = 0;
      p.grounded = true;
      this.traverse = null;
    }
  }

  tryWallRun(fx: number, fz: number): boolean {
    const p = this.body;
    if (p.speed < 5 || p.vy > 6 || p.vy < -9) return false;
    for (const b of this.world.boxes) {
      if (!b.run || b === this.lastWall) continue;
      if (p.y + 1.4 < b.minY || p.y + 0.6 > b.maxY) continue;
      let nx = 0, nz = 0;
      if (p.z > b.minZ && p.z < b.maxZ) {
        if (p.x < b.minX && b.minX - p.x < 1) nx = -1;
        else if (p.x > b.maxX && p.x - b.maxX < 1) nx = 1;
      } else if (p.x > b.minX && p.x < b.maxX) {
        if (p.z < b.minZ && b.minZ - p.z < 1) nz = -1;
        else if (p.z > b.maxZ && p.z - b.maxZ < 1) nz = 1;
      }
      if (!nx && !nz) continue;
      // Running straight at the wall is a bump, not a wall run.
      if (Math.abs(fx * nx + fz * nz) > 0.8) continue;
      const dot = p.vx * nx + p.vz * nz;
      const ax = p.vx - nx * dot, az = p.vz - nz * dot;
      const along = Math.hypot(ax, az);
      if (along < 4.5) continue;
      this.wall = { box: b, nx, nz, tx: ax / along, tz: az / along, speed: Math.max(9, p.speed), time: 0 };
      this.lastWall = b;
      p.vy = Math.min(2.6, Math.max(p.vy, 1.8));
      return true;
    }
    return false;
  }

  /** Advances a wall run; returns false once it is over. */
  stepWallRun(dt: number, holdingForward: boolean): boolean {
    const w = this.wall!, p = this.body;
    w.time += dt;
    const b = w.box;
    const beside = w.nx ? p.z > b.minZ - 0.2 && p.z < b.maxZ + 0.2 : p.x > b.minX - 0.2 && p.x < b.maxX + 0.2;
    if (!beside || !holdingForward || w.time > WALL_RUN_TIME || p.grounded || p.speed < 3) {
      this.wall = null;
      return false;
    }
    p.vx = w.tx * w.speed - w.nx * 2.5;
    p.vz = w.tz * w.speed - w.nz * 2.5;
    // Gravity creeps back in as the run goes on.
    p.vy -= (2 + 6 * (w.time / WALL_RUN_TIME) ** 2) * dt;
    return true;
  }

  wallJump(fx: number, fz: number): void {
    const w = this.wall!, p = this.body;
    // Carry the run, push off the wall, and lean toward where the player looks.
    p.vx = w.tx * w.speed + w.nx * 5 + fx * 1;
    p.vz = w.tz * w.speed + w.nz * 5 + fz * 1;
    p.vy = 7.8;
    this.wall = null;
  }

  tryZip(dt: number): boolean {
    this.zipCooldown = Math.max(0, this.zipCooldown - dt);
    const p = this.body, l = this.line;
    if (this.zipCooldown > 0) return false;
    if (Math.abs(p.x - l.ax) > 2.1 || p.z > l.az + 2 || p.z < l.az - 2.5) return false;
    if (p.y + 2.2 < l.ay - 1.2 || p.y > l.ay) return false;
    this.zip = Math.min(0.99, Math.max(0, (l.az - p.z) / (l.az - l.bz)));
    this.zipSpeed = Math.max(8, p.speed);
    p.height = STAND_HEIGHT;
    this.wall = null;
    return true;
  }

  stepZip(dt: number, release: boolean): void {
    const p = this.body, l = this.line;
    const length = Math.hypot(l.bx - l.ax, l.by - l.ay, l.bz - l.az);
    this.zipSpeed = Math.min(17, this.zipSpeed + 6 * dt);
    this.zip = Math.min(1, this.zip! + (this.zipSpeed * dt) / length);
    const k = Math.min(1, dt * 10);
    const px = p.x, py = p.y, pz = p.z;
    p.x += (l.ax + (l.bx - l.ax) * this.zip - p.x) * k;
    p.y = l.ay + (l.by - l.ay) * this.zip - 2.1;
    p.z = l.az + (l.bz - l.az) * this.zip;
    p.vx = (p.x - px) / dt; p.vy = (p.y - py) / dt; p.vz = (p.z - pz) / dt;
    if (release || this.zip >= 1) {
      p.vx = 0;
      p.vz = -Math.min(12, this.zipSpeed);
      p.vy = release ? 4 : 0;
      this.zip = null;
      this.zipCooldown = 1;
    }
  }
}
