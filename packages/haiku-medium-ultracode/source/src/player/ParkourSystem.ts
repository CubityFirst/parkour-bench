import type { CollisionWorld, Solid } from '../world/CollisionWorld';
import {
  EPS,
  PLAYER_RADIUS,
  STAND_HEIGHT,
  PlayerPhysics,
  type Body,
} from './PlayerPhysics';

/** Wall-run tuning. */
export const WALLRUN = {
  /** Horizontal speed needed to start a wall run. */
  minSpeed: 7,
  /** Longest a single wall run may last. */
  maxTime: 1.8,
  /** Fraction of normal gravity applied while running on a wall. */
  gravityScale: 0.12,
  /** Fastest the player may sink while wall running. */
  maxFall: 3.5,
  /** Upward speed allowed at the start of a run. */
  startRise: 0.5,
  /** Wall-jump launch velocities. */
  jumpUp: 8.4,
  jumpOut: 7,
};

export type WallEvent = 'none' | 'started' | 'running' | 'jumped';
export type ClimbKind = 'vault' | 'mantle';

interface WallRun {
  solid: Solid;
  /** Axis the wall's thin dimension lies on: the player pins to that face. */
  lateral: 'x' | 'z';
  /** +1 if the wall is on the player's right, -1 if on the left. */
  side: number;
  /** +1 / -1 along the wall's long axis, the direction of travel. */
  tangentSign: number;
  speed: number;
  time: number;
}

interface Climb {
  kind: ClimbKind;
  x0: number; y0: number; z0: number;
  x1: number; y1: number; z1: number;
  peakY: number;
  duration: number;
  t: number;
  dirX: number;
  dirZ: number;
  carry: number;
}

/**
 * Vaulting, ledge mantling and wall running. Vault and mantle are short
 * kinematic arcs; wall runs modify the body's velocity each step.
 */
export class ParkourSystem {
  private wallRun: WallRun | null = null;
  private climb: Climb | null = null;
  /** Walls already used since the player last touched the ground. */
  private readonly usedWalls = new Set<number>();

  constructor(
    private readonly world: CollisionWorld,
    private readonly physics: PlayerPhysics,
  ) {}

  get isClimbing(): boolean {
    return this.climb !== null;
  }

  get isWallRunning(): boolean {
    return this.wallRun !== null;
  }

  /** +1 wall on the right, -1 on the left, 0 when not wall running. */
  get wallSide(): number {
    return this.wallRun ? this.wallRun.side : 0;
  }

  get climbKind(): ClimbKind | null {
    return this.climb ? this.climb.kind : null;
  }

  get climbProgress(): number {
    return this.climb ? this.climb.t : 0;
  }

  reset(): void {
    this.wallRun = null;
    this.climb = null;
    this.usedWalls.clear();
  }

  onGrounded(): void {
    this.wallRun = null;
    this.usedWalls.clear();
  }

  // ---------------------------------------------------------------------------
  // Vault (E) and mantle (automatic when grabbing a ledge while falling)
  // ---------------------------------------------------------------------------

  /**
   * Starts a vault or mantle over a solid in the direction (dirX, dirZ) if one
   * is in reach and there is clear, supported landing space past it.
   * Vault: obstacles 0.2–1.25 m high. Mantle: ledges 1.1–2.0 m above the feet.
   */
  tryClimb(b: Body, dirX: number, dirZ: number, kind: ClimbKind): boolean {
    const R = PLAYER_RADIUS;
    const feet = b.y;
    const lo = kind === 'vault' ? 0.2 : 1.1;
    const hi = kind === 'vault' ? 1.25 : 2.0;

    // 1. Find the obstacle directly ahead. A mantle must be close to the ledge face.
    let obstacleTop = Number.NEGATIVE_INFINITY;
    let hitDistance = 0;
    const probes = kind === 'vault' ? [R + 0.2, R + 0.5, R + 0.8, R + 1.1] : [R + 0.2, R + 0.5, R + 0.8];
    for (const d of probes) {
      const px = b.x + dirX * d;
      const pz = b.z + dirZ * d;
      for (const s of this.world.solids) {
        if (px < s.minX || px > s.maxX || pz < s.minZ || pz > s.maxZ) continue;
        // Only things that rest on the floor (or a ledge at feet level). Overhead beams are not ledges.
        if (s.minY > feet + 0.3) continue;
        const rel = s.maxY - feet;
        if (rel >= lo && rel <= hi && s.maxY > obstacleTop) obstacleTop = s.maxY;
      }
      if (obstacleTop > Number.NEGATIVE_INFINITY) {
        hitDistance = d;
        break;
      }
    }
    if (obstacleTop === Number.NEGATIVE_INFINITY) return false;

    // 2. Where the player lands.
    //    Vault: past the obstacle, found by walking forward until it is cleared.
    //    Mantle: onto the ledge itself, just inside its face.
    let dl: number;
    if (kind === 'mantle') {
      dl = hitDistance + R + 0.05;
    } else {
      // Start from the point where the obstacle was detected (it is inside the obstacle), then walk out of it.
      let d = hitDistance;
      while (d < 6 && this.blocksAt(b.x + dirX * d, b.z + dirZ * d, feet)) d += 0.1;
      dl = d + R + 0.3;
    }
    const lx = b.x + dirX * dl;
    const lz = b.z + dirZ * dl;

    // 3. The landing needs support and room for the body.
    const support = this.world.floorTopAt(lx, lz, feet + 2.2, feet - 2.5);
    if (support === null) return false;
    if (kind === 'mantle' && support < obstacleTop - 0.05) return false;
    const landY = support + EPS;
    if (!this.physics.fits(lx, landY, lz, STAND_HEIGHT)) return false;

    // 4. Start the arc.
    this.climb = {
      kind,
      x0: b.x, y0: feet, z0: b.z,
      x1: lx, y1: landY, z1: lz,
      peakY: Math.max(obstacleTop, feet, landY) + 0.3,
      duration: kind === 'vault' ? 0.42 : 0.52,
      t: 0,
      dirX,
      dirZ,
      carry: Math.max(Math.hypot(b.vx, b.vz), 6),
    };
    this.wallRun = null;
    b.height = STAND_HEIGHT;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    return true;
  }

  /** Advances the vault/mantle arc. Movement here is kinematic and ignores collisions. */
  updateClimb(dt: number, b: Body): void {
    const c = this.climb;
    if (!c) return;

    c.t = Math.min(1, c.t + dt / c.duration);
    const e = c.t * c.t * (3 - 2 * c.t);
    b.x = lerp(c.x0, c.x1, e);
    b.z = lerp(c.z0, c.z1, e);

    // Rise quickly to the peak, then settle onto the landing surface.
    const u = c.t;
    b.y = u < 0.5
      ? lerp(c.y0, c.peakY, easeOut(u * 2))
      : lerp(c.peakY, c.y1, easeIn((u - 0.5) * 2));
    b.height = STAND_HEIGHT;

    if (c.t >= 1) {
      b.x = c.x1;
      b.z = c.z1;
      b.y = c.y1;
      b.vx = c.dirX * c.carry;
      b.vz = c.dirZ * c.carry;
      b.vy = 0;
      this.climb = null;
      this.physics.updateGrounded(b);
    }
  }

  /** True when a solid taller than feet + 0.2 contains the horizontal point. */
  private blocksAt(x: number, z: number, feet: number): boolean {
    for (const s of this.world.solids) {
      if (s.maxY <= feet + 0.2) continue;
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Wall run
  // ---------------------------------------------------------------------------

  /**
   * Updates the wall-run state for an airborne body. Starts a run when the
   * player is fast enough and a wall-run surface is alongside; keeps the body
   * pinned to the wall while running; ends on time, on leaving the wall, or on a wall jump.
   */
  updateWallRun(dt: number, b: Body, yaw: number, jumpRequested: boolean): WallEvent {
    if (b.grounded) {
      this.wallRun = null;
      return 'none';
    }

    const w = this.wallRun;
    if (w) {
      const s = w.solid;
      w.time += dt;

      if (jumpRequested) {
        // Kick off the wall, keeping most of the forward momentum.
        const away = this.awaySign(w, b);
        if (w.lateral === 'x') {
          b.vx = away * WALLRUN.jumpOut;
          b.vz = w.tangentSign * w.speed * 0.8;
        } else {
          b.vz = away * WALLRUN.jumpOut;
          b.vx = w.tangentSign * w.speed * 0.8;
        }
        b.vy = WALLRUN.jumpUp;
        this.wallRun = null;
        return 'jumped';
      }

      const along = w.lateral === 'x' ? b.z : b.x;
      const alongMin = w.lateral === 'x' ? s.minZ : s.minX;
      const alongMax = w.lateral === 'x' ? s.maxZ : s.maxX;
      const onWall = along >= alongMin - 0.05 && along <= alongMax + 0.05;
      if (!onWall || w.time > WALLRUN.maxTime) {
        this.wallRun = null;
        return 'none';
      }

      // Stay pinned to the wall face and run along it.
      w.speed = Math.max(WALLRUN.minSpeed, w.speed * (1 - 0.03 * dt));
      const face = this.faceCoord(s, w.lateral, b);
      if (w.lateral === 'x') {
        b.x = face;
        b.vx = 0;
        b.vz = w.tangentSign * w.speed;
      } else {
        b.z = face;
        b.vz = 0;
        b.vx = w.tangentSign * w.speed;
      }
      return 'running';
    }

    // Try to start a run.
    const speed = Math.hypot(b.vx, b.vz);
    if (speed < WALLRUN.minSpeed || b.vy < -6) return 'none';

    const hit = this.probeWall(b, yaw);
    if (!hit) return 'none';

    const s = hit.solid;
    const lateral: 'x' | 'z' = (s.maxX - s.minX) < (s.maxZ - s.minZ) ? 'x' : 'z';
    const tangentVel = lateral === 'x' ? b.vz : b.vx;
    const forwardTangent = lateral === 'x' ? -Math.cos(yaw) : -Math.sin(yaw);
    const tangentSign = Math.abs(tangentVel) > 1
      ? Math.sign(tangentVel)
      : (forwardTangent >= 0 ? 1 : -1);

    this.wallRun = {
      solid: s,
      lateral,
      side: hit.side,
      tangentSign,
      speed: Math.min(13, Math.max(speed, WALLRUN.minSpeed)),
      time: 0,
    };
    this.usedWalls.add(s.id);
    // Hold height rather than climbing: a run that rises carries the player past the far edge on exit.
    b.vy = Math.min(b.vy, WALLRUN.startRise);
    return 'started';
  }

  /** Looks for a wall-run surface just beside the player (right first, then left). */
  private probeWall(b: Body, yaw: number): { solid: Solid; side: number } | null {
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const dist = PLAYER_RADIUS + 0.3;
    const py = b.y + b.height * 0.5;

    for (const side of [1, -1]) {
      const px = b.x + rx * side * dist;
      const pz = b.z + rz * side * dist;
      for (const s of this.world.solids) {
        if (!s.wallRun || this.usedWalls.has(s.id)) continue;
        if (px < s.minX || px > s.maxX || pz < s.minZ || pz > s.maxZ) continue;
        if (py < s.minY || py > s.maxY) continue;
        return { solid: s, side };
      }
    }
    return null;
  }

  /** The coordinate the player's centre should sit at to touch the wall face they are on. */
  private faceCoord(s: Solid, lateral: 'x' | 'z', b: Body): number {
    const r = PLAYER_RADIUS + EPS;
    if (lateral === 'x') {
      const centre = (s.minX + s.maxX) / 2;
      return b.x < centre ? s.minX - r : s.maxX + r;
    }
    const centre = (s.minZ + s.maxZ) / 2;
    return b.z < centre ? s.minZ - r : s.maxZ + r;
  }

  /** -1 or +1: which way is away from the wall face the player is on. */
  private awaySign(w: WallRun, b: Body): number {
    const s = w.solid;
    if (w.lateral === 'x') return b.x < (s.minX + s.maxX) / 2 ? -1 : 1;
    return b.z < (s.minZ + s.maxZ) / 2 ? -1 : 1;
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function easeIn(t: number): number {
  return t * t;
}
