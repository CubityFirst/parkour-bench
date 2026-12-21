// The player's kinematic body: collision, stepping up small ledges and ground snapping.

import { bodyBox, type CollisionWorld } from '../world/CollisionWorld.ts';
import type { Collider, Vec3 } from '../world/types.ts';
import { MOVE } from './constants.ts';

export interface MoveResult {
  landed: boolean;
  /** Downward speed at the moment of landing. */
  impact: number;
  blockedX: boolean;
  blockedZ: boolean;
}

export class PlayerBody {
  pos: Vec3 = { x: 0, y: 0, z: 0 };
  vel: Vec3 = { x: 0, y: 0, z: 0 };
  height: number = MOVE.standHeight;
  grounded = false;
  /** Collider currently underfoot. */
  ground: Collider | null = null;

  get speed(): number {
    return Math.hypot(this.vel.x, this.vel.z);
  }

  /** Is there room for a body of the given height here? */
  fits(world: CollisionWorld, height: number, x = this.pos.x, y = this.pos.y, z = this.pos.z): boolean {
    return !world.overlaps(bodyBox(x, y + 0.001, z, MOVE.radius - 0.005, height - 0.001));
  }

  move(world: CollisionWorld, dt: number): MoveResult {
    const result: MoveResult = { landed: false, impact: 0, blockedX: false, blockedZ: false };
    const wasGrounded = this.grounded;

    result.blockedX = this.moveHorizontal(world, 'x', this.vel.x * dt);
    result.blockedZ = this.moveHorizontal(world, 'z', this.vel.z * dt);

    const fallSpeed = -this.vel.y;
    const dy = this.vel.y * dt;
    const sweep = world.sweep(this.box(), 'y', dy);
    this.pos.y += sweep.delta;
    this.grounded = false;
    this.ground = null;
    if (sweep.hit) {
      if (dy < 0) {
        this.grounded = true;
        this.ground = sweep.hit;
        if (!wasGrounded) {
          result.landed = true;
          result.impact = fallSpeed;
        }
      }
      this.vel.y = 0;
    }

    // Stick to the ground when walking down small steps.
    if (!this.grounded && wasGrounded && this.vel.y <= 0) {
      const probe = world.sweep(this.box(), 'y', -(MOVE.stepHeight + 0.02));
      if (probe.hit) {
        this.pos.y += probe.delta;
        this.grounded = true;
        this.ground = probe.hit;
        this.vel.y = 0;
      }
    }
    return result;
  }

  private box() {
    return bodyBox(this.pos.x, this.pos.y, this.pos.z, MOVE.radius, this.height);
  }

  /** Returns true if the movement was stopped by something too tall to step onto. */
  private moveHorizontal(world: CollisionWorld, axis: 'x' | 'z', delta: number): boolean {
    if (delta === 0) return false;
    const sweep = world.sweep(this.box(), axis, delta);
    if (!sweep.hit) {
      this.pos[axis] += delta;
      return false;
    }
    // Also while rising, so a jump taken on a ramp is not stopped by the next step.
    if ((this.grounded || this.vel.y > 0) && sweep.hit.maxY - this.pos.y <= MOVE.stepHeight) {
      const up = world.sweep(this.box(), 'y', sweep.hit.maxY - this.pos.y + 0.001);
      const startY = this.pos.y;
      this.pos.y += up.delta;
      const forward = world.sweep(this.box(), axis, delta);
      if (!forward.hit) {
        this.pos[axis] += delta;
        const down = world.sweep(this.box(), 'y', -up.delta);
        this.pos.y += down.delta;
        return false;
      }
      this.pos.y = startY;
    }
    this.pos[axis] += sweep.delta;
    this.vel[axis] = 0;
    return true;
  }
}
