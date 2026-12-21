import { type Box, type CollisionWorld, overlaps, rampSlope } from '../world/CollisionWorld';
import { type PlayerState, TUNING } from './PlayerState';

const SKIN = 0.001;
type Axis = 'x' | 'y' | 'z';
const MIN = { x: 'minX', y: 'minY', z: 'minZ' } as const;
const MAX = { x: 'maxX', y: 'maxY', z: 'maxZ' } as const;

/**
 * Swept box-versus-box movement, one axis at a time. Each sweep is clamped to the nearest
 * surface, so no speed can tunnel through geometry.
 */
export class PlayerPhysics {
  /** Boxes close to the player, refreshed once per step. */
  readonly near: Box[] = [];
  /** Upward velocity a ramp is currently giving the player; becomes launch speed at its lip. */
  rampLift = 0;
  private readonly tmp: Box = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

  constructor(readonly world: CollisionWorld, private readonly s: PlayerState) {}

  refresh(): void {
    this.world.gather(this.s.pos.x, this.s.pos.z, 7, this.near);
  }

  /** First box intersecting a body-sized volume, or null when the space is free. */
  hitAt(x: number, y: number, z: number, height: number): Box | null {
    const h = TUNING.halfWidth - SKIN;
    return this.hitBox(x - h, y + SKIN, z - h, x + h, y + height - SKIN, z + h);
  }

  hitBox(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): Box | null {
    const t = this.tmp;
    t.minX = minX; t.minY = minY; t.minZ = minZ; t.maxX = maxX; t.maxY = maxY; t.maxZ = maxZ;
    for (const b of this.near) if (overlaps(t, b)) return b;
    return null;
  }

  canStand(): boolean {
    const p = this.s.pos;
    return !this.hitAt(p.x, p.y, p.z, TUNING.standHeight);
  }

  /** Moves by velocity * dt, resolves contacts and updates `grounded`. */
  move(dt: number): void {
    const s = this.s;
    const wasGrounded = s.grounded;
    this.separate();
    if (this.sweep('x', s.vel.x * dt, wasGrounded)) s.vel.x = 0;
    if (this.sweep('z', s.vel.z * dt, wasGrounded)) s.vel.z = 0;

    const falling = s.vel.y <= 0;
    const hitY = this.sweep('y', s.vel.y * dt, false);
    if (hitY) s.vel.y = 0;
    s.grounded = hitY && falling;

    // Follow small steps and slopes downhill instead of hopping off them.
    if (!s.grounded && wasGrounded && falling) {
      const y = s.pos.y;
      if (this.sweep('y', -0.32, false)) {
        s.grounded = true;
        s.stepSnap += s.pos.y - y;
      } else {
        s.pos.y = y;
      }
    }

    const lift = this.rampLift;
    this.rampLift = 0;
    const contact = this.world.rampAt(s.pos.x, s.pos.z, TUNING.halfWidth);
    if (contact && falling) {
      const gap = s.pos.y - contact.y;
      if (gap > -0.75 && gap <= (wasGrounded ? 0.25 : 0)) {
        s.pos.y = contact.y;
        s.vel.y = 0;
        s.grounded = true;
        const along = contact.ramp.axis === 'x' ? s.vel.x : s.vel.z;
        this.rampLift = Math.max(0, along * contact.ramp.sign * rampSlope(contact.ramp));
      }
    }
    // Ran off the lip of a ramp: keep the climb rate as launch velocity.
    if (wasGrounded && !s.grounded && falling && lift > 0) s.vel.y = lift;
  }

  /** Sweeps along one axis. Returns true when something blocked the motion. */
  private sweep(axis: Axis, delta: number, allowStep: boolean): boolean {
    if (delta === 0) return false;
    const s = this.s;
    const p = s.pos;
    const h = TUNING.halfWidth;
    const lo = { x: p.x - h, y: p.y, z: p.z - h };
    const hi = { x: p.x + h, y: p.y + s.height, z: p.z + h };
    const [u, v]: [Axis, Axis] = axis === 'x' ? ['y', 'z'] : axis === 'y' ? ['x', 'z'] : ['x', 'y'];
    let allowed = delta;
    let blockerTop = -Infinity;
    for (const b of this.near) {
      if (hi[u] - SKIN <= b[MIN[u]] || lo[u] + SKIN >= b[MAX[u]]) continue;
      if (hi[v] - SKIN <= b[MIN[v]] || lo[v] + SKIN >= b[MAX[v]]) continue;
      const room = delta > 0 ? b[MIN[axis]] - hi[axis] : b[MAX[axis]] - lo[axis];
      // Already behind that face: not something this motion can run into.
      if (delta > 0 ? room < -0.02 : room > 0.02) continue;
      if (delta > 0 ? room < delta : room > delta) blockerTop = Math.max(blockerTop, b.maxY);
      if (delta > 0 ? room < allowed : room > allowed) allowed = room;
    }
    if (allowed === delta) {
      p[axis] += delta;
      return false;
    }
    if (axis !== 'y') {
      const rise = blockerTop - p.y;
      const limit = allowStep ? TUNING.stepHeight : s.vel.y <= 0 ? 0.25 : 0;
      if (rise > 0 && rise <= limit) {
        const nx = axis === 'x' ? p.x + delta : p.x;
        const nz = axis === 'z' ? p.z + delta : p.z;
        if (!this.hitAt(nx, p.y + rise, nz, s.height)) {
          p.set(nx, p.y + rise, nz);
          s.stepSnap += rise;
          return false;
        }
      }
    }
    p[axis] += allowed;
    return true;
  }

  /** Safety net: pushes the body out along the shallowest axis if it ever starts a step inside a box. */
  private separate(): void {
    const s = this.s;
    const p = s.pos;
    const h = TUNING.halfWidth;
    for (let i = 0; i < 3; i++) {
      const b = this.hitBox(p.x - h + 0.02, p.y + 0.02, p.z - h + 0.02, p.x + h - 0.02, p.y + s.height - 0.02, p.z + h - 0.02);
      if (!b) return;
      const push: [Axis, number][] = [
        ['x', b.minX - (p.x + h)], ['x', b.maxX - (p.x - h)],
        ['z', b.minZ - (p.z + h)], ['z', b.maxZ - (p.z - h)],
        ['y', b.maxY - p.y],
      ];
      push.sort((m, n) => Math.abs(m[1]) - Math.abs(n[1]));
      p[push[0][0]] += push[0][1];
    }
  }
}
