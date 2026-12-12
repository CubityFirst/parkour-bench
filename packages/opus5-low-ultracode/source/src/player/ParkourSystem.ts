import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { TUNE, horizontalSpeed } from './PlayerPhysics';

/** Shared mutable player state, written by both the controller and this system. */
export interface PlayerState {
  pos: THREE.Vector3; // feet
  vel: THREE.Vector3;
  height: number;
  grounded: boolean;
  sliding: boolean;
  sprinting: boolean;
}

export interface MoveIntent {
  forward: THREE.Vector3; // horizontal unit
  right: THREE.Vector3; // horizontal unit
  moveX: number; // -1..1 strafe
  moveZ: number; // -1..1 forward
  jumpPressed: boolean;
  jumpHeld: boolean;
  actionPressed: boolean; // E
}

export type ParkourEvent =
  | 'wallrun-start'
  | 'wallrun-jump'
  | 'wallrun-end'
  | 'vault'
  | 'mantle';

/**
 * Wall running, vaulting and ledge mantling.
 *
 * Vault and mantle are both implemented as short *scripted interpolations*:
 * while one is active the normal physics integration is skipped and the body
 * is driven along a curve. That is deliberately not physically simulated —
 * it is the only way to make these moves land identically every single time,
 * which matters far more in a parkour game than simulation purity.
 */
export class ParkourSystem {
  // --- wall run ---
  wallActive = false;
  wallSide = 0; // -1 left, +1 right
  wallNormal = new THREE.Vector3();
  wallTimer = 0;
  wallCooldown = 0;
  private lastWallBox: object | null = null;

  // --- vault / mantle ---
  movingActive = false;
  movingIsVault = false;
  movingT = 0;
  movingDuration = 0;
  private moveFrom = new THREE.Vector3();
  private moveTo = new THREE.Vector3();
  private moveExitVel = new THREE.Vector3();

  /** Set for a frame when a mechanic fires; the controller drains these. */
  events: ParkourEvent[] = [];

  /** True while a scripted move owns the player transform. */
  get scripted(): boolean {
    return this.movingActive;
  }

  reset(): void {
    this.wallActive = false;
    this.wallSide = 0;
    this.wallTimer = 0;
    this.wallCooldown = 0;
    this.lastWallBox = null;
    this.movingActive = false;
    this.movingT = 0;
    this.events.length = 0;
  }

  /** Progress 0..1 of an active vault (used by the camera), else 0. */
  get vaultProgress(): number {
    return this.movingActive && this.movingIsVault ? this.movingT / this.movingDuration : 0;
  }

  // =====================================================================
  // Scripted move (vault / mantle)
  // =====================================================================

  private beginScripted(
    state: PlayerState,
    to: THREE.Vector3,
    duration: number,
    exitVel: THREE.Vector3,
    isVault: boolean
  ): void {
    this.movingActive = true;
    this.movingIsVault = isVault;
    this.movingT = 0;
    this.movingDuration = duration;
    this.moveFrom.copy(state.pos);
    this.moveTo.copy(to);
    this.moveExitVel.copy(exitVel);
    this.endWallrun(false);
    this.events.push(isVault ? 'vault' : 'mantle');
  }

  /** Advances an active scripted move. Returns true while it owns the player. */
  updateScripted(state: PlayerState, dt: number): boolean {
    if (!this.movingActive) return false;
    this.movingT += dt;
    const t = Math.min(1, this.movingT / this.movingDuration);
    // Ease-out on the horizontal, ease-in-out with a hop on the vertical.
    const eh = 1 - Math.pow(1 - t, 2);
    const ev = t * t * (3 - 2 * t);
    const hop = Math.sin(t * Math.PI) * (this.movingIsVault ? 0.14 : 0.08);

    state.pos.x = this.moveFrom.x + (this.moveTo.x - this.moveFrom.x) * eh;
    state.pos.z = this.moveFrom.z + (this.moveTo.z - this.moveFrom.z) * eh;
    state.pos.y = this.moveFrom.y + (this.moveTo.y - this.moveFrom.y) * ev + hop;
    state.vel.set(0, 0, 0);

    if (t >= 1) {
      this.movingActive = false;
      state.pos.copy(this.moveTo);
      state.vel.copy(this.moveExitVel);
      state.grounded = true;
      return false;
    }
    return true;
  }

  /**
   * Try to vault (E) over a low obstacle ahead, or mantle onto a ledge.
   * Returns true when a move started.
   */
  tryVaultOrMantle(
    world: CollisionWorld,
    state: PlayerState,
    intent: MoveIntent,
    force: boolean
  ): boolean {
    if (this.movingActive) return false;
    const speed = horizontalSpeed(state.vel);
    const forward = _fwd.copy(intent.forward);

    // Prefer the player's actual travel direction when they have momentum —
    // vaulting should follow the body, not the crosshair.
    if (speed > 2) {
      const vx = state.vel.x / speed;
      const vz = state.vel.z / speed;
      if (vx * forward.x + vz * forward.z > 0.35) {
        forward.set(vx, 0, vz).normalize();
      }
    }

    // --- vault: low obstacle, player roughly on the ground -----------------
    if (state.grounded) {
      const ledge = world.probeLedge(
        state.pos,
        TUNE.RADIUS,
        TUNE.STAND_HEIGHT,
        forward,
        TUNE.VAULT_REACH,
        TUNE.VAULT_MIN_HEIGHT,
        TUNE.VAULT_MAX_HEIGHT,
        false
      );
      if (ledge) {
        // Need head clearance above the obstacle on the far side.
        const target = ledge.landing.clone();
        target.y = Math.max(ledge.y, target.y);
        const exitSpeed = Math.max(speed, TUNE.WALK_SPEED) * TUNE.VAULT_EXIT_SPEED;
        const exit = _exit.set(forward.x * exitSpeed, 0, forward.z * exitSpeed);
        this.beginScripted(state, target, TUNE.VAULT_TIME, exit, true);
        return true;
      }
    }

    // --- mantle: airborne next to a higher ledge ---------------------------
    if (!state.grounded && state.vel.y < 2.5) {
      const ledge = world.probeLedge(
        state.pos,
        TUNE.RADIUS,
        TUNE.STAND_HEIGHT,
        forward,
        0.5,
        TUNE.MANTLE_MIN_HEIGHT,
        TUNE.MANTLE_MAX_HEIGHT,
        false
      );
      const movingForward = state.vel.x * forward.x + state.vel.z * forward.z;
      if (ledge && (movingForward > TUNE.MANTLE_MIN_FORWARD || force)) {
        const target = ledge.landing.clone();
        const keep = Math.max(horizontalSpeed(state.vel) * 0.72, TUNE.WALK_SPEED * 0.8);
        const exit = _exit.set(forward.x * keep, 0, forward.z * keep);
        this.beginScripted(state, target, TUNE.MANTLE_TIME, exit, false);
        return true;
      }
    }
    return false;
  }

  // =====================================================================
  // Wall running
  // =====================================================================

  updateWallrun(
    world: CollisionWorld,
    state: PlayerState,
    intent: MoveIntent,
    dt: number
  ): void {
    if (this.wallCooldown > 0) this.wallCooldown -= dt;

    if (this.wallActive) {
      this.continueWallrun(world, state, intent, dt);
      return;
    }
    if (state.grounded || state.sliding) {
      // Touching the ground refreshes the wall-run; this is what stops the
      // "run the same wall forever" exploit from ever being useful.
      this.lastWallBox = null;
      return;
    }
    if (this.wallCooldown > 0) return;
    if (state.vel.y > TUNE.WALLRUN_MAX_RISE) return;
    if (horizontalSpeed(state.vel) < TUNE.WALLRUN_MIN_SPEED) return;

    // Probe right then left; whichever is closer wins.
    const rightProbe = world.probeWall(
      state.pos,
      TUNE.RADIUS,
      state.height,
      intent.right,
      TUNE.WALLRUN_REACH,
      false
    );
    const leftDir = _tmp.copy(intent.right).negate();
    const leftProbe = world.probeWall(
      state.pos,
      TUNE.RADIUS,
      state.height,
      leftDir,
      TUNE.WALLRUN_REACH,
      false
    );

    let probe = null;
    let side = 0;
    if (rightProbe.hit && (!leftProbe.hit || rightProbe.distance <= leftProbe.distance)) {
      probe = rightProbe;
      side = 1;
    } else if (leftProbe.hit) {
      probe = leftProbe;
      side = -1;
    }
    if (!probe || !probe.box) return;
    if (probe.box === this.lastWallBox) return; // already used this wall this airtime

    // Must be travelling along the wall, not into it.
    const along = _along.set(-probe.normal.z, 0, probe.normal.x);
    if (along.x * state.vel.x + along.z * state.vel.z < 0) along.negate();
    const alongSpeed = Math.abs(along.x * state.vel.x + along.z * state.vel.z);
    if (alongSpeed < TUNE.WALLRUN_MIN_SPEED * 0.75) return;

    // And the player must be holding forward-ish.
    if (intent.moveZ <= 0) return;

    this.wallActive = true;
    this.wallSide = side;
    this.wallNormal.copy(probe.normal);
    this.wallTimer = 0;
    this.lastWallBox = probe.box;

    // Redirect existing momentum along the wall and add a small kick so the
    // attach always feels like a gain, never a stumble.
    state.vel.x = along.x * (alongSpeed + TUNE.WALLRUN_ATTACH_BOOST);
    state.vel.z = along.z * (alongSpeed + TUNE.WALLRUN_ATTACH_BOOST);
    state.vel.y = Math.max(state.vel.y, 1.6);
    this.events.push('wallrun-start');
  }

  private continueWallrun(
    world: CollisionWorld,
    state: PlayerState,
    intent: MoveIntent,
    dt: number
  ): void {
    this.wallTimer += dt;

    // Jump off the wall.
    if (intent.jumpPressed) {
      const out = this.wallNormal;
      const along = _along.set(-out.z, 0, out.x);
      if (along.x * state.vel.x + along.z * state.vel.z < 0) along.negate();
      const alongSpeed = Math.abs(along.x * state.vel.x + along.z * state.vel.z);
      state.vel.x = along.x * alongSpeed * 0.86 + out.x * TUNE.WALLRUN_JUMP_OUT;
      state.vel.z = along.z * alongSpeed * 0.86 + out.z * TUNE.WALLRUN_JUMP_OUT;
      state.vel.y = TUNE.WALLRUN_JUMP_UP;
      this.endWallrun(true);
      this.events.push('wallrun-jump');
      return;
    }

    if (this.wallTimer > TUNE.WALLRUN_MAX_TIME) {
      this.endWallrun(true);
      return;
    }

    // Is the wall still there?
    const toWall = _tmp.copy(this.wallNormal).negate();
    const probe = world.probeWall(
      state.pos,
      TUNE.RADIUS,
      state.height,
      toWall,
      TUNE.WALLRUN_REACH + 0.35,
      false
    );
    if (!probe.hit) {
      this.endWallrun(true);
      return;
    }
    // Orientation (wallSide) is intentionally kept from attach time so the
    // camera tilt never flips mid-run on a slightly curved wall seam.
    this.wallNormal.copy(probe.normal);

    // Drive along the wall at a fixed target speed. Gravity is heavily
    // reduced but never zero so the run always has a visible arc.
    const along = _along.set(-this.wallNormal.z, 0, this.wallNormal.x);
    if (along.x * state.vel.x + along.z * state.vel.z < 0) along.negate();

    let alongSpeed = along.x * state.vel.x + along.z * state.vel.z;
    alongSpeed = Math.min(
      TUNE.WALLRUN_SPEED,
      alongSpeed + TUNE.WALLRUN_ACCEL * dt
    );

    // Close whatever gap is left to the wall, then hold flush against it.
    // Attachment is deliberately forgiving (see WALLRUN_REACH) so the player
    // only has to be *near* the wall, not pixel-perfect against it; this is
    // what turns the gap back into a close rather than a leap of faith.
    const gap = Math.max(0, probe.distance - TUNE.RADIUS - 0.02);
    const close = Math.min(TUNE.WALLRUN_STICK, gap / TUNE.WALLRUN_CLOSE_TIME);
    state.vel.x = along.x * alongSpeed - this.wallNormal.x * close;
    state.vel.z = along.z * alongSpeed - this.wallNormal.z * close;

    // Constant, heavily reduced gravity with a hard floor on descent speed.
    // The arc of a wall run is therefore a fixed, predictable quantity the
    // level can be designed around: ~2.2 m of drop over a full 1.9 s run.
    // A ramping gravity was tried first and made the landing point depend on
    // exactly when the player attached, which is not something they control.
    state.vel.y -= TUNE.WALLRUN_GRAVITY * dt;
    if (state.vel.y < TUNE.WALLRUN_MAX_FALL) state.vel.y = TUNE.WALLRUN_MAX_FALL;

    // Releasing forward drops off the wall.
    if (intent.moveZ <= 0) this.endWallrun(true);
  }

  endWallrun(emit: boolean): void {
    if (!this.wallActive) return;
    this.wallActive = false;
    this.wallSide = 0;
    this.wallTimer = 0;
    this.wallCooldown = TUNE.WALLRUN_RECHARGE;
    if (emit) this.events.push('wallrun-end');
  }

  /** Called when the player lands, clearing per-airtime wall memory. */
  onLanded(): void {
    this.lastWallBox = null;
    this.wallCooldown = 0;
    this.endWallrun(false);
  }
}

const _fwd = new THREE.Vector3();
const _exit = new THREE.Vector3();
const _tmp = new THREE.Vector3();
const _along = new THREE.Vector3();
