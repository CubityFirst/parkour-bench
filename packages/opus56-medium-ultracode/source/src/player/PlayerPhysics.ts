import { BODY, MOVE } from '../config';
import { type Box, type CollisionWorld, rampSlope } from '../world/CollisionWorld';
import type { PlayerState } from './PlayerState';

/** Corners overlapping by less than this are slipped around, not run into. */
const CORNER_SLIP = 0.24;
const CORNER_SLIP_SPEED = 5;

/** Moves the runner's box through the collision world and finds the ground. */
export class PlayerPhysics {
  private readonly body: Box = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

  constructor(readonly world: CollisionWorld) {}

  bodyAt(x: number, y: number, z: number, height: number): Box {
    const b = this.body;
    b.minX = x - BODY.halfWidth; b.maxX = x + BODY.halfWidth;
    b.minZ = z - BODY.halfWidth; b.maxZ = z + BODY.halfWidth;
    b.minY = y; b.maxY = y + height;
    return b;
  }

  isFreeAt(x: number, y: number, z: number, height: number): boolean {
    return this.world.isFree(this.bodyAt(x, y, z, height));
  }

  /** Raises the body to standing height if there is headroom. */
  tryStand(state: PlayerState): boolean {
    if (state.height === BODY.standHeight) return true;
    const { x, y, z } = state.position;
    if (!this.isFreeAt(x, y + 0.002, z, BODY.standHeight)) return false;
    state.height = BODY.standHeight;
    return true;
  }

  /**
   * Advances one step from the current velocity.
   * Returns the downward speed at touchdown, or 0 when there was no landing.
   */
  move(state: PlayerState, dt: number): number {
    const { velocity } = state;
    // Resolve the faster axis first so running along walls stays smooth.
    if (Math.abs(velocity.x) > Math.abs(velocity.z)) {
      this.moveHorizontal(state, 'x', dt);
      this.moveHorizontal(state, 'z', dt);
    } else {
      this.moveHorizontal(state, 'z', dt);
      this.moveHorizontal(state, 'x', dt);
    }
    if (state.grounded) {
      this.followGround(state);
      return 0;
    }
    return this.moveVertical(state, dt);
  }

  /** Slides the body along one axis without touching velocity. */
  nudge(state: PlayerState, axis: 'x' | 'z', delta: number): void {
    const { position } = state;
    const body = this.bodyAt(position.x, position.y, position.z, state.height);
    position[axis] += this.world.sweep(body, axis, delta).moved;
  }

  private moveHorizontal(state: PlayerState, axis: 'x' | 'z', dt: number): void {
    const { position, velocity } = state;
    const delta = velocity[axis] * dt;
    if (delta === 0) return;

    const before = position[axis];
    const body = this.bodyAt(position.x, position.y, position.z, state.height);
    const { moved, hit } = this.world.sweep(body, axis, delta);
    position[axis] += moved;

    if (hit && !this.stepOnto(state, axis, delta - moved, hit) && !this.slipCorner(state, axis, hit, dt)) {
      velocity[axis] = 0;
    }

    // Ramps are solid from the side and from behind their tall end.
    const ramp = this.world.rampAt(position.x, position.z);
    if (ramp && position.y >= ramp.ramp.minY - 0.05 && ramp.height - position.y > MOVE.stepHeight) {
      position[axis] = before;
      velocity[axis] = 0;
    }
  }

  /** Climbs kerbs and low lips so small edges never break a run. */
  private stepOnto(state: PlayerState, axis: 'x' | 'z', remaining: number, hit: Box): boolean {
    const { position, velocity } = state;
    const rise = hit.maxY - position.y;
    if (rise <= 0 || rise > MOVE.stepHeight || (!state.grounded && velocity.y > 1)) return false;
    // Reach at least a little way onto the step, so it holds next frame.
    const reach = Math.sign(remaining || velocity[axis]) * Math.max(Math.abs(remaining), 0.02);
    const x = position.x + (axis === 'x' ? reach : 0);
    const z = position.z + (axis === 'z' ? reach : 0);
    if (!this.isFreeAt(x, hit.maxY + 0.001, z, state.height)) return false;
    position.set(x, hit.maxY + 0.001, z);
    state.pendingStepOffset -= rise;
    return true;
  }

  private slipCorner(state: PlayerState, axis: 'x' | 'z', hit: Box, dt: number): boolean {
    const { position } = state;
    const side = axis === 'x' ? 'z' : 'x';
    const lo = side === 'x' ? hit.minX : hit.minZ;
    const hi = side === 'x' ? hit.maxX : hit.maxZ;
    const overLow = position[side] + BODY.halfWidth - lo;
    const overHigh = hi - (position[side] - BODY.halfWidth);
    const overlap = Math.min(overLow, overHigh);
    if (overlap <= 0 || overlap > CORNER_SLIP) return false;

    const direction = overLow < overHigh ? -1 : 1;
    const wanted = direction * Math.min(overlap + 0.002, CORNER_SLIP_SPEED * dt);
    const body = this.bodyAt(position.x, position.y, position.z, state.height);
    const { moved } = this.world.sweep(body, side, wanted);
    if (Math.abs(moved) < 1e-5) return false;
    position[side] += moved;
    return true;
  }

  /** Keeps a grounded runner glued to floors, steps and ramps. */
  private followGround(state: PlayerState): void {
    const { position, velocity } = state;
    const speed = state.horizontalSpeed;
    const body = this.bodyAt(position.x, position.y, position.z, state.height);
    const down = this.world.sweep(body, 'y', -MOVE.stepHeight);
    let floor = down.hit ? position.y + down.moved : -Infinity;
    let slope = 0;

    const ramp = this.world.rampAt(position.x, position.z);
    if (ramp && Math.abs(ramp.height - position.y) <= MOVE.stepHeight && ramp.height >= floor) {
      floor = ramp.height;
      slope = speed > 0.01 ? rampSlope(ramp.ramp, velocity.x / speed, velocity.z / speed) : 0;
      if (floor > position.y && !this.isFreeAt(position.x, floor + 0.001, position.z, state.height)) {
        floor = position.y;
      }
    } else if (floor > -Infinity && position.y - floor > 0.05) {
      state.pendingStepOffset += position.y - floor;
    }

    if (floor === -Infinity) {
      // Ran off an edge. Leaving the top of a ramp throws the runner upwards.
      state.grounded = false;
      velocity.y = state.groundSlope * speed;
      return;
    }
    position.y = floor;
    velocity.y = 0;
    state.groundSlope = slope;
  }

  private moveVertical(state: PlayerState, dt: number): number {
    const { position, velocity } = state;
    const body = this.bodyAt(position.x, position.y, position.z, state.height);
    const { moved, hit } = this.world.sweep(body, 'y', velocity.y * dt);
    const fromY = position.y;
    position.y += moved;

    if (velocity.y <= 0) {
      const ramp = this.world.rampAt(position.x, position.z);
      if (ramp && position.y <= ramp.height && fromY >= ramp.height - MOVE.stepHeight) {
        position.y = ramp.height;
        return this.touchDown(state);
      }
      if (hit) return this.touchDown(state);
    } else if (hit) {
      velocity.y = 0;
    }
    return 0;
  }

  private touchDown(state: PlayerState): number {
    const impact = Math.max(0.01, -state.velocity.y);
    state.velocity.y = 0;
    state.grounded = true;
    state.groundSlope = 0;
    return impact;
  }
}
