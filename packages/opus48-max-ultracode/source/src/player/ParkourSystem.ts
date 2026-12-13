import { PHYS } from '../core/constants';
import type { CollisionWorld, Collider } from '../world/CollisionWorld';
import type { PlayerPhysics } from './PlayerPhysics';

export interface WallDetect {
  side: 1 | -1; // +1 wall on the player's right, -1 on the left
  nx: number; // outward wall normal (points toward the player)
  nz: number;
  collider: Collider;
}
export interface VaultDetect {
  topY: number;
  exitX: number;
  exitZ: number;
}
export interface MantleDetect {
  topY: number;
  landX: number;
  landZ: number;
}

/**
 * Detection helpers for the parkour moves. These only *find* opportunities;
 * PlayerController decides whether to act on them and enforces the anti-exploit
 * rules (wall-run cooldown/chain, launch-speed clamps, etc.).
 */
export class ParkourSystem {
  constructor(private readonly world: CollisionWorld) {}

  /** Nearest runnable wall on the left/right within detect range. */
  detectWall(p: PlayerPhysics, rightX: number, rightZ: number): WallDetect | null {
    const maxDist = p.radius + PHYS.wallRunDetectDist;
    const yLo = p.feetY + 0.3;
    const yHi = p.headY - 0.3;
    const right = this.world.rayXZ(p.pos, rightX, rightZ, maxDist, yLo, yHi);
    const left = this.world.rayXZ(p.pos, -rightX, -rightZ, maxDist, yLo, yHi);
    const rightOk = right && right.collider.runnable;
    const leftOk = left && left.collider.runnable;
    if (rightOk && (!leftOk || right!.dist <= left!.dist)) {
      return { side: 1, nx: right!.nx, nz: right!.nz, collider: right!.collider };
    }
    if (leftOk) {
      return { side: -1, nx: left!.nx, nz: left!.nz, collider: left!.collider };
    }
    return null;
  }

  /** A low obstacle directly ahead that can be vaulted, with a clear arc + landing. */
  detectVault(p: PlayerPhysics, dirX: number, dirZ: number): VaultDetect | null {
    const feet = p.feetY;
    const hit = this.world.rayXZ(
      p.pos,
      dirX,
      dirZ,
      p.radius + PHYS.vaultDetectDist,
      feet + 0.1,
      feet + PHYS.vaultMaxHeight,
    );
    if (!hit) return null;
    const c = hit.collider;
    const top = c.max.y;
    if (top <= feet + 0.1 || top > feet + PHYS.vaultMaxHeight) return null;

    const depth = Math.abs(dirX) * (c.max.x - c.min.x) + Math.abs(dirZ) * (c.max.z - c.min.z);
    if (depth > PHYS.vaultMaxDepth) return null; // it's a wall, not a vaultable ledge

    const exitX = p.pos.x + dirX * (hit.dist + depth + p.radius + 0.25);
    const exitZ = p.pos.z + dirZ * (hit.dist + depth + p.radius + 0.25);

    // Arc-clearance: headroom over the obstacle and a real surface to land on.
    const midX = p.pos.x + dirX * (hit.dist + depth * 0.5);
    const midZ = p.pos.z + dirZ * (hit.dist + depth * 0.5);
    if (!this.world.columnClear(midX, midZ, top + 0.05, top + PHYS.standHeight * 0.75, p.radius * 0.8)) {
      return null;
    }
    if (!this.world.columnClear(exitX, exitZ, top + 0.05, top + PHYS.standHeight, p.radius * 0.8)) {
      return null;
    }
    const land = this.world.highestGroundUnder(exitX, exitZ, top + 0.1, 2.5, p.radius * 0.8);
    if (!land) return null; // nothing to land on beyond -> don't vault into a gap

    return { topY: top, exitX, exitZ };
  }

  /**
   * A grabbable ledge ahead. `dynamic` (moving faster than a walk) uses a tighter
   * reach/window so a fast slide-jump cannot mantle across the forced wall-run gap.
   */
  detectMantle(p: PlayerPhysics, dirX: number, dirZ: number, dynamic: boolean): MantleDetect | null {
    const reach = dynamic ? PHYS.mantleReachDynamic : PHYS.mantleReachStatic;
    const above = dynamic ? PHYS.mantleAboveDynamic : PHYS.mantleAboveStatic;
    const below = PHYS.mantleBelow;
    const feet = p.feetY;
    const hit = this.world.rayXZ(
      p.pos,
      dirX,
      dirZ,
      p.radius + reach,
      feet - below,
      feet + above + 0.3,
    );
    if (!hit) return null;
    // A near-zero hit distance means the probe started *inside* this collider —
    // i.e. it's the floor/platform we're standing on, not a ledge ahead. A real
    // ledge face is always at least ~radius away (horizontal collision keeps the
    // body out of it), so this cleanly rejects the stand-on-floor false positive
    // that otherwise re-triggered a mantle every time we dipped toward the ground.
    if (hit.dist < 0.08) return null;
    const top = hit.collider.max.y;
    if (top < feet - below || top > feet + above) return null;

    const landX = p.pos.x + dirX * (hit.dist + p.radius + 0.3);
    const landZ = p.pos.z + dirZ * (hit.dist + p.radius + 0.3);
    // Must be able to stand on the ledge (clear headroom above the target top).
    if (!this.world.columnClear(landX, landZ, top + 0.05, top + PHYS.standHeight, p.radius * 0.8)) {
      return null;
    }
    // The ledge surface must actually be there to stand on.
    const g = this.world.highestGroundUnder(landX, landZ, top + 0.1, 0.6, p.radius * 0.8);
    if (!g) return null;
    return { topY: top, landX, landZ };
  }
}
