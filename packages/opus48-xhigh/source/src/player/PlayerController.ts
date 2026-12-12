import { MathUtils, Vector3 } from 'three';
import { PHYS, moveAndCollide, MoveResult, areaClear } from './PlayerPhysics';
import { FirstPersonCamera } from './FirstPersonCamera';
import { ParkourSystem, Move } from './ParkourSystem';
import { CollisionWorld } from '../world/CollisionWorld';
import { Input } from '../game/Input';
import { AudioManager } from '../audio/AudioManager';
import { PlayerBody } from './PlayerBody';

const _f = new Vector3();
const _r = new Vector3();
const _wish = new Vector3();

/**
 * PlayerController - the heart of the game. Owns player kinematic state and runs
 * the fixed-timestep movement update, delegating special moves to ParkourSystem
 * and all camera feedback to FirstPersonCamera.
 *
 * Position (`pos`) is the feet / bottom-centre of the player AABB.
 */
export class PlayerController {
  pos = new Vector3();
  vel = new Vector3();
  radius: number = PHYS.radius;
  height: number = PHYS.standHeight;
  grounded = false;
  wallSide = 0; // written by ParkourSystem, read by the camera

  readonly parkour: ParkourSystem;

  // timers / jump state
  private coyote = 0;
  private jumpBuffer = 0;
  private isJumping = false;
  private jumpCutReady = false;

  // visuals
  private eyeHeight: number = PHYS.eyeStand;
  private lastStrafe = 0;
  private stepAccum = 0;

  // spawn / checkpoint
  private spawnPos = new Vector3();
  private spawnYaw = 0;

  constructor(
    public readonly world: CollisionWorld,
    public readonly cam: FirstPersonCamera,
    public readonly input: Input,
    public readonly audio: AudioManager,
    public readonly body: PlayerBody,
  ) {
    this.parkour = new ParkourSystem(this);
  }

  setSpawn(pos: Vector3, yaw: number) {
    this.spawnPos.copy(pos);
    this.spawnYaw = yaw;
  }

  respawn() {
    this.pos.copy(this.spawnPos);
    this.vel.set(0, 0, 0);
    this.grounded = false;
    this.height = PHYS.standHeight;
    this.eyeHeight = PHYS.eyeStand;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.isJumping = false;
    this.cam.yaw = this.spawnYaw;
    this.cam.pitch = 0;
    this.parkour.reset();
    this.wallSide = 0;
    this.stepAccum = 0;
    // stop any continuous sfx that were mid-play
    this.audio.slide(false);
    this.audio.setWind(0);
  }

  /** Centralised post-move bookkeeping: landing feedback + grounded update. */
  applyMoveResult(res: MoveResult) {
    const wasAir = !this.grounded;
    this.grounded = res.grounded;
    if (res.grounded && wasAir && res.landedSpeed > 2.2) {
      const strength = MathUtils.clamp(res.landedSpeed * 0.03, 0.04, 0.3);
      this.cam.impact(strength);
      this.audio.land(res.landedSpeed);
    }
    if (res.ceiling && this.vel.y > 0) this.vel.y = 0;
  }

  // =========================================================================
  // Fixed-timestep physics update
  // =========================================================================
  fixedUpdate(dt: number) {
    this.parkour.tickTimers(dt);

    // grounded-based timers (use previous frame's grounded)
    if (this.grounded) this.coyote = PHYS.coyoteTime;
    else this.coyote = Math.max(0, this.coyote - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    switch (this.parkour.move) {
      case Move.Slide:
        this.parkour.updateSlide(dt);
        break;
      case Move.WallRun:
        this.parkour.updateWallRun(dt);
        break;
      case Move.Vault:
      case Move.Mantle:
        this.parkour.updateScripted(dt);
        break;
      case Move.None:
      default:
        this.normalLocomotion(dt);
        break;
    }

    // Clamp fall speed.
    if (this.vel.y < -PHYS.maxFallSpeed) this.vel.y = -PHYS.maxFallSpeed;
  }

  private normalLocomotion(dt: number) {
    const input = this.input;
    this.parkour.updateCrouch(this);

    const crouched = this.parkour.crouched;
    this.height = crouched ? PHYS.slideHeight : PHYS.standHeight;

    // --- desired direction ---
    const mv = input.moveVector();
    this.lastStrafe = mv.x;
    this.cam.forward(_f);
    this.cam.right(_r);
    _wish.set(_f.x * mv.z + _r.x * mv.x, 0, _f.z * mv.z + _r.z * mv.x);
    const wishLen = Math.hypot(_wish.x, _wish.z);
    if (wishLen > 0) _wish.multiplyScalar(1 / wishLen);
    const sprinting = input.isDown('sprint') && wishLen > 0 && !crouched;
    const movingForward = mv.z > 0;

    // --- transitions that take over the frame ---
    // Slide / crouch
    if (input.consumePressed('slide') && this.grounded && !crouched) {
      const sp = Math.hypot(this.vel.x, this.vel.z);
      if (sp > PHYS.walkSpeed * 0.75) {
        this.parkour.startSlide();
        this.parkour.updateSlide(dt);
        return;
      }
      this.parkour.crouched = true;
      this.height = PHYS.slideHeight;
    }
    // Vault (E, or auto when sprinting into a low obstacle)
    if (this.grounded) {
      if (input.consumePressed('vault')) {
        if (this.parkour.tryVault(false)) return;
      } else if (sprinting && movingForward) {
        if (this.parkour.tryVault(true)) return;
      }
    } else {
      // Mantle when airborne and coming up short on a ledge
      if (this.parkour.tryMantle()) return;
    }

    const targetSpeed = crouched ? PHYS.crouchSpeed : sprinting ? PHYS.sprintSpeed : PHYS.walkSpeed;

    // --- acceleration ---
    if (this.grounded) this.groundMove(_wish, wishLen, targetSpeed, dt);
    else this.airMove(_wish, wishLen, targetSpeed, dt);

    // --- gravity ---
    this.vel.y -= PHYS.gravity * dt;

    // --- jump ---
    this.handleJump(input.isDown('jump'));

    // --- soft horizontal speed cap (prevents runaway / tunnelling) ---
    const hs = Math.hypot(this.vel.x, this.vel.z);
    const cap = 15.5;
    if (hs > cap) {
      this.vel.x *= cap / hs;
      this.vel.z *= cap / hs;
    }

    // --- integrate & collide ---
    const res = moveAndCollide(this.world, this.pos, this.vel, this.radius, this.height, dt);
    this.applyMoveResult(res);

    // --- try wall-run when airborne ---
    if (!this.grounded && this.parkour.move === Move.None) {
      this.parkour.tryWallRun();
    }
  }

  private groundMove(wish: Vector3, wishLen: number, targetSpeed: number, dt: number) {
    // Friction (always on the ground) -> momentum that bleeds off naturally.
    let speed = Math.hypot(this.vel.x, this.vel.z);
    if (speed > 0.0001) {
      const drop = speed * PHYS.groundFriction * dt;
      const ns = Math.max(0, speed - drop);
      this.vel.x *= ns / speed;
      this.vel.z *= ns / speed;
    }
    // Accelerate toward wish direction up to target speed.
    if (wishLen > 0) {
      const current = this.vel.x * wish.x + this.vel.z * wish.z;
      const add = targetSpeed - current;
      if (add > 0) {
        const accel = Math.min(PHYS.groundAccel * dt, add);
        this.vel.x += wish.x * accel;
        this.vel.z += wish.z * accel;
      }
    }
  }

  private airMove(wish: Vector3, wishLen: number, targetSpeed: number, dt: number) {
    // No friction in the air => horizontal momentum is conserved. Limited
    // steering lets the player fine-tune a jump without killing their speed.
    if (wishLen > 0) {
      const current = this.vel.x * wish.x + this.vel.z * wish.z;
      const add = targetSpeed - current;
      if (add > 0) {
        const accel = Math.min(PHYS.airAccel * PHYS.airControl * dt, add);
        this.vel.x += wish.x * accel;
        this.vel.z += wish.z * accel;
      }
    }
  }

  private handleJump(jumpHeld: boolean) {
    if (this.input.consumePressed('jump')) this.jumpBuffer = PHYS.jumpBuffer;

    if (this.jumpBuffer > 0 && (this.grounded || this.coyote > 0)) {
      this.vel.y = PHYS.jumpSpeed;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.isJumping = true;
      this.jumpCutReady = true;
      this.audio.jump();
    }

    // Variable jump height: releasing early cuts the ascent once.
    if (this.isJumping && this.jumpCutReady && !jumpHeld && this.vel.y > 0) {
      this.vel.y *= PHYS.jumpCut;
      this.jumpCutReady = false;
    }
    if (this.grounded) this.isJumping = false;
  }

  // =========================================================================
  // Render-rate update (camera smoothing, body, audio feedback)
  // =========================================================================
  renderUpdate(dt: number) {
    const sliding = this.parkour.move === Move.Slide;
    const crouched = this.parkour.crouched;
    const targetEye = sliding || crouched ? PHYS.eyeSlide : PHYS.eyeStand;
    this.eyeHeight = MathUtils.damp(this.eyeHeight, targetEye, 12, dt);

    const speed = Math.hypot(this.vel.x, this.vel.z);
    const moving = speed > 0.4;

    const eye = _f.set(this.pos.x, this.pos.y + this.eyeHeight, this.pos.z);
    this.cam.update(dt, {
      eye,
      speed,
      grounded: this.grounded,
      moving,
      strafe: this.lastStrafe,
      wallSide: this.wallSide,
      extraPitch: this.parkour.camExtraPitch,
    });

    // body
    this.body.update(dt, {
      feet: this.pos,
      yaw: this.cam.yaw,
      pitch: this.cam.pitch,
      speed,
      grounded: this.grounded,
      sprinting: this.input.isDown('sprint'),
      reaching: this.parkour.reaching,
    });

    // wind + footsteps
    this.audio.setWind(MathUtils.clamp((speed - 6) / 7, 0, 1));
    if (this.grounded && moving && !sliding) {
      this.stepAccum += speed * dt;
      const stepLen = 2.35;
      if (this.stepAccum >= stepLen) {
        this.stepAccum -= stepLen;
        this.audio.footstep();
      }
    } else if (!this.grounded) {
      this.stepAccum = 1.6; // land with an immediate first step
    }
  }

  // --- queries for HUD / level ---
  get speed(): number {
    return Math.hypot(this.vel.x, this.vel.z);
  }

  get speedKmh(): number {
    return Math.round(this.speed * 3.6);
  }

  get moveState(): Move {
    return this.parkour.move;
  }
}
