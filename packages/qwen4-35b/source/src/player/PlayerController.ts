import * as THREE from 'three';
import { PlayerPhysics, MOVE } from './PlayerPhysics';
import { ParkourSystem } from './ParkourSystem';

/**
 * Per-step movement intent, computed by the Game from raw input each frame.
 */
export interface PlayerIntent {
  /** Horizontal unit direction in world space (zero when no move keys). */
  wishDir: THREE.Vector3;
  sprint: boolean;
  jumpHeld: boolean;
  /** Edge-triggered: true on the step where Space was pressed. */
  jumpPressed: boolean;
  slideHeld: boolean;
  /** Edge-triggered: true on the step where E was pressed. */
  vaultPressed: boolean;
}

export interface PlayerEvents {
  onJump?: () => void;
  onLand?: (impact: number) => void;
  onFootstep?: (intensity: number) => void;
  onSlideStart?: () => void;
  onVaultStart?: () => void;
  onWallRunStart?: () => void;
  onWallRunJump?: () => void;
  onMantleStart?: () => void;
}

/**
 * Ties together physics, parkour moves and event emission. One `step()`
 * call happens per fixed physics tick.
 */
export class PlayerController {
  public physics: PlayerPhysics;
  public parkour: ParkourSystem;

  // jump feel state
  private jumpBuffer = 0;
  private coyoteUsed = false;

  // footstep phase accumulator (metres travelled)
  private stepPhase = 0;

  // camera-facing state (read by FirstPersonCamera)
  public eyeHeight: number = MOVE.standEyeHeight;
  public landingDip = 0;
  public speed = 0;

  /** Current yaw used to derive the look direction (set by the camera). */
  public yaw = 0;

  /** -1..1 strafe amount from the current wish direction (camera roll cue). */
  public strafeAmount = 0;

  private fwd = new THREE.Vector3();
  private rightV = new THREE.Vector3();
  private events: PlayerEvents;

  constructor(physics: PlayerPhysics, events: PlayerEvents = {}) {
    this.physics = physics;
    this.parkour = new ParkourSystem(physics);
    this.events = events;

    // wire parkour events through
    this.parkour.onSlideStart = () => this.events.onSlideStart?.();
    this.parkour.onVaultStart = () => this.events.onVaultStart?.();
    this.parkour.onWallRunStart = () => this.events.onWallRunStart?.();
    this.parkour.onWallRunJump = () => this.events.onWallRunJump?.();
    this.parkour.onMantleStart = () => this.events.onMantleStart?.();
  }

  /** Horizontal look direction derived from yaw. */
  private computeForward(): THREE.Vector3 {
    // yaw 0 looks down -Z (three.js convention)
    this.fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.rightV.crossVectors(this.fwd, new THREE.Vector3(0, 1, 0));
    return this.fwd;
  }

  public step(dt: number, intent: PlayerIntent): void {
    const p = this.physics;
    const pk = this.parkour;
    const fwd = this.computeForward();

    // ---- edge-triggered inputs -> buffers ----
    if (intent.jumpPressed) this.jumpBuffer = MOVE.jumpBufferTime;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    // strafe amount for camera roll (-1 fully left, +1 fully right)
    this.strafeAmount =
      intent.wishDir.lengthSq() > 0.0001
        ? THREE.MathUtils.clamp(intent.wishDir.dot(this.rightV) / intent.wishDir.length(), -1, 1)
        : 0;

    // ---- vault / mantle animation owns the body ----
    if (pk.vaultActive) {
      pk.updateVault(dt);
      this.updateCommonState(dt, intent);
      return;
    }
    if (pk.mantleActive) {
      pk.updateMantle(dt);
      this.updateCommonState(dt, intent);
      return;
    }

    // ---- horizontal acceleration ----
    this.applyAcceleration(dt, intent);

    // ---- slide state ----
    pk.updateSlide(dt, intent.slideHeld && !pk.wallRunning);
    pk.updatePendingStandUp();

    // ---- wall run maintenance ----
    if (pk.wallRunning) pk.updateWallRun(dt);

    // ---- jumping ----
    this.handleJump(dt, intent);

    // ---- integrate ----
    const gravityScale = pk.wallRunning ? 0.2 : 1;
    p.integrate(dt, gravityScale);

    // wall-run start check needs fresh contact data from this step
    if (!pk.wallRunning) pk.tryStartWallRun();

    // ---- post-integration parkour checks ----
    if (!pk.wallRunning) {
      // Vault (manual with E, or automatic while sprinting into low props),
      // then ledge mantle as a fallback when airborne.
      let acted = pk.tryStartVault(fwd, intent.vaultPressed);
      if (!acted && !p.grounded) {
        acted = pk.tryStartMantle(fwd);
      }
      void acted;
    }

    this.updateCommonState(dt, intent);
  }

  /**
   * Convenience: auto-vault gate (used above to decide the branch).
   * Kept here so ParkourSystem stays free of controller concerns.
   */
  // (declared on ParkourSystem below via prototype augmentation is overkill —
  //  instead we inline the check:)

  private applyAcceleration(dt: number, intent: PlayerIntent): void {
    const p = this.physics;
    const wish = intent.wishDir;
    const hasInput = wish.lengthSq() > 0.0001;

    if (p.grounded && !this.parkour.sliding) {
      const wishSpeed = intent.sprint ? MOVE.sprintSpeed : MOVE.walkSpeed;
      if (hasInput) {
        const dir = wish.clone().normalize();
        const current = p.velocity.x * dir.x + p.velocity.z * dir.z;
        const add = wishSpeed - current;
        if (add > 0) {
          const accel = MOVE.groundAccel * dt;
          const applied = Math.min(accel, add);
          p.velocity.x += dir.x * applied;
          p.velocity.z += dir.z * applied;
        } else {
          // moving faster than wish speed (e.g. after a wall jump):
          // gentle drag back down, never an instant cut
          p.velocity.x *= Math.max(0, 1 - 3.2 * dt);
          p.velocity.z *= Math.max(0, 1 - 3.2 * dt);
        }
      } else {
        // friction — quick stop, but momentum-friendly turning is preserved
        // because friction only applies with no input
        const sp = p.speedXZ;
        if (sp > 0.01) {
          const drop = Math.max(sp - MOVE.friction * dt, 0);
          const scale = drop / sp;
          p.velocity.x *= scale;
          p.velocity.z *= scale;
        }
      }
    } else {
      // Air control (and slight steering while sliding): limited accel,
      // only adds speed in the wish direction, never beyond the cap.
      const accel = this.parkour.sliding ? MOVE.airAccel * 0.55 : MOVE.airAccel;
      if (hasInput) {
        const dir = wish.clone().normalize();
        const wishSpeed = intent.sprint ? MOVE.sprintSpeed : MOVE.walkSpeed;
        const current = p.velocity.x * dir.x + p.velocity.z * dir.z;
        const add = wishSpeed - current;
        if (add > 0) {
          const applied = Math.min(accel * dt, add);
          p.velocity.x += dir.x * applied;
          p.velocity.z += dir.z * applied;
        }
      }
    }

    // hard speed cap (wall-run jump push may briefly exceed it)
    const sp = p.speedXZ;
    if (sp > MOVE.maxHorizSpeed) {
      const scale = MOVE.maxHorizSpeed / sp;
      p.velocity.x *= scale;
      p.velocity.z *= scale;
    }
  }

  private handleJump(dt: number, intent: PlayerIntent): void {
    const p = this.physics;
    const pk = this.parkour;
    void dt;

    const coyoteActive = p.simTime - p.lastGroundedTime <= MOVE.coyoteTime;

    if (this.jumpBuffer > 0) {
      if (pk.wallRunning) {
        // leap off the wall
        pk.wallRunJump();
        this.events.onJump?.();
        this.jumpBuffer = 0;
        this.coyoteUsed = false;
        return;
      }
      if (p.grounded || (coyoteActive && !this.coyoteUsed)) {
        p.velocity.y = MOVE.jumpVelocity;
        p.grounded = false;
        this.coyoteUsed = true;
        this.jumpBuffer = 0;
        if (pk.sliding) pk.endSlideOnJump();
        this.events.onJump?.();
        return;
      }
    }

    // Variable jump height: releasing Space early cuts upward velocity.
    if (!intent.jumpHeld && p.velocity.y > MOVE.jumpVelocity * MOVE.jumpCutFactor) {
      p.velocity.y = MOVE.jumpVelocity * MOVE.jumpCutFactor;
    }
  }

  private updateCommonState(dt: number, intent: PlayerIntent): void {
    const p = this.physics;
    void intent;
    this.speed = p.speedXZ;

    // --- landing event + camera dip ---
    if (p.landedThisStep) {
      const impact = p.lastImpactSpeed;
      if (impact > 3) {
        this.events.onLand?.(impact);
        this.landingDip = Math.min(0.22, impact * 0.012);
      }
      this.coyoteUsed = false;
    }
    // recover from the dip
    this.landingDip = Math.max(0, this.landingDip - dt * 1.4);

    // --- eye height transitions ---
    const targetEye = this.parkour.sliding || p.height < MOVE.standHeight - 0.1
      ? MOVE.slideEyeHeight
      : MOVE.standEyeHeight;
    this.eyeHeight += (targetEye - this.eyeHeight) * Math.min(1, dt * 12);

    // --- footsteps ---
    if (p.grounded && this.speed > 1.2 && !this.parkour.sliding) {
      this.stepPhase += this.speed * dt;
      if (this.stepPhase > 2.15) {
        this.stepPhase = 0;
        this.events.onFootstep?.(this.speed / MOVE.sprintSpeed);
      }
    } else if (this.speed < 0.5) {
      this.stepPhase = 0;
    }
  }

  /** Teleport back to a checkpoint / spawn point. */
  public respawn(position: THREE.Vector3, yaw: number): void {
    this.physics.position.copy(position);
    this.physics.velocity.set(0, 0, 0);
    this.physics.height = MOVE.standHeight;
    this.physics.grounded = true;
    this.physics.lastGroundedTime = this.physics.simTime;
    this.physics.wallContact = null;
    this.parkour.reset();
    this.jumpBuffer = 0;
    this.coyoteUsed = false;
    this.stepPhase = 0;
    this.eyeHeight = MOVE.standEyeHeight;
    this.landingDip = 0;
    this.yaw = yaw;
  }
}