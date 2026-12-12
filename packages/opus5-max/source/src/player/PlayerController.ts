/**
 * First-person parkour movement.
 *
 * Runs entirely on a fixed timestep (see Game.ts). Horizontal movement uses a
 * Quake-style "accelerate towards a wish direction" model, which preserves
 * momentum naturally and makes chained moves feel fast rather than floaty.
 */

import * as THREE from 'three';
import { Input } from '../core/Input';
import { CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics } from './PlayerPhysics';
import { ParkourSystem } from './ParkourSystem';
import { clamp, easeInOutQuad, easeOutCubic } from '../core/MathUtils';

export const enum MoveState {
  Ground = 0,
  Air = 1,
  Slide = 2,
  WallRun = 3,
  Vault = 4,
  Mantle = 5,
}

export const MOVE = {
  radius: 0.36,
  standHeight: 1.82,
  slideHeight: 0.92,
  eyeStand: 1.62,
  eyeSlide: 0.66,
  stepHeight: 0.46,

  walkSpeed: 6.3,
  sprintSpeed: 11.7,
  crouchSpeed: 3.4,
  /**
   * Acceleration is expressed as a multiple of the target speed per second, so
   * `groundAccel * sprintSpeed` is the peak acceleration in m/s^2. Together with
   * `friction` this reaches full sprint in roughly 0.8 s and stops in ~0.4 s.
   */
  groundAccel: 2.9,
  airAccel: 0.8,
  friction: 7.0,
  /** Friction is cut while the player is actively steering, to keep momentum. */
  frictionWhileSteering: 0.3,
  stopSpeed: 3.0,
  /** Air control can never push the player past this; carried momentum can. */
  maxAirSpeed: 12.8,

  gravity: 26.5,
  fallMultiplier: 1.14,
  jumpSpeed: 8.45,
  /** Extra gravity applied while rising with the jump key released. */
  jumpCutGravity: 1.5,
  coyoteTime: 0.13,

  slideEntrySpeed: 4.6,
  /**
   * Sliding multiplies current speed rather than setting it, so chaining slides
   * bleeds speed instead of generating it — sprinting stays the fastest way to
   * cover open ground, and the slide is a burst you spend, not a free ride.
   */
  slideBoost: 1.14,
  slideBoostCap: 13.4,
  /** Held slide re-triggers after this long, so a chain of ducts flows. */
  slideRecharge: 0.38,
  slideFriction: 4.6,
  slideMinSpeed: 4.0,
  slideMaxTime: 1.45,
  slideSteer: 2.3,
  slideJumpBonus: 1.6,

  wallRunMinSpeed: 6.4,
  wallRunMaxTime: 1.55,
  wallRunGravity: 2.0,
  wallRunEndGravity: 11.0,
  wallRunSpeed: 11.2,
  wallRunLift: 2.3,
  wallRunLiftMax: 3.2,
  wallJumpUp: 7.7,
  wallJumpOut: 6.4,
  wallRunCooldown: 0.18,
  wallProbeReach: 0.6,
  maxWallRunsPerAir: 3,

  /** Upper bound on the scripted vault / mantle motions. */
  vaultDuration: 0.42,
  vaultExitSpeed: 7.4,
  mantleDuration: 0.42,
  mantleExitSpeed: 4.6,
  /**
   * Running into a low obstacle at least this fast vaults it without pressing
   * E. Set low enough that a player who has bled speed in a slide still clears
   * the next crate instead of stopping dead against it.
   */
  autoVaultSpeed: 6.0,
  autoVaultHeight: 1.05,

  hardLandSpeed: 17.5,
  rollLandSpeed: 10.0,
} as const;

export interface PlayerEvents {
  onJump?: (kind: 'jump' | 'wall' | 'slide') => void;
  onLand?: (impact: number, rolled: boolean) => void;
  onFootstep?: (speed: number) => void;
  onSlideStart?: (speed: number) => void;
  onSlideEnd?: () => void;
  onWallRunStart?: (side: number) => void;
  onWallRunEnd?: () => void;
  onVault?: () => void;
  onMantle?: () => void;
  onStateChange?: (state: MoveState, prev: MoveState) => void;
}

const UP = new THREE.Vector3(0, 1, 0);

export class PlayerController {
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  /** Position before the current fixed step — used to interpolate the camera. */
  readonly prevPosition = new THREE.Vector3();

  yaw = 0;
  pitch = 0;

  state: MoveState = MoveState.Air;
  stateTime = 0;
  grounded = false;
  height: number = MOVE.standHeight;
  eyeHeight: number = MOVE.eyeStand;
  prevEyeHeight: number = MOVE.eyeStand;

  /** Read by the camera for roll/tilt/kick. */
  wallSide = 0;
  landKick = 0;
  vaultKick = 0;
  stepKick = 0;
  sprinting = false;
  crouching = false;
  /** Horizontal speed at the end of the last step (m/s). */
  speed = 0;
  /** Distance accumulator that drives footsteps. */
  private strideAccum = 0;
  private coyote = 0;
  private wallCooldown = 0;
  private wallTimer = 0;
  private lastWallIndex = -1;
  private wallRunsThisAir = 0;
  private slideTimer = 0;
  private slideHeld = false;
  /** Time until a held slide key may start another slide. */
  private slideCooldown = 0;
  private jumpHeld = false;
  private wasGrounded = false;

  /** Scripted-motion bookkeeping (vault + mantle). */
  private motionFrom = new THREE.Vector3();
  private motionTo = new THREE.Vector3();
  private motionApex = new THREE.Vector3();
  private motionTime = 0;
  private motionDuration = 0.3;
  private motionSpeed = 0;
  private motionDir = new THREE.Vector3();

  readonly forward = new THREE.Vector3(0, 0, -1);
  readonly right = new THREE.Vector3(1, 0, 0);
  private readonly wishDir = new THREE.Vector3();
  private readonly wallNormal = new THREE.Vector3();
  private readonly wallAlong = new THREE.Vector3();

  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  events: PlayerEvents = {};

  /** Set while a contextual action is available, for the HUD prompt. */
  prompt: '' | 'vault' | 'mantle' | 'wallrun' = '';

  /** Raw movement input axes, read by the camera for strafe roll. */
  inputForward = 0;
  inputStrafe = 0;

  constructor(world: CollisionWorld, private readonly input: Input) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world);
  }

  /* ------------------------------------------------------------------ look */

  addLook(dx: number, dy: number, sensitivity: number): void {
    const s = 0.0022 * sensitivity;
    this.yaw -= dx * s;
    this.pitch -= dy * s;
    const limit = Math.PI / 2 - 0.02;
    this.pitch = clamp(this.pitch, -limit, limit);
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  /* ----------------------------------------------------------- life cycle */

  respawn(pos: THREE.Vector3, yaw: number): void {
    this.position.copy(pos);
    this.prevPosition.copy(pos);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.pitch = 0;
    this.setState(MoveState.Air);
    this.height = MOVE.standHeight;
    this.eyeHeight = MOVE.eyeStand;
    this.prevEyeHeight = MOVE.eyeStand;
    this.grounded = false;
    this.wasGrounded = false;
    this.coyote = 0;
    this.wallCooldown = 0;
    this.wallTimer = 0;
    this.lastWallIndex = -1;
    this.wallRunsThisAir = 0;
    this.slideTimer = 0;
    this.slideCooldown = 0;
    this.strideAccum = 0;
    this.landKick = 0;
    this.vaultKick = 0;
    this.stepKick = 0;
    this.wallSide = 0;
    this.speed = 0;
    this.prompt = '';
    this.input.reset();
  }

  /** Method call, so TypeScript does not narrow `state` across other calls. */
  private inState(s: MoveState): boolean {
    return this.state === s;
  }

  private setState(next: MoveState): void {
    if (next === this.state) return;
    const prev = this.state;
    this.state = next;
    this.stateTime = 0;
    this.events.onStateChange?.(next, prev);
  }

  /* --------------------------------------------------------------- update */

  update(dt: number): void {
    this.prevPosition.copy(this.position);
    this.prevEyeHeight = this.eyeHeight;
    this.stateTime += dt;
    this.input.tick(dt);

    // Facing vectors (horizontal only — pitch never affects movement).
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    this.forward.set(-sy, 0, -cy);
    this.right.set(cy, 0, -sy);

    this.jumpHeld = this.input.isDown('jump');
    this.slideHeld = this.input.isDown('slide');
    if (this.slideCooldown > 0) this.slideCooldown -= dt;
    this.landKick = Math.max(0, this.landKick - dt * 3.4);
    this.vaultKick = Math.max(0, this.vaultKick - dt * 3.0);
    this.stepKick = Math.max(0, this.stepKick - dt * 6.0);
    if (this.wallCooldown > 0) this.wallCooldown -= dt;

    switch (this.state) {
      case MoveState.Vault:
      case MoveState.Mantle:
        this.updateScriptedMotion(dt);
        break;
      case MoveState.WallRun:
        this.updateWallRun(dt);
        break;
      case MoveState.Slide:
        this.updateSlide(dt);
        break;
      default:
        this.updateNormal(dt);
        break;
    }

    this.speed = Math.hypot(this.velocity.x, this.velocity.z);
    this.updateEyeHeight(dt);
    this.updatePrompt();
  }

  /* -------------------------------------------------- normal ground / air */

  private updateNormal(dt: number): void {
    const wish = this.readWishDir();
    const onGround = this.grounded;

    this.sprinting = onGround
      ? this.input.isDown('sprint') && wish.lengthSq() > 0.01
      : this.sprinting;
    this.crouching = false;

    if (onGround) {
      this.applyFriction(dt, MOVE.friction, wish.lengthSq() > 0.01);
      const target = this.input.isDown('sprint') ? MOVE.sprintSpeed : MOVE.walkSpeed;
      this.accelerate(wish, target, MOVE.groundAccel, dt);
      this.coyote = MOVE.coyoteTime;
      this.wallRunsThisAir = 0;
      this.lastWallIndex = -1;
    } else {
      this.coyote = Math.max(0, this.coyote - dt);
      const before = Math.hypot(this.velocity.x, this.velocity.z);
      this.accelerate(wish, MOVE.sprintSpeed, MOVE.airAccel, dt);
      const after = Math.hypot(this.velocity.x, this.velocity.z);
      // Air control may steer freely but must not build speed past the cap;
      // momentum carried into the jump is always preserved.
      if (after > before && after > MOVE.maxAirSpeed) {
        const k = Math.max(before, MOVE.maxAirSpeed) / after;
        this.velocity.x *= k;
        this.velocity.z *= k;
      }
      this.tryWallRun();
      if (!this.inState(MoveState.Air) && !this.inState(MoveState.Ground)) return;
      this.tryMantle();
      if (this.inState(MoveState.Mantle)) return;
    }

    if (this.tryVault()) return;

    // Pressing jump while running at a climbable ledge mantles it instead.
    if (this.input.buffered('jump') && onGround && this.input.isDown('forward')) {
      this.tryMantle(0.55, 2.25);
      if (this.inState(MoveState.Mantle)) {
        this.input.clearBuffer('jump');
        return;
      }
    }

    // Jump (with coyote time + input buffering).
    if (this.input.buffered('jump') && (onGround || this.coyote > 0)) {
      this.input.clearBuffer('jump');
      this.velocity.y = MOVE.jumpSpeed;
      this.coyote = 0;
      this.grounded = false;
      this.setState(MoveState.Air);
      this.events.onJump?.('jump');
    }

    // Slide / crouch entry. Holding the key re-enters the slide after a vault,
    // so a whole gauntlet can be taken in one continuous input.
    if ((this.input.buffered('slide') || this.slideHeld) && onGround && this.slideCooldown <= 0) {
      this.input.clearBuffer('slide');
      this.beginSlide();
      if (this.inState(MoveState.Slide)) return;
    }

    this.applyGravity(dt, MOVE.gravity);
    this.integrate(dt, MOVE.standHeight);
    this.handleGroundTransition();
    this.accumulateFootsteps(dt);
  }

  /* ------------------------------------------------------------- sliding */

  private beginSlide(): void {
    const h = Math.hypot(this.velocity.x, this.velocity.z);
    if (h < MOVE.slideEntrySpeed) {
      // Too slow to slide — crouch instead so low gaps are always passable.
      this.crouching = true;
      this.height = MOVE.slideHeight;
      return;
    }
    const boosted = Math.min(h * MOVE.slideBoost, MOVE.slideBoostCap);
    const k = Math.max(1, boosted / Math.max(h, 0.001));
    this.velocity.x *= k;
    this.velocity.z *= k;
    this.height = MOVE.slideHeight;
    this.slideTimer = 0;
    this.setState(MoveState.Slide);
    this.events.onSlideStart?.(Math.hypot(this.velocity.x, this.velocity.z));
  }

  private updateSlide(dt: number): void {
    this.slideTimer += dt;
    this.crouching = true;
    this.height = MOVE.slideHeight;

    // Jump out of the slide, keeping (and slightly boosting) the momentum.
    if (this.input.buffered('jump') && this.grounded) {
      this.input.clearBuffer('jump');
      this.endSlide(true);
      this.velocity.y = MOVE.jumpSpeed + MOVE.slideJumpBonus;
      this.grounded = false;
      this.setState(MoveState.Air);
      this.events.onJump?.('slide');
      this.applyGravity(dt, MOVE.gravity);
      this.integrate(dt, this.height);
      this.handleGroundTransition();
      return;
    }

    // A crate in the path of a fast slide is vaulted rather than hit.
    if (this.grounded && this.tryVault()) {
      this.endSlideState(0);
      return;
    }

    const h = Math.hypot(this.velocity.x, this.velocity.z);
    if (h > 0.01 && this.grounded) {
      // Gentle steering: rotate the velocity towards the wish direction.
      const wish = this.readWishDir();
      if (wish.lengthSq() > 0.01) {
        const cur = Math.atan2(this.velocity.z, this.velocity.x);
        const want = Math.atan2(wish.z, wish.x);
        let diff = want - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const turn = clamp(diff, -MOVE.slideSteer * dt, MOVE.slideSteer * dt);
        const a = cur + turn;
        this.velocity.x = Math.cos(a) * h;
        this.velocity.z = Math.sin(a) * h;
      }
      // Friction.
      const drop = MOVE.slideFriction * dt;
      const ns = Math.max(0, h - drop);
      this.velocity.x *= ns / h;
      this.velocity.z *= ns / h;
    } else if (!this.grounded) {
      this.accelerate(this.readWishDir(), MOVE.sprintSpeed, MOVE.airAccel * 0.5, dt);
    }

    this.applyGravity(dt, MOVE.gravity);
    this.integrate(dt, this.height);
    this.handleGroundTransition();

    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    const expired = this.slideTimer > MOVE.slideMaxTime || speed < MOVE.slideMinSpeed;
    const released = !this.slideHeld && this.slideTimer > 0.22;
    if (expired) this.slideCooldown = MOVE.slideRecharge;
    if (expired || released) this.endSlide(false);
  }

  /** Clears slide bookkeeping when another move takes over (vault, wall run). */
  private endSlideState(cooldown: number): void {
    this.slideTimer = 0;
    this.slideCooldown = cooldown;
    this.crouching = false;
    this.events.onSlideEnd?.();
  }

  /** Leaves the slide if there is headroom, otherwise stays crouched. */
  private endSlide(force: boolean): void {
    const clearance = this.physics.headroom(this.position, MOVE.radius, MOVE.slideHeight, MOVE.standHeight - MOVE.slideHeight + 0.05);
    if (!force && clearance < MOVE.standHeight - MOVE.slideHeight) {
      // Still under something — keep crouching but stop the slide timer running away.
      this.slideTimer = Math.min(this.slideTimer, MOVE.slideMaxTime - 0.05);
      const h = Math.hypot(this.velocity.x, this.velocity.z);
      if (h < MOVE.crouchSpeed) {
        const wish = this.readWishDir();
        this.accelerate(wish, MOVE.crouchSpeed, MOVE.groundAccel, 1 / 120);
      }
      return;
    }
    this.height = MOVE.standHeight;
    this.crouching = false;
    this.setState(this.grounded ? MoveState.Ground : MoveState.Air);
    this.events.onSlideEnd?.();
  }

  /* ----------------------------------------------------------- wall running */

  private tryWallRun(): void {
    if (this.wallCooldown > 0) return;
    if (this.wallRunsThisAir >= MOVE.maxWallRunsPerAir) return;
    if (this.velocity.y < -9) return;
    const h = Math.hypot(this.velocity.x, this.velocity.z);
    if (h < MOVE.wallRunMinSpeed) return;
    if (!this.input.isDown('forward')) return;

    const probe = this.parkour.probeWall(this.position, MOVE.radius, this.forward, this.right, MOVE.wallProbeReach);
    if (!probe.found || probe.index === this.lastWallIndex) return;
    // Only attach when actually travelling along the wall, not straight at it.
    if (probe.along.dot(this.velocity) < MOVE.wallRunMinSpeed * 0.45) return;

    this.wallNormal.copy(probe.normal);
    this.wallAlong.copy(probe.along);
    this.wallSide = probe.side;
    this.lastWallIndex = probe.index;
    this.wallRunsThisAir++;
    this.wallTimer = 0;
    this.setState(MoveState.WallRun);

    const speed = Math.max(h, MOVE.wallRunSpeed);
    this.velocity.x = this.wallAlong.x * speed;
    this.velocity.z = this.wallAlong.z * speed;
    // Clamped so entering a wall run mid-jump cannot launch the player upwards.
    this.velocity.y = clamp(this.velocity.y, MOVE.wallRunLift, MOVE.wallRunLiftMax);
    this.events.onWallRunStart?.(probe.side);
  }

  private updateWallRun(dt: number): void {
    this.wallTimer += dt;
    this.height = MOVE.standHeight;
    this.crouching = false;

    // Jump off the wall.
    if (this.input.buffered('jump')) {
      this.input.clearBuffer('jump');
      this.exitWallRun();
      const h = Math.hypot(this.velocity.x, this.velocity.z);
      const along = Math.max(h * 0.86, 7.4);
      this.velocity.x = this.wallAlong.x * along + this.wallNormal.x * MOVE.wallJumpOut;
      this.velocity.z = this.wallAlong.z * along + this.wallNormal.z * MOVE.wallJumpOut;
      this.velocity.y = MOVE.wallJumpUp;
      this.wallCooldown = MOVE.wallRunCooldown;
      this.events.onJump?.('wall');
      return;
    }

    const t = this.wallTimer / MOVE.wallRunMaxTime;
    // Gravity ramps in so the run ends with a natural drop instead of a cut-off.
    const g = THREE.MathUtils.lerp(MOVE.wallRunGravity, MOVE.wallRunEndGravity, clamp((t - 0.45) / 0.55, 0, 1));
    this.velocity.y -= g * dt;

    // Keep the horizontal velocity locked along the wall, and lean into it.
    const h = Math.hypot(this.velocity.x, this.velocity.z);
    const speed = Math.max(h, MOVE.wallRunSpeed * 0.82);
    this.velocity.x = this.wallAlong.x * speed - this.wallNormal.x * 2.4;
    this.velocity.z = this.wallAlong.z * speed - this.wallNormal.z * 2.4;

    this.integrate(dt, this.height);
    this.handleGroundTransition();
    if (!this.inState(MoveState.WallRun)) return;

    this.strideAccum += speed * dt;
    if (this.strideAccum > 2.4) {
      this.strideAccum = 0;
      this.events.onFootstep?.(speed);
    }

    // Mantle straight onto the roof above if one comes within reach.
    this.tryMantle();
    if (this.inState(MoveState.Mantle)) return;

    // The run direction is locked at entry: the player can look around freely
    // without steering themselves off the wall.
    const probe = this.parkour.probeWallAt(this.position, MOVE.radius, this.wallNormal, MOVE.wallProbeReach + 0.25);
    const slow = Math.hypot(this.velocity.x, this.velocity.z) < 4.5;
    if (!probe.found || slow || this.wallTimer > MOVE.wallRunMaxTime || this.grounded) {
      this.exitWallRun();
      this.wallCooldown = MOVE.wallRunCooldown;
    } else {
      this.wallNormal.copy(probe.normal);
    }
  }

  private exitWallRun(): void {
    this.wallSide = 0;
    this.setState(this.grounded ? MoveState.Ground : MoveState.Air);
    this.events.onWallRunEnd?.();
  }

  /* ------------------------------------------------------- vault / mantle */

  private tryVault(): boolean {
    const h = Math.hypot(this.velocity.x, this.velocity.z);
    if (!this.grounded && this.velocity.y > 1.5) return false;

    const pressed = this.input.buffered('vault');
    const auto = this.grounded && h > MOVE.autoVaultSpeed;
    if (!pressed && !auto) return false;
    if (!this.input.isDown('forward') && h < 1.0) return false;

    const probe = this.parkour.probeVault(
      this.position, MOVE.radius, MOVE.standHeight, this.forward,
      pressed ? 1.35 : MOVE.autoVaultHeight,
    );
    if (!probe.found) return false;

    this.input.clearBuffer('vault');
    this.motionFrom.copy(this.position);
    this.motionTo.copy(probe.landing);
    this.motionApex.copy(probe.apex);
    this.motionTime = 0;
    const dist = this.motionFrom.distanceTo(this.motionTo);
    this.motionDuration = clamp(dist / Math.max(h, 5.5), 0.2, MOVE.vaultDuration);
    // Momentum is preserved; a standing vault gets a small push, not a launch.
    this.motionSpeed = Math.max(h, Math.min(MOVE.vaultExitSpeed, h + 2.6));
    this.motionDir.set(this.motionTo.x - this.motionFrom.x, 0, this.motionTo.z - this.motionFrom.z);
    if (this.motionDir.lengthSq() < 1e-4) this.motionDir.copy(this.forward);
    this.motionDir.normalize();
    this.height = MOVE.slideHeight;
    this.vaultKick = 1;
    this.setState(MoveState.Vault);
    this.events.onVault?.();
    return true;
  }

  private tryMantle(minRise = 0.25, maxRise = 2.1): void {
    if (this.velocity.y > 2.5) return;
    if (!this.input.isDown('forward') && !this.input.buffered('vault')) return;

    const probe = this.parkour.probeLedge(
      this.position, MOVE.radius, MOVE.standHeight, this.forward, minRise, maxRise,
    );
    if (!probe.found) return;

    this.motionFrom.copy(this.position);
    this.motionTo.copy(probe.target);
    this.motionTime = 0;
    const rise = probe.top - this.position.y;
    this.motionDuration = clamp(0.2 + rise * 0.1, 0.22, MOVE.mantleDuration);
    this.motionSpeed = Math.max(Math.hypot(this.velocity.x, this.velocity.z) * 0.78, MOVE.mantleExitSpeed);
    this.motionDir.set(this.motionTo.x - this.motionFrom.x, 0, this.motionTo.z - this.motionFrom.z);
    if (this.motionDir.lengthSq() < 1e-4) this.motionDir.copy(this.forward);
    this.motionDir.normalize();
    this.height = MOVE.standHeight;
    this.vaultKick = 0.75;
    this.setState(MoveState.Mantle);
    this.events.onMantle?.();
  }

  /** Drives the scripted vault / mantle motions (collision-free by construction). */
  private updateScriptedMotion(dt: number): void {
    this.motionTime += dt;
    const t = clamp(this.motionTime / this.motionDuration, 0, 1);

    if (this.state === MoveState.Vault) {
      const e = easeInOutQuad(t);
      this.position.x = THREE.MathUtils.lerp(this.motionFrom.x, this.motionTo.x, e);
      this.position.z = THREE.MathUtils.lerp(this.motionFrom.z, this.motionTo.z, e);
      // Quadratic Bezier through the apex keeps the feet above the obstacle.
      const inv = 1 - e;
      this.position.y = inv * inv * this.motionFrom.y + 2 * inv * e * (this.motionApex.y + 0.1) + e * e * this.motionTo.y;
      this.height = THREE.MathUtils.lerp(MOVE.slideHeight, MOVE.standHeight, clamp((t - 0.55) / 0.45, 0, 1));
    } else {
      // Mantle: rise first, then move in over the ledge.
      const up = easeOutCubic(clamp(t / 0.62, 0, 1));
      const fwd = easeInOutQuad(clamp((t - 0.28) / 0.72, 0, 1));
      this.position.y = THREE.MathUtils.lerp(this.motionFrom.y, this.motionTo.y, up);
      this.position.x = THREE.MathUtils.lerp(this.motionFrom.x, this.motionTo.x, fwd);
      this.position.z = THREE.MathUtils.lerp(this.motionFrom.z, this.motionTo.z, fwd);
    }

    this.velocity.set(0, 0, 0);
    this.grounded = false;

    if (t >= 1) {
      this.position.copy(this.motionTo);
      this.velocity.x = this.motionDir.x * this.motionSpeed;
      this.velocity.z = this.motionDir.z * this.motionSpeed;
      this.velocity.y = 0;
      this.height = MOVE.standHeight;
      this.grounded = true;
      this.wasGrounded = true;
      this.coyote = MOVE.coyoteTime;
      this.wallRunsThisAir = 0;
      this.lastWallIndex = -1;
      this.setState(MoveState.Ground);
    }
  }

  /* -------------------------------------------------------------- helpers */

  private readWishDir(): THREE.Vector3 {
    let f = 0, s = 0;
    if (this.input.isDown('forward')) f += 1;
    if (this.input.isDown('back')) f -= 1;
    if (this.input.isDown('right')) s += 1;
    if (this.input.isDown('left')) s -= 1;
    this.inputForward = f;
    this.inputStrafe = s;
    this.wishDir.set(
      this.forward.x * f + this.right.x * s,
      0,
      this.forward.z * f + this.right.z * s,
    );
    if (this.wishDir.lengthSq() > 1) this.wishDir.normalize();
    return this.wishDir;
  }

  /** Quake-style accelerate: adds speed along `dir` up to `max`, never beyond. */
  private accelerate(dir: THREE.Vector3, max: number, accel: number, dt: number): void {
    const wishSpeed = dir.length() * max;
    if (wishSpeed <= 0.001) return;
    const current = this.velocity.x * dir.x + this.velocity.z * dir.z;
    const add = wishSpeed - current;
    if (add <= 0) return;
    const step = Math.min(accel * dt * max, add);
    this.velocity.x += dir.x * step;
    this.velocity.z += dir.z * step;
  }

  private applyFriction(dt: number, friction: number, steering: boolean): void {
    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    if (speed < 0.0001) { this.velocity.x = 0; this.velocity.z = 0; return; }
    const f = steering ? friction * MOVE.frictionWhileSteering : friction;
    const control = Math.max(speed, MOVE.stopSpeed);
    const drop = control * f * dt;
    const newSpeed = Math.max(0, speed - drop) / speed;
    this.velocity.x *= newSpeed;
    this.velocity.z *= newSpeed;
  }

  private applyGravity(dt: number, gravity: number): void {
    let g = gravity;
    if (this.velocity.y < 0) g *= MOVE.fallMultiplier;
    else if (this.velocity.y > 0 && !this.jumpHeld) g *= MOVE.jumpCutGravity;
    this.velocity.y -= g * dt;
    if (this.velocity.y < -58) this.velocity.y = -58;
  }

  private integrate(dt: number, height: number): void {
    this.wasGrounded = this.grounded;
    const res = this.physics.move(
      this.position, this.velocity, dt, MOVE.radius, height,
      this.state === MoveState.Slide ? MOVE.stepHeight * 0.6 : MOVE.stepHeight,
      this.wasGrounded || this.coyote > 0,
    );
    this.grounded = res.grounded;
    if (res.steppedUp) this.stepKick = Math.min(1, this.stepKick + 0.35);
    if (res.impactSpeed > 0) this.pendingImpact = res.impactSpeed;
  }

  private pendingImpact = 0;

  /** Fires landing feedback and applies the landing speed rules. */
  private handleGroundTransition(): void {
    if (this.grounded && !this.wasGrounded) {
      const impact = this.pendingImpact;
      let rolled = false;
      if (impact > MOVE.rollLandSpeed && (this.slideHeld || this.input.buffered('slide'))) {
        // Roll out of a big drop: no speed loss, straight into a slide.
        this.input.clearBuffer('slide');
        rolled = true;
        if (this.state !== MoveState.Slide) this.beginSlide();
      } else if (impact > MOVE.hardLandSpeed) {
        const k = clamp(1 - (impact - MOVE.hardLandSpeed) * 0.035, 0.55, 1);
        this.velocity.x *= k;
        this.velocity.z *= k;
      }
      this.landKick = clamp(impact / 18, 0.12, 1.15);
      this.events.onLand?.(impact, rolled);
      if (this.state === MoveState.Air) this.setState(MoveState.Ground);
      this.wallRunsThisAir = 0;
      this.lastWallIndex = -1;
    } else if (!this.grounded && this.state === MoveState.Ground) {
      this.setState(MoveState.Air);
    } else if (this.grounded && this.state === MoveState.Air) {
      this.setState(MoveState.Ground);
    }
    this.pendingImpact = 0;
  }

  private accumulateFootsteps(dt: number): void {
    if (!this.grounded) { this.strideAccum = Math.min(this.strideAccum, 1.4); return; }
    const h = Math.hypot(this.velocity.x, this.velocity.z);
    if (h < 0.9) { this.strideAccum = 1.3; return; }
    this.strideAccum += h * dt;
    const stride = h > 8 ? 2.25 : 1.6;
    if (this.strideAccum >= stride) {
      this.strideAccum = 0;
      this.events.onFootstep?.(h);
    }
  }

  private updateEyeHeight(dt: number): void {
    const target = this.state === MoveState.Slide || this.crouching ? MOVE.eyeSlide
      : this.state === MoveState.Vault ? MOVE.eyeStand - 0.28
        : MOVE.eyeStand;
    const rate = this.state === MoveState.Slide ? 16 : 11;
    this.eyeHeight += (target - this.eyeHeight) * (1 - Math.exp(-rate * dt));
  }

  /** Works out which contextual hint (if any) the HUD should show. */
  private updatePrompt(): void {
    this.prompt = '';
    if (this.state === MoveState.Vault || this.state === MoveState.Mantle) return;
    const h = this.speed;
    if (this.grounded && h >= 0) {
      const v = this.parkour.probeVault(this.position, MOVE.radius, MOVE.standHeight, this.forward, 1.35);
      if (v.found) { this.prompt = 'vault'; return; }
    }
    if (!this.grounded && this.state === MoveState.Air && h > MOVE.wallRunMinSpeed) {
      const w = this.parkour.probeWall(this.position, MOVE.radius, this.forward, this.right, MOVE.wallProbeReach + 0.3);
      if (w.found && w.index !== this.lastWallIndex) this.prompt = 'wallrun';
    }
  }

  /** Eye position for the camera, interpolated between fixed steps. */
  getEyePosition(alpha: number, out: THREE.Vector3): THREE.Vector3 {
    out.lerpVectors(this.prevPosition, this.position, alpha);
    out.y += THREE.MathUtils.lerp(this.prevEyeHeight, this.eyeHeight, alpha);
    return out;
  }

  /** Normalised 0..1 speed used by the HUD and camera FOV. */
  get speedRatio(): number {
    return clamp(this.speed / MOVE.sprintSpeed, 0, 1.3);
  }

  get up(): THREE.Vector3 { return UP; }
}
