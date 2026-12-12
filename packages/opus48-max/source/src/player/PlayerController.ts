import * as THREE from 'three';
import { PHYSICS, PLAYER, SLIDE, WALLRUN, CAMERA } from '../config';
import { CollisionWorld } from '../world/CollisionWorld';
import { Player } from './Player';
import { Input } from './Input';
import { PlayerPhysics } from './PlayerPhysics';
import { ParkourSystem } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _wish = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _along = new THREE.Vector3();
const _feet = new THREE.Vector3();

/**
 * The brain of the player. Owns the player state and drives the full movement
 * state machine (stand / crouch / slide / wall-run / vault / mantle) on a
 * fixed timestep, then presents an interpolated, juiced-up camera each frame.
 */
export class PlayerController {
  readonly player = new Player();
  readonly fpCam: FirstPersonCamera;
  private physics: PlayerPhysics;
  private parkour: ParkourSystem;

  // per-frame intents collected from edge-triggered input
  private pendingSlide = false;
  private pendingInteract = false;
  wantRestart = false;

  private jumpCutArmed = false;
  private strafeInput = 0; // smoothed-ish, for camera roll

  constructor(
    private input: Input,
    world: CollisionWorld,
    aspect: number,
    initialYaw: number,
  ) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world);
    this.fpCam = new FirstPersonCamera(aspect, initialYaw);
  }

  get camera(): THREE.PerspectiveCamera {
    return this.fpCam.camera;
  }

  respawn(position: THREE.Vector3, yaw: number): void {
    this.player.reset(position, yaw);
    this.fpCam.yaw = yaw;
    this.fpCam.pitch = 0;
    this.fpCam.resetEffects();
    this.pendingSlide = false;
    this.pendingInteract = false;
    this.jumpCutArmed = false;
    this.strafeInput = 0;
  }

  // --- Frame lifecycle -------------------------------------------------

  beginFrame(): void {
    this.player.clearFeedback();
    this.player.renderPrev.copy(this.player.position);

    // Mouse look is applied once per rendered frame for 1:1 responsiveness.
    this.fpCam.addMouse(this.input.mouseDX, this.input.mouseDY);

    if (this.input.wasPressed('jump')) this.player.jumpBuffer = PLAYER.JUMP_BUFFER;
    if (this.input.wasPressed('slide')) this.pendingSlide = true;
    if (this.input.wasPressed('interact')) this.pendingInteract = true;
    if (this.input.wasPressed('restart')) this.wantRestart = true;

    // All edge-triggered input and the mouse delta have now been consumed for
    // this frame; clear them so presses fire exactly once.
    this.input.endFrame();
  }

  endFrame(dtFrame: number): void {
    this.player.renderCurr.copy(this.player.position);
    // Interpolate feet for silky-smooth camera between physics steps.
    _feet.copy(this.player.renderCurr);

    // Animate crouch height for the camera eye.
    const target = this.player.isCrouched ? 1 : 0;
    this.player.crouchT = THREE.MathUtils.damp(this.player.crouchT, target, CAMERA.HEIGHT_LERP, dtFrame);
    const eye = THREE.MathUtils.lerp(PLAYER.EYE_STAND, PLAYER.EYE_SLIDE, this.player.crouchT);

    if (this.player.justLanded) this.fpCam.applyLanding(this.player.landingImpact);

    this.fpCam.update(dtFrame, {
      feet: _feet,
      eyeHeight: eye,
      speed: this.player.horizontalSpeed,
      grounded: this.player.grounded,
      moving: this.player.horizontalSpeed > 0.6,
      sprinting: this.player.horizontalSpeed > PLAYER.WALK_SPEED + 0.5,
      sliding: this.player.mode === 'slide',
      strafe: this.strafeInput,
      wallSide: this.player.mode === 'wallrun' ? this.player.wallSide : 0,
      fovBonus: this.player.mode === 'wallrun' ? 5 : 0,
    });

    this.pendingSlide = false;
    this.pendingInteract = false;
  }

  // --- Fixed-step simulation ------------------------------------------

  fixedStep(dt: number): void {
    const p = this.player;

    // Scripted actions bypass normal locomotion entirely.
    if (p.isScripted) {
      this.parkour.stepScripted(p, dt);
      this.physics.updateGrounded(p, true);
      return;
    }

    // Decrement timers.
    if (p.jumpBuffer > 0) p.jumpBuffer -= dt;
    if (p.wallCooldown > 0) p.wallCooldown -= dt;

    // Movement basis from yaw.
    this.fpCam.getForwardXZ(_forward);
    this.fpCam.getRightXZ(_right);
    const mz = (this.input.isHeld('forward') ? 1 : 0) - (this.input.isHeld('back') ? 1 : 0);
    const mx = (this.input.isHeld('right') ? 1 : 0) - (this.input.isHeld('left') ? 1 : 0);
    this.strafeInput = mx;
    _wish.set(0, 0, 0).addScaledVector(_forward, mz).addScaledVector(_right, mx);
    const hasInput = _wish.lengthSq() > 1e-6;
    if (hasInput) _wish.normalize();

    // Direction used for wall detection: travel direction if moving, else look.
    if (p.horizontalSpeed > 1) _moveDir.set(p.velocity.x, 0, p.velocity.z).normalize();
    else _moveDir.copy(_forward);

    const sprint = this.input.isHeld('sprint');
    const holdJump = this.input.isHeld('jump');
    const holdSlide = this.input.isHeld('slide');

    if (p.mode === 'wallrun') {
      this.stepWallRun(dt, _along);
      this.tailCommon(dt);
      return;
    }

    // --- Try to begin a vault (deliberate, on E) ---
    if (this.pendingInteract && p.mode === 'stand') {
      const plan = this.parkour.detectVault(p, _forward);
      if (plan) {
        this.parkour.startVault(p, plan, _forward, p.horizontalSpeed);
        this.pendingInteract = false;
        this.tailCommon(dt);
        return;
      }
    }

    // --- Ledge mantle: forgiving in the air, deliberate (E) on the ground ---
    if (p.mode === 'stand') {
      const wantMantle = (!p.grounded && mz > 0) || this.pendingInteract;
      if (wantMantle) {
        const plan = this.parkour.detectMantle(p, _forward);
        if (plan) {
          this.parkour.startMantle(p, plan, _forward);
          this.pendingInteract = false;
          this.tailCommon(dt);
          return;
        }
      }
    }

    // --- Try to begin a slide ---
    if (this.pendingSlide && p.grounded && p.mode === 'stand' &&
        p.horizontalSpeed >= SLIDE.MIN_ENTRY_SPEED) {
      this.startSlide();
      this.pendingSlide = false;
    }

    // --- Wall-run attach (airborne, carrying speed) ---
    if (p.mode === 'stand' && !p.grounded && p.wallCooldown <= 0 &&
        p.horizontalSpeed >= WALLRUN.MIN_SPEED && p.velocity.y < 3.0) {
      const wall = this.parkour.detectWall(p, _moveDir);
      if (wall) {
        // along-wall speed and "not the wall I just left" checks
        const tx = -wall.normal.z;
        const tz = wall.normal.x;
        const alongSpeed = Math.abs(p.velocity.x * tx + p.velocity.z * tz);
        const sameWall = wall.normal.dot(p.lastWallNormal) > 0.9;
        if (alongSpeed >= WALLRUN.MIN_SPEED && !sameWall) {
          this.startWallRun(wall);
          this.tailCommon(dt);
          return;
        }
      }
    }

    // --- Locomotion per mode ---
    const incomingVy = p.velocity.y;
    const wasGrounded = p.grounded;

    if (p.mode === 'slide') {
      this.stepSlide(dt, _wish, hasInput, holdSlide, holdJump);
    } else {
      // stand or crouch
      const wishSpeed =
        p.mode === 'crouch'
          ? PLAYER.CROUCH_SPEED
          : sprint
            ? PLAYER.SPRINT_SPEED
            : PLAYER.WALK_SPEED;

      if (p.grounded) {
        this.physics.applyFriction(p, PLAYER.GROUND_FRICTION, dt);
        if (hasInput) this.physics.accelerate(p, _wish, wishSpeed, PLAYER.GROUND_ACCEL, dt);
      } else {
        this.physics.airMove(p, _wish, hasInput, dt);
      }
      p.velocity.y -= PHYSICS.GRAVITY * dt;

      this.tryJump();

      // Crouch stands up when there is room and the key is released.
      if (p.mode === 'crouch' && !holdSlide && this.physics.hasRoomFor(p, PLAYER.STAND_HEIGHT)) {
        p.mode = 'stand';
        p.height = PLAYER.STAND_HEIGHT;
      }

      const res = this.physics.integrateAndCollide(p, dt);
      this.physics.updateGrounded(p, wasGrounded);
      this.handleJumpCut(holdJump);
      this.detectLanding(wasGrounded, incomingVy, res.landedImpact);
    }

    this.tailCommon(dt);
  }

  // --- Mode steppers ---------------------------------------------------

  private stepSlide(
    dt: number,
    wish: THREE.Vector3,
    hasInput: boolean,
    holdSlide: boolean,
    holdJump: boolean,
  ): void {
    const p = this.player;
    p.slideTime += dt;

    const wasGrounded = p.grounded;
    const incomingVy = p.velocity.y;

    this.physics.applyFriction(p, SLIDE.FRICTION, dt);
    // steer: redirect without adding speed
    if (hasInput) this.physics.accelerate(p, wish, p.horizontalSpeed, SLIDE.STEER, dt);
    p.velocity.y -= PHYSICS.GRAVITY * dt;

    // Jump out of a slide (keeps horizontal momentum for distance).
    if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0)) {
      this.tryJump();
    }

    const res = this.physics.integrateAndCollide(p, dt);
    this.physics.updateGrounded(p, wasGrounded);
    this.handleJumpCut(holdJump);
    this.detectLanding(wasGrounded, incomingVy, res.landedImpact);

    if (p.mode !== 'slide') return; // a jump may have ended the slide

    const tooSlow = p.horizontalSpeed < SLIDE.MIN_SPEED;
    const expired = p.slideTime > SLIDE.MAX_TIME;
    const released = !holdSlide && this.physics.hasRoomFor(p, PLAYER.STAND_HEIGHT);
    const airborne = !p.grounded && p.slideTime > 0.08;

    if (tooSlow || expired || released || airborne) {
      this.endSlide();
    }
  }

  private stepWallRun(dt: number, along: THREE.Vector3): void {
    const p = this.player;
    p.wallTime += dt;
    const wasGrounded = p.grounded;
    const incomingVy = p.velocity.y;

    // Reduced gravity.
    p.velocity.y -= WALLRUN.GRAVITY * dt;
    // Stick to the wall.
    p.velocity.addScaledVector(p.wallNormal, -WALLRUN.STICK_ACCEL * dt);
    // Accelerate along the wall.
    this.parkour.wallForward(p, along);
    this.physics.accelerate(p, along, WALLRUN.KEEP_SPEED, WALLRUN.ACCEL, dt);

    // Wall jump.
    if (p.jumpBuffer > 0) {
      p.velocity.set(
        along.x * WALLRUN.JUMP_FWD + p.wallNormal.x * WALLRUN.JUMP_SIDE,
        WALLRUN.JUMP_UP,
        along.z * WALLRUN.JUMP_FWD + p.wallNormal.z * WALLRUN.JUMP_SIDE,
      );
      p.jumpBuffer = 0;
      p.justJumped = true;
      p.justWallJump = true;
      this.exitWallRun();
      const res = this.physics.integrateAndCollide(p, dt);
      this.physics.updateGrounded(p, wasGrounded);
      this.detectLanding(wasGrounded, incomingVy, res.landedImpact);
      return;
    }

    const res = this.physics.integrateAndCollide(p, dt);
    this.physics.updateGrounded(p, wasGrounded);
    this.detectLanding(wasGrounded, incomingVy, res.landedImpact);

    if (p.grounded) {
      this.exitWallRun();
    } else if (
      p.wallTime > WALLRUN.MAX_TIME ||
      p.horizontalSpeed < WALLRUN.MIN_SPEED * 0.7 ||
      !this.parkour.wallStillValid(p)
    ) {
      this.exitWallRun();
    }
  }

  // --- Transitions -----------------------------------------------------

  private tryJump(): void {
    const p = this.player;
    if (p.jumpBuffer <= 0) return;
    if (!(p.grounded || p.coyote > 0)) return;

    // Stand up out of a slide/crouch if there is room.
    if (p.isCrouched && this.physics.hasRoomFor(p, PLAYER.STAND_HEIGHT)) {
      p.mode = 'stand';
      p.height = PLAYER.STAND_HEIGHT;
    }
    p.velocity.y = PLAYER.JUMP_SPEED;
    p.grounded = false;
    p.coyote = 0;
    p.jumpBuffer = 0;
    p.justJumped = true;
    this.jumpCutArmed = true;
  }

  private handleJumpCut(holdJump: boolean): void {
    const p = this.player;
    if (!this.jumpCutArmed) return;
    if (p.velocity.y <= 0) {
      this.jumpCutArmed = false;
    } else if (!holdJump) {
      p.velocity.y *= PLAYER.JUMP_CUT;
      this.jumpCutArmed = false;
    }
  }

  private startSlide(): void {
    const p = this.player;
    p.mode = 'slide';
    p.height = PLAYER.SLIDE_HEIGHT;
    p.slideTime = 0;
    const speed = p.horizontalSpeed;
    const boosted = Math.min(speed * SLIDE.ENTRY_BOOST, SLIDE.ENTRY_MAX);
    if (speed > 0.001) {
      const scale = boosted / speed;
      p.velocity.x *= scale;
      p.velocity.z *= scale;
    }
  }

  private endSlide(): void {
    const p = this.player;
    if (this.physics.hasRoomFor(p, PLAYER.STAND_HEIGHT)) {
      p.mode = 'stand';
      p.height = PLAYER.STAND_HEIGHT;
    } else {
      p.mode = 'crouch';
      p.height = PLAYER.SLIDE_HEIGHT;
    }
  }

  private startWallRun(wall: { side: number; normal: THREE.Vector3 }): void {
    const p = this.player;
    p.mode = 'wallrun';
    p.wallTime = 0;
    p.wallSide = wall.side;
    p.wallNormal.copy(wall.normal).setY(0).normalize();
    // Remove the into-wall velocity component.
    const into = p.velocity.x * p.wallNormal.x + p.velocity.z * p.wallNormal.z;
    if (into < 0) {
      p.velocity.x -= into * p.wallNormal.x;
      p.velocity.z -= into * p.wallNormal.z;
    }
    // Small upward kick to help clear gaps.
    p.velocity.y = Math.max(p.velocity.y, WALLRUN.UP_IMPULSE);
    this.jumpCutArmed = false;
  }

  private exitWallRun(): void {
    const p = this.player;
    p.lastWallNormal.copy(p.wallNormal);
    p.wallCooldown = WALLRUN.COOLDOWN;
    p.mode = 'stand';
    p.wallSide = 0;
  }

  // --- Shared tail: grounded bookkeeping, timers, footsteps ------------

  private tailCommon(dt: number): void {
    const p = this.player;
    if (p.grounded) {
      p.coyote = PLAYER.COYOTE_TIME;
      p.lastWallNormal.set(0, 0, 0); // allow re-using walls after touching ground
    } else {
      p.coyote -= dt;
    }
    p.advanceFootsteps(dt);
  }

  private detectLanding(wasGrounded: boolean, incomingVy: number, resImpact: number): void {
    const p = this.player;
    if (!wasGrounded && p.grounded) {
      const impact = Math.max(resImpact, Math.max(0, -incomingVy));
      p.justLanded = true;
      p.landingImpact = Math.max(p.landingImpact, impact);
    }
  }

  // --- Queries for HUD / audio ----------------------------------------

  get horizontalSpeed(): number {
    return this.player.horizontalSpeed;
  }
}
