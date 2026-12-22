import type { Box, CollisionWorld } from '../world/CollisionWorld';
import { Tuning } from './PlayerTuning';

/** The player's collider: a box standing on its feet position. */
export interface Body {
  x: number;
  /** Feet height. */
  y: number;
  z: number;
  height: number;
}

export class MoveResult {
  hitX = false;
  hitZ = false;
  hitDown = false;
  hitUp = false;
  /** Height gained by an automatic step-up during this move. */
  stepDelta = 0;

  reset(): void {
    this.hitX = false;
    this.hitZ = false;
    this.hitDown = false;
    this.hitUp = false;
    this.stepDelta = 0;
  }
}

const EPS = 1e-5;

/**
 * Kinematic box mover.
 *
 * A move is resolved one axis at a time: the requested offset on that axis is
 * clipped against every box found in the swept region, so the collider never
 * ends up inside geometry and can never skip through it, however fast it goes.
 */
export class PlayerPhysics {
  private readonly candidates: Box[] = [];
  private readonly tmp = new MoveResult();
  private readonly alt = new MoveResult();
  private readonly probe: Body = { x: 0, y: 0, z: 0, height: 0 };

  constructor(readonly world: CollisionWorld) {}

  /**
   * Moves the body and reports what it ran into. With `allowStep`, a blocked
   * horizontal move is retried from a raised position so low kerbs and roof
   * lips are walked over instead of stopping the player dead.
   */
  move(body: Body, dx: number, dy: number, dz: number, allowStep: boolean, out: MoveResult): void {
    out.reset();
    const sx = body.x;
    const sy = body.y;
    const sz = body.z;
    this.clip(body, dx, dy, dz, out);
    if (!allowStep || !(out.hitX || out.hitZ)) return;

    const nx = body.x;
    const ny = body.y;
    const nz = body.z;

    body.x = sx;
    body.y = sy;
    body.z = sz;
    const tmp = this.tmp;
    tmp.reset();
    this.clip(body, 0, Tuning.stepHeight, 0, tmp);
    const rise = body.y - sy;
    const alt = this.alt;
    alt.reset();
    this.clip(body, dx, 0, dz, alt);
    tmp.reset();
    this.clip(body, 0, -rise + Math.min(dy, 0), 0, tmp);

    const flat = (nx - sx) * (nx - sx) + (nz - sz) * (nz - sz);
    const stepped = (body.x - sx) * (body.x - sx) + (body.z - sz) * (body.z - sz);
    if (stepped > flat + 1e-7) {
      out.stepDelta = body.y - ny;
      out.hitX = alt.hitX;
      out.hitZ = alt.hitZ;
      out.hitDown = tmp.hitDown;
      return;
    }
    body.x = nx;
    body.y = ny;
    body.z = nz;
  }

  /**
   * Pulls the body down onto ground that is at most `distance` below it.
   * Returns the distance dropped, or -1 when there is nothing to stand on.
   */
  snapDown(body: Body, distance: number): number {
    const startY = body.y;
    const tmp = this.tmp;
    tmp.reset();
    this.clip(body, 0, -distance, 0, tmp);
    if (tmp.hitDown) return startY - body.y;
    body.y = startY;
    return -1;
  }

  /** True when a body of the given height fits at the position. */
  fits(x: number, y: number, z: number, height: number): boolean {
    const r = Tuning.radius;
    return !this.world.overlaps(x - r, y, z - r, x + r, y + height, z + r);
  }

  /**
   * Finds the floor under a point by dropping a probe body. Returns the feet
   * height where it comes to rest, or null when nothing is hit within range.
   */
  findFloor(x: number, y: number, z: number, height: number, maxDrop: number): number | null {
    const probe = this.probe;
    probe.x = x;
    probe.y = y;
    probe.z = z;
    probe.height = height;
    const tmp = this.tmp;
    tmp.reset();
    this.clip(probe, 0, -maxDrop, 0, tmp);
    return tmp.hitDown ? probe.y : null;
  }

  private clip(body: Body, dx: number, dy: number, dz: number, out: MoveResult): void {
    const r = Tuning.radius;
    let minX = body.x - r;
    let maxX = body.x + r;
    let minY = body.y;
    let maxY = body.y + body.height;
    let minZ = body.z - r;
    let maxZ = body.z + r;

    const cand = this.world.query(
      Math.min(minX, minX + dx) - 0.01,
      Math.min(minY, minY + dy) - 0.01,
      Math.min(minZ, minZ + dz) - 0.01,
      Math.max(maxX, maxX + dx) + 0.01,
      Math.max(maxY, maxY + dy) + 0.01,
      Math.max(maxZ, maxZ + dz) + 0.01,
      this.candidates,
    );
    if (cand.length === 0) {
      body.x += dx;
      body.y += dy;
      body.z += dz;
      return;
    }

    // Vertical first, so the player settles onto a surface before sliding along it.
    if (dy !== 0) {
      let oy = dy;
      for (let i = 0; i < cand.length; i++) {
        const c = cand[i];
        if (maxX <= c.minX + EPS || minX >= c.maxX - EPS) continue;
        if (maxZ <= c.minZ + EPS || minZ >= c.maxZ - EPS) continue;
        if (dy > 0) {
          if (maxY <= c.minY + EPS) {
            const d = Math.max(0, c.minY - maxY);
            if (d <= oy) {
              oy = d;
              out.hitUp = true;
            }
          }
        } else if (minY >= c.maxY - EPS) {
          const d = Math.min(0, c.maxY - minY);
          if (d >= oy) {
            oy = d;
            out.hitDown = true;
          }
        }
      }
      minY += oy;
      maxY += oy;
      body.y += oy;
    }

    // Then the horizontal axes, larger offset first to reduce corner snagging.
    const xFirst = Math.abs(dx) >= Math.abs(dz);
    for (let pass = 0; pass < 2; pass++) {
      const doX = pass === 0 ? xFirst : !xFirst;
      if (doX) {
        if (dx === 0) continue;
        let ox = dx;
        for (let i = 0; i < cand.length; i++) {
          const c = cand[i];
          if (maxY <= c.minY + EPS || minY >= c.maxY - EPS) continue;
          if (maxZ <= c.minZ + EPS || minZ >= c.maxZ - EPS) continue;
          if (dx > 0) {
            if (maxX <= c.minX + EPS) {
              const d = Math.max(0, c.minX - maxX);
              if (d < ox) {
                ox = d;
                out.hitX = true;
              }
            }
          } else if (minX >= c.maxX - EPS) {
            const d = Math.min(0, c.maxX - minX);
            if (d > ox) {
              ox = d;
              out.hitX = true;
            }
          }
        }
        minX += ox;
        maxX += ox;
        body.x += ox;
      } else {
        if (dz === 0) continue;
        let oz = dz;
        for (let i = 0; i < cand.length; i++) {
          const c = cand[i];
          if (maxY <= c.minY + EPS || minY >= c.maxY - EPS) continue;
          if (maxX <= c.minX + EPS || minX >= c.maxX - EPS) continue;
          if (dz > 0) {
            if (maxZ <= c.minZ + EPS) {
              const d = Math.max(0, c.minZ - maxZ);
              if (d < oz) {
                oz = d;
                out.hitZ = true;
              }
            }
          } else if (minZ >= c.maxZ - EPS) {
            const d = Math.min(0, c.maxZ - minZ);
            if (d > oz) {
              oz = d;
              out.hitZ = true;
            }
          }
        }
        minZ += oz;
        maxZ += oz;
        body.z += oz;
      }
    }
  }
}
