import { Vector3 } from 'three';
import { clamp } from '../core/math.ts';
import type { Collider, CollisionWorld, FootprintHit, GroundHit } from '../world/CollisionWorld.ts';
import { BODY } from './tuning.ts';

/** Longest distance covered between collision checks. Thinner than any wall. */
const MAX_SUBSTEP = 0.12;
const MAX_PUSH_ITERATIONS = 5;

/**
 * The player's physical body: an upright cylinder standing on its feet. It
 * knows how to move without passing through anything, and nothing about keys,
 * parkour moves or cameras.
 */
export class PlayerPhysics {
  /** Position of the feet. */
  readonly position = new Vector3();
  readonly velocity = new Vector3();
  height: number = BODY.standHeight;
  grounded = false;
  ground: Collider | null = null;
  /** Vertical speed of the slope being run along, positive uphill. */
  slopeSpeed = 0;

  // Results of the latest move().
  landed = false;
  impactSpeed = 0;
  /** Height snapped by steps this move; the camera eases it out. */
  stepDelta = 0;
  /** Speed lost against walls this move, and the wall's outward normal. */
  blockedSpeed = 0;
  readonly blockedNormal = new Vector3();

  private readonly world: CollisionWorld;
  private readonly nearby: Collider[] = [];
  private readonly footprint: FootprintHit = { distance: 0, nx: 0, nz: 0, onFace: false };
  private readonly groundHit: GroundHit = { height: 0, collider: null };

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  get planarSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  /** Places the body somewhere new with no memory of what it was doing. */
  teleport(x: number, y: number, z: number): void {
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.height = BODY.standHeight;
    this.grounded = false;
    this.ground = null;
    this.slopeSpeed = 0;
    this.landed = false;
    this.impactSpeed = 0;
    this.stepDelta = 0;
    this.blockedSpeed = 0;
  }

  /** True when the body could be `height` tall where it stands. */
  hasRoomFor(height: number): boolean {
    const { x, y, z } = this.position;
    return this.world.isClear(x, z, BODY.radius * 0.94, y + BODY.stepHeight, y + height);
  }

  /** Advances the body by `dt`, in slices short enough never to skip a wall. */
  move(dt: number): void {
    this.landed = false;
    this.impactSpeed = 0;
    this.stepDelta = 0;
    this.blockedSpeed = 0;

    const fastest = Math.max(this.planarSpeed, Math.abs(this.velocity.y));
    const slices = clamp(Math.ceil((fastest * dt) / MAX_SUBSTEP), 1, 16);
    const slice = dt / slices;
    for (let i = 0; i < slices; i++) {
      const previousX = this.position.x;
      const previousZ = this.position.z;
      this.position.x += this.velocity.x * slice;
      this.position.z += this.velocity.z * slice;
      this.pushOutOfWalls();
      this.moveVertically(slice, previousX, previousZ);
    }
  }

  /**
   * Resolves overlap with walls by moving out along the shortest direction,
   * deepest contact first. Only the speed going into a wall is removed, so
   * brushing past one keeps the rest of the momentum.
   */
  private pushOutOfWalls(): void {
    const { position, velocity } = this;
    const low = position.y + (this.grounded ? BODY.stepHeight : BODY.airStepHeight);
    const high = position.y + this.height;
    const margin = BODY.radius + 0.5;
    this.world.query(
      position.x - margin,
      position.z - margin,
      position.x + margin,
      position.z + margin,
      this.nearby,
    );

    for (let iteration = 0; iteration < MAX_PUSH_ITERATIONS; iteration++) {
      let deepest = 1e-5;
      let normalX = 0;
      let normalZ = 0;
      for (const collider of this.nearby) {
        if (collider.bottom >= high || collider.highest <= low) continue;
        const hit = collider.project(position.x, position.z, this.footprint);
        const depth = BODY.radius - hit.distance;
        if (depth <= deepest) continue;
        if (collider.topAt(position.x, position.z) <= low) continue;
        deepest = depth;
        normalX = hit.nx;
        normalZ = hit.nz;
      }
      if (normalX === 0 && normalZ === 0) return;

      position.x += normalX * deepest;
      position.z += normalZ * deepest;
      const into = velocity.x * normalX + velocity.z * normalZ;
      if (into < 0) {
        velocity.x -= normalX * into;
        velocity.z -= normalZ * into;
        if (-into > this.blockedSpeed) {
          this.blockedSpeed = -into;
          this.blockedNormal.set(normalX, 0, normalZ);
        }
      }
    }
  }

  private moveVertically(dt: number, previousX: number, previousZ: number): void {
    const { position, velocity, groundHit: hit } = this;

    if (this.grounded && velocity.y <= 0) {
      const found = this.world.findGround(
        position.x,
        position.z,
        BODY.footRadius,
        position.y + BODY.stepHeight,
        position.y - BODY.snapDistance,
        hit,
      );
      if (!found) {
        this.grounded = false;
        this.ground = null;
        return;
      }
      const climb = hit.height - position.y;
      const headroom = this.world.isClear(
        position.x,
        position.z,
        BODY.radius * 0.9,
        hit.height + BODY.stepHeight,
        hit.height + this.height,
      );
      if (climb > 0.04 && !headroom) {
        // The step leads into a ceiling: treat it as a wall instead.
        position.x = previousX;
        position.z = previousZ;
        velocity.x = 0;
        velocity.z = 0;
        return;
      }
      const onSlope = hit.collider?.rise !== 0;
      this.slopeSpeed = onSlope ? clamp(climb / dt, -9, 9) : 0;
      if (!onSlope && Math.abs(climb) > 0.02) this.stepDelta += climb;
      position.y = hit.height;
      velocity.y = 0;
      this.ground = hit.collider;
      return;
    }

    const nextY = position.y + velocity.y * dt;
    if (velocity.y <= 0) {
      const found = this.world.findGround(
        position.x,
        position.z,
        BODY.footRadius,
        position.y + BODY.airStepHeight,
        nextY,
        hit,
      );
      if (found) {
        const snapped = hit.height - position.y;
        if (snapped > 0.02) this.stepDelta += snapped;
        this.impactSpeed = -velocity.y;
        this.landed = true;
        this.grounded = true;
        this.ground = hit.collider;
        this.slopeSpeed = 0;
        position.y = hit.height;
        velocity.y = 0;
        return;
      }
    } else {
      const head = position.y + this.height;
      const ceiling = this.world.findCeiling(
        position.x,
        position.z,
        BODY.radius * 0.85,
        head - 0.12,
        nextY + this.height,
      );
      if (ceiling < Infinity) {
        position.y = Math.min(position.y, ceiling - this.height);
        velocity.y = 0;
        return;
      }
    }
    position.y = nextY;
  }
}
