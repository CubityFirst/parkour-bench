/* ============================================================================
   PlayerPhysics — the authoritative fixed-timestep movement simulation.

   One `step()` advances the player by a fixed dt. It is a small state machine:
   ground / air / slide / wall-run / mantle. The ordering inside step() matters
   and is commented inline. The whole thing is render-free and DOM-free, so the
   headless tests drive it directly.
   ========================================================================== */

import { Vector3 } from 'three';
import type { CollisionWorld, MoveResult } from '../world/CollisionWorld';
import {
  PlayerState, InputFrame, StepEvents, freshEvents,
} from './PlayerState';
import {
  accelerate, friction, clampHorizontal, horizontalSpeed,
  forwardVec, rightVec, wishDir,
} from './movement';
import { detectWall, detectVault, detectLedge } from './ParkourSystem';
import * as C from '../game/constants';

const STRIDE = 2.3; // metres between footsteps

export class PlayerPhysics {
  private moveRes: MoveResult = {
    hitCeiling: false, hitWall: false, wallNormal: new Vector3(),
  };
  // scratch vectors (avoid per-step allocation)
  private fwd = new Vector3();
  private right = new Vector3();
  private wish = new Vector3();
  private tan = new Vector3();
  private tmp = new Vector3();

  /** Advance the simulation by one fixed step. Returns feedback events. */
  step(state: PlayerState, input: InputFrame, world: CollisionWorld, dt: number): StepEvents {
    const ev = freshEvents();

    // --- timers --------------------------------------------------------------
    state.wallCooldown = Math.max(0, state.wallCooldown - dt);
    state.jumpBuffer = Math.max(0, state.jumpBuffer - dt);
    if (input.jumpPressed) state.jumpBuffer = C.JUMP_BUFFER;

    // --- ongoing mantle/vault takes over entirely --------------------------
    if (state.mode === 'mantle') {
      this.updateMantle(state, dt, ev);
      this.applyHeight(state, world, dt);
      return ev;
    }

    // directions from current facing
    forwardVec(input.yaw, this.fwd);
    rightVec(input.yaw, this.right);
    wishDir(input.forward, input.back, input.left, input.right, this.fwd, this.right, this.wish);

    // --- ground detection ---------------------------------------------------
    const prevGrounded = state.grounded;
    if (!state.grounded) state.landFallSpeed = Math.max(state.landFallSpeed, -state.vel.y);

    const gy = state.vel.y <= 0.1 ? world.sampleGround(state.pos, C.PLAYER_RADIUS, 0.16) : null;
    state.grounded = gy !== null;
    if (state.grounded && gy !== null) {
      if (state.pos.y - gy < 0.16) state.pos.y = gy; // snap to the surface
      state.coyote = C.COYOTE_TIME;
      if (state.vel.y < 0) state.vel.y = 0;
    } else {
      state.coyote = Math.max(0, state.coyote - dt);
    }
    if (state.grounded && !prevGrounded) {
      ev.landed = true;
      ev.landSpeed = state.landFallSpeed;
    }
    if (state.grounded) state.landFallSpeed = 0;

    // --- mode machine -------------------------------------------------------
    if (state.mode === 'slide') {
      this.updateSlide(state, input, world, dt, ev);
    } else if (state.mode === 'wallrun') {
      this.updateWallRun(state, input, world, dt, ev);
    } else if (state.grounded) {
      state.mode = 'ground';
      state.airTime = 0;
      // Auto-vault low obstacles while carrying speed; keeps flow.
      if (this.tryVault(state, input, world, false, ev)) {
        return this.finishMantleStart(state, world, dt, ev);
      }
      const speed = horizontalSpeed(state.vel);
      if (input.slidePressed && speed >= C.SLIDE_MIN_SPEED && state.crouch < 0.6) {
        this.startSlide(state, ev);
      } else {
        this.groundMove(state, input);
        this.handleJump(state, ev);
      }
    } else {
      state.mode = 'air';
      state.airTime += dt;
      if (!this.tryStartWallRun(state, input, world, ev)) {
        this.airMove(state, input);
        // gravity
        state.vel.y -= C.GRAVITY * dt;
        if (state.vel.y < -C.TERMINAL_FALL) state.vel.y = -C.TERMINAL_FALL;
        // variable jump height (release early while rising)
        if (state.jumpCut && !input.jumpHeld && state.vel.y > 0) {
          state.vel.y *= C.JUMP_CUT;
          state.jumpCut = false;
        }
        // late (coyote) jump
        this.handleJump(state, ev);
        // ledge recovery when falling toward a reachable edge
        if (this.tryMantle(state, world, ev)) {
          return this.finishMantleStart(state, world, dt, ev);
        }
        // manual vault (E) while airborne and low
        if (input.vaultPressed && this.tryVault(state, input, world, true, ev)) {
          return this.finishMantleStart(state, world, dt, ev);
        }
      }
    }

    // A mode handler may have started a scripted mantle/vault this tick
    // (e.g. a wall-run handing off to a ledge mantle). Cast defeats TS's
    // control-flow narrowing, which cannot see the mode mutated inside helpers.
    if ((state.mode as string) === 'mantle') return this.finishMantleStart(state, world, dt, ev);

    // --- crouch, clamp, integrate ------------------------------------------
    // Height must be settled BEFORE integration, otherwise the slide clips low
    // bars for one frame on the tick a slide begins.
    this.applyHeight(state, world, dt);
    clampHorizontal(state.vel, C.MAX_H_SPEED);

    world.moveAndCollide(state.pos, C.PLAYER_RADIUS, state.height, state.vel, dt, this.moveRes);
    if (this.moveRes.hitCeiling && state.vel.y > 0) state.vel.y = 0;

    // footsteps
    if (state.grounded && horizontalSpeed(state.vel) > 1.6) {
      state.bobDist += horizontalSpeed(state.vel) * dt;
      if (state.bobDist - state.lastStep > STRIDE) {
        state.lastStep = state.bobDist;
        ev.footstep = true;
      }
    }

    return ev;
  }

  private finishMantleStart(state: PlayerState, world: CollisionWorld, dt: number, ev: StepEvents): StepEvents {
    // A mantle/vault just began; don't integrate velocity this tick.
    this.applyHeight(state, world, dt);
    return ev;
  }

  /* ----------------------------- locomotion ----------------------------- */

  private groundMove(state: PlayerState, input: InputFrame): void {
    friction(state.vel, C.GROUND_FRICTION, C.STOP_SPEED, C.FIXED_DT);
    if (this.wish.x !== 0 || this.wish.z !== 0) {
      const target = input.sprint ? C.SPRINT_SPEED : C.WALK_SPEED;
      accelerate(state.vel, this.wish, target, C.GROUND_ACCEL, C.FIXED_DT);
    }
  }

  private airMove(state: PlayerState, input: InputFrame): void {
    if (this.wish.x !== 0 || this.wish.z !== 0) {
      const target = input.sprint ? C.SPRINT_SPEED : C.WALK_SPEED;
      accelerate(state.vel, this.wish, target, C.AIR_ACCEL, C.FIXED_DT);
    }
  }

  private handleJump(state: PlayerState, ev: StepEvents): boolean {
    if (state.jumpBuffer <= 0) return false;
    if (!state.grounded && state.coyote <= 0) return false;
    state.vel.y = C.JUMP_VELOCITY;
    state.grounded = false;
    state.coyote = 0;
    state.jumpBuffer = 0;
    state.jumpCut = true;
    state.mode = 'air';
    ev.jumped = true;
    return true;
  }

  /* ------------------------------- slide -------------------------------- */

  private startSlide(state: PlayerState, ev: StepEvents): void {
    let speed = horizontalSpeed(state.vel);
    let dx: number, dz: number;
    if (speed > 0.1) { dx = state.vel.x / speed; dz = state.vel.z / speed; }
    else { dx = this.fwd.x; dz = this.fwd.z; }
    speed = Math.max(speed, C.SLIDE_BOOST);
    state.vel.x = dx * speed;
    state.vel.z = dz * speed;
    state.mode = 'slide';
    state.slideTime = 0;
    state.crouch = Math.max(state.crouch, 0.85); // drop fast so you fit under bars
    ev.slideStart = true;
  }

  private updateSlide(
    state: PlayerState, input: InputFrame, world: CollisionWorld, dt: number, ev: StepEvents,
  ): void {
    if (!state.grounded) {
      // slid off an edge — become airborne
      state.mode = 'air';
      this.airMove(state, input);
      state.vel.y -= C.GRAVITY * dt;
      ev.slideStop = true;
      return;
    }
    state.slideTime += dt;

    // jump out of a slide
    if (state.jumpBuffer > 0) {
      this.handleJump(state, ev);
      ev.slideStop = true;
      return;
    }

    friction(state.vel, C.SLIDE_FRICTION, C.STOP_SPEED, dt);
    // limited steering while sliding
    accelerate(state.vel, this.wish, C.SLIDE_BOOST, C.SLIDE_STEER, dt);

    const speed = horizontalSpeed(state.vel);
    const headroom = !world.hasCeilingAbove(state.pos, C.PLAYER_RADIUS, state.pos.y, C.STAND_HEIGHT);
    const stop = speed < C.SLIDE_END_SPEED ||
      state.slideTime > C.SLIDE_MAX_TIME ||
      (!input.slideHeld && headroom);
    if (stop) {
      state.mode = 'ground';
      ev.slideStop = true;
    }
  }

  /* ----------------------------- wall-run ------------------------------- */

  private tryStartWallRun(
    state: PlayerState, input: InputFrame, world: CollisionWorld, ev: StepEvents,
  ): boolean {
    if (state.wallCooldown > 0) return false;
    if (state.vel.y > 4) return false; // not while shooting upward
    const speed = horizontalSpeed(state.vel);
    if (speed < C.WALLRUN_MIN_SPEED) return false;

    const hit = detectWall(world, state.pos, state.height, input.yaw);
    if (!hit) return false;

    // tangential speed along the wall must be high enough (not running straight in)
    const into = state.vel.x * hit.normal.x + state.vel.z * hit.normal.z;
    const tx = state.vel.x - hit.normal.x * into;
    const tz = state.vel.z - hit.normal.z * into;
    if (Math.hypot(tx, tz) < C.WALLRUN_MIN_SPEED * 0.6) return false;

    state.mode = 'wallrun';
    state.wallTime = 0;
    state.wallSide = hit.side;
    state.wallNormal.copy(hit.normal);
    // keep only the along-wall velocity, add a small upward kick
    state.vel.x = tx;
    state.vel.z = tz;
    if (state.vel.y < C.WALLRUN_ATTACH_UP) state.vel.y = C.WALLRUN_ATTACH_UP;
    ev.wallAttach = hit.side;
    return true;
  }

  private updateWallRun(
    state: PlayerState, input: InputFrame, world: CollisionWorld, dt: number, ev: StepEvents,
  ): void {
    // Reached a roof mid-run — just resume grounded movement.
    if (state.grounded) {
      state.mode = 'ground';
      state.wallCooldown = C.WALLRUN_COOLDOWN;
      state.wallSide = 0;
      ev.wallDetach = true;
      return;
    }

    state.wallTime += dt;

    // jump off the wall
    if (state.jumpBuffer > 0) {
      this.wallJump(state, ev);
      return;
    }

    // still beside the wall?
    const hit = detectWall(world, state.pos, state.height, input.yaw, 0.18);
    if (!hit || hit.side !== state.wallSide || state.wallTime > C.WALLRUN_MAX_TIME) {
      this.detachWall(state, ev);
      return;
    }
    state.wallNormal.copy(hit.normal);

    // reduced gravity
    state.vel.y -= C.WALLRUN_GRAVITY * dt;
    if (state.vel.y < -4) state.vel.y = -4;

    // along-wall tangent of the current velocity
    const into = state.vel.x * state.wallNormal.x + state.vel.z * state.wallNormal.z;
    this.tan.set(state.vel.x - state.wallNormal.x * into, 0, state.vel.z - state.wallNormal.z * into);
    const tspeed = Math.hypot(this.tan.x, this.tan.z);
    if (tspeed < C.WALLRUN_MIN_SPEED * 0.65) {
      this.detachWall(state, ev);
      return;
    }
    this.tan.x /= tspeed; this.tan.z /= tspeed;

    // maintain forward drive and stick inward
    accelerate(state.vel, this.tan, C.WALLRUN_FORWARD, 9, dt);
    state.vel.x -= state.wallNormal.x * C.WALLRUN_STICK * dt;
    state.vel.z -= state.wallNormal.z * C.WALLRUN_STICK * dt;

    // hand off to a ledge mantle if the far roof edge is within reach
    const ledge = world.sampleLedge(
      state.pos, this.tan, C.PLAYER_RADIUS, C.MANTLE_REACH_FWD + 0.2, C.MANTLE_REACH_UP, C.STAND_HEIGHT,
    );
    if (ledge) {
      this.detachWall(state, ev);
      this.startMantle(state, ledge, C.MANTLE_DURATION, 'ledge', 0);
    }
  }

  private detachWall(state: PlayerState, ev: StepEvents): void {
    state.mode = 'air';
    state.wallCooldown = C.WALLRUN_COOLDOWN;
    state.wallSide = 0;
    ev.wallDetach = true;
  }

  private wallJump(state: PlayerState, ev: StepEvents): void {
    state.vel.y = C.WALL_JUMP_UP;
    state.vel.x += state.wallNormal.x * C.WALL_JUMP_AWAY;
    state.vel.z += state.wallNormal.z * C.WALL_JUMP_AWAY;
    state.mode = 'air';
    state.wallCooldown = C.WALLRUN_COOLDOWN;
    state.wallSide = 0;
    state.jumpBuffer = 0;
    state.jumpCut = true;
    ev.wallJump = true;
  }

  /* ------------------------- vault / mantle ----------------------------- */

  private tryVault(
    state: PlayerState, input: InputFrame, world: CollisionWorld, airborne: boolean, ev: StepEvents,
  ): boolean {
    const speed = horizontalSpeed(state.vel);
    const det = detectVault(world, state.pos, this.fwd);
    if (!det) return false;
    // Auto-vault only vault-tagged props while moving; otherwise require E.
    const auto = !airborne && det.box.vault && speed > 5;
    if (!auto && !input.vaultPressed) return false;

    const exitVel = new Vector3(state.vel.x, 0, state.vel.z);
    if (horizontalSpeed(exitVel) < C.WALK_SPEED) {
      exitVel.set(this.fwd.x * C.SPRINT_SPEED * 0.6, 0, this.fwd.z * C.SPRINT_SPEED * 0.6);
    }
    this.startMantle(state, det.landing, C.VAULT_DURATION, 'vault', 0.18, exitVel);
    ev.vault = true;
    return true;
  }

  private tryMantle(state: PlayerState, world: CollisionWorld, ev: StepEvents): boolean {
    if (state.vel.y > 1.0) return false; // only while roughly falling
    // must be moving toward the ledge
    const intoFwd = state.vel.x * this.fwd.x + state.vel.z * this.fwd.z;
    if (intoFwd < 1.0) return false;
    const ledge = detectLedge(world, state.pos, this.fwd);
    if (!ledge) return false;
    this.startMantle(state, ledge, C.MANTLE_DURATION, 'ledge', 0);
    ev.mantle = true;
    return true;
  }

  private startMantle(
    state: PlayerState, to: Vector3, dur: number, kind: 'vault' | 'ledge', arc: number,
    exitVel?: Vector3,
  ): void {
    const ev: Vector3 = exitVel
      ? exitVel
      : new Vector3(this.fwd.x, 0, this.fwd.z).multiplyScalar(Math.min(horizontalSpeed(state.vel), C.SPRINT_SPEED * 0.75));
    state.mode = 'mantle';
    state.mantle = {
      from: state.pos.clone(),
      to: to.clone(),
      t: 0,
      dur,
      arc,
      exitVel: ev,
      kind,
    };
    state.vel.set(0, 0, 0);
  }

  private updateMantle(state: PlayerState, dt: number, ev: StepEvents): void {
    const m = state.mantle!;
    m.t += dt;
    const a = Math.min(1, m.t / m.dur);
    const e = a < 0.5 ? 2 * a * a : 1 - Math.pow(-2 * a + 2, 2) / 2; // easeInOutQuad
    state.pos.x = m.from.x + (m.to.x - m.from.x) * e;
    state.pos.y = m.from.y + (m.to.y - m.from.y) * e + Math.sin(a * Math.PI) * m.arc;
    state.pos.z = m.from.z + (m.to.z - m.from.z) * e;

    if (a >= 1) {
      state.pos.copy(m.to);
      state.vel.copy(m.exitVel);
      state.mode = 'air';            // becomes grounded next tick if on a roof
      state.mantle = null;
      state.wallCooldown = Math.max(state.wallCooldown, C.WALLRUN_COOLDOWN);
    }
  }

  /* ------------------------------ height -------------------------------- */

  private updateCrouchTarget(state: PlayerState, world: CollisionWorld): void {
    if (state.mode === 'slide') { state.crouchTarget = 1; return; }
    // Want to stand, but stay crouched if there's no headroom.
    if (state.crouch > 0.1 &&
        world.hasCeilingAbove(state.pos, C.PLAYER_RADIUS, state.pos.y, C.STAND_HEIGHT)) {
      state.crouchTarget = 1;
    } else {
      state.crouchTarget = 0;
    }
  }

  /** Update the crouch target then ease the collision/eye height toward it. */
  private applyHeight(state: PlayerState, world: CollisionWorld, dt: number): void {
    this.updateCrouchTarget(state, world);
    this.easeHeight(state, dt);
  }

  private easeHeight(state: PlayerState, dt: number): void {
    const k = Math.min(1, C.HEIGHT_LERP * dt);
    state.crouch += (state.crouchTarget - state.crouch) * k;
    if (state.crouch < 1e-3) state.crouch = 0;
    state.height = C.STAND_HEIGHT + (C.SLIDE_HEIGHT - C.STAND_HEIGHT) * state.crouch;
    state.eye = C.EYE_STAND + (C.EYE_SLIDE - C.EYE_STAND) * state.crouch;
  }
}
