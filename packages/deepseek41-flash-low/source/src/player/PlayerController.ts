import * as THREE from 'three';
import type { CollisionWorld } from '../world/CollisionWorld';
import { ParkourSystem, type VaultTarget, type WallCandidate } from './ParkourSystem';
import {
  PHYS,
  accelerate,
  applyFriction,
  horizontalSpeed,
  integrate,
  type MoveResult,
} from './PlayerPhysics';

export interface InputFrame {
  /** -1..1 (W/S) */
  moveZ: number;
  /** -1..1 (D/A) */
  moveX: number;
  jumpHeld: boolean;
  jumpPressed: boolean;
  sprint: boolean;
  slide: boolean;
  interactPressed: boolean;
  yaw: number;
  pitch: number;
}

export interface PlayerEvents {
  onLand?(impact: number): void;
  onJump?(): void;
  onStep?(speed: number): void;
  onSlideStart?(): void;
  onWallRunStart?(): void;
  onWallJump?(): void;
  onVault?(): void;
  onMantle?(): void;
  onDeath?(): void;
}

type ActionKind = 'vault' | 'mantle';

interface ScriptedAction {
  kind: ActionKind;
  t: number;
  duration: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  arc: number;
  speed: number;
  fx: number;
  fz: number;
}

/**
 * First-person parkour controller: momentum based ground movement, turbo slide,
 * wall runs, scripted vaults and automatic ledge mantles.
 *
 * All state lives here and is advanced with a fixed timestep by the Game, so
 * behaviour never changes with frame rate.
 */
export class PlayerController {
  readonly pos = new THREE.Vector3(0, 0, 0);
  readonly vel = new THREE.Vector3();

  height = PHYS.standHeight;
  grounded = false;
  sliding = false;
  slidingTimer = 0;
  wallRunning = false;
  wallSide = 0;
  wallTimer = 0;
  readonly wallNormal = new THREE.Vector2(0, 0);

  action: ScriptedAction | null = null;

  /** Camera / HUD feedback values. */
  airTime = 0;
  landImpact = 0;
  landingDip = 0;
  stepDistance = 0;

  dead = false;
  lastYaw = 0;
  /** Anything below this height counts as a fall. Set by the Game. */
  killY = -85;

  readonly physics: ParkourSystem;

  private coyote = 0;
  private jumpBuffer = 0;
  private jumpCut = false;
  private wasGrounded = true;
  private wallCooldown = 0;
  private wallKey: unknown = null;
  private wallBlocked = new Map<unknown, number>();
  private timeNow = 0;
  private bobPhase = 0;

  constructor(
    private world: CollisionWorld,
    private events: PlayerEvents = {},
  ) {
    this.physics = new ParkourSystem(world);
  }

  get speed(): number {
    return horizontalSpeed(this.vel);
  }

  get eyeHeight(): number {
    return this.height - 0.22;
  }

  /** Normalised bob phase, used by the camera for the subtle footfall sway. */
  get bob(): number {
    return this.bobPhase;
  }

  spawn(x: number, y: number, z: number, yaw = 0): void {
    this.pos.set(x, y + 0.02, z);
    this.vel.set(0, 0, 0);
    this.grounded = true;
    this.wasGrounded = true;
    this.sliding = false;
    this.slidingTimer = 0;
    this.height = PHYS.standHeight;
    this.wallRunning = false;
    this.wallSide = 0;
    this.wallTimer = 0;
    this.wallCooldown = 0;
    this.action = null;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.airTime = 0;
    this.landingDip = 0;
    this.jumpCut = false;
    this.wallBlocked.clear();
    this.wallKey = null;
    this.stepDistance = 0;
    this.bobPhase = 0;
    this.dead = false;
    this.lastYaw = yaw;
  }

  setLook(yaw: number, pitch: number): void {
    this.lastYaw = yaw;
    void pitch;
  }

  update(dt: number, input: InputFrame): void {
    this.timeNow += dt;
    this.lastYaw = input.yaw;
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.landingDip = Math.max(0, this.landingDip - dt * 5.5);

    if (this.action) {
      this.updateAction(dt);
      return;
    }

    // ---- input intent ------------------------------------------------
    const fx = -Math.sin(input.yaw);
    const fz = -Math.cos(input.yaw);
    const rx = Math.cos(input.yaw);
    const rz = -Math.sin(input.yaw);
    let wishX = fx * input.moveZ + rx * input.moveX;
    let wishZ = fz * input.moveZ + rz * input.moveX;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 1e-4) {
      wishX /= wishLen;
      wishZ /= wishLen;
    }
    const hasInput = wishLen > 0.05;

    if (input.jumpPressed) this.jumpBuffer = PHYS.jumpBufferTime;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    this.coyote = this.grounded ? PHYS.coyoteTime : Math.max(0, this.coyote - dt);

    // ---- slide / wall run --------------------------------------------
    this.updateSlide(dt, input);

    if (this.wallRunning) this.updateWallRun(dt, input);
    else this.tryStartWallRun(dt, input);

    // ---- jump ----------------------------------------------------------
    if (this.jumpBuffer > 0 && !this.wallRunning && (this.grounded || this.coyote > 0)) {
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.doJump();
    }

    // Variable jump height: cut the rise when the button is released early.
    if (!input.jumpHeld && !this.jumpCut && this.vel.y > 0.5) {
      this.vel.y *= PHYS.jumpCutFactor;
      this.jumpCut = true;
    }
    if (this.vel.y <= 0) this.jumpCut = false;

    // ---- vault / mantle --------------------------------------------------
    if (input.interactPressed || (input.jumpPressed && !this.grounded)) {
      const target = this.physics.findVaultTarget(this.pos, input.yaw, this.height, !this.grounded);
      if (target) {
        this.startAction(target, input.yaw);
        return;
      }
    } else if (!this.grounded && this.wallCooldown <= 0 && this.vel.y < 1.5) {
      const target = this.physics.findVaultTarget(this.pos, input.yaw, this.height, true);
      if (target && target.kind === 'mantle') {
        this.startAction(target, input.yaw);
        return;
      }
    }

    // ---- horizontal motion ------------------------------------------------
    if (this.wallRunning) {
      // velocity was set by updateWallRun
    } else if (this.sliding) {
      this.updateSlidingMovement(dt, wishX, wishZ, hasInput);
    } else if (this.grounded) {
      if (hasInput) {
        accelerate(
          this.vel,
          wishX,
          wishZ,
          input.sprint ? PHYS.sprintSpeed : PHYS.walkSpeed,
          PHYS.groundAccel,
          dt,
        );
        this.clampSprint();
      } else {
        applyFriction(this.vel, PHYS.groundFriction, dt);
      }
    } else if (hasInput) {
      accelerate(
        this.vel,
        wishX,
        wishZ,
        input.sprint ? PHYS.sprintSpeed : PHYS.walkSpeed,
        PHYS.airAccel,
        dt,
      );
      this.clampSprint();
    }

    // ---- gravity -----------------------------------------------------------
    if (!this.grounded) {
      this.airTime += dt;
      const g = this.wallRunning ? PHYS.wallRunGravity : PHYS.gravity;
      this.vel.y = Math.max(this.vel.y - g * dt, -55);
    } else {
      this.airTime = 0;
    }

    // ---- integrate + resolve ----------------------------------------------
    const res: MoveResult = integrate(this.world, this.pos, this.vel, PHYS.radius, this.height, dt);
    this.grounded = res.grounded;
    if (res.ceiling && this.vel.y > 0) this.vel.y = Math.min(this.vel.y, 0);

    this.postMove(dt, res);
  }

  // ---------------------------------------------------------------------
  // movement helpers
  // ---------------------------------------------------------------------

  private clampSprint(): void {
    const sp = this.speed;
    if (sp > PHYS.sprintSpeed) {
      const s = PHYS.sprintSpeed / sp;
      this.vel.x *= s;
      this.vel.z *= s;
    }
  }

  private updateSlide(dt: number, input: InputFrame): void {
    if (!this.sliding) {
      if (!input.slide || !this.grounded || this.speed < 4.2) return;
      if (this.canStand() === false) return;
      this.sliding = true;
      this.slidingTimer = 0;
      const speed = this.speed;
      const boosted = Math.min(speed * PHYS.slideSpeedBoost, PHYS.sprintSpeed * 1.14);
      const inv = boosted / Math.max(speed, 0.001);
      this.vel.x *= inv;
      this.vel.z *= inv;
      this.wallRunning = false;
      this.events.onSlideStart?.();
      return;
    }

    this.slidingTimer += dt;
    this.height = THREE.MathUtils.damp(this.height, PHYS.slideHeight, 16, dt);

    const speed = this.speed;
    if (!input.slide || speed < PHYS.slideMinSpeed || this.slidingTimer > 2.4) {
      if (this.canStand()) {
        this.endSlide();
      }
    }
  }

  private updateSlidingMovement(dt: number, wishX: number, wishZ: number, hasInput: boolean): void {
    if (this.grounded) applyFriction(this.vel, PHYS.slideFrictionLow * 0.55, dt);

    const speed = this.speed;
    if (hasInput && speed > 0.4) {
      // steer gently; a slide should not allow free 90 degree turns
      const dirX = this.vel.x / speed;
      const dirZ = this.vel.z / speed;
      const turn = Math.min(1, 2.2 * dt);
      let nx = THREE.MathUtils.lerp(dirX, wishX, turn);
      let nz = THREE.MathUtils.lerp(dirZ, wishZ, turn);
      const len = Math.hypot(nx, nz) || 1;
      nx /= len;
      nz /= len;
      this.vel.x = nx * speed;
      this.vel.z = nz * speed;
    } else if (hasInput && this.grounded) {
      // allow crawling out from under low geometry at low speed
      accelerate(this.vel, wishX, wishZ, PHYS.walkSpeed, PHYS.groundAccel * 0.7, dt);
    }
  }

  private canStand(): boolean {
    const r = PHYS.radius;
    return !this.world.overlaps(
      this.pos.x - r + 0.02,
      this.pos.y + 0.05,
      this.pos.z - r + 0.02,
      this.pos.x + r - 0.02,
      this.pos.y + PHYS.standHeight - 0.02,
      this.pos.z + r - 0.02,
    );
  }

  private endSlide(): void {
    this.sliding = false;
    this.slidingTimer = 0;
    this.height = PHYS.standHeight;
  }

  private doJump(): void {
    this.vel.y = PHYS.jumpVelocity;
    this.grounded = false;
    this.jumpCut = false;
    if (this.sliding) {
      const sp = this.speed;
      if (sp > 0.01) {
        const keep = Math.max(sp, PHYS.sprintSpeed * 0.9);
        const s = keep / sp;
        this.vel.x *= s;
        this.vel.z *= s;
      }
      if (this.canStand()) this.endSlide();
    }
    this.airTime = 0;
    this.events.onJump?.();
  }

  private tryStartWallRun(dt: number, input: InputFrame): void {
    void dt;
    if (this.grounded || this.wallRunning || this.wallCooldown > 0) return;
    if (this.airTime < 0.07) return;
    if (this.speed < 6.0 || this.vel.y < -16) return;
    if (this.sliding) return;

    const cand = this.physics.findWall(this.pos, input.yaw, this.height, this.vel.x, this.vel.z);
    if (!cand) return;

    const blockedUntil = this.wallBlocked.get(cand.box);
    if (blockedUntil !== undefined && this.timeNow < blockedUntil) return;

    this.beginWallRun(cand);
  }

  private beginWallRun(cand: WallCandidate): void {
    this.wallRunning = true;
    this.wallSide = cand.side;
    this.wallTimer = 0;
    this.wallKey = cand.box;
    this.wallNormal.set(cand.nx, cand.nz);
    this.sliding = false;
    this.height = PHYS.standHeight;

    this.vel.x = cand.tx * PHYS.wallRunSpeed;
    this.vel.z = cand.tz * PHYS.wallRunSpeed;
    // Cap the upward kick so jumping into a wall run does not launch the player.
    this.vel.y = THREE.MathUtils.clamp(this.vel.y * 0.3, 0.5, PHYS.wallRunUpKick);
    this.jumpCut = true;
    this.events.onWallRunStart?.();
  }

  private updateWallRun(dt: number, input: InputFrame): void {
    this.wallTimer += dt;

    const cand = this.physics.findWall(this.pos, input.yaw, this.height, this.vel.x, this.vel.z);
    if (!cand || cand.box !== this.wallKey || this.wallTimer > PHYS.wallRunMaxTime) {
      this.endWallRun(true);
      return;
    }

    // Hug the wall and travel along it. Gravity is heavily reduced.
    this.vel.x = cand.tx * PHYS.wallRunSpeed - cand.nx * 1.8;
    this.vel.z = cand.tz * PHYS.wallRunSpeed - cand.nz * 1.8;
    this.vel.y -= PHYS.wallRunGravity * dt;
    this.vel.y = Math.max(this.vel.y, -1.8);
    this.wallNormal.set(cand.nx, cand.nz);

    if (this.jumpBuffer > 0) {
      this.jumpBuffer = 0;
      this.endWallRun(false);
      this.vel.x = cand.tx * PHYS.wallRunSpeed * 0.95 + cand.nx * PHYS.wallJumpOut;
      this.vel.z = cand.tz * PHYS.wallRunSpeed * 0.95 + cand.nz * PHYS.wallJumpOut;
      this.vel.y = PHYS.wallJumpUp;
      this.jumpCut = false;
      this.airTime = 0;
      this.events.onWallJump?.();
    }
  }

  private endWallRun(blockSameWall: boolean): void {
    if (!this.wallRunning) return;
    this.wallRunning = false;
    this.wallSide = 0;
    this.wallCooldown = PHYS.wallRunCooldown;
    if (blockSameWall) {
      if (this.wallKey) this.wallBlocked.set(this.wallKey, this.timeNow + 0.7);
      this.vel.y = Math.min(this.vel.y, 1.0);
    }
  }

  private postMove(dt: number, res: MoveResult): void {
    if (this.wallRunning && this.grounded) this.endWallRun(false);

    if (this.grounded && this.vel.y <= 0.01) {
      if (!this.wasGrounded) this.onLanded(res.impactVy);
      this.wasGrounded = true;
    } else {
      this.wasGrounded = false;
    }

    // footfall phase, advanced by distance so bob speed matches movement
    if (this.grounded && !this.sliding) {
      const speed = this.speed;
      this.bobPhase += speed * dt * 1.35;
      this.stepDistance += speed * dt;
      const stride = 1.9 + speed * 0.05;
      if (this.stepDistance > stride) {
        this.stepDistance = 0;
        this.events.onStep?.(speed);
      }
    } else if (this.sliding) {
      this.bobPhase += this.speed * dt * 0.4;
    }

    if (this.pos.y < this.killY) {
      if (!this.dead) {
        this.dead = true;
        this.events.onDeath?.();
      }
    }
  }

  private onLanded(impactVy: number): void {
    const impact = Math.abs(impactVy);
    this.landImpact = impact;
    if (impact > 4.5) {
      this.landingDip = Math.min(0.18, impact * 0.009);
      applyFriction(this.vel, PHYS.landingFriction * 0.1, 1);
      this.events.onLand?.(impact);
    } else if (impact > 1.5) {
      this.landingDip = 0.025;
    }
  }

  // ---------------------------------------------------------------------
  // scripted actions (vault / mantle)
  // ---------------------------------------------------------------------

  private startAction(target: VaultTarget, yaw: number): void {
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    this.action = {
      kind: target.kind,
      t: 0,
      duration: target.duration,
      from: this.pos.clone(),
      to: target.to.clone(),
      arc: target.arc,
      speed: Math.max(this.speed, 6.0),
      fx,
      fz,
    };
    this.sliding = false;
    this.height = PHYS.standHeight;
    if (this.wallRunning) this.endWallRun(false);
    this.vel.set(0, 0, 0);
    this.jumpBuffer = 0;
    if (target.kind === 'vault') this.events.onVault?.();
    else this.events.onMantle?.();
  }

  private updateAction(dt: number): void {
    const a = this.action!;
    a.t += dt;
    const raw = Math.min(1, a.t / a.duration);
    const eased = raw * raw * (3 - 2 * raw);

    this.pos.x = THREE.MathUtils.lerp(a.from.x, a.to.x, eased);
    this.pos.z = THREE.MathUtils.lerp(a.from.z, a.to.z, eased);
    this.pos.y = THREE.MathUtils.lerp(a.from.y, a.to.y, eased) + Math.sin(Math.PI * raw) * a.arc;

    if (raw >= 1) {
      this.pos.copy(a.to);
      this.vel.x = a.fx * a.speed;
      this.vel.z = a.fz * a.speed;
      this.vel.y = 0;
      this.grounded = true;
      this.wasGrounded = true;
      this.action = null;
      this.height = PHYS.standHeight;
    }
  }

  /** -1..1 wall-run camera roll (0 when not wall running). */
  get wallTilt(): number {
    return this.wallRunning ? this.wallSide * 0.16 : 0;
  }

  /** True while a vault or mantle animation owns the player. */
  get scripted(): boolean {
    return this.action !== null;
  }

  /** 0..1 progress of the current scripted action (for camera feedback). */
  get actionProgress(): number {
    if (!this.action) return 0;
    return Math.min(1, this.action.t / this.action.duration);
  }
}
