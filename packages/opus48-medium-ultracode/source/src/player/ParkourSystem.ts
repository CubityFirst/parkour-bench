import * as THREE from 'three';
import { TUNING } from '../core/constants';
import type { InputSnapshot, PlayerState } from '../core/types';
import { CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics } from './PlayerPhysics';

export interface ParkourResult {
  /** When true the controller must not apply gravity / move&collide this tick. */
  skipPhysics: boolean;
  /** Gravity scale to apply (1 = normal, 0 = none, <1 = reduced wall-run). */
  gravityScale: number;
  /** Event hooks for audio/camera. */
  events: {
    jumped?: boolean;
    wallJump?: boolean;
    slideStart?: boolean;
    vaultStart?: boolean;
    wallStart?: boolean;
    mantleStart?: boolean;
  };
}

/**
 * Decides the player's movement mode each tick and applies the matching
 * velocity rules: ground/air acceleration, sliding, wall-running, vaulting and
 * ledge mantling. Physics integration itself lives in PlayerPhysics.
 */
export class ParkourSystem {
  readonly forward = new THREE.Vector3();
  readonly right = new THREE.Vector3();

  constructor(
    private readonly world: CollisionWorld,
    private readonly physics: PlayerPhysics,
  ) {}

  private updateBasis(state: PlayerState): void {
    const s = Math.sin(state.yaw);
    const c = Math.cos(state.yaw);
    this.forward.set(-s, 0, -c);
    this.right.set(c, 0, -s);
  }

  update(state: PlayerState, input: InputSnapshot, dt: number): ParkourResult {
    this.updateBasis(state);
    const events: ParkourResult['events'] = {};

    // Advance active one-shot animations (vault / mantle) first — they own the
    // player entirely while running.
    if (state.vault) {
      this.advanceVault(state, dt);
      return { skipPhysics: true, gravityScale: 0, events };
    }
    if (state.mantle) {
      this.advanceMantle(state, dt);
      return { skipPhysics: true, gravityScale: 0, events };
    }

    // Normalise the base mode from ground contact (special modes handled below).
    if (state.mode !== 'wallrun') {
      state.mode = state.grounded ? (state.mode === 'slide' ? 'slide' : 'ground') : 'air';
    }

    // --- Wall run ---
    if (state.mode === 'wallrun') {
      const cont = this.updateWallRun(state, input, dt, events);
      if (cont) return { skipPhysics: false, gravityScale: 0, events };
    } else if (
      state.mode === 'air' &&
      state.wallCooldown <= 0 &&
      this.horizSpeed(state) >= TUNING.wallRunMinSpeed &&
      input.forward > 0.1
    ) {
      if (this.tryStartWallRun(state, events)) {
        return { skipPhysics: false, gravityScale: 0, events };
      }
    }

    // --- Vault (press E) ---
    if (input.vault && (state.grounded || state.coyote > 0)) {
      if (this.tryStartVault(state, events)) {
        return { skipPhysics: true, gravityScale: 0, events };
      }
    }

    // --- Mantle / ledge recovery (automatic when airborne) ---
    if (state.mode === 'air' && state.velocity.y < 1.5) {
      if (this.tryStartMantle(state, events)) {
        return { skipPhysics: true, gravityScale: 0, events };
      }
    }

    // --- Crouch / slide ---
    this.updateCrouchSlide(state, input, dt, events);

    // --- Horizontal acceleration ---
    if (state.mode === 'slide') {
      this.slideMove(state, input, dt);
    } else if (state.grounded) {
      this.groundMove(state, input, dt);
    } else {
      this.airMove(state, input, dt);
    }

    // --- Jump ---
    this.handleJump(state, input, events);

    return { skipPhysics: false, gravityScale: 1, events };
  }

  // ---------------------------------------------------------------- helpers

  private horizSpeed(state: PlayerState): number {
    return Math.hypot(state.velocity.x, state.velocity.z);
  }

  private wishDir(state: PlayerState, input: InputSnapshot, out: THREE.Vector3): THREE.Vector3 {
    out.set(0, 0, 0);
    out.addScaledVector(this.forward, input.forward);
    out.addScaledVector(this.right, input.right);
    out.y = 0;
    if (out.lengthSq() > 1e-6) out.normalize();
    return out;
  }

  private accelerate(
    state: PlayerState,
    wishDir: THREE.Vector3,
    wishSpeed: number,
    accel: number,
    dt: number,
  ): void {
    const vel = state.velocity;
    const currentSpeed = vel.x * wishDir.x + vel.z * wishDir.z;
    const addSpeed = wishSpeed - currentSpeed;
    if (addSpeed <= 0) return;
    const accelSpeed = Math.min(accel * dt, addSpeed);
    vel.x += wishDir.x * accelSpeed;
    vel.z += wishDir.z * accelSpeed;
  }

  private applyFriction(state: PlayerState, friction: number, dt: number): void {
    const vel = state.velocity;
    const speed = Math.hypot(vel.x, vel.z);
    if (speed < 0.01) {
      vel.x = 0;
      vel.z = 0;
      return;
    }
    const drop = speed * friction * dt;
    const scale = Math.max(speed - drop, 0) / speed;
    vel.x *= scale;
    vel.z *= scale;
  }

  private groundMove(state: PlayerState, input: InputSnapshot, dt: number): void {
    const wish = this.wishDir(state, input, _wish);
    const moving = wish.lengthSq() > 0.1;
    let target: number = TUNING.walkSpeed;
    if (input.sprint && input.forward > 0) target = TUNING.sprintSpeed;
    if (state.height < state.standHeight - 0.05) target = TUNING.crouchSpeed; // crouched

    this.applyFriction(state, TUNING.groundFriction, dt);
    if (moving) this.accelerate(state, wish, target, TUNING.groundAccel, dt);
  }

  private airMove(state: PlayerState, input: InputSnapshot, dt: number): void {
    const wish = this.wishDir(state, input, _wish);
    if (wish.lengthSq() < 0.1) return;
    const target = (input.sprint ? TUNING.sprintSpeed : TUNING.walkSpeed) * TUNING.airControl + TUNING.airControl;
    this.accelerate(state, wish, Math.max(target, TUNING.walkSpeed * TUNING.airControl), TUNING.airAccel, dt);
  }

  // ------------------------------------------------------------- crouch/slide

  private updateCrouchSlide(
    state: PlayerState,
    input: InputSnapshot,
    dt: number,
    events: ParkourResult['events'],
  ): void {
    const wantCrouch = input.slide;

    if (state.mode === 'slide') {
      state.slideTimer += dt;
      const speed = this.horizSpeed(state);
      const endByRelease = !wantCrouch;
      const endBySlow = speed < TUNING.slideMinSpeed;
      if ((endByRelease || endBySlow) && this.tryStand(state)) {
        state.mode = 'ground';
      }
      return;
    }

    if (wantCrouch && state.grounded) {
      const speed = this.horizSpeed(state);
      if (speed > TUNING.walkSpeed * 0.7 && state.height >= state.standHeight - 0.05) {
        // Start a slide.
        state.mode = 'slide';
        state.height = state.crouchHeight;
        state.slideTimer = 0;
        const dir = _dir.set(state.velocity.x, 0, state.velocity.z);
        if (dir.lengthSq() < 1e-4) dir.copy(this.forward);
        dir.normalize();
        const boost = Math.max(speed, TUNING.slideSpeed);
        state.velocity.x = dir.x * boost;
        state.velocity.z = dir.z * boost;
        events.slideStart = true;
      } else {
        // Plain crouch.
        state.height = state.crouchHeight;
      }
    } else if (!wantCrouch && state.height < state.standHeight - 0.05) {
      this.tryStand(state);
    }
  }

  private tryStand(state: PlayerState): boolean {
    if (this.physics.hasHeadroom(state, state.standHeight)) {
      state.height = state.standHeight;
      return true;
    }
    return false;
  }

  private slideMove(state: PlayerState, input: InputSnapshot, dt: number): void {
    // Friction-based decay with slight steering.
    const vel = state.velocity;
    const speed = Math.hypot(vel.x, vel.z);
    if (speed > 0.01) {
      const drop = TUNING.slideFriction * dt;
      const scale = Math.max(speed - drop, 0) / speed;
      vel.x *= scale;
      vel.z *= scale;
    }
    // Limited steering toward wish direction.
    const wish = this.wishDir(state, input, _wish);
    if (wish.lengthSq() > 0.1) {
      const steer = 2.5 * dt;
      vel.x += wish.x * steer * speed;
      vel.z += wish.z * steer * speed;
      // Re-clamp to the pre-steer speed so steering doesn't add energy.
      const ns = Math.hypot(vel.x, vel.z);
      if (ns > speed && ns > 0.001) {
        vel.x *= speed / ns;
        vel.z *= speed / ns;
      }
    }
  }

  // ----------------------------------------------------------------- wall run

  private tryStartWallRun(state: PlayerState, events: ParkourResult['events']): boolean {
    // Prefer the side the player is steering toward, but test both.
    const leftDir = _left.copy(this.right).multiplyScalar(-1);
    const rightDir = _right.copy(this.right);

    const rightHit = this.world.probeWall(
      state.position, state.radius, state.height, rightDir, TUNING.wallStickDistance, true,
    );
    if (rightHit.hit) {
      this.beginWallRun(state, 'right', rightHit.normal, events);
      return true;
    }
    const leftHit = this.world.probeWall(
      state.position, state.radius, state.height, leftDir, TUNING.wallStickDistance, true,
    );
    if (leftHit.hit) {
      this.beginWallRun(state, 'left', leftHit.normal, events);
      return true;
    }
    return false;
  }

  private beginWallRun(
    state: PlayerState,
    side: 'left' | 'right',
    normal: THREE.Vector3,
    events: ParkourResult['events'],
  ): void {
    // Tangent = forward projected onto the wall plane.
    const tangent = _tan.copy(this.forward);
    tangent.addScaledVector(normal, -tangent.dot(normal));
    tangent.y = 0;
    if (tangent.lengthSq() < 1e-4) return;
    tangent.normalize();

    state.mode = 'wallrun';
    state.wallRun = {
      side,
      normal: normal.clone(),
      tangent: tangent.clone(),
      timer: TUNING.wallRunDuration,
    };
    if (state.velocity.y < 0) state.velocity.y = 0;
    events.wallStart = true;
  }

  /** @returns true if still wall-running after this tick. */
  private updateWallRun(
    state: PlayerState,
    input: InputSnapshot,
    dt: number,
    events: ParkourResult['events'],
  ): boolean {
    const wr = state.wallRun;
    if (!wr) {
      state.mode = state.grounded ? 'ground' : 'air';
      return false;
    }

    // Jump off the wall.
    if (input.jumpPressed) {
      state.velocity.x = wr.normal.x * TUNING.wallJumpOut + wr.tangent.x * TUNING.wallRunSpeed * 0.6;
      state.velocity.z = wr.normal.z * TUNING.wallJumpOut + wr.tangent.z * TUNING.wallRunSpeed * 0.6;
      state.velocity.y = TUNING.wallJumpUp;
      this.endWallRun(state);
      events.wallJump = true;
      events.jumped = true;
      return false;
    }

    wr.timer -= dt;

    // Re-probe to confirm the wall is still there.
    const sideDir = _sd.copy(wr.normal).multiplyScalar(-1);
    const hit = this.world.probeWall(
      state.position, state.radius, state.height, sideDir, TUNING.wallStickDistance + 0.15, true,
    );
    if (!hit.hit || wr.timer <= 0 || state.grounded || input.forward <= 0) {
      this.endWallRun(state);
      return false;
    }

    // Move along the wall; gentle stick toward it; reduced gravity.
    state.velocity.x = wr.tangent.x * TUNING.wallRunSpeed + sideDir.x * 1.5;
    state.velocity.z = wr.tangent.z * TUNING.wallRunSpeed + sideDir.z * 1.5;
    state.velocity.y -= TUNING.wallRunGravity * dt;
    if (state.velocity.y < -TUNING.wallRunFallCap) state.velocity.y = -TUNING.wallRunFallCap;
    return true;
  }

  private endWallRun(state: PlayerState): void {
    state.wallRun = null;
    state.wallCooldown = TUNING.wallCooldown;
    state.mode = state.grounded ? 'ground' : 'air';
  }

  // -------------------------------------------------------------------- vault

  private tryStartVault(state: PlayerState, events: ParkourResult['events']): boolean {
    const res = this.world.probeVault(
      state.position, state.radius, state.height, this.forward, TUNING.vaultRange, TUNING.vaultMaxHeight,
    );
    if (!res.hit) return false;
    state.vault = {
      from: state.position.clone(),
      to: res.target,
      t: 0,
      duration: TUNING.vaultDuration,
    };
    state.mode = 'vault';
    events.vaultStart = true;
    return true;
  }

  private advanceVault(state: PlayerState, dt: number): void {
    const v = state.vault!;
    v.t += dt;
    const a = Math.min(v.t / v.duration, 1);
    const ease = a * a * (3 - 2 * a);
    state.position.lerpVectors(v.from, v.to, ease);
    // Arc up slightly over the obstacle.
    state.position.y += Math.sin(a * Math.PI) * 0.35;
    if (a >= 1) {
      state.position.copy(v.to);
      state.vault = null;
      state.mode = 'air';
      // Preserve forward momentum off the vault.
      const speed = Math.max(this.horizSpeed(state), TUNING.sprintSpeed * 0.8);
      state.velocity.x = this.forward.x * speed;
      state.velocity.z = this.forward.z * speed;
      state.velocity.y = 1.5;
    }
  }

  // ------------------------------------------------------------------- mantle

  private tryStartMantle(state: PlayerState, events: ParkourResult['events']): boolean {
    // Look for a ledge top just in front of and above the feet.
    const fx = state.position.x + this.forward.x * (state.radius + 0.35);
    const fz = state.position.z + this.forward.z * (state.radius + 0.35);
    const sample = this.world.groundBelow(
      fx, fz, state.radius * 0.5, state.position.y + TUNING.mantleMaxRise, TUNING.mantleMaxRise + 0.3,
    );
    if (!sample.hit) return false;
    const rise = sample.topY - state.position.y;
    if (rise < 0.3 || rise > TUNING.mantleMaxRise) return false;

    const target = new THREE.Vector3(fx, sample.topY + 0.02, fz);
    // Ensure the destination has headroom and isn't inside geometry.
    if (this.world.overlapsAny(target, state.radius, state.standHeight)) return false;

    state.mantle = {
      from: state.position.clone(),
      to: target,
      t: 0,
      duration: TUNING.mantleDuration,
    };
    state.mode = 'mantle';
    state.velocity.set(0, 0, 0);
    events.mantleStart = true;
    return true;
  }

  private advanceMantle(state: PlayerState, dt: number): void {
    const m = state.mantle!;
    m.t += dt;
    const a = Math.min(m.t / m.duration, 1);
    const ease = a * a * (3 - 2 * a);
    // Rise first, then forward — reads like a climb.
    state.position.x = THREE.MathUtils.lerp(m.from.x, m.to.x, Math.min(1, ease * 1.4));
    state.position.z = THREE.MathUtils.lerp(m.from.z, m.to.z, Math.min(1, ease * 1.4));
    state.position.y = THREE.MathUtils.lerp(m.from.y, m.to.y, Math.min(1, ease * 1.1));
    if (a >= 1) {
      state.position.copy(m.to);
      state.mantle = null;
      state.mode = 'ground';
      state.grounded = true;
      state.velocity.set(this.forward.x * 2, 0, this.forward.z * 2);
    }
  }

  // --------------------------------------------------------------------- jump

  private handleJump(state: PlayerState, input: InputSnapshot, events: ParkourResult['events']): void {
    const canJump = (state.grounded || state.coyote > 0) && state.jumpBuffer > 0;
    if (!canJump) return;

    // Leaving a slide via jump keeps the slide momentum.
    if (state.mode === 'slide') {
      this.tryStand(state);
    }
    state.velocity.y = TUNING.jumpVelocity;
    state.grounded = false;
    state.coyote = 0;
    state.jumpBuffer = 0;
    state.mode = 'air';
    state.jumpedThisTick = true;
    events.jumped = true;
  }
}

const _wish = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _left = new THREE.Vector3();
const _right = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _sd = new THREE.Vector3();
