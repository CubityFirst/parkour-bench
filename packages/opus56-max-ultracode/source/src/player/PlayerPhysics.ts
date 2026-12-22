import { TUNING } from './tuning';
import type { PlayerState } from './PlayerState';
import type { CollisionWorld, GroundHit, Solid } from '../world/CollisionWorld';

/** Longest distance moved between collision checks, well under the body radius. */
const MAX_SUBSTEP = 0.1;
const SKIN = 0.001;
/** A wall closer to the body than this is being leaned on. */
const TOUCH = 0.02;

export interface MoveResult {
  /** The runner is standing on something after the move. */
  grounded: boolean;
  /** Downward speed at the moment of touching down (0 if it did not land). */
  landingSpeed: number;
  /** Speed removed by running into something solid. */
  wallImpact: number;
}

/**
 * Moves the runner through the collision world.
 *
 * Horizontal motion is split into short substeps so that even at top speed the
 * body can never skip over a wall. Vertical motion is swept: it looks for any
 * surface between the old and new heights, so falling faster than a floor is
 * thick still lands on it.
 */
export class PlayerPhysics {
  private readonly result: MoveResult = { grounded: false, landingSpeed: 0, wallImpact: 0 };
  private readonly nearby: Solid[] = [];
  private readonly open = { x: 0, z: 0 };

  constructor(private readonly world: CollisionWorld) {}

  /**
   * Advances position by velocity * dt.
   * @param stickToGround keep hugging the floor over small drops and down ramps
   */
  move(body: PlayerState, dt: number, stickToGround: boolean): MoveResult {
    const result = this.result;
    result.grounded = false;
    result.landingSpeed = 0;
    result.wallImpact = 0;

    const { x: fromX, y: fromY, z: fromZ } = body;
    const distance = Math.hypot(body.vx, body.vz) * dt;
    const steps = Math.max(1, Math.ceil(distance / MAX_SUBSTEP));
    const stepTime = dt / steps;
    for (let i = 0; i < steps; i++) {
      const { x, z } = body;
      body.x += body.vx * stepTime;
      body.z += body.vz * stepTime;
      this.pushOutOfWalls(body, stickToGround, result);
      if (stickToGround && !this.followGround(body)) {
        this.stopAt(body, x, z, result);
        break;
      }
    }

    if (body.vy > 0) {
      this.rise(body, body.vy * dt);
      this.meetSlope(body, fromX, fromY, fromZ, result);
    } else {
      this.fall(body, body.vy * dt, stickToGround, fromX, fromZ, result);
    }
    // Having moved up or down, the body may now be level with something it was only passing over or under.
    if (!result.grounded) this.pushOutOfWalls(body, false, result);
    return result;
  }

  /** True when there is room to stand at full height here. */
  canStand(body: PlayerState): boolean {
    return this.world.isFree(body.x, body.y + SKIN, body.z, TUNING.body.radius - 0.02, TUNING.body.standHeight);
  }

  /**
   * The part of a direction that the walls the runner leans on leave open: along them, never into them.
   * It gets shorter the more squarely the direction points at a wall. The result is reused by the next call.
   */
  openDirection(body: PlayerState, x: number, z: number): { readonly x: number; readonly z: number } {
    const { open } = this;
    const radius = TUNING.body.radius + TOUCH;
    open.x = x;
    open.z = z;
    for (const solid of this.world.near(body.x, body.z, radius, this.nearby)) {
      if (!this.isInTheWay(body, solid, true)) continue;
      const { depth, nx, nz } = penetration(solid, body.x, body.z, radius);
      const into = open.x * nx + open.z * nz;
      if (depth <= 0 || into >= 0) continue;
      open.x -= nx * into;
      open.z -= nz * into;
    }
    return open;
  }

  private pushOutOfWalls(body: PlayerState, grounded: boolean, result: MoveResult): void {
    const radius = TUNING.body.radius;
    // Several passes so that being pushed out of one wall into another settles in the corner.
    for (let pass = 0; pass < 4; pass++) {
      let deepest = SKIN;
      let nx = 0;
      let nz = 0;
      for (const solid of this.world.near(body.x, body.z, radius, this.nearby)) {
        if (!this.isInTheWay(body, solid, grounded)) continue;
        const hit = penetration(solid, body.x, body.z, radius);
        if (hit.depth > deepest) {
          deepest = hit.depth;
          nx = hit.nx;
          nz = hit.nz;
        }
      }
      if (deepest <= SKIN) return;

      body.x += nx * deepest;
      body.z += nz * deepest;
      // Remove only the velocity going into the wall, so glancing contact keeps its speed.
      const into = body.vx * nx + body.vz * nz;
      if (into < 0) {
        body.vx -= nx * into;
        body.vz -= nz * into;
        result.wallImpact = Math.max(result.wallImpact, -into);
      }
    }
  }

  /** True for anything level with the body that it cannot simply step onto. */
  private isInTheWay(body: PlayerState, solid: Solid, grounded: boolean): boolean {
    if (solid.bottom >= body.y + body.height - SKIN) return false;
    const top = solid.topAt(body.x, body.z);
    return top > body.y + SKIN && !this.canStepOnto(body, solid, top, grounded);
  }

  /** Low edges are steps, not walls, as long as the body fits on top of them. */
  private canStepOnto(body: PlayerState, solid: Solid, top: number, grounded: boolean): boolean {
    const rise = top - body.y;
    const limit = grounded ? TUNING.body.stepHeight : TUNING.body.airStepHeight;
    if (rise > limit) return false;
    // Without headroom, slopes are left to `isWedged`: it stops the body, where a wall would throw it aside.
    return solid.shape === 'ramp' || this.fitsAt(body, top);
  }

  /**
   * Walks up steps and ramps and down shallow drops without leaving the ground.
   * Returns false when a slope leads up to where there is no headroom left.
   */
  private followGround(body: PlayerState): boolean {
    const { stepHeight } = TUNING.body;
    if (this.isWedged(body, stepHeight)) return false;
    const hit = this.footing(body, body.y - stepHeight, body.y + stepHeight);
    if (!hit) return true;
    const change = hit.height - body.y;
    // A slope is followed as it comes. Anything abrupt, stepping onto a slope included, is left to the camera to ease out.
    let abrupt = 0.03;
    if (hit.solid.shape === 'ramp') abrupt = hit.solid === body.ground ? Infinity : 0.06;
    if (Math.abs(change) > abrupt) body.stepOffset -= change;
    body.y = hit.height;
    body.ground = hit.solid;
    return true;
  }

  /** The highest surface between two heights that the body has room to stand on. */
  private footing(body: PlayerState, lowest: number, highest: number): GroundHit | null {
    let limit = highest;
    for (;;) {
      const hit = this.world.ground(body.x, body.z, TUNING.body.radius * 0.9, lowest, limit);
      if (!hit || hit.height <= body.y || this.fitsAt(body, hit.height)) return hit;
      // No headroom up there, but there may well be a floor further down.
      limit = hit.height - SKIN;
    }
  }

  /** True where a slope has risen above the feet and leaves too little room below whatever is overhead. */
  private isWedged(body: PlayerState, reach: number): boolean {
    const slope = this.world.ground(body.x, body.z, TUNING.body.radius * 0.9, body.y, body.y + reach, 'ramp');
    return slope !== null && slope.height > body.y && !this.fitsAt(body, slope.height);
  }

  private rise(body: PlayerState, dy: number): void {
    const ceiling = this.world.ceiling(body.x, body.z, TUNING.body.radius * 0.85, body.y + body.height - 0.05);
    if (body.y + body.height + dy > ceiling) {
      body.y = ceiling - body.height;
      body.vy = Math.min(body.vy, 0);
    } else {
      body.y += dy;
    }
  }

  /**
   * Rising feet pass the edge of anything flat, but a slope can climb faster
   * than they do, as when jumping into a flight of stairs. Then they land on it.
   */
  private meetSlope(body: PlayerState, fromX: number, fromY: number, fromZ: number, result: MoveResult): void {
    const { radius, airStepHeight } = TUNING.body;
    const hit = this.world.ground(body.x, body.z, radius * 0.9, body.y, body.y + airStepHeight, 'ramp');
    if (!hit) return;
    const cameFromAbove = fromY >= hit.solid.topAt(fromX, fromZ) - SKIN;
    const standsOverIt = hit.solid.footprintDistanceSq(body.x, body.z) === 0;
    if (!cameFromAbove && !standsOverIt) return;
    if (this.fitsAt(body, hit.height)) this.settleOn(body, hit, result);
    else this.stopAt(body, fromX, fromZ, result);
  }

  private fall(
    body: PlayerState, dy: number, stickToGround: boolean, fromX: number, fromZ: number, result: MoveResult,
  ): void {
    const { stepHeight, airStepHeight } = TUNING.body;
    const above = stickToGround ? stepHeight : airStepHeight;
    const below = stickToGround ? stepHeight : -dy;
    // Between a slope and something above it, stay where there was still room.
    if (this.isWedged(body, above)) this.stopAt(body, fromX, fromZ, result);
    const hit = this.footing(body, body.y - below, body.y + above);
    if (!hit) {
      body.y += dy;
      body.ground = null;
      return;
    }
    const lift = hit.height - body.y;
    if (lift > 0.03 && !stickToGround) body.stepOffset -= lift;
    this.settleOn(body, hit, result);
  }

  private settleOn(body: PlayerState, hit: GroundHit, result: MoveResult): void {
    body.y = hit.height;
    body.ground = hit.solid;
    result.grounded = true;
    result.landingSpeed = Math.max(0, -body.vy);
    body.vy = 0;
  }

  private stopAt(body: PlayerState, x: number, z: number, result: MoveResult): void {
    result.wallImpact = Math.max(result.wallImpact, body.speed);
    body.x = x;
    body.z = z;
    body.vx = 0;
    body.vz = 0;
  }

  /** Whether the body has room with its feet at this height instead. */
  private fitsAt(body: PlayerState, height: number): boolean {
    return this.world.isFree(body.x, height + SKIN, body.z, TUNING.body.radius * 0.7, body.height);
  }
}

const hitResult = { nx: 0, nz: 0, depth: 0 };

/** How far a circle overlaps a solid's footprint, and the direction that separates them. */
function penetration(solid: Solid, x: number, z: number, radius: number): typeof hitResult {
  if (solid.shape === 'cylinder') {
    const dx = x - solid.x;
    const dz = z - solid.z;
    const distance = Math.hypot(dx, dz) || 1e-6;
    hitResult.nx = dx / distance;
    hitResult.nz = dz / distance;
    hitResult.depth = solid.hx + radius - distance;
    return hitResult;
  }

  const lx = solid.localX(x, z);
  const lz = solid.localZ(x, z);
  const cx = Math.min(solid.hx, Math.max(-solid.hx, lx));
  const cz = Math.min(solid.hz, Math.max(-solid.hz, lz));
  let nx = lx - cx;
  let nz = lz - cz;
  const distance = Math.hypot(nx, nz);
  if (distance > 1e-6) {
    nx /= distance;
    nz /= distance;
    hitResult.depth = radius - distance;
  } else {
    // The centre is inside: leave through the nearest side.
    const px = solid.hx - Math.abs(lx);
    const pz = solid.hz - Math.abs(lz);
    if (px < pz) {
      nx = Math.sign(lx) || 1;
      nz = 0;
      hitResult.depth = px + radius;
    } else {
      nx = 0;
      nz = Math.sign(lz) || 1;
      hitResult.depth = pz + radius;
    }
  }
  hitResult.nx = nx * solid.cos + nz * solid.sin;
  hitResult.nz = -nx * solid.sin + nz * solid.cos;
  return hitResult;
}
