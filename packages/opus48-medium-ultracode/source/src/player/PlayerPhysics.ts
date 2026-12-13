import * as THREE from 'three';
import { TUNING } from '../core/constants';
import type { PlayerState } from '../core/types';
import { CollisionWorld } from '../world/CollisionWorld';

export interface MoveResult {
  landed: boolean;
  impactVel: number;
}

/**
 * Low-level integration + collision. Keeps the player out of solid geometry
 * using per-axis resolution with a small auto step-up, and performs reliable
 * ground snapping so the player can follow low steps without stuttering.
 */
export class PlayerPhysics {
  constructor(private readonly world: CollisionWorld) {}

  /** Apply gravity with variable-jump-height shaping. */
  applyGravity(state: PlayerState, jumpHeld: boolean, dt: number): void {
    let g = TUNING.gravity;
    // Extra gravity when rising and the jump button is released -> shorter hop.
    if (state.velocity.y > 0 && !jumpHeld) {
      g *= TUNING.lowJumpMultiplier;
    }
    state.velocity.y -= g * dt;
    if (state.velocity.y < -TUNING.maxFallSpeed) {
      state.velocity.y = -TUNING.maxFallSpeed;
    }
  }

  /** Integrate velocity into position, resolving collisions. */
  moveAndCollide(state: PlayerState, dt: number): MoveResult {
    const world = this.world;
    const feet = state.position;
    const vel = state.velocity;
    const r = state.radius;
    const h = state.height;

    const impactVel = vel.y < 0 ? -vel.y : 0;
    let landed = false;

    // --- Vertical ---
    feet.y += vel.y * dt;
    const yRes = world.resolveAxis(feet, r, h, 'y', Math.sign(vel.y));
    if (yRes.corrected) {
      if (vel.y < 0) landed = true;
      vel.y = 0;
    }

    // --- Horizontal (with step-up) ---
    this.moveHorizontal(state, 'x', dt);
    this.moveHorizontal(state, 'z', dt);

    // --- Ground snapping / detection ---
    const wasGrounded = state.grounded;
    const snapDist = wasGrounded ? TUNING.stepHeight : 0.08;
    const g = world.groundBelow(feet.x, feet.z, r, feet.y + 0.12, snapDist + 0.12);
    if (g.hit && vel.y <= 0.2 && feet.y - g.topY <= snapDist + 0.02) {
      feet.y = g.topY;
      if (vel.y < 0) vel.y = 0;
      state.grounded = true;
    } else {
      state.grounded = landed;
    }

    return { landed: landed && !wasGrounded, impactVel };
  }

  private moveHorizontal(state: PlayerState, axis: 'x' | 'z', dt: number): void {
    const world = this.world;
    const feet = state.position;
    const vel = state.velocity;
    const r = state.radius;
    const h = state.height;

    const delta = vel[axis] * dt;
    if (delta === 0) return;
    const start = feet[axis];
    feet[axis] += delta;
    const res = world.resolveAxis(feet, r, h, axis, Math.sign(delta));
    if (!res.corrected) return;

    // Blocked — attempt a step-up over a small lip while grounded/near-ground.
    if (state.grounded || state.coyote > 0) {
      const savedY = feet.y;
      const savedAxis = feet[axis];
      feet.y += TUNING.stepHeight;
      if (!world.overlapsAny(feet, r, h)) {
        feet[axis] = start + delta;
        const res2 = world.resolveAxis(feet, r, h, axis, Math.sign(delta));
        if (!res2.corrected) {
          // Settle back down onto the step top.
          feet.y -= TUNING.stepHeight;
          world.resolveAxis(feet, r, h, 'y', -1);
          return; // keep horizontal velocity
        }
      }
      feet.y = savedY;
      feet[axis] = savedAxis;
    }

    // Still blocked: cancel velocity on this axis.
    vel[axis] = 0;
  }

  /** Can the player stand up here (used when leaving a slide)? */
  hasHeadroom(state: PlayerState, targetHeight: number): boolean {
    const probe = _tmp.copy(state.position);
    return !this.world.overlapsAny(probe, state.radius, targetHeight);
  }
}

const _tmp = new THREE.Vector3();
