import { Box, CollisionWorld } from '../world/CollisionWorld';
import { PLAYER } from './Config';

export interface MoveResult {
  /** downward speed (positive number) at the moment we landed this step, else 0 */
  landImpact: number;
  hitCeiling: boolean;
  hitWallX: boolean;
  hitWallZ: boolean;
}

/**
 * PlayerPhysics - position/velocity/size of the player AABB plus collision
 * resolution. It knows nothing about input or parkour moves: the
 * PlayerController decides the velocity, this class makes it physically valid.
 *
 * Position (x, y, z) is the centre of the feet. The box spans
 * [x-hw, x+hw] x [y, y+height] x [z-hw, z+hw].
 */
export class PlayerPhysics {
  x = 0; y = 0; z = 0;
  vx = 0; vy = 0; vz = 0;
  height = PLAYER.standHeight;
  grounded = false;
  groundBox: Box | null = null;

  private lo: [number, number, number] = [0, 0, 0];
  private hi: [number, number, number] = [0, 0, 0];
  private readonly result: MoveResult = { landImpact: 0, hitCeiling: false, hitWallX: false, hitWallZ: false };

  constructor(readonly world: CollisionWorld) {}

  get horizontalSpeed(): number {
    return Math.hypot(this.vx, this.vz);
  }

  setPosition(x: number, y: number, z: number): void {
    this.x = x; this.y = y; this.z = z;
  }

  private bounds(h = this.height): void {
    const hw = PLAYER.halfWidth;
    this.lo[0] = this.x - hw; this.lo[1] = this.y; this.lo[2] = this.z - hw;
    this.hi[0] = this.x + hw; this.hi[1] = this.y + h; this.hi[2] = this.z + hw;
  }

  overlapsAt(x: number, y: number, z: number, h: number): boolean {
    const hw = PLAYER.halfWidth;
    return this.world.overlaps([x - hw, y, z - hw], [x + hw, y + h, z + hw]);
  }

  /** Is there room to be `h` tall at the current position? */
  hasHeadroom(h: number): boolean {
    return !this.overlapsAt(this.x, this.y, this.z, h);
  }

  /** Pushes the player out of geometry (safety net, e.g. after a respawn on a moved collider). */
  unstick(): void {
    for (let i = 0; i < 40 && this.overlapsAt(this.x, this.y, this.z, this.height); i++) this.y += 0.1;
  }

  /**
   * Integrates velocity over dt with swept collision. Order: X, Z, then Y, so
   * horizontal blocking never depends on the frame's vertical motion.
   */
  move(dt: number): MoveResult {
    const r = this.result;
    r.landImpact = 0; r.hitCeiling = false; r.hitWallX = false; r.hitWallZ = false;
    const wasGrounded = this.grounded;
    this.grounded = false;
    this.groundBox = null;

    this.moveHorizontal(0, this.vx * dt, wasGrounded);
    this.moveHorizontal(2, this.vz * dt, wasGrounded);
    this.moveVertical(this.vy * dt);
    return r;
  }

  private moveHorizontal(axis: 0 | 2, d: number, wasGrounded: boolean): void {
    if (d === 0) return;
    this.bounds();
    const res = this.world.sweep(this.lo, this.hi, axis, d);
    if (Math.abs(res.dist) >= Math.abs(d) - 1e-9) {
      if (axis === 0) this.x += d; else this.z += d;
      return;
    }
    // Blocked. Try to step up onto a low lip (only while standing on something).
    if (wasGrounded && res.hit) {
      const need = res.hit.hi[1] - this.y;
      if (need > 0.001 && need <= PLAYER.stepHeight && !this.overlapsAt(this.x, this.y + need, this.z, this.height)) {
        const savedY = this.y;
        this.y += need;
        this.bounds();
        const res2 = this.world.sweep(this.lo, this.hi, axis, d);
        if (Math.abs(res2.dist) > Math.abs(res.dist) + 1e-4) {
          if (axis === 0) this.x += res2.dist; else this.z += res2.dist;
          if (Math.abs(res2.dist) < Math.abs(d) - 1e-9) this.stopAxis(axis);
          return;
        }
        this.y = savedY;
      }
    }
    if (axis === 0) this.x += res.dist; else this.z += res.dist;
    this.stopAxis(axis);
  }

  private stopAxis(axis: 0 | 2): void {
    if (axis === 0) { this.vx = 0; this.result.hitWallX = true; }
    else { this.vz = 0; this.result.hitWallZ = true; }
  }

  private moveVertical(d: number): void {
    if (d === 0) return;
    this.bounds();
    const res = this.world.sweep(this.lo, this.hi, 1, d);
    this.y += res.dist;
    if (Math.abs(res.dist) < Math.abs(d) - 1e-9) {
      if (d < 0) {
        this.grounded = true;
        this.groundBox = res.hit;
        this.result.landImpact = -this.vy;
      } else {
        this.result.hitCeiling = true;
      }
      this.vy = 0;
    }
  }
}
