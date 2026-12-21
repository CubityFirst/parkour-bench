/** Body state, tuning constants and collision-aware integration. */
import type { CollisionWorld, Vec3 } from '../world/CollisionWorld';

export const TUNE = {
  halfWidth: 0.35,
  standHeight: 1.8,
  slideHeight: 0.9,
  walkSpeed: 5.6,
  sprintSpeed: 9.4,
  groundAccel: 42,
  sprintAccel: 15,
  overspeedDecel: 7,
  stopDecel: 36,
  turnRate: 13,
  airAccel: 14,
  airMaxSpeed: 5.5,
  gravity: 22,
  jumpSpeed: 7.7,
  jumpCutGravity: 2.3,
  terminalSpeed: 38,
  coyoteTime: 0.12,
  jumpBuffer: 0.15,
  stepHeight: 0.36,
  slideBoost: 1.4,
  slideMaxSpeed: 11.5,
  slideFriction: 4.2,
  slideMinStart: 4.5,
  wallRunMaxTime: 1.6,
  wallRunGravity: 4.5,
  wallRunMinSpeed: 5,
  wallRunSpeed: 9,
  wallJumpUp: 7.2,
  wallJumpOut: 5.5,
  zipMaxSpeed: 17,
  /** Distance from the feet to the hands while hanging. */
  hangHeight: 2.1,
} as const;

export class PlayerBody {
  pos: Vec3 = { x: 0, y: 0, z: 0 };
  vel: Vec3 = { x: 0, y: 0, z: 0 };
  height: number = TUNE.standHeight;
  grounded = false;

  get horizontalSpeed(): number {
    return Math.hypot(this.vel.x, this.vel.z);
  }

  setHorizontalSpeed(speed: number): void {
    const s = this.horizontalSpeed;
    if (s < 1e-5) return;
    this.vel.x *= speed / s;
    this.vel.z *= speed / s;
  }
}

export interface MoveResult {
  hitWall: boolean;
  landedSpeed: number;
}

/** Integrate velocity for one fixed step, resolving collisions axis by axis. */
export function moveBody(world: CollisionWorld, body: PlayerBody, dt: number): MoveResult {
  const result: MoveResult = { hitWall: false, landedSpeed: 0 };
  const half = TUNE.halfWidth;

  for (const axis of ['x', 'z'] as const) {
    const delta = body.vel[axis] * dt;
    if (delta === 0) continue;
    const start = body.pos[axis];
    const hit = world.sweep(body.pos, half, body.height, axis, delta);
    if (!hit) continue;
    // Small lips are stepped over instead of stopping the run.
    const rise = hit.maxY - body.pos.y;
    if (body.grounded && rise > 0 && rise <= TUNE.stepHeight) {
      const raised = { x: body.pos.x, y: hit.maxY + 0.001, z: body.pos.z };
      raised[axis] = start + delta;
      if (world.isFree(raised.x, raised.y, raised.z, half, body.height)) {
        body.pos.x = raised.x;
        body.pos.y = raised.y;
        body.pos.z = raised.z;
        continue;
      }
    }
    body.vel[axis] = 0;
    result.hitWall = true;
  }

  const fall = body.vel.y;
  const hitY = world.sweep(body.pos, half, body.height, 'y', body.vel.y * dt);
  const wasGrounded = body.grounded;
  body.grounded = false;
  if (hitY) {
    if (fall <= 0) {
      body.grounded = true;
      if (!wasGrounded) result.landedSpeed = -fall;
    }
    body.vel.y = 0;
  } else if (fall <= 0 && !world.isFree(body.pos.x, body.pos.y - 0.05, body.pos.z, half, body.height)) {
    body.grounded = true;
  }
  return result;
}
