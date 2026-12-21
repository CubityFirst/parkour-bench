import { Vector3 } from 'three';
import type { Collider, CollisionWorld } from '../world/CollisionWorld.ts';
import type { ZipLine } from '../world/Course.ts';
import { BODY, LINE, MANTLE, VAULT, WALL } from './config.ts';

/** A vertical face the runner can run along. The normal points off the wall. */
export interface WallContact {
  nx: number;
  nz: number;
  /** World coordinate of the face on its normal axis; identifies the wall. */
  plane: number;
  distance: number;
}

/** A short authored movement over or onto geometry (vault or ledge climb). */
export interface ScriptedMove {
  kind: 'vault' | 'mantle';
  from: Vector3;
  to: Vector3;
  /** Highest point the feet must reach. */
  top: number;
  /** Fraction of the path by which the feet must be up, and may come down again. */
  upBy: number;
  downFrom: number;
  duration: number;
  time: number;
  exitVelocity: Vector3;
}

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** Reads the world around the runner and answers "what move is possible here?" */
export class ParkourSystem {
  private readonly world: CollisionWorld;
  private readonly lines: ZipLine[];

  constructor(world: CollisionWorld, lines: ZipLine[]) {
    this.world = world;
    this.lines = lines;
  }

  /** Closest vertical face within reach that is tall enough to run along. */
  findWall(pos: Vector3, keep?: WallContact): WallContact | null {
    const r = BODY.radius;
    const reach = r + WALL.reach;
    let best: WallContact | null = null;
    // Only faces spanning shin to chest height count, so crates are ignored.
    for (const c of this.world.query(pos.x - reach, pos.y + 0.5, pos.z - reach, pos.x + reach, pos.y + 1.3, pos.z + reach)) {
      if (c.y1 < pos.y + 1.3 || c.y0 > pos.y + 0.5 || c.y1 - c.y0 < 2.4) continue;
      const consider = (nx: number, nz: number, plane: number, distance: number): void => {
        if (distance < r - 0.02 || distance > reach) return;
        if (keep && (keep.nx !== nx || keep.nz !== nz)) return;
        if (!best || distance < best.distance) best = { nx, nz, plane, distance };
      };
      if (pos.z > c.z0 && pos.z < c.z1) {
        consider(-1, 0, c.x0, c.x0 - pos.x);
        consider(1, 0, c.x1, pos.x - c.x1);
      }
      if (pos.x > c.x0 && pos.x < c.x1) {
        consider(0, -1, c.z0, c.z0 - pos.z);
        consider(0, 1, c.z1, pos.z - c.z1);
      }
    }
    return best;
  }

  /** Look ahead for a waist-high obstacle with clear space above it. */
  findVault(pos: Vector3, fx: number, fz: number, speed: number): ScriptedMove | null {
    const r = BODY.radius;
    const reach = r + VAULT.reach + speed * VAULT.reachPerSpeed;
    const hit = this.probeTop(pos, fx, fz, reach, VAULT.minHeight, VAULT.maxHeight, 0.9);
    if (!hit) return null;
    const top = hit.box.y1 + 0.03;

    // Walk forward at the obstacle's height: the way must be open, and we note
    // where the body first and last overlaps the obstacle below it.
    let enter = -1;
    let leave = -1;
    const limit = hit.distance + VAULT.maxThickness + r * 2;
    for (let d = 0; d <= limit; d += 0.08) {
      const x = pos.x + fx * d, z = pos.z + fz * d;
      if (!this.world.isFree(x, top, z, r, BODY.slideHeight)) return null;
      const over = !this.world.isFree(x, top - 0.25, z, r, 0.2);
      if (over && enter < 0) enter = d;
      if (!over && enter >= 0) {
        leave = d;
        break;
      }
    }
    if (enter < 0) return null;

    const pace = Math.max(speed, VAULT.minSpeed);
    const exit = new Vector3(fx * pace, 0, fz * pace);
    if (leave < 0) {
      // Too deep to clear in one move: hop up onto it instead.
      const d = hit.distance + r + 0.15;
      const to = new Vector3(pos.x + fx * d, top, pos.z + fz * d);
      if (!this.world.isFree(to.x, to.y, to.z, r, BODY.standHeight)) return null;
      return this.script('vault', pos, to, top, Math.max(0.35, enter / d), 1, Math.max(0.2, d / pace), exit);
    }

    const total = leave + 0.55;
    let endY = pos.y + (top - pos.y) * 0.4;
    const ex = pos.x + fx * total, ez = pos.z + fz * total;
    if (!this.world.isFree(ex, endY, ez, r, BODY.slideHeight)) endY = top;
    if (!this.world.isFree(ex, endY, ez, r, BODY.slideHeight)) return null;
    exit.y = -1.5;
    return this.script(
      'vault', pos, new Vector3(ex, endY, ez), top,
      Math.max(0.2, enter / total), leave / total, Math.max(0.24, total / pace), exit,
    );
  }

  /** Find a ledge in front that can be grabbed from the air. */
  findLedge(pos: Vector3, vel: Vector3, fx: number, fz: number, apexGain: number): ScriptedMove | null {
    const r = BODY.radius;
    const hit = this.probeTop(pos, fx, fz, r * 1.42 + MANTLE.reach, 0.02, MANTLE.maxHeight, MANTLE.maxHeight);
    if (!hit) return null;
    const rise = hit.box.y1 - pos.y;
    // Still climbing fast enough to clear it: leave the jump alone.
    if (apexGain > rise + 0.05) return null;

    const top = hit.box.y1 + 0.01;
    const d = hit.distance + r + 0.1;
    const to = new Vector3(pos.x + fx * d, top, pos.z + fz * d);
    if (!this.world.isFree(to.x, to.y, to.z, r, BODY.slideHeight)) return null;
    // The column straight up must be open too, or we would climb through a slab.
    if (!this.world.isFree(pos.x, pos.y + 0.05, pos.z, r * 0.9, rise + BODY.slideHeight)) return null;

    const speed = Math.max(0, vel.x * fx + vel.z * fz);
    const keep = Math.max(3.6, speed * (1 - 0.2 * rise));
    const move = this.script('mantle', pos, to, top, 0.68, 1, 0.13 + 0.17 * rise, new Vector3(fx * keep, 0, fz * keep));
    return move;
  }

  /** March forward to the first box whose top lies in the given height band. */
  private probeTop(
    pos: Vector3, fx: number, fz: number, reach: number, minH: number, maxH: number, maxBase: number,
  ): { box: Collider; distance: number } | null {
    const w = 0.04;
    for (let d = BODY.radius * 0.8; d <= reach; d += 0.08) {
      const x = pos.x + fx * d, z = pos.z + fz * d;
      let best: Collider | null = null;
      for (const c of this.world.query(x - w, pos.y + 0.01, z - w, x + w, pos.y + maxH + 0.4, z + w)) {
        if (c.y0 > pos.y + maxBase) continue;
        if (!best || c.y1 > best.y1) best = c;
      }
      if (best) {
        const h = best.y1 - pos.y;
        return h >= minH && h <= maxH ? { box: best, distance: d } : null;
      }
    }
    return null;
  }

  private script(
    kind: ScriptedMove['kind'], from: Vector3, to: Vector3, top: number,
    upBy: number, downFrom: number, duration: number, exitVelocity: Vector3,
  ): ScriptedMove {
    return { kind, from: from.clone(), to, top, upBy, downFrom, duration, time: 0, exitVelocity };
  }

  /** Advance a scripted move, writing the new feet position. True when done. */
  advance(m: ScriptedMove, dt: number, out: Vector3): boolean {
    m.time += dt;
    const t = Math.min(1, m.time / m.duration);
    // Vaults keep a constant pace; climbs go up first and forward afterwards.
    const h = m.kind === 'vault' ? t : smooth((t - 0.35) / 0.65);
    out.x = m.from.x + (m.to.x - m.from.x) * h;
    out.z = m.from.z + (m.to.z - m.from.z) * h;
    if (t < m.upBy) out.y = m.from.y + (m.top - m.from.y) * smooth(t / m.upBy);
    else if (t > m.downFrom) out.y = m.top + (m.to.y - m.top) * smooth((t - m.downFrom) / (1 - m.downFrom));
    else out.y = m.top;
    return t >= 1;
  }

  /** Nearest cable within arm's reach, with the parameter along it. */
  findLine(pos: Vector3): { line: ZipLine; t: number } | null {
    for (const line of this.lines) {
      const { a, b } = line;
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      const hy = pos.y + LINE.hang;
      const t = ((pos.x - a.x) * dx + (hy - a.y) * dy + (pos.z - a.z) * dz) / (dx * dx + dy * dy + dz * dz);
      if (t < 0.02 || t > 0.85) continue;
      if (Math.hypot(pos.x - a.x - dx * t, hy - a.y - dy * t, pos.z - a.z - dz * t) < LINE.grab) return { line, t };
    }
    return null;
  }
}
