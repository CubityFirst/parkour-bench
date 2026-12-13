import { Vector3 } from 'three';
import { CollisionWorld, SURF, type CollisionBox } from '../world/CollisionWorld';
import { CFG } from './PlayerConfig';
import type { InputState, PlayerState } from './PlayerState';

const EPS = 1e-4;

/**
 * PlayerPhysics owns everything that moves the capsule through the world:
 * acceleration, friction, gravity, jumping and the axis-separated collision
 * response. Parkour *states* (slide / wall-run / vault / mantle) live in
 * ParkourSystem and call back into the helpers exposed here.
 *
 * The solver is discrete but runs at a fixed 120 Hz, so even at 20 m/s the
 * player only advances ~0.17 m per step - far less than the thinnest piece of
 * level geometry - which is what keeps high speed movement from tunnelling.
 */
export class PlayerPhysics {
  private scratch: CollisionBox[] = [];
  private scratch2: CollisionBox[] = [];
  readonly wishDir = new Vector3();

  constructor(public readonly world: CollisionWorld) {}

  // ---------------------------------------------------------------- helpers

  /** True when a standing/crouching body at this spot would clip something. */
  blocked(cx: number, bottomY: number, cz: number, height: number, shrink = 0): boolean {
    const r = CFG.radius - shrink;
    return this.world.overlapsSolid(cx - r, bottomY + EPS, cz - r, cx + r, bottomY + height - EPS, cz + r, this.scratch2);
  }

  /** Horizontal speed of the player, cached on the state each step. */
  static speedXZ(state: PlayerState): number {
    return Math.hypot(state.vel.x, state.vel.z);
  }

  /** Moves the body along one horizontal axis, resolving collisions. */
  private moveHorizontal(state: PlayerState, axis: 'x' | 'z', amount: number, grounded: boolean): boolean {
    if (amount === 0) return false;
    const r = CFG.radius;
    const p = state.pos;
    const startValue = p[axis];
    p[axis] += amount;

    const minY = p.y + EPS;
    const maxY = p.y + state.height - EPS;
    const boxes = this.world.query(p.x - r, minY, p.z - r, p.x + r, maxY, p.z + r, this.scratch);

    let limit = amount > 0 ? Infinity : -Infinity;
    let hit = false;
    let highestTop = -Infinity;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (!(b.flags & SURF.SOLID)) continue;
      hit = true;
      if (b.maxY > highestTop) highestTop = b.maxY;
      if (amount > 0) {
        const edge = (axis === 'x' ? b.minX : b.minZ) - r - EPS;
        if (edge < limit) limit = edge;
      } else {
        const edge = (axis === 'x' ? b.maxX : b.maxZ) + r + EPS;
        if (edge > limit) limit = edge;
      }
    }
    if (!hit) return false;

    // Automatic step-up over small lips so the player never snags on kerbs.
    // `grounded` is passed in because integrate() clears state.grounded before
    // the horizontal passes run - reading it here would always be false.
    const rise = highestTop - p.y;
    if (
      grounded &&
      rise > 0 &&
      rise <= CFG.stepHeight &&
      !this.blocked(p.x, highestTop + EPS, p.z, state.height)
    ) {
      p.y = highestTop + EPS;
      return false;
    }

    p[axis] = limit;
    // If the push-out moved us backwards past where we started, stay put.
    if ((amount > 0 && p[axis] < startValue) || (amount < 0 && p[axis] > startValue)) {
      p[axis] = startValue;
    }
    return true;
  }

  /** Moves the body vertically, resolving floors and ceilings. */
  private moveVertical(state: PlayerState, amount: number): void {
    if (amount === 0) return;
    const r = CFG.radius;
    const p = state.pos;
    p.y += amount;
    const boxes = this.world.query(
      p.x - r,
      p.y + EPS,
      p.z - r,
      p.x + r,
      p.y + state.height - EPS,
      p.z + r,
      this.scratch,
    );

    // Where the feet were before this step. Resolution is clamped against it
    // so the solver can only ever undo *this* step's motion: a body that is
    // already inside geometry must not be teleported somewhere new.
    const startY = p.y - amount;

    if (amount < 0) {
      let top = -Infinity;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (!(b.flags & SURF.SOLID)) continue;
        // Only surfaces the feet were standing on or above can be landed on.
        // A box whose top is higher than where we started is a wall we are
        // beside or a ceiling we are inside; snapping to it would launch the
        // player upwards (e.g. onto the roof of a duct they are crouched in).
        if (b.maxY > startY + EPS) continue;
        if (b.maxY > top) top = b.maxY;
      }
      if (top > -Infinity) {
        p.y = top;
        state.vel.y = 0;
        state.grounded = true;
      }
    } else {
      let bottom = Infinity;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (!(b.flags & SURF.SOLID)) continue;
        if (b.minY < bottom) bottom = b.minY;
      }
      if (bottom < Infinity) {
        // Stop the rise at the ceiling, but never below where the feet began:
        // if the headroom is shorter than the collider, pushing down would
        // drive the body through the floor instead.
        p.y = Math.max(startY, bottom - state.height - EPS);
        if (state.vel.y > 0) state.vel.y = 0;
      }
    }
  }

  /** Full integration for one fixed step. */
  integrate(state: PlayerState, dt: number): void {
    const wasGrounded = state.grounded;
    state.grounded = false;
    const v = state.vel;
    // Horizontal first, then vertical: landing on an edge then sliding off it
    // feels better than the reverse, and ground detection stays simple.
    this.moveHorizontal(state, 'x', v.x * dt, wasGrounded);
    this.moveHorizontal(state, 'z', v.z * dt, wasGrounded);
    this.moveVertical(state, v.y * dt);

    // Short downward probe so walking across seams between roof slabs never
    // produces a one-frame "airborne" flicker.
    if (!state.grounded && v.y <= 0.001) {
      const r = CFG.radius;
      const p = state.pos;
      const probe = 0.08;
      const boxes = this.world.query(p.x - r, p.y - probe, p.z - r, p.x + r, p.y + EPS, p.z + r, this.scratch);
      let top = -Infinity;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (!(b.flags & SURF.SOLID)) continue;
        if (b.maxY <= p.y + EPS && b.maxY > top) top = b.maxY;
      }
      if (top > -Infinity) {
        p.y = top;
        state.vel.y = 0;
        state.grounded = true;
      }
    }
  }

  // ------------------------------------------------------------- movement

  /** Builds the desired movement direction from input, relative to the camera. */
  computeWishDir(input: InputState): Vector3 {
    const sin = Math.sin(input.yaw);
    const cos = Math.cos(input.yaw);
    // Forward is -Z rotated by yaw (Three.js convention).
    const fx = -sin;
    const fz = -cos;
    const rx = cos;
    const rz = -sin;
    this.wishDir.set(fx * input.forward + rx * input.right, 0, fz * input.forward + rz * input.right);
    if (this.wishDir.lengthSq() > 1) this.wishDir.normalize();
    return this.wishDir;
  }

  /** Quake-style acceleration: only ever adds speed up to `wishSpeed`. */
  static accelerate(state: PlayerState, dir: Vector3, wishSpeed: number, accel: number, dt: number): void {
    if (wishSpeed <= 0) return;
    const current = state.vel.x * dir.x + state.vel.z * dir.z;
    const add = wishSpeed - current;
    if (add <= 0) return;
    const step = Math.min(accel * dt * Math.max(wishSpeed / CFG.sprintSpeed, 0.4), add);
    state.vel.x += dir.x * step;
    state.vel.z += dir.z * step;
  }

  /** Ground friction. Reduced to a gentle decay when the player keeps running,
   *  which is what makes momentum worth protecting. */
  static applyGroundFriction(state: PlayerState, hasInput: boolean, wishSpeed: number, dt: number): void {
    const speed = PlayerPhysics.speedXZ(state);
    if (speed < 1e-3) {
      state.vel.x = 0;
      state.vel.z = 0;
      return;
    }
    let drop: number;
    if (!hasInput) {
      drop = Math.max(speed, CFG.stopSpeed) * CFG.groundFriction * dt;
    } else if (speed > wishSpeed) {
      drop = Math.max(CFG.overspeedDecay, (speed - wishSpeed) * CFG.overspeedK) * dt;
    } else {
      return;
    }
    const scale = Math.max(speed - drop, 0) / speed;
    state.vel.x *= scale;
    state.vel.z *= scale;
  }

  /** Normal walk/sprint/air locomotion. */
  move(state: PlayerState, input: InputState, dt: number): void {
    const dir = this.computeWishDir(input);
    const hasInput = dir.lengthSq() > 1e-6;
    let wishSpeed = input.sprint ? CFG.sprintSpeed : CFG.walkSpeed;
    // Crouched (either by choice or stuck under a duct) means a slow shuffle.
    if (state.height < CFG.standHeight - 0.01) wishSpeed = Math.min(wishSpeed, CFG.crouchSpeed);

    if (state.grounded) {
      PlayerPhysics.applyGroundFriction(state, hasInput, wishSpeed, dt);
      const before = PlayerPhysics.speedXZ(state);
      if (hasInput) PlayerPhysics.accelerate(state, dir, wishSpeed, CFG.groundAccel, dt);
      // Turning may redirect momentum but must never manufacture it, otherwise
      // weaving left and right would accelerate the player indefinitely.
      const after = PlayerPhysics.speedXZ(state);
      const cap = Math.max(wishSpeed, before);
      if (after > cap && after > 1e-6) {
        state.vel.x *= cap / after;
        state.vel.z *= cap / after;
      }
      state.airSpeedCap = Math.max(CFG.sprintSpeed, PlayerPhysics.speedXZ(state));
    } else if (hasInput) {
      // Air control: steer without free speed. The cap remembers how fast the
      // player was going at take-off so a slide-jump keeps all of its speed.
      const before = PlayerPhysics.speedXZ(state);
      PlayerPhysics.accelerate(state, dir, Math.min(wishSpeed, CFG.airSteerCap), CFG.airAccel, dt);
      const after = PlayerPhysics.speedXZ(state);
      const cap = Math.max(state.airSpeedCap, CFG.airSteerCap);
      if (after > cap && after > before) {
        const scale = Math.max(cap, before) / after;
        state.vel.x *= scale;
        state.vel.z *= scale;
      }
    }
  }

  applyGravity(state: PlayerState, dt: number, gravity = CFG.gravity): void {
    if (state.grounded && state.vel.y <= 0) {
      state.vel.y = Math.max(state.vel.y, -0.5);
      return;
    }
    state.vel.y -= gravity * dt;
    if (state.vel.y < -CFG.maxFallSpeed) state.vel.y = -CFG.maxFallSpeed;
  }

  /** Jump with coyote time, buffering and variable height. */
  tryJump(state: PlayerState, input: InputState): boolean {
    const canJump = state.grounded || state.coyote > 0;
    if (!canJump || state.jumpBuffered <= 0) return false;
    state.jumpBuffered = 0;
    state.coyote = 0;
    state.grounded = false;
    state.vel.y = CFG.jumpSpeed;
    state.airSpeedCap = Math.max(CFG.sprintSpeed, PlayerPhysics.speedXZ(state));
    state.mode = 'air';
    state.emit('jump', PlayerPhysics.speedXZ(state));
    // Jumping up means we must clear the crouch height immediately - but only
    // when there is headroom. Growing the collider inside a low duct buries
    // the body in solid geometry, and the axis-separated solver cannot undo
    // that: every axis resolves behind where it started and clamps back.
    if (
      !input.slideHeld &&
      !this.blocked(state.pos.x, state.pos.y, state.pos.z, CFG.standHeight)
    ) {
      state.height = CFG.standHeight;
    }
    return true;
  }

  /**
   * Gravity for this step. Releasing jump early makes the player heavier while
   * still rising, which gives variable jump height in a frame-rate independent
   * way (no one-shot velocity cut that can double-apply).
   */
  static gravityFor(state: PlayerState, input: InputState): number {
    if (state.mode === 'air' && state.vel.y > 0 && !input.jumpHeld) {
      return CFG.gravity * (1 + CFG.jumpCut * 2);
    }
    return CFG.gravity;
  }
}
