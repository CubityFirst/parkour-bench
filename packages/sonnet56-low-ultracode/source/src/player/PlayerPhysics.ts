/** Kinematic body: gravity, axis-separated collision, step-up and ground detection. */
import { MOVE } from '../config.ts';
import { vec3, type Vec3 } from '../core/math.ts';
import { CollisionWorld, type Solid } from '../world/CollisionWorld.ts';

export class PlayerPhysics {
  readonly pos: Vec3 = vec3();   // feet
  readonly vel: Vec3 = vec3();
  height: number = MOVE.standHeight;
  grounded = false;
  ground: Solid | null = null;
  /** metres of instantaneous step-up this step, so the camera can smooth it */
  stepped = 0;
  readonly world: CollisionWorld;

  constructor(world: CollisionWorld) { this.world = world; }

  fits(p: Vec3, height: number = this.height): boolean {
    return this.world.free(p, MOVE.radius, height);
  }

  canStand(): boolean { return this.fits(this.pos, MOVE.standHeight); }

  integrate(dt: number): void {
    const wasGrounded = this.grounded;
    this.stepped = 0;
    this.moveHorizontal('x', this.vel.x * dt, wasGrounded);
    this.moveHorizontal('z', this.vel.z * dt, wasGrounded);

    this.grounded = false;
    this.ground = null;
    const hit = this.world.moveAxis(this.pos, 'y', this.vel.y * dt, MOVE.radius, this.height);
    if (hit) {
      if (this.vel.y <= 0) { this.grounded = true; this.ground = hit; }
      this.vel.y = 0;
    } else if (this.vel.y <= 0) {
      this.ground = this.probeGround();
      if (this.ground) {
        this.grounded = true;
        this.pos.y = this.ground.max.y;
        this.vel.y = 0;
      }
    }
  }

  private probeGround(): Solid | null {
    const r = MOVE.radius;
    const hits = this.world.overlapAll({
      minX: this.pos.x - r, maxX: this.pos.x + r,
      minY: this.pos.y - 0.04, maxY: this.pos.y + 0.001,
      minZ: this.pos.z - r, maxZ: this.pos.z + r,
    });
    let best: Solid | null = null;
    for (const h of hits) if (h.max.y <= this.pos.y + 0.001 && (!best || h.max.y > best.max.y)) best = h;
    return best;
  }

  private moveHorizontal(axis: 'x' | 'z', delta: number, canStep: boolean): void {
    if (delta === 0) return;
    const before = { ...this.pos };
    const hit = this.world.moveAxis(this.pos, axis, delta, MOVE.radius, this.height);
    if (!hit) return;
    const rise = hit.max.y - before.y;
    if (canStep && rise > 0 && rise <= MOVE.stepHeight) {
      const lifted = { ...before, y: hit.max.y };
      if (this.fits(lifted)) {
        lifted[axis] += delta;
        if (this.fits(lifted)) {
          this.pos.x = lifted.x; this.pos.y = lifted.y; this.pos.z = lifted.z;
          this.stepped += rise;
          return;
        }
      }
    }
    this.vel[axis] = 0;
  }
}
