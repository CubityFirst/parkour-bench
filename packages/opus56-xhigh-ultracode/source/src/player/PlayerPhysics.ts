import type { Collider, SurfaceKind, Vec3 } from '../world/types';
import { surfaceHeight, type CollisionWorld } from '../world/CollisionWorld';
import { TUNING } from './tuning';

const { radius: RADIUS } = TUNING.body;
/** The disc used to look for ground is a little narrower, so a wall we lean on is never "ground". */
const FOOT_RADIUS = RADIUS - 0.03;
/** Longest distance moved between two collision passes. Thinner than any collider in the level. */
const MAX_SUBSTEP = 0.12;
/** Surfaces that merely touch the feet or the head are not walls; also absorbs rounding errors. */
const CONTACT_SKIN = 1e-3;
/** Running up a ramp gains less height than this between two collision passes. */
const RAMP_STEP = 0.06;

/**
 * Kinematic body: an upright cylinder that slides along walls, walks over small steps, follows ramps
 * and can never tunnel, because every move is cut into sub-steps shorter than the thinnest wall.
 * It knows nothing about parkour; PlayerController decides the velocity.
 */
export class PlayerPhysics {
  /** Feet position. */
  readonly position: Vec3 = { x: 0, y: 0, z: 0 };
  readonly velocity: Vec3 = { x: 0, y: 0, z: 0 };
  height: number = TUNING.body.standHeight;

  grounded = false;
  groundSurface: SurfaceKind = 'concrete';
  /** Vertical speed caused by running up (+) or down (-) a slope. */
  groundRise = 0;
  groundSlopeX = 0;
  groundSlopeZ = 0;

  /** Contacts from the last move. */
  hitWall = false;
  wallNormalX = 0;
  wallNormalZ = 0;
  /** Downward speed at the moment of touching down, 0 if the player did not land in this move. */
  landingSpeed = 0;
  /** Height gained (+) or lost (-) by walking over a step in the last move; the camera smooths it out. */
  stepOffset = 0;

  /** Own copy of the colliders around the body: nested queries re-use the buffer of the world. */
  private readonly nearby: Collider[] = [];

  constructor(private readonly world: CollisionWorld) {}

  get horizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  teleport(x: number, y: number, z: number): void {
    this.position.x = x;
    this.position.y = y;
    this.position.z = z;
    this.velocity.x = this.velocity.y = this.velocity.z = 0;
    this.height = TUNING.body.standHeight;
    this.grounded = false;
    this.groundRise = this.groundSlopeX = this.groundSlopeZ = 0;
    this.hitWall = false;
    this.landingSpeed = this.stepOffset = 0;
  }

  /** True if the body could stand here at full height. */
  hasHeadroom(height: number = TUNING.body.standHeight): boolean {
    const p = this.position;
    return !this.world.overlaps(p.x, p.y + 0.02, p.z, RADIUS - 0.02, height - 0.02);
  }

  /** Advances position by velocity * dt while resolving collisions. */
  move(dt: number, stickToGround: boolean): void {
    this.hitWall = false;
    this.landingSpeed = 0;
    this.stepOffset = 0;

    const v = this.velocity;
    const longest = Math.max(Math.hypot(v.x, v.z), Math.abs(v.y)) * dt;
    const steps = Math.max(1, Math.ceil(longest / MAX_SUBSTEP));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.moveHorizontal(h);
      this.moveVertical(h, stickToGround);
    }
  }

  private moveHorizontal(dt: number): void {
    const p = this.position;
    const v = this.velocity;
    p.x += v.x * dt;
    p.z += v.z * dt;

    const stepHeight = this.grounded ? TUNING.body.stepHeight : TUNING.body.airStepHeight;
    const { nearby } = this;
    // A few relaxation passes resolve corners where two walls meet.
    for (let pass = 0; pass < 4; pass++) {
      let touched = false;
      nearby.length = 0;
      nearby.push(...this.world.near(p.x, p.z, RADIUS));
      for (const c of nearby) {
        if (p.y + this.height <= c.y0 + CONTACT_SKIN || p.y >= c.y1 - CONTACT_SKIN) continue;
        const dx = p.x - c.x;
        const dz = p.z - c.z;
        const lx = dx * c.cos - dz * c.sin;
        const lz = dx * c.sin + dz * c.cos;
        const px = lx < -c.hw ? -c.hw : lx > c.hw ? c.hw : lx;
        const pz = lz < -c.hd ? -c.hd : lz > c.hd ? c.hd : lz;
        const ox = lx - px;
        const oz = lz - pz;
        const distSq = ox * ox + oz * oz;
        if (distSq >= RADIUS * RADIUS) continue;

        const top = surfaceHeight(c, pz);
        const rise = top - p.y;
        if (rise <= CONTACT_SKIN) continue;
        if (rise <= stepHeight && this.canStepTo(top)) {
          // Wait until the feet really reach the step, or there would be nothing to stand on.
          // moveVertical, which comes next, then finds the new ground.
          if (distSq < FOOT_RADIUS * FOOT_RADIUS) {
            // The slope of a ramp is no step: only getting onto it from the side is.
            if (c.shape === 'box' || rise > RAMP_STEP) this.stepOffset += rise;
            p.y = top;
          }
          continue;
        }

        // Push the cylinder out along the shortest horizontal direction.
        let nx: number;
        let nz: number;
        let depth: number;
        if (distSq > 1e-10) {
          const dist = Math.sqrt(distSq);
          nx = ox / dist;
          nz = oz / dist;
          depth = RADIUS - dist;
        } else {
          // The centre itself is inside: leave through the nearest side.
          const toX = c.hw - Math.abs(lx);
          const toZ = c.hd - Math.abs(lz);
          if (toX < toZ) {
            nx = lx < 0 ? -1 : 1;
            nz = 0;
            depth = toX + RADIUS;
          } else {
            nx = 0;
            nz = lz < 0 ? -1 : 1;
            depth = toZ + RADIUS;
          }
        }
        const wx = nx * c.cos + nz * c.sin;
        const wz = -nx * c.sin + nz * c.cos;
        p.x += wx * (depth + 1e-4);
        p.z += wz * (depth + 1e-4);
        const into = v.x * wx + v.z * wz;
        if (into < 0) {
          v.x -= wx * into;
          v.z -= wz * into;
        }
        this.hitWall = true;
        this.wallNormalX = wx;
        this.wallNormalZ = wz;
        touched = true;
      }
      if (!touched) break;
    }
  }

  private canStepTo(top: number): boolean {
    const p = this.position;
    return !this.world.overlaps(p.x, top + 0.02, p.z, RADIUS - 0.02, this.height - 0.03);
  }

  private moveVertical(dt: number, stickToGround: boolean): void {
    const p = this.position;
    const v = this.velocity;
    const wasGrounded = this.grounded;

    if (v.y > 0) {
      const head = p.y + this.height;
      const ceiling = this.world.ceilingAbove(p.x, p.z, FOOT_RADIUS, head - 0.05, head + v.y * dt);
      if (ceiling < Infinity) {
        p.y = ceiling - this.height;
        v.y = 0;
      } else {
        p.y += v.y * dt;
      }
      this.leaveGround();
      return;
    }

    const targetY = p.y + v.y * dt;
    const snap = wasGrounded && stickToGround;
    const support = this.world.supportBelow(
      p.x,
      p.z,
      FOOT_RADIUS,
      p.y + 0.12,
      snap ? p.y - TUNING.body.stepHeight : targetY,
      0.3,
    );
    if (support) {
      if (snap && support.collider.shape === 'box') {
        const drop = support.y - (p.y + this.groundRise * dt);
        if (drop < -0.01) this.stepOffset += drop;
      }
      p.y = support.y;
      this.touchDown(support.collider, support.slopeX, support.slopeZ);
      return;
    }
    p.y = targetY;
    this.leaveGround();
  }

  private touchDown(collider: Collider, slopeX: number, slopeZ: number): void {
    const v = this.velocity;
    if (!this.grounded) this.landingSpeed = Math.max(this.landingSpeed, -v.y);
    v.y = 0;
    this.grounded = true;
    this.groundSurface = collider.surface;
    this.groundSlopeX = slopeX;
    this.groundSlopeZ = slopeZ;
    this.groundRise = v.x * slopeX + v.z * slopeZ;
  }

  private leaveGround(): void {
    this.grounded = false;
  }
}
