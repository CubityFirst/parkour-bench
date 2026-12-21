import { TUNING } from './tuning.ts';
import { slopeOf } from '../world/CollisionWorld.ts';
import type { CollisionWorld, PushResult, Solid } from '../world/CollisionWorld.ts';

const BODY = TUNING.body;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface MoveResult {
  /** Downward speed at touchdown, or 0 if nothing was landed on this step. */
  impact: number;
  /** Horizontal speed lost against walls this step. */
  blocked: number;
}

/**
 * The runner's body: an upright cylinder that owns position and velocity and
 * knows how to move through the collision world. It has no idea about input or
 * moves; the controller sets velocities and this class makes them happen.
 */
export class PlayerPhysics {
  readonly world: CollisionWorld;
  /** Position of the feet. */
  readonly pos: Vec3 = { x: 0, y: 0, z: 0 };
  readonly prev: Vec3 = { x: 0, y: 0, z: 0 };
  readonly vel: Vec3 = { x: 0, y: 0, z: 0 };
  height: number = BODY.standHeight;
  grounded = false;
  ground: Solid | null = null;
  /** Height the feet jumped by when stepping on a lip; the camera smooths it out. */
  stepOffset = 0;

  private readonly pushed: PushResult = { x: 0, z: 0, normals: [] };
  private readonly result: MoveResult = { impact: 0, blocked: 0 };

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  get speed(): number {
    return Math.hypot(this.vel.x, this.vel.z);
  }

  teleport(x: number, y: number, z: number): void {
    this.pos.x = this.prev.x = x;
    this.pos.y = this.prev.y = y;
    this.pos.z = this.prev.z = z;
    this.vel.x = this.vel.y = this.vel.z = 0;
    this.height = BODY.standHeight;
    this.grounded = false;
    this.ground = null;
    this.stepOffset = 0;
  }

  /** True when a body of the given height fits where the feet are now. */
  fits(height: number): boolean {
    const { x, y, z } = this.pos;
    return this.world.isFree(x, z, BODY.radius * 0.96, y + BODY.stepHeight, y + height);
  }

  /** Stands up if there is headroom. Returns whether the body is now upright. */
  tryStand(): boolean {
    if (this.height === BODY.standHeight) return true;
    if (!this.fits(BODY.standHeight)) return false;
    this.height = BODY.standHeight;
    return true;
  }

  /** Integrates one fixed step of the current velocity, with collisions. */
  move(dt: number): MoveResult {
    const { pos, vel } = this;
    this.result.impact = 0;
    this.result.blocked = 0;

    // Never travel further than half a radius between horizontal checks, so
    // thin walls cannot be skipped at any speed.
    const travel = Math.hypot(vel.x, vel.z) * dt;
    const slices = Math.max(1, Math.ceil(travel / (BODY.radius * 0.5)));
    for (let i = 0; i < slices; i++) this.moveSideways(dt / slices);

    if (this.grounded && vel.y <= 0) this.followGround();
    else this.moveVertically(dt);

    if (!Number.isFinite(pos.x + pos.y + pos.z)) throw new Error('Player position is not finite');
    return this.result;
  }

  private moveSideways(dt: number): void {
    const { pos, vel, pushed } = this;
    // While rising, the step allowance shrinks so a jump cannot climb walls.
    const step = this.grounded || vel.y < 2.5 ? BODY.stepHeight : 0.12;
    this.world.push(
      pos.x + vel.x * dt,
      pos.z + vel.z * dt,
      BODY.radius,
      pos.y + step,
      pos.y + this.height,
      pushed,
    );
    pos.x = pushed.x;
    pos.z = pushed.z;
    for (const n of pushed.normals) {
      const into = vel.x * n.x + vel.z * n.z;
      if (into >= 0) continue;
      const before = this.speed;
      vel.x -= n.x * into;
      vel.z -= n.z * into;
      this.result.blocked += before - this.speed;
    }
  }

  /** Keeps the feet on the floor over ramps, lips and small drops. */
  private followGround(): void {
    const { pos, vel } = this;
    const support = this.world.support(pos.x, pos.z, BODY.radius * 0.85, pos.y + BODY.stepHeight);
    if (!support || support.y < pos.y - BODY.snapDown) {
      this.leaveGround();
      return;
    }
    const delta = support.y - pos.y;
    const sloped = support.solid.topA !== support.solid.topB;
    if (!sloped && Math.abs(delta) > 0.015) this.stepOffset -= delta;
    pos.y = support.y;
    vel.y = 0;
    this.ground = support.solid;
  }

  /** Walks off an edge. Ramps pass their slope on, so they launch the runner. */
  leaveGround(): void {
    if (this.ground) this.vel.y += this.climbRate();
    this.grounded = false;
    this.ground = null;
  }

  /** Vertical speed implied by running along the current slope. */
  climbRate(): number {
    if (!this.ground || this.ground.topA === this.ground.topB) return 0;
    const slope = slopeOf(this.ground);
    return Math.max(0, this.vel.x * slope.x + this.vel.z * slope.z);
  }

  private moveVertically(dt: number): void {
    const { pos, vel } = this;
    const from = pos.y;
    const to = from + vel.y * dt;

    if (vel.y > 0) {
      const head = from + this.height;
      const ceiling = this.world.ceiling(pos.x, pos.z, BODY.radius * 0.8, head - 0.05);
      if (to + this.height >= ceiling) {
        pos.y = Math.max(from, ceiling - this.height - 0.001);
        vel.y = 0;
      } else {
        pos.y = to;
      }
      return;
    }

    // Searching from above the old position catches any floor crossed in this
    // step, so fast falls cannot tunnel, and also forgives a slightly low jump.
    const support = this.world.support(pos.x, pos.z, BODY.radius * 0.85, from + BODY.stepHeight);
    if (support && to <= support.y) {
      if (support.y > from) this.stepOffset -= support.y - from;
      this.result.impact = Math.max(0.001, -vel.y);
      pos.y = support.y;
      vel.y = 0;
      this.grounded = true;
      this.ground = support.solid;
    } else {
      pos.y = to;
    }
  }
}
