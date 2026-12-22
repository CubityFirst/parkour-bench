import { NO_MANTLE, NO_VAULT, NO_WALLRUN } from '../world/CollisionWorld';
import type { Box, CollisionWorld } from '../world/CollisionWorld';
import type { PlayerPhysics } from './PlayerPhysics';
import { Tuning } from './PlayerTuning';

/** A wall face the player can run along. All walls are axis aligned. */
export interface WallHit {
  box: Box;
  /** Wall normal, pointing from the wall towards the player. */
  nx: number;
  nz: number;
  /** Unit travel direction along the wall. */
  tx: number;
  tz: number;
  /** +1 when the wall is on the player's right, -1 when it is on the left. */
  side: number;
  /** Distance between the player's collider and the wall face. */
  gap: number;
  /** Identifies this face, used to stop the same wall being reused in one jump. */
  key: number;
}

/** A ledge that can be climbed. */
export interface LedgeHit {
  top: number;
  /** Where the player's feet end up. */
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  /** Only a crouched body fits on top. */
  crouch: boolean;
}

/** A low obstacle that can be vaulted over, or climbed onto when it is deep. */
export interface VaultHit {
  over: boolean;
  top: number;
  /** Distance along the travel direction to the obstacle's near side. */
  frontDist: number;
  /** Distance along the travel direction where the move ends. */
  endDist: number;
  dirX: number;
  dirZ: number;
  crouch: boolean;
}

const AXES: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * Geometry queries behind the parkour moves. This class only answers
 * "is there a wall / ledge / obstacle here?". The controller decides when to
 * act on the answer.
 */
export class ParkourSystem {
  private readonly found: Box[] = [];
  private readonly tops: number[] = [];

  constructor(
    private readonly world: CollisionWorld,
    private readonly physics: PlayerPhysics,
  ) {}

  /**
   * Looks for a wall beside the player that suits a wall run.
   *
   * @param velX,velZ   horizontal velocity before any collision response
   * @param lookX,lookZ horizontal look direction
   * @param blockedKey  face that may not be used again yet
   */
  findWall(
    px: number,
    py: number,
    pz: number,
    velX: number,
    velZ: number,
    lookX: number,
    lookZ: number,
    blockedKey: number,
  ): WallHit | null {
    const r = Tuning.radius;
    const reach = Tuning.wallReach;
    const speed = Math.hypot(velX, velZ);
    let best: WallHit | null = null;
    let bestScore = 0;

    for (let a = 0; a < AXES.length; a++) {
      const nx = AXES[a][0];
      const nz = AXES[a][1];
      // Moving away from this wall: not a wall run.
      if (velX * nx + velZ * nz > 1.5) continue;

      // Thin slab between the collider and `reach` beyond it, on the wall side.
      const lowY = py + 0.45;
      const highY = py + 1.35;
      let minX = px - r + 0.08;
      let maxX = px + r - 0.08;
      let minZ = pz - r + 0.08;
      let maxZ = pz + r - 0.08;
      if (nx > 0) {
        minX = px - r - reach;
        maxX = px - r + 0.02;
      } else if (nx < 0) {
        minX = px + r - 0.02;
        maxX = px + r + reach;
      } else if (nz > 0) {
        minZ = pz - r - reach;
        maxZ = pz - r + 0.02;
      } else {
        minZ = pz + r - 0.02;
        maxZ = pz + r + reach;
      }

      // Travel direction along the wall.
      const ax = nz !== 0 ? 1 : 0;
      const az = nx !== 0 ? 1 : 0;
      const velAlong = velX * ax + velZ * az;
      const lookAlong = lookX * ax + lookZ * az;
      const dir = Math.abs(velAlong) > 0.5 ? Math.sign(velAlong) : Math.sign(lookAlong);
      if (dir === 0) continue;
      const along = Math.abs(velAlong);
      // Needs real speed along the wall, and the player has to face along it.
      if (along < 3 || along < speed * 0.5) continue;
      if (lookAlong * dir < 0.2) continue;

      const found = this.world.query(minX, lowY, minZ, maxX, highY, maxZ, this.found);
      for (let i = 0; i < found.length; i++) {
        const b = found[i];
        if (b.flags & NO_WALLRUN) continue;
        // One box has to cover the whole body band, so railings and kerbs do not count.
        if (b.minY > lowY || b.maxY < highY) continue;
        let face: number;
        let gap: number;
        let lo: number;
        let hi: number;
        let pos: number;
        if (nx > 0) {
          face = b.maxX;
          gap = px - r - face;
          lo = b.minZ;
          hi = b.maxZ;
          pos = pz;
        } else if (nx < 0) {
          face = b.minX;
          gap = face - (px + r);
          lo = b.minZ;
          hi = b.maxZ;
          pos = pz;
        } else if (nz > 0) {
          face = b.maxZ;
          gap = pz - r - face;
          lo = b.minX;
          hi = b.maxX;
          pos = px;
        } else {
          face = b.minZ;
          gap = face - (pz + r);
          lo = b.minX;
          hi = b.maxX;
          pos = px;
        }
        if (gap < -0.03 || gap > reach) continue;
        // The wall has to continue ahead of the player.
        const ahead = pos + dir * 0.4;
        if (ahead < lo || ahead > hi) continue;
        const key = b.id * 4 + a;
        if (key === blockedKey) continue;
        const score = along - gap;
        if (best === null || score > bestScore) {
          const tx = ax * dir;
          const tz = az * dir;
          // Right-hand vector of the travel direction is (-tz, tx).
          const side = Math.sign(-nx * -tz + -nz * tx) || 1;
          best = { box: b, nx, nz, tx, tz, side, gap: Math.max(0, gap), key };
          bestScore = score;
        }
      }
    }
    return best;
  }

  /** True while the wall is still beside the player during a run. */
  wallContinues(px: number, py: number, pz: number, wall: WallHit): boolean {
    const b = wall.box;
    const r = Tuning.radius;
    const chest = py + 0.9;
    if (b.minY > chest || b.maxY < chest) return false;
    let gap: number;
    let lo: number;
    let hi: number;
    let pos: number;
    if (wall.nx > 0) {
      gap = px - r - b.maxX;
      lo = b.minZ;
      hi = b.maxZ;
      pos = pz;
    } else if (wall.nx < 0) {
      gap = b.minX - (px + r);
      lo = b.minZ;
      hi = b.maxZ;
      pos = pz;
    } else if (wall.nz > 0) {
      gap = pz - r - b.maxZ;
      lo = b.minX;
      hi = b.maxX;
      pos = px;
    } else {
      gap = b.minZ - (pz + r);
      lo = b.minX;
      hi = b.maxX;
      pos = px;
    }
    if (gap > Tuning.wallReach + 0.15 || gap < -0.05) return false;
    const travel = wall.nx !== 0 ? wall.tz : wall.tx;
    const ahead = pos + travel * 0.1;
    return ahead >= lo && ahead <= hi;
  }

  /**
   * Looks for a ledge in front of the player whose top is within reach.
   * `dirX/dirZ` must be one of the four axis directions.
   */
  findLedge(
    px: number,
    py: number,
    pz: number,
    height: number,
    dirX: number,
    dirZ: number,
    maxUp: number,
  ): LedgeHit | null {
    const r = Tuning.radius;
    const depth = 0.38;
    const lowY = py + 0.05;
    const highY = py + maxUp;
    let minX = px - r + 0.05;
    let maxX = px + r - 0.05;
    let minZ = pz - r + 0.05;
    let maxZ = pz + r - 0.05;
    if (dirX > 0) {
      minX = px + r - 0.03;
      maxX = px + r + depth;
    } else if (dirX < 0) {
      minX = px - r - depth;
      maxX = px - r + 0.03;
    } else if (dirZ > 0) {
      minZ = pz + r - 0.03;
      maxZ = pz + r + depth;
    } else {
      minZ = pz - r - depth;
      maxZ = pz - r + 0.03;
    }

    const found = this.world.query(minX, lowY, minZ, maxX, highY, maxZ, this.found);
    const tops = this.tops;
    tops.length = 0;
    // Near face of the closest blocking box, along the climb direction.
    let face = Infinity;
    for (let i = 0; i < found.length; i++) {
      const b = found[i];
      if (b.maxY <= lowY || b.maxY > highY) continue;
      if (b.flags & NO_MANTLE) continue;
      let f: number;
      if (dirX > 0) f = b.minX - (px + r);
      else if (dirX < 0) f = px - r - b.maxX;
      else if (dirZ > 0) f = b.minZ - (pz + r);
      else f = pz - r - b.maxZ;
      if (f < -0.05) continue; // already overlapping it sideways: not in front of us
      if (f < face) face = f;
      tops.push(b.maxY);
    }
    if (tops.length === 0) return null;
    tops.sort(ascending);
    face = Math.max(0, face);

    const tx = px + dirX * (face + 2 * r + 0.06);
    const tz = pz + dirZ * (face + 2 * r + 0.06);
    let last = -Infinity;
    for (let i = 0; i < tops.length; i++) {
      const top = tops[i];
      if (top - last < 0.01) continue;
      last = top;
      const feet = top + 0.02;
      let crouch = false;
      if (!this.physics.fits(tx, feet, tz, Tuning.standHeight)) {
        if (!this.physics.fits(tx, feet, tz, Tuning.crouchHeight)) continue;
        crouch = true;
      }
      // There must be something to stand on, and room to rise past the edge.
      if (!this.world.overlaps(tx - r, top - 0.15, tz - r, tx + r, top + 0.01, tz + r)) continue;
      const riseTop = feet + Tuning.crouchHeight;
      if (riseTop > py + height) {
        if (this.world.overlaps(px - r, py + height, pz - r, px + r, riseTop, pz + r)) continue;
      }
      return { top, x: tx, z: tz, dirX, dirZ, crouch };
    }
    return null;
  }

  /**
   * Looks for a low obstacle along a travel direction (any horizontal unit
   * vector). Returns how to get over it, or onto it when it is too deep.
   */
  findVault(
    px: number,
    py: number,
    pz: number,
    height: number,
    dirX: number,
    dirZ: number,
    speed: number,
  ): VaultHit | null {
    const r = Tuning.radius;
    const reach = Tuning.vaultReachBase + speed * Tuning.vaultReachPerSpeed;
    const stepLen = 0.08;

    // 1. March forwards until the body is blocked.
    let front = -1;
    for (let s = stepLen; s <= reach + 1e-6; s += stepLen) {
      if (!this.physics.fits(px + dirX * s, py + 0.06, pz + dirZ * s, height - 0.06)) {
        front = s;
        break;
      }
    }
    if (front < 0) return null;

    // 2. Measure the top of whatever blocks the way.
    const bx = px + dirX * (front + 0.04);
    const bz = pz + dirZ * (front + 0.04);
    const found = this.world.query(
      bx - r,
      py + 0.06,
      bz - r,
      bx + r,
      py + height,
      bz + r,
      this.found,
    );
    let top = -Infinity;
    for (let i = 0; i < found.length; i++) {
      const b = found[i];
      if (
        b.maxX <= bx - r + 1e-4 ||
        b.minX >= bx + r - 1e-4 ||
        b.maxZ <= bz - r + 1e-4 ||
        b.minZ >= bz + r - 1e-4 ||
        b.maxY <= py + 0.06 ||
        b.minY >= py + height
      ) {
        continue;
      }
      if (b.flags & NO_VAULT) return null;
      if (b.maxY > top) top = b.maxY;
    }
    const rise = top - py;
    if (rise < Tuning.vaultMinHeight || rise > Tuning.vaultMaxHeight) return null;

    // 3. March across the top. The move goes over when the obstacle ends
    //    within range, with the body tucked to crouch height above it.
    const feet = top + 0.04;
    const limit = front + Tuning.vaultMaxDepth + 2 * r + 0.2;
    for (let s = front; s <= limit; s += stepLen) {
      const x = px + dirX * s;
      const z = pz + dirZ * s;
      if (!this.physics.fits(x, feet, z, Tuning.crouchHeight)) break;
      if (s > front && !this.world.overlaps(x - r, py + 0.3, z - r, x + r, feet, z + r)) {
        return {
          over: true,
          top,
          frontDist: front,
          endDist: s + 0.05,
          dirX,
          dirZ,
          crouch: !this.physics.fits(x, feet, z, Tuning.standHeight),
        };
      }
    }

    // 4. Too deep to clear: climb onto it instead, if there is room on top.
    const onto = front + 2 * r + 0.14;
    const ox = px + dirX * onto;
    const oz = pz + dirZ * onto;
    let crouch = false;
    if (!this.physics.fits(ox, feet, oz, Tuning.standHeight)) {
      if (!this.physics.fits(ox, feet, oz, Tuning.crouchHeight)) return null;
      crouch = true;
    }
    for (let s = front; s < onto; s += stepLen) {
      if (!this.physics.fits(px + dirX * s, feet, pz + dirZ * s, Tuning.crouchHeight)) return null;
    }
    return { over: false, top, frontDist: front, endDist: onto, dirX, dirZ, crouch };
  }
}

function ascending(a: number, b: number): number {
  return a - b;
}
