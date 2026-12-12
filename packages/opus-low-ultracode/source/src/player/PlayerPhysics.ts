import * as THREE from 'three';
import { CollisionWorld, AABB, Solid } from '../world/CollisionWorld';

export const PLAYER_RADIUS = 0.35;
export const STAND_HEIGHT = 1.8;
export const SLIDE_HEIGHT = 0.9;
export const STEP_HEIGHT = 0.4;

export interface MoveResult {
  hitX: Solid | null;
  hitZ: Solid | null;
  hitFloor: boolean;
  hitCeiling: boolean;
}

/**
 * Kinematic AABB body. `pos` is the centre of the feet (bottom of the box).
 * Movement is resolved one axis at a time in small sub-steps so high speeds
 * can never tunnel through thin geometry.
 */
export class PlayerPhysics {
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  height = STAND_HEIGHT;
  grounded = false;
  private tmp: Solid[] = [];

  constructor(private world: CollisionWorld) {}

  box(px = this.pos.x, py = this.pos.y, pz = this.pos.z, h = this.height, r = PLAYER_RADIUS): AABB {
    return { minX: px - r, maxX: px + r, minY: py, maxY: py + h, minZ: pz - r, maxZ: pz + r };
  }

  fits(px: number, py: number, pz: number, h = this.height): boolean {
    return !this.world.anyOverlap(this.box(px, py, pz, h));
  }

  /** Is there room to stand up at the current location? */
  canStand(): boolean {
    return this.fits(this.pos.x, this.pos.y, this.pos.z, STAND_HEIGHT);
  }

  move(dt: number, allowStep: boolean): MoveResult {
    const res: MoveResult = { hitX: null, hitZ: null, hitFloor: false, hitCeiling: false };
    const maxDisp = Math.max(Math.abs(this.vel.x), Math.abs(this.vel.y), Math.abs(this.vel.z)) * dt;
    const steps = Math.max(1, Math.ceil(maxDisp / 0.12));
    const sdt = dt / steps;
    const wasGrounded = this.grounded;
    this.grounded = false;
    for (let i = 0; i < steps; i++) {
      // Horizontal axes first (with optional step-up), then vertical.
      const hx = this.axis(0, this.vel.x * sdt, allowStep && wasGrounded);
      if (hx) { res.hitX = hx; this.vel.x = 0; }
      const hz = this.axis(2, this.vel.z * sdt, allowStep && wasGrounded);
      if (hz) { res.hitZ = hz; this.vel.z = 0; }
      const hy = this.axis(1, this.vel.y * sdt, false);
      if (hy) {
        if (this.vel.y <= 0) { res.hitFloor = true; this.grounded = true; }
        else res.hitCeiling = true;
        this.vel.y = 0;
      }
    }
    // Ground probe: stay grounded when resting exactly on a surface.
    if (!this.grounded && this.vel.y <= 0) {
      if (this.world.anyOverlap(this.box(this.pos.x, this.pos.y - 0.04, this.pos.z, 0.05))) this.grounded = true;
      else if (wasGrounded && this.vel.y <= 0) {
        // Snap down small steps/slopes so running down ledges stays smooth.
        const b = this.box();
        const g = this.world.groundHeight(b.minX, b.maxX, b.minZ, b.maxZ, this.pos.y);
        if (g > -Infinity && this.pos.y - g < 0.3 && this.fits(this.pos.x, g, this.pos.z)) {
          this.pos.y = g; this.grounded = true;
        }
      }
    }
    return res;
  }

  /** Move along one axis; on collision clamp to the contact face. Returns the hit solid. */
  private axis(a: 0 | 1 | 2, d: number, allowStep: boolean): Solid | null {
    if (d === 0) return null;
    const p = this.pos;
    const prev = p.getComponent(a);
    p.setComponent(a, prev + d);
    const hits = this.world.overlapping(this.box(), this.tmp);
    if (hits.length === 0) return null;

    // Try stepping up onto low obstacles while walking.
    if (allowStep && a !== 1) {
      let top = -Infinity;
      for (const s of hits) top = Math.max(top, s.maxY);
      const rise = top - p.y;
      if (rise > 0 && rise <= STEP_HEIGHT && this.fits(p.x, top + 0.001, p.z)) {
        p.y = top + 0.001;
        return null;
      }
    }

    let hit: Solid = hits[0];
    if (a === 0) {
      if (d > 0) { let m = Infinity; for (const s of hits) if (s.minX < m) { m = s.minX; hit = s; } p.x = m - PLAYER_RADIUS - 1e-4; }
      else { let m = -Infinity; for (const s of hits) if (s.maxX > m) { m = s.maxX; hit = s; } p.x = m + PLAYER_RADIUS + 1e-4; }
    } else if (a === 2) {
      if (d > 0) { let m = Infinity; for (const s of hits) if (s.minZ < m) { m = s.minZ; hit = s; } p.z = m - PLAYER_RADIUS - 1e-4; }
      else { let m = -Infinity; for (const s of hits) if (s.maxZ > m) { m = s.maxZ; hit = s; } p.z = m + PLAYER_RADIUS + 1e-4; }
    } else {
      if (d > 0) { let m = Infinity; for (const s of hits) if (s.minY < m) { m = s.minY; hit = s; } p.y = m - this.height - 1e-4; }
      else { let m = -Infinity; for (const s of hits) if (s.maxY > m) { m = s.maxY; hit = s; } p.y = m + 1e-4; }
    }
    // Safety: if clamping didn't resolve (e.g. started inside), revert.
    if (this.world.anyOverlap(this.box())) p.setComponent(a, prev);
    return hit;
  }
}
