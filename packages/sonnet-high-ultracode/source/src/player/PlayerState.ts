import type { Box, Face } from '../world/CollisionWorld';

/** All movement modes the player can be in. */
export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Discrete things that happened this step; consumed by audio / camera / HUD. */
export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number }
  | { type: 'step'; speed: number }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallrunStart'; side: -1 | 1 }
  | { type: 'wallrunEnd' }
  | { type: 'wallJump' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'respawn' };

export interface WallRunInfo {
  /** Outward normal of the wall (points toward the player). */
  nx: number;
  nz: number;
  /** Unit direction of travel along the wall. */
  tx: number;
  tz: number;
  /** -1 wall on the left, +1 wall on the right. */
  side: -1 | 1;
  box: Box;
  face: Face;
  time: number;
  /** Time since the wall was last detected next to the player. */
  lostTime: number;
}

/**
 * Procedural vault / mantle animation. The feet follow a polyline of
 * waypoints that was checked against the level when the move started, so no
 * collision handling is needed while it plays.
 */
export interface ClimbAnim {
  kind: 'vault' | 'mantle';
  t: number;
  duration: number;
  /** Feet waypoints (at least two). */
  points: Vec3[];
  /** Share of `duration` spent on each segment (length = points.length - 1). */
  weights: number[];
  /** Horizontal direction the move travels in. */
  dirX: number;
  dirZ: number;
  exitSpeed: number;
}

export class PlayerState {
  pos: Vec3 = { x: 0, y: 0, z: 0 };
  prevPos: Vec3 = { x: 0, y: 0, z: 0 };
  vel: Vec3 = { x: 0, y: 0, z: 0 };

  yaw = 0;
  pitch = 0;

  mode: MoveMode = 'air';
  /** Current collision height (shrinks while sliding). */
  height = 1.8;
  grounded = false;
  groundBox: Box | null = null;

  // Jump bookkeeping
  coyote = 0;
  jumpBuffer = 0;
  jumping = false; // true while rising from a player-initiated jump
  airTime = 0;
  landGrace = 0; // reduced friction window right after landing
  lastFallSpeed = 0;

  // Slide
  slideTime = 0;
  slideCooldown = 0;

  // Wall run
  wall: WallRunInfo | null = null;
  wallRunBudget = 0; // seconds of wall-running used this airtime
  usedWalls: Set<string> = new Set();
  wallCooldown = 0;

  // Vault / mantle
  climb: ClimbAnim | null = null;
  climbCooldown = 0;
  vaultBuffer = 0;
  /** True when a vaultable obstacle is right in front (drives the HUD hint). */
  vaultHint = false;

  // Camera-facing info produced by the physics
  stepDistance = 0;
  strafeInput = 0;

  /** Wall contact reported by the last move (normal points at the player). */
  hitWallX = 0;
  hitWallZ = 0;
  hitWallBox: Box | null = null;

  events: PlayerEvent[] = [];

  /** Horizontal speed (m/s). */
  get speed(): number {
    return Math.hypot(this.vel.x, this.vel.z);
  }

  /** Put the player at a spawn point and clear every transient movement state. */
  reset(x: number, y: number, z: number, yaw: number): void {
    this.pos.x = x;
    this.pos.y = y;
    this.pos.z = z;
    this.prevPos.x = x;
    this.prevPos.y = y;
    this.prevPos.z = z;
    this.vel.x = this.vel.y = this.vel.z = 0;
    this.yaw = yaw;
    this.pitch = 0;
    this.mode = 'air';
    this.height = 1.8;
    this.grounded = false;
    this.groundBox = null;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumping = false;
    this.airTime = 0;
    this.landGrace = 0;
    this.lastFallSpeed = 0;
    this.slideTime = 0;
    this.slideCooldown = 0;
    this.wall = null;
    this.wallRunBudget = 0;
    this.usedWalls.clear();
    this.wallCooldown = 0;
    this.climb = null;
    this.climbCooldown = 0;
    this.vaultBuffer = 0;
    this.vaultHint = false;
    this.stepDistance = 0;
    this.strafeInput = 0;
    this.hitWallX = this.hitWallZ = 0;
    this.hitWallBox = null;
    this.events.length = 0;
  }
}
