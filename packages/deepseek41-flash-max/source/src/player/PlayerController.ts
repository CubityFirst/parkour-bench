import * as THREE from 'three';
import type { Collider, CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics, type MoveResult } from './PlayerPhysics';
import { clamp, damp, smoothstep } from '../utils/math';

export const PLAYER = {
  radius: 0.36,
  standHeight: 1.78,
  crouchHeight: 0.92,
  eyeStand: 1.62,
  eyeCrouch: 0.78,
  walkSpeed: 6.6,
  sprintSpeed: 11.2,
  crouchSpeed: 3.3,
  groundAcceleration: 62,
  airAcceleration: 16,
  groundFriction: 26,
  slideFriction: 3.3,
  slideBoost: 1.13,
  slideMaxSpeed: 13.2,
  slideMinTime: 0.22,
  slideMaxTime: 1.12,
  gravity: 24.5,
  jumpSpeed: 8.6,
  jumpCut: 0.52,
  coyoteTime: 0.12,
  jumpBufferTime: 0.13,
  maxFallSpeed: 46,
  wallRunDuration: 1.65,
  wallRunGravity: 1.7,
  wallRunMinSpeed: 5.2,
  wallRunSpeed: 10.6,
  wallRunMaxSpeed: 13.2,
  wallRunReach: 0.82,
  wallJumpUp: 8.1,
  wallJumpAway: 6.2,
  wallRunCooldown: 0.52,
  maxWallChain: 2,
  vaultDuration: 0.4,
  vaultReach: 1.9,
  vaultMaxRise: 1.35,
  mantleDuration: 0.42,
  mantleMinRise: 0.3,
  mantleMaxRise: 1.6,
} as const;

export interface PlayerInput {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  crouch: boolean;
  crouchPressed: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  interactPressed: boolean;
}

export type PlayerMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

export interface PlayerEvent {
  type:
    | 'jump'
    | 'land'
    | 'slide'
    | 'wallrun'
    | 'walljump'
    | 'vault'
    | 'mantle'
    | 'step'
    | 'respawn';
  strength?: number;
}

export interface WallInfo {
  collider: Collider;
  normalX: number;
  normalZ: number;
  gap: number;
}

interface VaultState {
  time: number;
  duration: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  peak: number;
  dirX: number;
  dirZ: number;
  speed: number;
}

interface MantleState {
  time: number;
  duration: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
}

export interface VaultTarget {
  collider: Collider;
  end: THREE.Vector3;
  peak: number;
}

/**
 * The complete first-person movement model: run, sprint, jump with coyote time
 * and buffering, slide, wall run, vault and ledge mantle.
 *
 * All of it runs on a fixed timestep driven by Game so behavior is identical at
 * 60, 120 or 144 Hz.
 */
export class PlayerController {
  readonly position = new THREE.Vector3(0, 30.02, 65);
  readonly velocity = new THREE.Vector3();
  yaw = 0;
  pitch = 0;

  height: number = PLAYER.standHeight;
  mode: PlayerMode = 'air';
  grounded = false;

  speed = 0;
  landKick = 0;
  jumpKick = 0;
  vaultProgress = 0;
  mantleProgress = 0;
  wallOnRight = false;
  wallRunning = false;
  sliding = false;
  airTime = 0;
  slideTimer = 0;

  /** Events since the last drain. Game turns these into sound + camera feedback. */
  readonly events: PlayerEvent[] = [];

  private readonly physics: PlayerPhysics;
  private readonly moveResult: MoveResult = {
    grounded: false,
    ceiling: false,
    wall: null,
    wallNormalX: 0,
    wallNormalZ: 0,
    impactSpeed: 0,
    ground: null,
  };

  private coyote = 0;
  private jumpBuffer = 0;
  private jumpBufferConsumed = false;
  private jumpCut = false;
  private wallCooldown = 0;
  private wallChain = 0;
  private wallTimer = 0;
  private wallSpeed = 0;
  private wallDirX = 0;
  private wallDirZ = 1;
  private wallNormalX = 0;
  private wallNormalZ = 0;
  private wallCollider: Collider | null = null;
  private lastWall: WallInfo | null = null;
  private lastWallTimer = 10;
  private vault: VaultState | null = null;
  private mantle: MantleState | null = null;
  private stepAccumulator = 0;

  constructor(private readonly world: CollisionWorld) {
    this.physics = new PlayerPhysics(world);
  }

  get isCrouched(): boolean {
    return this.height < PLAYER.standHeight - 0.01;
  }

  get isWallRunning(): boolean {
    return this.mode === 'wallrun';
  }

  get isSliding(): boolean {
    return this.mode === 'slide';
  }

  get eyeHeight(): number {
    const t = clamp(
      (this.height - PLAYER.crouchHeight) / (PLAYER.standHeight - PLAYER.crouchHeight),
      0,
      1,
    );
    return PLAYER.eyeCrouch + (PLAYER.eyeStand - PLAYER.eyeCrouch) * t;
  }

  get forwardX(): number {
    return -Math.sin(this.yaw);
  }

  get forwardZ(): number {
    return -Math.cos(this.yaw);
  }

  get rightX(): number {
    return Math.cos(this.yaw);
  }

  get rightZ(): number {
    return -Math.sin(this.yaw);
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  reset(position: THREE.Vector3, yaw: number): void {
    this.position.copy(position);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.height = PLAYER.standHeight;
    this.mode = 'air';
    this.grounded = false;
    this.speed = 0;
    this.landKick = 0;
    this.jumpKick = 0;
    this.vaultProgress = 0;
    this.mantleProgress = 0;
    this.wallOnRight = false;
    this.wallRunning = false;
    this.sliding = false;
    this.airTime = 0;
    this.slideTimer = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpBufferConsumed = false;
    this.jumpCut = false;
    this.wallCooldown = 0;
    this.wallChain = 0;
    this.wallTimer = 0;
    this.wallSpeed = 0;
    this.wallCollider = null;
    this.lastWall = null;
    this.lastWallTimer = 10;
    this.vault = null;
    this.mantle = null;
    this.stepAccumulator = 0;
    this.events.length = 0;
  }

  look(deltaX: number, deltaY: number, sensitivity: number): void {
    const scale = 0.0022 * sensitivity;
    this.yaw -= deltaX * scale;
    this.pitch = clamp(this.pitch - deltaY * scale, -1.52, 1.52);
  }

  setLook(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = clamp(pitch, -1.52, 1.52);
  }

  drainEvents(): PlayerEvent[] {
    if (!this.events.length) return [];
    const events = this.events.slice();
    this.events.length = 0;
    return events;
  }

  /** Fixed-step simulation entry point. */
  update(dt: number, input: PlayerInput): void {
    this.landKick = damp(this.landKick, 0, 7, dt);
    this.jumpKick = damp(this.jumpKick, 0, 8, dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.lastWallTimer += dt;

    if (this.mode === 'vault') {
      this.updateVault(dt);
      return;
    }
    if (this.mode === 'mantle') {
      this.updateMantle(dt);
      return;
    }

    const wasGrounded = this.grounded;

    // Coyote time is refreshed every tick that starts on solid ground.
    this.coyote = wasGrounded ? PLAYER.coyoteTime : Math.max(0, this.coyote - dt);
    if (input.jumpPressed) this.jumpBuffer = PLAYER.jumpBufferTime;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    this.updateStance(dt, input, wasGrounded);

    if (input.interactPressed && this.mode !== 'wallrun') {
      if (this.tryVault()) return;
    }

    if (this.jumpBuffer > 0) {
      if (this.mode !== 'wallrun' && (this.grounded || this.coyote > 0)) {
        this.performJump();
      }
    }
    this.jumpBufferConsumed = this.jumpBuffer <= 0;

    if (!this.grounded && this.mode === 'air' && input.forward && this.wallCooldown <= 0) {
      this.tryStartWallRun(input);
    }

    if (this.mode === 'wallrun') {
      if (this.jumpBuffer > 0 && this.wallTimer > 0.08) {
        this.wallJump();
      } else {
        this.wallTimer += dt;
        if (this.wallTimer > PLAYER.wallRunDuration) {
          this.endWallRun();
        } else {
          const wall = this.findWall();
          if (!wall || wall.collider !== this.wallCollider) {
            this.endWallRun();
          } else {
            this.continueWallRun(wall, dt);
          }
        }
      }
    }

    const wish = this.getWishDirection(input);

    if (this.mode === 'wallrun') {
      this.velocity.y = Math.max(this.velocity.y - PLAYER.wallRunGravity * dt, -7);
    } else {
      if (this.grounded) {
        if (this.mode === 'slide') {
          this.applyFriction(PLAYER.slideFriction, dt);
          if (wish.lengthSq() > 0) {
            // Small amount of steering, but the slide never accelerates.
            this.velocity.x += wish.x * 2.2 * dt;
            this.velocity.z += wish.y * 2.2 * dt;
          }
        } else if (wish.lengthSq() > 0) {
          const target = this.isCrouched
            ? PLAYER.crouchSpeed
            : input.sprint
              ? PLAYER.sprintSpeed
              : PLAYER.walkSpeed;
          this.accelerate(wish, target, PLAYER.groundAcceleration, dt);
        } else {
          this.applyFriction(PLAYER.groundFriction, dt);
        }
      } else if (wish.lengthSq() > 0) {
        const target = this.isCrouched
          ? PLAYER.crouchSpeed
          : input.sprint
            ? PLAYER.sprintSpeed
            : PLAYER.walkSpeed;
        this.accelerate(wish, target, PLAYER.airAcceleration, dt);
      }

      this.velocity.y = Math.max(this.velocity.y - PLAYER.gravity * dt, -PLAYER.maxFallSpeed);
    }

    // Variable jump height: releasing early bleeds upward speed once.
    if (
      !this.jumpCut &&
      this.jumpKick > 0.35 &&
      !input.jumpHeld &&
      this.mode === 'air' &&
      this.velocity.y > 0
    ) {
      this.velocity.y *= PLAYER.jumpCut;
      this.jumpCut = true;
    }

    const vyBeforeMove = this.velocity.y;
    this.physics.move(
      this.position,
      this.velocity,
      PLAYER.radius,
      this.height,
      dt,
      this.moveResult,
    );

    this.speed = this.horizontalSpeed;
    this.grounded = this.moveResult.grounded;

    if (this.moveResult.wall && this.moveResult.wall.maxY > this.position.y + 0.65) {
      this.lastWall = {
        collider: this.moveResult.wall,
        normalX: this.moveResult.wallNormalX,
        normalZ: this.moveResult.wallNormalZ,
        gap: 0,
      };
      this.lastWallTimer = 0;
    }

    if (this.grounded) {
      this.airTime = 0;
      this.coyote = PLAYER.coyoteTime;
      this.wallChain = 0;
    } else {
      this.airTime += dt;
    }

    if (this.mode === 'wallrun' && this.grounded) {
      this.endWallRun();
    }

    if (!wasGrounded && this.grounded) {
      const impact = Math.max(this.moveResult.impactSpeed, Math.max(0, -vyBeforeMove));
      this.onLand(impact, input);
    } else if (this.grounded && this.mode !== 'ground' && this.mode !== 'slide') {
      this.mode = 'ground';
    }

    // Leaving a rooftop without jumping must still transition into the air
    // state, otherwise wall runs, coyote time and air control never engage.
    if (!this.grounded && (this.mode === 'ground' || this.mode === 'slide')) {
      this.mode = 'air';
    }

    // Wall-run attachment can also be left/right when jumping close to a wall.
    if (!this.grounded && this.mode === 'air' && this.airTime > 0.04 && this.wallCooldown <= 0) {
      if (this.tryMantle(input)) return;
    }

    this.updateFootsteps(dt);

    if (this.mode === 'wallrun') {
      this.wallRunning = true;
      this.sliding = false;
    } else {
      this.wallRunning = false;
      this.sliding = this.mode === 'slide';
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Stance                                                           */
  /* ---------------------------------------------------------------- */

  private updateStance(dt: number, input: PlayerInput, wasGrounded: boolean): void {
    if (wasGrounded) {
      if (this.mode === 'slide') {
        this.slideTimer += dt;

        const mustStop =
          this.slideTimer > PLAYER.slideMaxTime || this.horizontalSpeed < 2.9;
        if (mustStop) {
          if (input.crouch && this.slideTimer <= PLAYER.slideMaxTime && this.canStand()) {
            this.height = PLAYER.crouchHeight;
            this.mode = 'ground';
            this.limitHorizontalSpeed(5.0);
          } else if (!input.crouch && this.canStand()) {
            this.finishSlide();
          } else {
            this.height = PLAYER.crouchHeight;
            this.mode = 'ground';
            this.limitHorizontalSpeed(5.0);
          }
        } else if (!input.crouch && this.slideTimer > PLAYER.slideMinTime && this.canStand()) {
          this.finishSlide();
        }
      } else {
        if (
          input.crouchPressed &&
          !this.isCrouched &&
          this.horizontalSpeed > 4.2 &&
          this.canStand()
        ) {
          this.startSlide();
        } else if (input.crouch) {
          if (!this.isCrouched) {
            this.height = PLAYER.crouchHeight;
          }
        } else if (this.isCrouched) {
          if (this.canStand()) {
            this.height = PLAYER.standHeight;
          }
        }
      }
    } else {
      if (this.mode === 'slide') this.mode = 'air';
      if (!input.crouch && this.isCrouched && this.canStand()) {
        this.height = PLAYER.standHeight;
      }
    }
  }

  private startSlide(): void {
    if (!this.grounded) return;
    this.mode = 'slide';
    this.sliding = true;
    this.height = PLAYER.crouchHeight;
    this.slideTimer = 0;
    this.velocity.x = clamp(this.velocity.x * PLAYER.slideBoost, -PLAYER.slideMaxSpeed, PLAYER.slideMaxSpeed);
    this.velocity.z = clamp(this.velocity.z * PLAYER.slideBoost, -PLAYER.slideMaxSpeed, PLAYER.slideMaxSpeed);
    this.events.push({ type: 'slide' });
  }

  private finishSlide(): void {
    this.mode = 'ground';
    this.sliding = false;
    this.height = PLAYER.standHeight;
  }

  private performJump(): void {
    if (this.isCrouched && !this.canStand()) return;
    const sliding = this.mode === 'slide';
    if (sliding) {
      this.velocity.x = clamp(this.velocity.x * 1.03, -PLAYER.slideMaxSpeed, PLAYER.slideMaxSpeed);
      this.velocity.z = clamp(this.velocity.z * 1.03, -PLAYER.slideMaxSpeed, PLAYER.slideMaxSpeed);
    }
    this.height = PLAYER.standHeight;
    this.mode = 'air';
    this.grounded = false;
    this.velocity.y = PLAYER.jumpSpeed;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCut = false;
    this.jumpKick = 1;
    this.sliding = false;
    this.wallChain = 0;
    this.events.push({ type: 'jump' });
  }

  private onLand(impact: number, input: PlayerInput): void {
    const strength = clamp(impact / 16, 0.05, 1);
    this.events.push({ type: 'land', strength });
    this.landKick = Math.max(this.landKick, strength);
    this.mode = 'ground';
    this.wallRunning = false;
    this.sliding = false;
    this.wallChain = 0;
    this.wallCollider = null;
    this.lastWall = null;
    this.lastWallTimer = 10;

    if (input.crouch && this.horizontalSpeed > 4.2 && input.crouchPressed) {
      this.startSlide();
    } else if (!input.crouch && this.isCrouched && this.canStand()) {
      this.height = PLAYER.standHeight;
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Motion helpers                                                   */
  /* ---------------------------------------------------------------- */

  private getWishDirection(input: PlayerInput): THREE.Vector2 {
    const f = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
    const s = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (f === 0 && s === 0) return new THREE.Vector2();
    const x = this.forwardX * f + this.rightX * s;
    const z = this.forwardZ * f + this.rightZ * s;
    const length = Math.hypot(x, z);
    return new THREE.Vector2(x / length, z / length);
  }

  private accelerate(wish: THREE.Vector2, targetSpeed: number, acceleration: number, dt: number): void {
    const current = this.velocity.x * wish.x + this.velocity.z * wish.y;
    // Never drag the player back down to walking speed with air/ground input;
    // acceleration only adds speed when below the requested target.
    if (current >= targetSpeed) return;
    const add = Math.min(acceleration * dt, targetSpeed - current);
    this.velocity.x += wish.x * add;
    this.velocity.z += wish.y * add;
  }

  private applyFriction(friction: number, dt: number): void {
    const speed = this.horizontalSpeed;
    if (speed <= 0.0001) {
      this.velocity.x = 0;
      this.velocity.z = 0;
      return;
    }
    const drop = Math.min(speed, friction * dt);
    const scale = (speed - drop) / speed;
    this.velocity.x *= scale;
    this.velocity.z *= scale;
  }

  private limitHorizontalSpeed(max: number): void {
    const speed = this.horizontalSpeed;
    if (speed > max) {
      const scale = max / speed;
      this.velocity.x *= scale;
      this.velocity.z *= scale;
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Wall running                                                     */
  /* ---------------------------------------------------------------- */

  findWall(): WallInfo | null {
    const r = PLAYER.radius;
    const feet = this.position.y;
    const palms = feet + 1.25;
    let best: WallInfo | null = null;

    for (const box of this.world.boxes) {
      if (!box.canWallRun) continue;
      if (box.maxY < feet + 1.28) continue;
      if (box.minY > feet + 0.7) continue;
      if (box.maxY < palms) continue;

      const zOverlap = Math.min(this.position.z + r, box.maxZ) - Math.max(this.position.z - r, box.minZ);
      const xOverlap = Math.min(this.position.x + r, box.maxX) - Math.max(this.position.x - r, box.minX);

      if (zOverlap > 0.12) {
        const rightGap = box.minX - (this.position.x + r);
        if (rightGap >= -0.04 && rightGap <= PLAYER.wallRunReach) {
          if (!best || rightGap < best.gap) {
            best = { collider: box, normalX: -1, normalZ: 0, gap: Math.max(0, rightGap) };
          }
        }
        const leftGap = this.position.x - r - box.maxX;
        if (leftGap >= -0.04 && leftGap <= PLAYER.wallRunReach) {
          if (!best || leftGap < best.gap) {
            best = { collider: box, normalX: 1, normalZ: 0, gap: Math.max(0, leftGap) };
          }
        }
      }

      if (xOverlap > 0.12) {
        const frontGap = box.minZ - (this.position.z + r);
        if (frontGap >= -0.04 && frontGap <= PLAYER.wallRunReach) {
          if (!best || frontGap < best.gap) {
            best = { collider: box, normalX: 0, normalZ: -1, gap: Math.max(0, frontGap) };
          }
        }
        const backGap = this.position.z - r - box.maxZ;
        if (backGap >= -0.04 && backGap <= PLAYER.wallRunReach) {
          if (!best || backGap < best.gap) {
            best = { collider: box, normalX: 0, normalZ: 1, gap: Math.max(0, backGap) };
          }
        }
      }
    }

    return best;
  }

  private tryStartWallRun(input: PlayerInput): void {
    if (!input.forward) return;
    if (this.wallChain >= PLAYER.maxWallChain) return;
    const speed = this.horizontalSpeed;
    if (speed < PLAYER.wallRunMinSpeed) return;

    const wall = this.findWall();
    if (!wall) return;

    const tx = wall.normalX !== 0 ? 0 : 1;
    const tz = wall.normalX !== 0 ? 1 : 0;
    let dirX = tx;
    let dirZ = tz;
    let bestDot = this.velocity.x * tx + this.velocity.z * tz;
    if (bestDot < 0) {
      dirX = -tx;
      dirZ = -tz;
      bestDot = -bestDot;
    }
    if (bestDot < 2.4) return;

    this.mode = 'wallrun';
    this.wallRunning = true;
    this.sliding = false;
    this.wallTimer = 0;
    this.wallSpeed = clamp(Math.max(speed, PLAYER.wallRunSpeed), PLAYER.wallRunSpeed, PLAYER.wallRunMaxSpeed);
    this.wallDirX = dirX;
    this.wallDirZ = dirZ;
    this.wallNormalX = wall.normalX;
    this.wallNormalZ = wall.normalZ;
    this.wallCollider = wall.collider;
    this.lastWall = wall;
    this.lastWallTimer = 0;
    this.wallChain += 1;
    this.wallOnRight =
      wall.normalX * this.rightX + wall.normalZ * this.rightZ < 0;
    this.jumpCut = true;

    this.velocity.set(
      dirX * this.wallSpeed - wall.normalX * 1.0,
      Math.min(Math.max(this.velocity.y * 0.15, 1.35), 2.0),
      dirZ * this.wallSpeed - wall.normalZ * 1.0,
    );
    this.events.push({ type: 'wallrun' });
  }

  private continueWallRun(wall: WallInfo, dt: number): void {
    this.wallSpeed = Math.max(PLAYER.wallRunSpeed, this.wallSpeed - 0.7 * dt);
    this.wallNormalX = wall.normalX;
    this.wallNormalZ = wall.normalZ;
    this.wallCollider = wall.collider;
    this.lastWall = wall;
    this.lastWallTimer = 0;
    this.wallOnRight = wall.normalX * this.rightX + wall.normalZ * this.rightZ < 0;
    this.velocity.x = this.wallDirX * this.wallSpeed - wall.normalX * 1.8;
    this.velocity.z = this.wallDirZ * this.wallSpeed - wall.normalZ * 1.8;
  }

  private endWallRun(): void {
    this.mode = 'air';
    this.wallRunning = false;
    this.wallCooldown = PLAYER.wallRunCooldown;
    this.wallTimer = 0;
    this.wallCollider = null;
    this.velocity.x += this.wallNormalX * 1.2;
    this.velocity.z += this.wallNormalZ * 1.2;
  }

  private wallJump(): void {
    const along = Math.max(this.wallSpeed, PLAYER.wallRunSpeed);
    this.mode = 'air';
    this.grounded = false;
    this.wallRunning = false;
    this.sliding = false;
    this.wallCooldown = PLAYER.wallRunCooldown;
    this.wallTimer = 0;
    this.wallCollider = null;
    this.velocity.set(
      this.wallDirX * along + this.wallNormalX * PLAYER.wallJumpAway,
      PLAYER.wallJumpUp,
      this.wallDirZ * along + this.wallNormalZ * PLAYER.wallJumpAway,
    );
    this.jumpBuffer = 0;
    this.jumpCut = false;
    this.jumpKick = 1;
    this.landKick = 0;
    this.events.push({ type: 'walljump' });
  }

  /* ---------------------------------------------------------------- */
  /*  Vaulting                                                         */
  /* ---------------------------------------------------------------- */

  /** Used by the HUD to show the contextual E prompt. */
  findVaultTarget(): VaultTarget | null {
    if (this.mode === 'vault' || this.mode === 'mantle' || this.mode === 'wallrun') return null;
    const dirX = this.forwardX;
    const dirZ = this.forwardZ;
    const origin = { x: this.position.x, y: this.position.y + 0.6, z: this.position.z };
    const hit = this.world.raycast(origin, { x: dirX, y: 0, z: dirZ }, PLAYER.vaultReach);
    if (!hit) return null;

    const box = hit.collider;
    const rise = box.maxY - this.position.y;
    if (rise < 0.38 || rise > PLAYER.vaultMaxRise) return null;
    if (box.maxZ - box.minZ > 30 || box.maxX - box.minX > 30) return null;

    const r = PLAYER.radius;
    // Search just past the obstacle for a point that has roof-height support.
    for (let extra = 0.75; extra <= 3.5; extra += 0.22) {
      const tx = this.position.x + dirX * (hit.distance + extra);
      const tz = this.position.z + dirZ * (hit.distance + extra);
      const support = this.world.supportHeightAt(tx, tz, box.maxY + 0.4, r * 0.75);
      if (support === null) continue;
      if (Math.abs(support - this.position.y) > 0.45) continue;

      const blocked = this.world.overlaps(
        tx - r + 0.03,
        support + 0.06,
        tz - r + 0.03,
        tx + r - 0.03,
        support + PLAYER.standHeight - 0.06,
        tz + r - 0.03,
      );
      if (blocked) continue;

      return {
        collider: box,
        end: new THREE.Vector3(tx, support + 0.01, tz),
        peak: Math.max(0.42, box.maxY - Math.min(this.position.y, support) + 0.35),
      };
    }
    return null;
  }

  private tryVault(): boolean {
    if (!this.canStand() && this.isCrouched) return false;
    const target = this.findVaultTarget();
    if (!target) return false;

    this.height = PLAYER.standHeight;
    this.mode = 'vault';
    this.grounded = false;
    this.wallRunning = false;
    this.sliding = false;
    this.vault = {
      time: 0,
      duration: PLAYER.vaultDuration,
      start: this.position.clone(),
      end: target.end.clone(),
      peak: target.peak,
      dirX: this.forwardX,
      dirZ: this.forwardZ,
      speed: Math.max(this.horizontalSpeed, 6.2),
    };
    this.velocity.set(0, 0, 0);
    this.events.push({ type: 'vault' });
    this.vaultProgress = 0;
    return true;
  }

  private updateVault(dt: number): void {
    const vault = this.vault;
    if (!vault) {
      this.mode = 'air';
      return;
    }
    vault.time += dt;
    const t = clamp(vault.time / vault.duration, 0, 1);
    const eased = smoothstep(t);
    this.position.x = vault.start.x + (vault.end.x - vault.start.x) * eased;
    this.position.z = vault.start.z + (vault.end.z - vault.start.z) * eased;
    this.position.y =
      vault.start.y + (vault.end.y - vault.start.y) * eased + Math.sin(Math.PI * t) * vault.peak;
    this.vaultProgress = t;
    this.speed = vault.speed;
    this.grounded = false;

    if (t >= 1) {
      this.position.copy(vault.end);
      this.velocity.set(vault.dirX * vault.speed, 0, vault.dirZ * vault.speed);
      this.mode = 'ground';
      this.grounded = true;
      this.height = PLAYER.standHeight;
      this.vault = null;
      this.vaultProgress = 0;
      this.coyote = PLAYER.coyoteTime;
      this.jumpKick = 0.35;
      this.events.push({ type: 'land', strength: 0.12 });
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Ledges                                                           */
  /* ---------------------------------------------------------------- */

  private tryMantle(input: PlayerInput): boolean {
    if (!input.forward) return false;
    if (!this.lastWall || this.lastWallTimer > 0.24) return false;
    if (this.velocity.y > 3.2) return false;

    const box = this.lastWall.collider;
    const rise = box.maxY - this.position.y;
    if (rise < PLAYER.mantleMinRise || rise > PLAYER.mantleMaxRise) return false;

    const inX = -this.lastWall.normalX;
    const inZ = -this.lastWall.normalZ;
    const r = PLAYER.radius;
    const tx = this.position.x + inX * (r + 0.42);
    const tz = this.position.z + inZ * (r + 0.42);
    const targetY = box.maxY + 0.01;

    const support = this.world.supportHeightAt(tx, tz, box.maxY + 0.2, r * 0.8);
    if (support === null || Math.abs(support - box.maxY) > 0.25) return false;

    const blocked = this.world.overlaps(
      tx - r + 0.03,
      targetY + 0.05,
      tz - r + 0.03,
      tx + r - 0.03,
      targetY + PLAYER.standHeight - 0.06,
      tz + r - 0.03,
    );
    if (blocked) return false;

    this.mode = 'mantle';
    this.grounded = false;
    this.height = PLAYER.standHeight;
    this.velocity.set(0, 0, 0);
    this.mantle = {
      time: 0,
      duration: PLAYER.mantleDuration,
      start: this.position.clone(),
      end: new THREE.Vector3(tx, targetY, tz),
    };
    this.mantleProgress = 0;
    this.events.push({ type: 'mantle' });
    return true;
  }

  private updateMantle(dt: number): void {
    const mantle = this.mantle;
    if (!mantle) {
      this.mode = 'air';
      return;
    }
    mantle.time += dt;
    const t = clamp(mantle.time / mantle.duration, 0, 1);
    const riseT = smoothstep(Math.min(1, t * 1.55));
    const moveT = smoothstep(clamp((t - 0.22) / 0.78, 0, 1));
    this.position.x = mantle.start.x + (mantle.end.x - mantle.start.x) * moveT;
    this.position.z = mantle.start.z + (mantle.end.z - mantle.start.z) * moveT;
    this.position.y =
      mantle.start.y + (mantle.end.y - mantle.start.y) * riseT + Math.sin(Math.PI * t) * 0.05;
    this.mantleProgress = t;
    this.grounded = false;

    if (t >= 1) {
      this.position.copy(mantle.end);
      this.velocity.set(0, 0, 0);
      this.mode = 'ground';
      this.grounded = true;
      this.height = PLAYER.standHeight;
      this.mantle = null;
      this.mantleProgress = 0;
      this.coyote = PLAYER.coyoteTime;
      this.lastWall = null;
      this.lastWallTimer = 10;
      this.landKick = 0.22;
      this.events.push({ type: 'land', strength: 0.18 });
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Misc                                                             */
  /* ---------------------------------------------------------------- */

  canStand(): boolean {
    const r = PLAYER.radius;
    const blocked = this.world.overlaps(
      this.position.x - r + 0.03,
      this.position.y + 0.08,
      this.position.z - r + 0.03,
      this.position.x + r - 0.03,
      this.position.y + PLAYER.standHeight - 0.04,
      this.position.z + r - 0.03,
    );
    return !blocked;
  }

  private updateFootsteps(dt: number): void {
    if (this.grounded && this.mode !== 'slide') {
      const speed = this.horizontalSpeed;
      if (speed > 1.1) {
        this.stepAccumulator += speed * dt;
        const stride = speed > 8 ? 2.6 : speed > 4 ? 2.15 : 1.8;
        if (this.stepAccumulator >= stride) {
          this.stepAccumulator = 0;
          this.events.push({ type: 'step', strength: clamp(speed / PLAYER.sprintSpeed, 0.35, 1) });
        }
      } else {
        this.stepAccumulator = 0;
      }
    } else {
      this.stepAccumulator = 0;
    }
  }

  /**
   * A frozen copy of the movement state for the UI, camera and automated tests.
   */
  snapshot(): Record<string, unknown> {
    return {
      x: this.position.x,
      y: this.position.y,
      z: this.position.z,
      vx: this.velocity.x,
      vy: this.velocity.y,
      vz: this.velocity.z,
      yaw: this.yaw,
      pitch: this.pitch,
      grounded: this.grounded,
      mode: this.mode,
      height: this.height,
      speed: this.horizontalSpeed,
      wallOnRight: this.wallOnRight,
      wallCooldown: this.wallCooldown,
      wallChain: this.wallChain,
      coyote: this.coyote,
      jumpBuffer: this.jumpBuffer,
      jumpBufferConsumed: this.jumpBufferConsumed,
      canStand: this.canStand(),
      vaultAvailable: this.findVaultTarget() !== null,
      wall: this.findWall()
        ? {
            tag: this.findWall()!.collider.tag,
            normalX: this.findWall()!.normalX,
            normalZ: this.findWall()!.normalZ,
            gap: this.findWall()!.gap,
          }
        : null,
      landKick: this.landKick,
      vaultProgress: this.vaultProgress,
      mantleProgress: this.mantleProgress,
      eyeHeight: this.eyeHeight,
    };
  }
}
