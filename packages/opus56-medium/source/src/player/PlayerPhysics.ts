import { Vector3 } from 'three';
import type { Collider, CollisionWorld } from '../world/CollisionWorld.ts';
import { BODY } from './config.ts';

/** Gap kept between the body and any surface so resting contact never overlaps. */
const SKIN = 0.001;

/**
 * Moves the runner's box through the world. Each axis is swept, not
 * teleported, so speed can never carry the body through a surface.
 */
export class PlayerPhysics {
  /** Centre of the feet. */
  readonly position = new Vector3();
  readonly velocity = new Vector3();
  readonly world: CollisionWorld;
  height: number = BODY.standHeight;
  grounded = false;
  ground: Collider | null = null;
  /** Downward speed at the moment of the latest landing; 0 when none this step. */
  landingSpeed = 0;
  /** Height gained by stepping, consumed by the camera so stairs look smooth. */
  stepOffset = 0;
  private contact: Collider | null = null;

  constructor(world: CollisionWorld) {
    this.world = world;
  }

  get speed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  teleport(x: number, y: number, z: number): void {
    this.position.set(x, y + SKIN, z);
    this.velocity.set(0, 0, 0);
    this.height = BODY.standHeight;
    this.grounded = false;
    this.ground = null;
    this.stepOffset = 0;
    this.landingSpeed = 0;
  }

  fits(height: number): boolean {
    const p = this.position;
    return this.world.isFree(p.x, p.y, p.z, BODY.radius, height);
  }

  integrate(dt: number): void {
    const p = this.position;
    const v = this.velocity;
    const wasGrounded = this.grounded;
    this.landingSpeed = 0;

    // In the air a smaller step still applies: toes clear ramp treads and roof lips.
    this.moveHorizontal(v.x * dt, v.z * dt, wasGrounded && v.y <= 0 ? BODY.stepHeight : BODY.airStepHeight);

    const dy = v.y * dt;
    const moved = this.sweep('y', dy);
    this.grounded = false;
    if (Math.abs(moved - dy) > 1e-7) {
      if (dy < 0) {
        if (!wasGrounded) this.landingSpeed = -v.y;
        this.grounded = true;
        this.ground = this.contact;
      }
      v.y = 0;
    } else if (wasGrounded && v.y <= 0) {
      // Stay glued to shallow steps and ramps on the way down.
      const y = p.y;
      const drop = this.sweep('y', -BODY.stepHeight);
      if (this.contact && drop > -BODY.stepHeight) {
        this.grounded = true;
        this.ground = this.contact;
        this.stepOffset += drop;
        v.y = 0;
      } else {
        p.y = y;
      }
    }
    if (!this.grounded) this.ground = null;
  }

  private moveHorizontal(dx: number, dz: number, stepHeight: number): void {
    if (dx === 0 && dz === 0) return;
    const p = this.position;
    const sx = p.x, sy = p.y, sz = p.z;
    let mx = this.sweep('x', dx);
    let mz = this.sweep('z', dz);
    let blockedX = Math.abs(mx - dx) > 1e-7;
    let blockedZ = Math.abs(mz - dz) > 1e-7;

    if (blockedX || blockedZ) {
      // Retry the same move from a raised position, then settle back down.
      const fx = p.x, fz = p.z;
      p.set(sx, sy, sz);
      const up = this.sweep('y', stepHeight);
      const hx = this.sweep('x', dx);
      const hz = this.sweep('z', dz);
      this.sweep('y', -up);
      if (Math.hypot(hx, hz) > Math.hypot(mx, mz) + 1e-5) {
        this.stepOffset += p.y - sy;
        mx = hx;
        mz = hz;
        blockedX = Math.abs(mx - dx) > 1e-7;
        blockedZ = Math.abs(mz - dz) > 1e-7;
      } else {
        p.set(fx, sy, fz);
      }
    }
    if (blockedX) this.velocity.x = 0;
    if (blockedZ) this.velocity.z = 0;
  }

  /** Move along one axis up to the first surface. Returns the distance covered. */
  private sweep(axis: 'x' | 'y' | 'z', d: number): number {
    this.contact = null;
    if (d === 0) return 0;
    const p = this.position;
    const r = BODY.radius;
    const x0 = p.x - r, x1 = p.x + r, y0 = p.y, y1 = p.y + this.height, z0 = p.z - r, z1 = p.z + r;
    const pad = SKIN * 2;
    const reach = d > 0 ? d + pad : d - pad;
    const lo = Math.min(reach, 0), hi = Math.max(reach, 0);
    const boxes =
      axis === 'x' ? this.world.query(x0 + lo, y0, z0, x1 + hi, y1, z1)
      : axis === 'y' ? this.world.query(x0, y0 + lo, z0, x1, y1 + hi, z1)
      : this.world.query(x0, y0, z0 + lo, x1, y1, z1 + hi);

    const front = axis === 'x' ? (d > 0 ? x1 : x0) : axis === 'y' ? (d > 0 ? y1 : y0) : d > 0 ? z1 : z0;
    let move = d;
    for (const c of boxes) {
      if (d > 0) {
        const room = (axis === 'x' ? c.x0 : axis === 'y' ? c.y0 : c.z0) - front - SKIN;
        if (room > -SKIN * 2 && room < move) {
          move = Math.max(0, room);
          this.contact = c;
        }
      } else {
        const room = (axis === 'x' ? c.x1 : axis === 'y' ? c.y1 : c.z1) - front + SKIN;
        if (room < SKIN * 2 && room > move) {
          move = Math.min(0, room);
          this.contact = c;
        }
      }
    }
    p[axis] += move;
    return move;
  }
}
