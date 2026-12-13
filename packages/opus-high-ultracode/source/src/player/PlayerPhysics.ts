/**
 * PlayerPhysics – a kinematic capsule-ish body approximated by a vertical
 * AABB (radius × height) moving through the CollisionWorld.
 *
 * Collision is resolved one axis at a time (X, Z, then Y) with sub-stepping so
 * that no single step moves further than a fraction of the player radius.
 * That makes tunnelling through thin geometry impossible at any speed the game
 * can produce, and gives a predictable "slide along walls" response.
 */
import { CollisionWorld, Solid, makeBox, setPlayerBox } from '../world/CollisionWorld';

export const PLAYER_RADIUS = 0.35;
export const STAND_HEIGHT = 1.8;
export const SLIDE_HEIGHT = 0.9;
/** Max height the player auto-steps onto while grounded. */
export const STEP_HEIGHT = 0.42;
/** Max single sub-step displacement (m). Well below PLAYER_RADIUS. */
const MAX_SUBSTEP = 0.12;
const SKIN = 0.0015;

export interface MoveResult {
  hitX: boolean;
  hitZ: boolean;
  hitCeiling: boolean;
  landed: boolean;
  /** Vertical velocity right before touching the ground (negative). */
  impactVelocity: number;
  /** Solids hit horizontally during this move (deduped, at most a few). */
  wallHits: Solid[];
}

export class PlayerPhysics {
  readonly pos = { x: 0, y: 0, z: 0 };
  readonly vel = { x: 0, y: 0, z: 0 };
  height = STAND_HEIGHT;
  radius = PLAYER_RADIUS;
  grounded = false;
  /** Solid the player is standing on (null if airborne). */
  ground: Solid | null = null;

  private box = makeBox();
  private hits: Solid[] = [];
  private result: MoveResult = {
    hitX: false,
    hitZ: false,
    hitCeiling: false,
    landed: false,
    impactVelocity: 0,
    wallHits: [],
  };

  constructor(readonly world: CollisionWorld) {}

  teleport(x: number, y: number, z: number): void {
    this.pos.x = x;
    this.pos.y = y;
    this.pos.z = z;
    this.vel.x = this.vel.y = this.vel.z = 0;
    this.grounded = false;
    this.ground = null;
  }

  /** True if a box of the given height at the current position overlaps nothing. */
  fits(height: number, x = this.pos.x, y = this.pos.y, z = this.pos.z, radius = this.radius): boolean {
    setPlayerBox(this.box, x, y, z, radius - SKIN, height);
    return !this.world.blocked(this.box);
  }

  /**
   * Integrates the current velocity over dt with collision.
   * @param snapDown when grounded, keep feet glued to floors up to this far below (walking off small steps)
   * @param allowStep allow auto step-up onto small ledges (grounded only)
   */
  move(dt: number, snapDown: number, allowStep: boolean): MoveResult {
    const r = this.result;
    r.hitX = r.hitZ = r.hitCeiling = r.landed = false;
    r.impactVelocity = 0;
    r.wallHits.length = 0;

    const dx = this.vel.x * dt;
    const dy = this.vel.y * dt;
    const dz = this.vel.z * dt;
    const maxD = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
    const steps = Math.max(1, Math.ceil(maxD / MAX_SUBSTEP));
    const wasGrounded = this.grounded;

    for (let i = 0; i < steps; i++) {
      // Horizontal axes, each with optional step-up.
      if (!r.hitX) this.moveHorizontal('x', dx / steps, allowStep && this.grounded, r);
      if (!r.hitZ) this.moveHorizontal('z', dz / steps, allowStep && this.grounded, r);
      this.moveVertical(dy / steps, r);
      if (r.hitCeiling && this.vel.y > 0) this.vel.y = 0;
    }

    if (r.hitX) this.vel.x = 0;
    if (r.hitZ) this.vel.z = 0;

    // Ground probe: we are grounded if something solid is right below our feet.
    this.updateGround(wasGrounded && this.vel.y <= 0 ? snapDown : 0.02);

    if (this.grounded && !wasGrounded) {
      r.landed = true;
    }
    return r;
  }

  private moveHorizontal(axis: 'x' | 'z', d: number, allowStep: boolean, r: MoveResult): void {
    if (d === 0) return;
    const p = this.pos;
    const prev = p[axis];
    p[axis] += d;
    setPlayerBox(this.box, p.x, p.y, p.z, this.radius, this.height);
    const hits = this.world.query(this.box, this.hits);
    if (hits.length === 0) return;

    // Try stepping up onto low obstacles (curbs, small ledges) while grounded.
    if (allowStep) {
      let top = -Infinity;
      for (const s of hits) top = Math.max(top, s.maxY);
      const rise = top - p.y;
      if (rise > 0 && rise <= STEP_HEIGHT && this.fits(this.height, p.x, top + SKIN, p.z)) {
        p.y = top + SKIN;
        return;
      }
    }

    // Blocked: move back flush against the nearest face.
    let limit = d > 0 ? Infinity : -Infinity;
    for (const s of hits) {
      if (d > 0) limit = Math.min(limit, (axis === 'x' ? s.minX : s.minZ) - this.radius - SKIN);
      else limit = Math.max(limit, (axis === 'x' ? s.maxX : s.maxZ) + this.radius + SKIN);
      if (r.wallHits.length < 4 && !r.wallHits.includes(s)) r.wallHits.push(s);
    }
    // Never move "backwards" past where we started (can happen when already overlapping).
    p[axis] = d > 0 ? Math.max(Math.min(limit, p[axis]), Math.min(prev, p[axis])) : Math.min(Math.max(limit, p[axis]), Math.max(prev, p[axis]));
    // If still overlapping (started inside something), revert this axis completely.
    setPlayerBox(this.box, p.x, p.y, p.z, this.radius, this.height);
    if (this.world.blocked(this.box)) p[axis] = prev;
    if (axis === 'x') r.hitX = true;
    else r.hitZ = true;
  }

  private moveVertical(d: number, r: MoveResult): void {
    if (d === 0) return;
    const p = this.pos;
    const prev = p.y;
    p.y += d;
    setPlayerBox(this.box, p.x, p.y, p.z, this.radius - SKIN, this.height);
    const hits = this.world.query(this.box, this.hits);
    if (hits.length === 0) return;
    if (d < 0) {
      let top = -Infinity;
      for (const s of hits) top = Math.max(top, s.maxY);
      p.y = Math.min(prev, top + SKIN * 0.5);
      // Record the speed of the first contact only (later sub-steps see vel.y = 0).
      if (r.impactVelocity === 0) r.impactVelocity = this.vel.y;
      this.vel.y = 0;
    } else {
      let bottom = Infinity;
      for (const s of hits) bottom = Math.min(bottom, s.minY);
      p.y = Math.max(prev, bottom - this.height - SKIN);
      r.hitCeiling = true;
    }
  }

  /** Finds the floor under the player; snaps down by up to `snap` metres. */
  updateGround(snap: number): void {
    const p = this.pos;
    const rr = this.radius - SKIN;
    const top = this.world.groundHeight(p.x - rr, p.x + rr, p.z - rr, p.z + rr, p.y + 0.01, snap + 0.02);
    if (top > -Infinity && p.y - top <= snap + 0.02 && this.vel.y <= 0.01) {
      p.y = top + SKIN * 0.5;
      this.grounded = true;
      // Remember what we stand on (used for checkpoint / surface queries).
      setPlayerBox(this.box, p.x, top - 0.05, p.z, rr, 0.04);
      const under = this.world.query(this.box, this.hits);
      this.ground = under.length ? under[0] : null;
      if (this.vel.y < 0) this.vel.y = 0;
    } else {
      this.grounded = false;
      this.ground = null;
    }
  }

  /**
   * Pushes the player out of any geometry they overlap (safety net used after
   * scripted motion such as vaults/mantles and when standing up).
   * Returns true if the final position is free.
   */
  depenetrate(): boolean {
    const p = this.pos;
    for (let iter = 0; iter < 6; iter++) {
      setPlayerBox(this.box, p.x, p.y, p.z, this.radius, this.height);
      const hits = this.world.query(this.box, this.hits);
      if (hits.length === 0) return true;
      const s = hits[0];
      // Smallest push-out among the 5 useful directions (never push down through floors).
      const pushes = [
        { ax: 'y', v: s.maxY + SKIN - p.y },
        { ax: 'x', v: s.maxX + this.radius + SKIN - p.x },
        { ax: 'x', v: s.minX - this.radius - SKIN - p.x },
        { ax: 'z', v: s.maxZ + this.radius + SKIN - p.z },
        { ax: 'z', v: s.minZ - this.radius - SKIN - p.z },
      ] as const;
      let best: { ax: 'x' | 'y' | 'z'; v: number } = pushes[0];
      for (const c of pushes) if (Math.abs(c.v) < Math.abs(best.v)) best = c;
      p[best.ax] += best.v;
    }
    return this.fits(this.height);
  }
}
