import * as THREE from 'three';
import { PLAYER } from '../config';
import { CollisionWorld, Collider } from '../world/CollisionWorld';
import { Player } from './Player';

const EPS = 1e-3;

export interface CollideResult {
  hitWall: boolean; // touched a vertical surface this step
  hitCeiling: boolean;
  landedImpact: number; // downward speed absorbed by a floor this step (0 if none)
}

const _min = new THREE.Vector3();
const _max = new THREE.Vector3();
const _overlap: Collider[] = [];

/**
 * Low-level locomotion: Quake-style ground/air acceleration (which is what
 * gives the momentum-based, skill-expressive feel) plus a robust per-axis
 * move-and-slide against the AABB world.
 */
export class PlayerPhysics {
  constructor(private world: CollisionWorld) {}

  /** Classic friction: bleeds off speed, with a floor so slow movement stops
   *  crisply instead of creeping. */
  applyFriction(player: Player, friction: number, dt: number): void {
    const v = player.velocity;
    const speed = Math.hypot(v.x, v.z);
    if (speed < 1e-4) {
      v.x = 0;
      v.z = 0;
      return;
    }
    const control = Math.max(speed, PLAYER.STOP_SPEED);
    const drop = control * friction * dt;
    const newSpeed = Math.max(speed - drop, 0) / speed;
    v.x *= newSpeed;
    v.z *= newSpeed;
  }

  /** Quake ground acceleration toward wishDir up to wishSpeed. Only ever adds
   *  the portion needed to reach wishSpeed along wishDir, so strafing round
   *  obstacles preserves momentum. */
  accelerate(
    player: Player,
    wishDir: THREE.Vector3,
    wishSpeed: number,
    accel: number,
    dt: number,
  ): void {
    const v = player.velocity;
    const current = v.x * wishDir.x + v.z * wishDir.z;
    const add = wishSpeed - current;
    if (add <= 0) return;
    let accelSpeed = accel * wishSpeed * dt;
    if (accelSpeed > add) accelSpeed = add;
    v.x += accelSpeed * wishDir.x;
    v.z += accelSpeed * wishDir.z;
  }

  /** Air movement: a capped Quake air-accel (allows skilful air-strafing while
   *  preserving momentum) plus a gentle direct steer so casual players can
   *  still nudge their trajectory. */
  airMove(
    player: Player,
    wishDir: THREE.Vector3,
    hasInput: boolean,
    dt: number,
  ): void {
    const v = player.velocity;
    // Capped acceleration component.
    const current = v.x * wishDir.x + v.z * wishDir.z;
    const add = PLAYER.AIR_WISH_CAP - current;
    if (add > 0) {
      let accelSpeed = PLAYER.AIR_ACCEL * PLAYER.AIR_WISH_CAP * dt;
      if (accelSpeed > add) accelSpeed = add;
      v.x += accelSpeed * wishDir.x;
      v.z += accelSpeed * wishDir.z;
    }

    // Gentle steer: rotate the horizontal velocity toward wishDir without
    // changing its magnitude (intuitive "minor air steering").
    if (hasInput) {
      const speed = Math.hypot(v.x, v.z);
      if (speed > 0.5) {
        const curDirX = v.x / speed;
        const curDirZ = v.z / speed;
        let cross = curDirX * wishDir.z - curDirZ * wishDir.x;
        const dot = THREE.MathUtils.clamp(curDirX * wishDir.x + curDirZ * wishDir.z, -1, 1);
        const angle = Math.acos(dot);
        const maxStep = (PLAYER.AIR_STEER_DEG * Math.PI) / 180 * dt;
        const step = Math.min(angle, maxStep);
        if (step > 1e-5) {
          const s = cross >= 0 ? -1 : 1; // rotate toward wishDir
          const sin = Math.sin(step * s);
          const cos = Math.cos(step * s);
          const nx = curDirX * cos - curDirZ * sin;
          const nz = curDirX * sin + curDirZ * cos;
          v.x = nx * speed;
          v.z = nz * speed;
        }
      }
    }
  }

  /** Integrate velocity and resolve collisions one axis at a time. Does NOT
   *  apply gravity (the caller does, so wall-run can override it). */
  integrateAndCollide(player: Player, dt: number): CollideResult {
    const r = PLAYER.RADIUS;
    const h = player.height;
    const pos = player.position;
    const vel = player.velocity;
    const result: CollideResult = { hitWall: false, hitCeiling: false, landedImpact: 0 };

    // --- X ---
    pos.x += vel.x * dt;
    if (this.resolveHorizontal(player, r, h, 0)) {
      result.hitWall = true;
      vel.x = 0;
    }
    // --- Z ---
    pos.z += vel.z * dt;
    if (this.resolveHorizontal(player, r, h, 2)) {
      result.hitWall = true;
      vel.z = 0;
    }
    // --- Y ---
    const vyBefore = vel.y;
    pos.y += vel.y * dt;
    const yRes = this.resolveVertical(player, h);
    if (yRes === 'floor') {
      result.landedImpact = Math.max(0, -vyBefore);
      vel.y = 0;
    } else if (yRes === 'ceiling') {
      result.hitCeiling = true;
      vel.y = 0;
    }

    return result;
  }

  /** Resolve overlap on a single horizontal axis (0 = X, 2 = Z). Returns true
   *  if a collision was resolved. */
  private resolveHorizontal(player: Player, r: number, h: number, axis: 0 | 2): boolean {
    const pos = player.position;
    const vel = player.velocity;
    let hit = false;
    for (let iter = 0; iter < 4; iter++) {
      player.boxMin(_min);
      player.boxMax(_max, h);
      this.world.collect(_min, _max, _overlap);
      if (_overlap.length === 0) break;
      // pick the deepest penetration to resolve first
      let chosen: Collider | null = null;
      let chosenPush = 0;
      for (const b of _overlap) {
        const comp = axis === 0 ? vel.x : vel.z;
        const lo = axis === 0 ? pos.x - r : pos.z - r;
        const hi = axis === 0 ? pos.x + r : pos.z + r;
        const bmin = axis === 0 ? b.min.x : b.min.z;
        const bmax = axis === 0 ? b.max.x : b.max.z;
        let push: number;
        if (comp > 0) push = bmin - hi; // negative, move back toward -axis
        else if (comp < 0) push = bmax - lo; // positive, move toward +axis
        else {
          const penNeg = hi - bmin; // push toward -axis by this
          const penPos = bmax - lo; // push toward +axis by this
          push = penNeg < penPos ? -penNeg : penPos;
        }
        if (chosen === null || Math.abs(push) > Math.abs(chosenPush)) {
          chosen = b;
          chosenPush = push;
        }
      }
      if (!chosen) break;
      const delta = chosenPush + Math.sign(chosenPush || 1) * EPS;
      if (axis === 0) pos.x += delta;
      else pos.z += delta;
      hit = true;
    }
    return hit;
  }

  private resolveVertical(player: Player, h: number): 'none' | 'floor' | 'ceiling' {
    const pos = player.position;
    const vel = player.velocity;
    let outcome: 'none' | 'floor' | 'ceiling' = 'none';
    for (let iter = 0; iter < 4; iter++) {
      player.boxMin(_min);
      player.boxMax(_max, h);
      this.world.collect(_min, _max, _overlap);
      if (_overlap.length === 0) break;
      // choose the box requiring the smallest vertical correction
      let chosen: Collider | null = null;
      let chosenPush = 0;
      let chosenKind: 'floor' | 'ceiling' = 'floor';
      for (const b of _overlap) {
        const feet = pos.y;
        const head = pos.y + h;
        const penUp = b.max.y - feet; // push player up by this (stand on top)
        const penDown = head - b.min.y; // push player down (under the box)
        let push: number;
        let kind: 'floor' | 'ceiling';
        if (vel.y < 0 || (vel.y === 0 && penUp <= penDown)) {
          push = penUp;
          kind = 'floor';
        } else {
          push = -penDown;
          kind = 'ceiling';
        }
        if (chosen === null || Math.abs(push) < Math.abs(chosenPush)) {
          chosen = b;
          chosenPush = push;
          chosenKind = kind;
        }
      }
      if (!chosen) break;
      pos.y += chosenPush + Math.sign(chosenPush || 1) * EPS;
      outcome = chosenKind;
    }
    return outcome;
  }

  /** Stable ground detection + gentle snap. When the player was grounded we
   *  probe a little further so they stick to seams and tiny steps; when
   *  airborne we only snap on genuine contact. */
  updateGrounded(player: Player, wasGrounded: boolean): void {
    const snap = wasGrounded ? 0.3 : 0.04;
    const top = this.world.groundProbe(
      player.position.x,
      player.position.y,
      player.position.z,
      PLAYER.RADIUS,
      snap,
    );
    if (top !== null && player.velocity.y <= 0.001) {
      player.position.y = top;
      player.grounded = true;
      if (player.velocity.y < 0) player.velocity.y = 0;
    } else {
      player.grounded = false;
    }
  }

  /** True if the player can occupy a box of the given height at their current
   *  position (used before standing up from a slide/crouch). */
  hasRoomFor(player: Player, height: number): boolean {
    player.boxMin(_min);
    player.boxMax(_max, height);
    // nudge the bottom up a touch so the floor we stand on isn't counted
    _min.y += 0.02;
    return !this.world.overlaps(_min, _max);
  }
}
