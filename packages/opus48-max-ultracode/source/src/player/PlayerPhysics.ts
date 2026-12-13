import * as THREE from 'three';
import { PHYS } from '../core/constants';
import { clamp } from '../core/mathUtils';
import type { CollisionWorld, Collider } from '../world/CollisionWorld';

const _min = new THREE.Vector3();
const _max = new THREE.Vector3();
const _disp = new THREE.Vector3();
const _over: Collider[] = [];

/**
 * The player as a vertical cylinder (radius + flat caps) moving through the
 * static AABB world. Owns position/velocity and the substepped collision
 * solver; the state machine lives in PlayerController. Resolution is two-pass
 * per substep (horizontal then vertical) with velocity cancelled into contact
 * normals, plus a ground-snap probe so small steps/lips never read as airborne.
 */
export class PlayerPhysics {
  readonly pos = new THREE.Vector3(); // capsule CENTER
  readonly vel = new THREE.Vector3();
  radius: number = PHYS.radius;
  height: number = PHYS.standHeight;

  grounded = false;
  ceiling = false;
  groundY = 0;
  /** True if a vertical wall was contacted horizontally this step. */
  hitWall = false;
  wallNX = 0;
  wallNZ = 0;

  constructor(private readonly world: CollisionWorld) {}

  get feetY(): number {
    return this.pos.y - this.height / 2;
  }
  get headY(): number {
    return this.pos.y + this.height / 2;
  }

  /** Change collision height while keeping the feet planted. */
  setHeightKeepFeet(h: number): void {
    const feet = this.feetY;
    this.height = h;
    this.pos.y = feet + h / 2;
  }

  /** Place the feet at (x,y,z), standing, fully at rest. */
  reset(x: number, y: number, z: number): void {
    this.height = PHYS.standHeight;
    this.pos.set(x, y + this.height / 2, z);
    this.vel.set(0, 0, 0);
    this.grounded = true;
    this.ceiling = false;
    this.groundY = y;
    this.hitWall = false;
    this.wallNX = this.wallNZ = 0;
  }

  /** Integrate one fixed step and resolve collisions. Velocity must already be
   *  set by the controller for this step. */
  integrate(dt: number, wasGrounded: boolean): void {
    if (this.vel.y < -PHYS.maxFallSpeed) this.vel.y = -PHYS.maxFallSpeed;

    _disp.copy(this.vel).multiplyScalar(dt);
    const n = Math.max(1, Math.ceil(_disp.length() / PHYS.substepMax));
    const sub = dt / n;

    this.grounded = false;
    this.ceiling = false;
    this.hitWall = false;
    this.wallNX = this.wallNZ = 0;
    let landed = false;

    for (let i = 0; i < n; i++) {
      this.pos.x += this.vel.x * sub;
      this.pos.z += this.vel.z * sub;
      this.resolveHorizontal();

      this.pos.y += this.vel.y * sub;
      if (this.resolveVertical()) landed = true;
    }

    // Ground snap: glue to a surface just below the feet when grounded and not
    // rising. Eliminates one-frame airborne flicker over steps/lips/downslopes.
    if ((wasGrounded || landed) && this.vel.y <= 0.001) {
      const feet = this.feetY;
      const g = this.world.highestGroundUnder(
        this.pos.x,
        this.pos.z,
        feet,
        PHYS.groundSnapDist,
        this.radius * 0.9,
      );
      if (g && g.y <= feet + 0.05 && g.y >= feet - PHYS.groundSnapDist) {
        this.pos.y = g.y + this.height / 2;
        this.groundY = g.y;
        this.grounded = true;
        if (this.vel.y < 0) this.vel.y = 0;
      }
    }
    if (landed) this.grounded = true;
  }

  private resolveHorizontal(): void {
    const r = this.radius;
    for (let iter = 0; iter < 3; iter++) {
      const feet = this.feetY;
      const head = this.headY;
      _min.set(this.pos.x - r, feet, this.pos.z - r);
      _max.set(this.pos.x + r, head, this.pos.z + r);
      this.world.overlaps(_min, _max, _over);
      if (_over.length === 0) break;
      let moved = false;
      for (const c of _over) {
        if (c.max.y <= feet + 1e-4 || c.min.y >= head - 1e-4) continue; // no vertical overlap
        const cx = clamp(this.pos.x, c.min.x, c.max.x);
        const cz = clamp(this.pos.z, c.min.z, c.max.z);
        const dx = this.pos.x - cx;
        const dz = this.pos.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r - 1e-6) continue; // not penetrating horizontally
        if (d2 <= 1e-10) continue; // center is inside the rect -> it's a floor/ceiling, not a side wall
        const d = Math.sqrt(d2);
        const nx = dx / d;
        const nz = dz / d;
        const push = r - d;
        this.pos.x += nx * push;
        this.pos.z += nz * push;
        const vn = this.vel.x * nx + this.vel.z * nz;
        if (vn < 0) {
          this.vel.x -= vn * nx;
          this.vel.z -= vn * nz;
        }
        this.hitWall = true;
        this.wallNX = nx;
        this.wallNZ = nz;
        moved = true;
      }
      if (!moved) break;
    }
  }

  private resolveVertical(): boolean {
    const r = this.radius;
    const feet = this.feetY;
    const head = this.headY;
    _min.set(this.pos.x - r, feet, this.pos.z - r);
    _max.set(this.pos.x + r, head, this.pos.z + r);
    this.world.overlaps(_min, _max, _over);
    let landed = false;
    for (const c of _over) {
      const cx = clamp(this.pos.x, c.min.x, c.max.x);
      const cz = clamp(this.pos.z, c.min.z, c.max.z);
      const dx = this.pos.x - cx;
      const dz = this.pos.z - cz;
      if (dx * dx + dz * dz >= (r - 1e-3) * (r - 1e-3)) continue; // beside, not over/under

      // Classify by whether the box sits below or above the cylinder centre.
      if (c.max.y <= this.pos.y) {
        if (this.feetY < c.max.y - 1e-4 && this.vel.y <= 0) {
          this.pos.y = c.max.y + this.height / 2;
          this.vel.y = 0;
          this.groundY = c.max.y;
          landed = true;
        }
      } else if (c.min.y >= this.pos.y) {
        if (this.headY > c.min.y + 1e-4 && this.vel.y >= 0) {
          this.pos.y = c.min.y - this.height / 2;
          this.vel.y = 0;
          this.ceiling = true;
        }
      }
      // A box spanning the centre is a wall already handled horizontally.
    }
    return landed;
  }
}
