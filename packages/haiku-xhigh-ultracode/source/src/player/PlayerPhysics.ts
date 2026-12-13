import type { Vec3 } from '../types';
import { Aabb, CollisionWorld, SolidBox } from '../world/CollisionWorld';
import { GRAVITY, MAX_FALL_SPEED, PLAYER_HALF_WIDTH } from '../config';

/** Kinematic state of the player's collider. `pos` is the centre of the feet. */
export interface Body {
  pos: Vec3;
  vel: Vec3;
  height: number;
  grounded: boolean;
  ground: SolidBox | null;
  /** Set on the step in which the body was stopped by a ceiling. */
  hitCeiling: boolean;
}

export function createBody(pos: Vec3, height: number): Body {
  return {
    pos: { ...pos },
    vel: { x: 0, y: 0, z: 0 },
    height,
    grounded: false,
    ground: null,
    hitCeiling: false,
  };
}

const GROUND_PROBE_DIST = 0.06;

/**
 * Fixed-step integration with swept collision. Vertical motion is resolved
 * first so a vault or mantle can lift the body over a ledge before the
 * horizontal sweeps run. Grounded state is determined from real contacts.
 */
export class PlayerPhysics {
  constructor(private readonly world: CollisionWorld) {}

  boxFor(body: Body): Aabb {
    const p = body.pos;
    return {
      min: { x: p.x - PLAYER_HALF_WIDTH, y: p.y, z: p.z - PLAYER_HALF_WIDTH },
      max: { x: p.x + PLAYER_HALF_WIDTH, y: p.y + body.height, z: p.z + PLAYER_HALF_WIDTH },
    };
  }

  /** True if a body of the given height could occupy its current feet position. */
  canOccupy(body: Body, height: number): boolean {
    const p = body.pos;
    const box: Aabb = {
      min: { x: p.x - PLAYER_HALF_WIDTH, y: p.y, z: p.z - PLAYER_HALF_WIDTH },
      max: { x: p.x + PLAYER_HALF_WIDTH, y: p.y + height, z: p.z + PLAYER_HALF_WIDTH },
    };
    return !this.world.overlapsAny(box);
  }

  /** Advances the body by one fixed step. */
  step(body: Body, dt: number, gravityScale: number): void {
    body.hitCeiling = false;

    if (gravityScale !== 0) {
      body.vel.y -= GRAVITY * gravityScale * dt;
    }
    body.vel.y = Math.max(-MAX_FALL_SPEED, body.vel.y);

    // Vertical first.
    let grounded = false;
    let ground: SolidBox | null = null;
    const dy = body.vel.y * dt;
    if (dy !== 0) {
      const box = this.boxFor(body);
      const r = this.world.moveAxis(box, 1, dy);
      body.pos.y += r.moved;
      if (r.blocked) {
        if (dy < 0) {
          grounded = true;
          ground = r.hit;
        } else {
          body.hitCeiling = true;
        }
        body.vel.y = 0;
      }
    }

    // Horizontal, each axis zeroing the velocity into anything that stops it.
    const dx = body.vel.x * dt;
    if (dx !== 0) {
      const r = this.world.moveAxis(this.boxFor(body), 0, dx);
      body.pos.x += r.moved;
      if (r.blocked) body.vel.x = 0;
    }
    const dz = body.vel.z * dt;
    if (dz !== 0) {
      const r = this.world.moveAxis(this.boxFor(body), 2, dz);
      body.pos.z += r.moved;
      if (r.blocked) body.vel.z = 0;
    }

    // Ground probe: catches floors that were touched without a blocked vertical move.
    if (!grounded && body.vel.y <= 0) {
      const probe = this.world.moveAxis(this.boxFor(body), 1, -GROUND_PROBE_DIST);
      if (probe.blocked) {
        grounded = true;
        ground = probe.hit;
      }
    }

    // Keep the body glued to the floor while walking downhill over a seam.
    if (grounded && body.vel.y < 0) body.vel.y = 0;

    body.grounded = grounded;
    body.ground = ground;
  }
}
