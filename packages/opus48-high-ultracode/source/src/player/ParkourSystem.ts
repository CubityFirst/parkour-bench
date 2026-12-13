import * as THREE from 'three';
import { CONFIG } from '../config';
import { PlayerPhysics } from './PlayerPhysics';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { PlayerController } from './PlayerController';
import type { InputState, WallSide } from '../types';

type ScriptedKind = 'vault' | 'mantle';

/**
 * Parkour state machines: sliding, wall-running, vaulting and ledge mantling.
 *
 * The controller owns kinematic state (position/velocity/state); this class
 * mutates it for the specialised movement modes and reports when a mode starts
 * or ends. Scripted moves (vault/mantle) interpolate position directly and
 * bypass normal physics for their short duration.
 */
export class ParkourSystem {
  slideTimer = 0;
  wallRunTimer = 0;
  wallCooldownTimer = 0;

  // Scripted move state.
  private scripted: ScriptedKind | null = null;
  private scriptStart = new THREE.Vector3();
  private scriptTarget = new THREE.Vector3();
  private scriptTime = 0;
  private scriptDuration = 0;
  private scriptExitSpeed = 0;
  private scriptForward = new THREE.Vector3();

  private tmpForward = new THREE.Vector3();
  private tmpDir = new THREE.Vector3();

  constructor(
    private readonly p: PlayerController,
    private readonly world: CollisionWorld,
  ) {}

  reset(): void {
    this.slideTimer = 0;
    this.wallRunTimer = 0;
    this.wallCooldownTimer = 0;
    this.scripted = null;
    this.scriptTime = 0;
  }

  get isScripted(): boolean {
    return this.scripted !== null;
  }

  tickTimers(dt: number): void {
    if (this.wallCooldownTimer > 0) this.wallCooldownTimer -= dt;
  }

  // --------------------------------------------------------------------- Slide

  /** Can we start a slide this tick? */
  tryEnterSlide(input: InputState): boolean {
    if (this.p.state !== 'ground') return false;
    if (!input.slidePressed) return false;
    if (PlayerPhysics.horizontalSpeed(this.p.velocity) < CONFIG.SLIDE_MIN_ENTRY_SPEED) return false;

    this.p.state = 'slide';
    this.p.currentHeight = CONFIG.SLIDE_HEIGHT;
    this.slideTimer = 0;

    // Boost along current movement direction.
    const speed = PlayerPhysics.horizontalSpeed(this.p.velocity);
    if (speed > 0.1) {
      this.tmpDir.set(this.p.velocity.x, 0, this.p.velocity.z).normalize();
      const newSpeed = Math.min(speed + CONFIG.SLIDE_BOOST, CONFIG.SLIDE_MAX_SPEED);
      this.p.velocity.x = this.tmpDir.x * newSpeed;
      this.p.velocity.z = this.tmpDir.z * newSpeed;
    }
    this.p.events.onSlideStart();
    return true;
  }

  updateSlide(input: InputState, dt: number): void {
    this.slideTimer += dt;

    // Low friction keeps momentum; slight steering allowed.
    PlayerPhysics.applyFriction(this.p.velocity, CONFIG.SLIDE_FRICTION, dt, 2);
    const wish = PlayerPhysics.wishDir(
      input.forward ? 1 : input.back ? -0.4 : 0,
      input.right ? 1 : input.left ? -1 : 0,
      this.p.cam.yaw,
      this.tmpDir,
    );
    PlayerPhysics.accelerate(this.p.velocity, wish, CONFIG.SLIDE_MAX_SPEED, 8, dt);
    PlayerPhysics.applyGravity(this.p.velocity, CONFIG.GRAVITY, dt);

    this.p.integrateAndCollide(dt, false);

    const speed = PlayerPhysics.horizontalSpeed(this.p.velocity);

    // Jump out of a slide.
    if (input.jumpPressed && this.p.onGround) {
      this.endSlide(true);
      this.p.doJump();
      return;
    }

    // A slide persists through brief airtime (bumps, small drops) so momentum
    // is never lost to a transient un-grounding. It only ends when grounded and
    // too slow, when it times out, or when the player releases slide with
    // headroom to stand. Falling into a gap is handled by the kill plane.
    const wantsStand = !input.slide;
    const timeUp = this.slideTimer >= CONFIG.SLIDE_MAX_TIME;
    const tooSlow = speed < CONFIG.SLIDE_MIN_SPEED && this.p.onGround;

    if (timeUp || tooSlow || (wantsStand && this.p.onGround && this.canStand())) {
      this.endSlide(false);
    }
  }

  private canStand(): boolean {
    return this.world.hasHeadroom(this.p.position, CONFIG.PLAYER_RADIUS, CONFIG.STAND_HEIGHT);
  }

  private endSlide(forceAir: boolean): void {
    if (this.canStand()) {
      this.p.currentHeight = CONFIG.STAND_HEIGHT;
    } else {
      // Keep crouched height until there's headroom.
      this.p.currentHeight = CONFIG.SLIDE_HEIGHT;
    }
    this.slideTimer = 0;
    this.p.state = forceAir || !this.p.onGround ? 'air' : 'ground';
  }

  // ------------------------------------------------------------------ Wall-run

  tryEnterWallRun(input: InputState): boolean {
    if (this.p.state !== 'air') return false;
    if (this.wallCooldownTimer > 0) return false;
    if (!(input.forward || input.left || input.right)) return false;
    if (PlayerPhysics.horizontalSpeed(this.p.velocity) < CONFIG.WALL_MIN_SPEED) return false;
    if (this.p.velocity.y > 6) return false; // not during the explosive top of a jump

    const forward = this.p.cam.getForward(this.tmpForward);
    const probe = this.world.probeWalls(
      this.p.position,
      forward,
      CONFIG.PLAYER_RADIUS,
      this.p.currentHeight,
    );
    if (probe.side === null) return false;

    // Tangent along the wall, chosen to continue current motion.
    const tangent = new THREE.Vector3(probe.normal.z, 0, -probe.normal.x);
    const velDot = tangent.x * this.p.velocity.x + tangent.z * this.p.velocity.z;
    if (velDot < 0) tangent.multiplyScalar(-1);
    // Must actually be moving along the wall, not straight into it.
    const alongSpeed = Math.abs(velDot);
    if (alongSpeed < CONFIG.WALL_MIN_SPEED * 0.6) return false;

    this.p.state = 'wallrun';
    this.p.wallSide = probe.side as WallSide;
    this.wallRunTimer = 0;

    // Carry speed along the wall, kill into-wall component, small up kick.
    const speed = Math.max(PlayerPhysics.horizontalSpeed(this.p.velocity), CONFIG.WALL_RUN_SPEED);
    this.p.velocity.x = tangent.x * speed;
    this.p.velocity.z = tangent.z * speed;
    if (this.p.velocity.y < CONFIG.WALL_RUN_UP_BOOST) {
      this.p.velocity.y = CONFIG.WALL_RUN_UP_BOOST;
    }
    this.p.events.onWallRunStart();
    return true;
  }

  updateWallRun(input: InputState, dt: number): void {
    this.wallRunTimer += dt;

    const forward = this.p.cam.getForward(this.tmpForward);
    const probe = this.world.probeWalls(
      this.p.position,
      forward,
      CONFIG.PLAYER_RADIUS,
      this.p.currentHeight,
    );

    // Wall jump.
    if (input.jumpPressed) {
      this.exitWallRun();
      const n = probe.side !== null ? probe.normal : this.wallNormalFromSide();
      this.p.velocity.y = CONFIG.WALL_JUMP_UP;
      this.p.velocity.x += n.x * CONFIG.WALL_JUMP_OUT;
      this.p.velocity.z += n.z * CONFIG.WALL_JUMP_OUT;
      this.p.state = 'air';
      this.p.events.onJump();
      return;
    }

    // Lost the wall?
    if (probe.side === null || probe.side !== this.p.wallSide) {
      this.exitWallRun();
      this.p.state = 'air';
      return;
    }

    // Reduced gravity.
    PlayerPhysics.applyGravity(this.p.velocity, CONFIG.WALL_RUN_GRAVITY, dt);

    // Maintain speed along the (possibly curving) wall tangent.
    const tangent = new THREE.Vector3(probe.normal.z, 0, -probe.normal.x);
    const velDot = tangent.x * this.p.velocity.x + tangent.z * this.p.velocity.z;
    if (velDot < 0) tangent.multiplyScalar(-1);
    const speed = Math.max(
      Math.hypot(this.p.velocity.x, this.p.velocity.z),
      CONFIG.WALL_RUN_SPEED * 0.9,
    );
    this.p.velocity.x = tangent.x * speed - probe.normal.x * CONFIG.WALL_STICK;
    this.p.velocity.z = tangent.z * speed - probe.normal.z * CONFIG.WALL_STICK;

    this.p.integrateAndCollide(dt, false);

    const timeUp = this.wallRunTimer >= CONFIG.WALL_RUN_MAX_TIME;
    const tooSlow = Math.hypot(this.p.velocity.x, this.p.velocity.z) < CONFIG.WALL_MIN_SPEED * 0.7;
    if (this.p.onGround) {
      this.exitWallRun();
      this.p.state = 'ground';
    } else if (timeUp || tooSlow) {
      this.exitWallRun();
      this.p.state = 'air';
    }
  }

  private wallNormalFromSide(): THREE.Vector3 {
    // Fallback normal if the probe was lost on the same tick as a wall-jump.
    const forward = this.p.cam.getForward(this.tmpForward);
    const right = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
    return this.p.wallSide === 'right'
      ? right.multiplyScalar(-1)
      : right;
  }

  private exitWallRun(): void {
    this.p.wallSide = null;
    this.wallCooldownTimer = CONFIG.WALL_RUN_COOLDOWN;
    this.wallRunTimer = 0;
  }

  // ------------------------------------------------------- Vault / Mantle

  /** Try to start a vault (manual, E) or mantle (auto when near a ledge). */
  tryStartScripted(input: InputState): boolean {
    if (this.scripted) return false;
    const forward = this.p.cam.getForward(this.tmpForward);

    // Vault: pressing E near a low obstacle, on ground or in air.
    if (input.interactPressed && (this.p.state === 'ground' || this.p.state === 'air')) {
      const target = this.world.detectVault(
        this.p.position,
        forward,
        CONFIG.PLAYER_RADIUS,
        this.p.currentHeight,
      );
      if (target) {
        this.beginScripted('vault', target, forward);
        this.p.events.onVault();
        return true;
      }
    }

    // Mantle: airborne, not rising fast, moving toward a reachable ledge.
    if (this.p.state === 'air' && this.p.velocity.y < 2.5 && (input.forward || input.interactPressed)) {
      const movingForward =
        this.p.velocity.x * forward.x + this.p.velocity.z * forward.z > 0.5;
      if (movingForward) {
        const target = this.world.detectMantle(
          this.p.position,
          forward,
          CONFIG.PLAYER_RADIUS,
          CONFIG.STAND_HEIGHT,
        );
        if (target) {
          this.beginScripted('mantle', target, forward);
          this.p.events.onMantle();
          return true;
        }
      }
    }
    return false;
  }

  private beginScripted(kind: ScriptedKind, target: THREE.Vector3, forward: THREE.Vector3): void {
    this.scripted = kind;
    this.scriptStart.copy(this.p.position);
    this.scriptTarget.copy(target);
    this.scriptTime = 0;
    this.scriptDuration = kind === 'vault' ? CONFIG.VAULT_DURATION : CONFIG.MANTLE_DURATION;
    this.scriptForward.copy(forward);
    this.scriptExitSpeed =
      kind === 'vault'
        ? Math.max(PlayerPhysics.horizontalSpeed(this.p.velocity), CONFIG.WALK_SPEED)
        : CONFIG.WALK_SPEED * 0.8;
    this.p.state = kind;
    // Freeze velocity during the scripted move.
    this.p.velocity.set(0, 0, 0);
    this.p.currentHeight = CONFIG.STAND_HEIGHT;
    // Drop any buffered jump so it doesn't auto-fire when the move completes.
    this.p.cancelBufferedJump();
  }

  updateScripted(dt: number): void {
    if (!this.scripted) return;
    this.scriptTime += dt;
    const t = THREE.MathUtils.clamp(this.scriptTime / this.scriptDuration, 0, 1);
    // Ease in-out, with a slight vertical arc for vaults.
    const ease = t * t * (3 - 2 * t);
    this.p.position.lerpVectors(this.scriptStart, this.scriptTarget, ease);
    if (this.scripted === 'vault') {
      const arc = Math.sin(t * Math.PI) * 0.25;
      this.p.position.y += arc;
    }

    if (t >= 1) {
      this.p.position.copy(this.scriptTarget);
      // Restore forward momentum.
      this.p.velocity.set(
        this.scriptForward.x * this.scriptExitSpeed,
        0,
        this.scriptForward.z * this.scriptExitSpeed,
      );
      const grounded = this.world.isGrounded(this.p.position, CONFIG.PLAYER_RADIUS);
      this.p.state = grounded ? 'ground' : 'air';
      this.scripted = null;
    }
  }
}
