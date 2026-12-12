import * as THREE from "three";
import { CFG } from "../config";
import { CollisionWorld } from "../world/CollisionWorld";
import { PlayerPhysics } from "./PlayerPhysics";
import { FirstPersonCamera } from "./FirstPersonCamera";
import { ParkourSystem } from "./ParkourSystem";
import { Input } from "../core/Input";
import { PlayerMode, SoundHooks } from "./types";

const _wish = new THREE.Vector3();

/**
 * The player state machine. Owns position + velocity, runs a momentum-based
 * ground/air movement model (Quake-style accelerate + friction) and delegates
 * wall running, vaulting and mantling to the ParkourSystem. Updated on a fixed
 * timestep for frame-rate-independent physics; the camera effects are updated
 * separately at render rate for smoothness.
 */
export class PlayerController {
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  readonly cam: FirstPersonCamera;
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;

  mode = PlayerMode.Ground;
  height = CFG.standHeight;
  radius = CFG.radius;
  standHeight = CFG.standHeight;

  grounded = false;
  crouching = false;
  jumping = false;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private preMoveVelY = 0;
  private footAccum = 0;
  private dt = CFG.fixedDt;

  constructor(
    camera: THREE.PerspectiveCamera,
    readonly world: CollisionWorld,
    readonly input: Input,
    readonly sound: SoundHooks
  ) {
    this.cam = new FirstPersonCamera(camera);
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(this);
  }

  setMode(m: PlayerMode) {
    this.mode = m;
  }

  get speed(): number {
    return Math.hypot(this.vel.x, this.vel.z);
  }

  respawn(pos: THREE.Vector3, yaw: number) {
    this.pos.copy(pos);
    this.vel.set(0, 0, 0);
    this.cam.yaw = yaw;
    this.cam.pitch = 0;
    this.mode = PlayerMode.Ground;
    this.height = CFG.standHeight;
    this.crouching = false;
    this.jumping = false;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.preMoveVelY = 0;
    this.parkour.reset();
    this.sound.slide(false);
    this.sound.wallrun(false);
  }

  // ---------------------------------------------------------- fixed update
  fixedUpdate(dt: number) {
    this.dt = dt;
    this.parkour.decay(dt);
    this.cam.updateBasis();

    // Scripted moves fully drive the body.
    if (this.mode === PlayerMode.Mantle) {
      this.parkour.updateMantle(dt);
      this.input.pressed("Space"); // consume
      return;
    }
    if (this.mode === PlayerMode.Vault) {
      this.parkour.updateVault(dt);
      return;
    }

    const mv = this.input.moveAxis();
    const wishMoving = mv.x !== 0 || mv.y !== 0;
    const sprintKey = this.input.isDown("ShiftLeft", "ShiftRight");
    const crouchDown = this.input.isDown("ControlLeft", "ControlRight", "KeyC");
    const crouchPressed = this.input.pressed("ControlLeft", "ControlRight", "KeyC");

    // World-space wish direction from the flat camera basis.
    const f = this.cam.forward;
    const r = this.cam.right;
    _wish.set(f.x * mv.y + r.x * mv.x, 0, f.z * mv.y + r.z * mv.x);
    if (_wish.lengthSq() > 0) _wish.normalize();

    // Jump buffer + coyote timers.
    if (this.input.pressed("Space")) this.jumpBufferTimer = CFG.jumpBuffer;
    else this.jumpBufferTimer -= dt;
    this.coyoteTimer -= dt;

    // Vault (E) from ground or air.
    if (
      this.input.pressed("KeyE") &&
      (this.mode === PlayerMode.Ground || this.mode === PlayerMode.Air)
    ) {
      if (this.parkour.tryStartVault()) return;
    }

    // --- Mode-specific horizontal update ---
    if (this.mode === PlayerMode.WallRun) {
      this.parkour.updateWallRun(dt);
    } else if (this.mode === PlayerMode.Slide) {
      this.slideUpdate(dt, _wish, crouchDown);
    } else if (this.grounded) {
      this.groundMove(dt, _wish, wishMoving, sprintKey, crouchDown, crouchPressed);
    } else {
      this.airMove(dt, _wish);
    }

    // Gravity (wall run manages its own vertical motion).
    if (this.mode !== PlayerMode.WallRun) {
      this.vel.y -= CFG.gravity * dt;
      if (this.grounded && this.vel.y < 0) this.vel.y = -CFG.groundStick;
    }

    // Integrate + collide.
    this.preMoveVelY = this.vel.y;
    const res = this.physics.move(this.pos, this.vel, dt, this.height, this.radius);

    const groundedNow =
      res.grounded ||
      (this.vel.y <= 0.02 && this.physics.groundCheck(this.pos, this.radius));
    this.resolveGroundTransition(groundedNow);

    // Airborne parkour: try wall run, else try to grab a ledge.
    if (!this.grounded && this.mode === PlayerMode.Air) {
      if (!this.parkour.tryStartWallRun()) {
        this.parkour.tryStartMantle();
      }
    }

    // Footsteps.
    if (this.grounded && this.mode !== PlayerMode.Slide && this.speed > 1.5) {
      this.footAccum += this.speed * dt;
      const stride = this.crouching ? 1.5 : 2.3;
      if (this.footAccum > stride) {
        this.footAccum = 0;
        this.sound.footstep();
      }
    }
  }

  // ------------------------------------------------------------ ground move
  private groundMove(
    dt: number,
    wish: THREE.Vector3,
    wishMoving: boolean,
    sprintKey: boolean,
    crouchDown: boolean,
    crouchPressed: boolean
  ) {
    // Start a slide when crouching at pace.
    if (crouchPressed && this.speed >= CFG.slideMinTrigger) {
      this.startSlide();
      return;
    }

    // Crouch / stand handling.
    if (crouchDown) {
      this.crouching = true;
    } else if (this.crouching) {
      if (this.physics.hasHeadroom(this.pos, this.standHeight, this.radius)) {
        this.crouching = false;
      }
    }
    this.height = this.crouching ? CFG.slideHeight : CFG.standHeight;

    let maxSpeed = sprintKey && !this.crouching ? CFG.sprintSpeed : CFG.walkSpeed;
    if (this.crouching) maxSpeed = CFG.crouchSpeed;

    this.applyFriction(dt, CFG.friction);
    if (wishMoving) this.accelerate(wish, maxSpeed, CFG.groundAccel, dt);

    // Jump (with coyote + buffer).
    if (this.jumpBufferTimer > 0 && (this.grounded || this.coyoteTimer > 0)) {
      this.doJump();
    }
  }

  // --------------------------------------------------------------- air move
  private airMove(dt: number, wish: THREE.Vector3) {
    if (wish.lengthSq() > 0) {
      this.accelerate(wish, CFG.sprintSpeed, CFG.airAccel, dt);
    }
    // Variable jump height: release early to cut the rise.
    if (!this.input.isDown("Space") && this.jumping && this.vel.y > 0) {
      this.vel.y *= CFG.jumpCutMul;
      this.jumping = false;
    }
  }

  // ----------------------------------------------------------------- slide
  private startSlide() {
    this.mode = PlayerMode.Slide;
    this.crouching = true;
    this.height = CFG.slideHeight;
    const hs = this.speed;
    if (hs > 0.1) {
      const sp = Math.max(hs, CFG.slideBoost);
      const inv = sp / hs;
      this.vel.x *= inv;
      this.vel.z *= inv;
    } else {
      this.vel.x = this.cam.forward.x * CFG.slideBoost;
      this.vel.z = this.cam.forward.z * CFG.slideBoost;
    }
    this.sound.slide(true);
  }

  private slideUpdate(dt: number, wish: THREE.Vector3, crouchDown: boolean) {
    this.height = CFG.slideHeight;
    // A touch of steering, but never speeds the slide up.
    if (wish.lengthSq() > 0) {
      this.accelerate(wish, this.speed, CFG.groundAccel * 0.12, dt);
    }
    this.applyFriction(dt, CFG.slideFriction);

    // Jump out of a slide.
    if (this.jumpBufferTimer > 0 && (this.grounded || this.coyoteTimer > 0)) {
      this.endSlide(crouchDown);
      this.doJump();
      return;
    }
    // Slid off an edge.
    if (!this.grounded) {
      this.endSlide(crouchDown);
      return;
    }
    // Ended by releasing crouch (with headroom) or dropping below min speed.
    const roomToStand = this.physics.hasHeadroom(
      this.pos,
      this.standHeight,
      this.radius
    );
    if ((!crouchDown && roomToStand) || this.speed < CFG.slideMinSpeed) {
      if (roomToStand && !crouchDown) this.endSlide(false);
      else if (this.speed < CFG.slideMinSpeed) this.endSlide(crouchDown);
    }
  }

  private endSlide(stayCrouched: boolean) {
    this.sound.slide(false);
    const roomToStand = this.physics.hasHeadroom(
      this.pos,
      this.standHeight,
      this.radius
    );
    this.crouching = stayCrouched || !roomToStand;
    this.height = this.crouching ? CFG.slideHeight : CFG.standHeight;
    this.mode = this.grounded ? PlayerMode.Ground : PlayerMode.Air;
  }

  // ------------------------------------------------------------------ jump
  private doJump() {
    if (this.crouching && this.physics.hasHeadroom(this.pos, this.standHeight, this.radius)) {
      this.crouching = false;
      this.height = CFG.standHeight;
    }
    this.vel.y = CFG.jumpVel;
    this.jumping = true;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    if (this.mode === PlayerMode.Ground || this.mode === PlayerMode.Slide) {
      this.mode = PlayerMode.Air;
    }
    this.sound.jump();
  }

  // ----------------------------------------------------- ground transition
  private resolveGroundTransition(groundedNow: boolean) {
    if (groundedNow && !this.grounded) {
      // Landed.
      const fall = this.preMoveVelY;
      if (fall < -6) {
        const impact = Math.min(1, -fall / 18);
        this.cam.land(0.1 + impact * 0.22);
        this.sound.land(impact);
      }
      this.jumping = false;
      if (this.mode === PlayerMode.Air) this.mode = PlayerMode.Ground;
      this.coyoteTimer = CFG.coyoteTime;
      // Buffered jump on landing.
      if (this.jumpBufferTimer > 0) this.doJump();
    } else if (!groundedNow && this.grounded) {
      // Walked off a ledge.
      this.coyoteTimer = CFG.coyoteTime;
      if (this.mode === PlayerMode.Ground) this.mode = PlayerMode.Air;
    }
    this.grounded = groundedNow;
    if (groundedNow) this.coyoteTimer = CFG.coyoteTime;
  }

  // ------------------------------------------------------- movement helpers
  private accelerate(
    wish: THREE.Vector3,
    maxSpeed: number,
    accel: number,
    dt: number
  ) {
    const cur = this.vel.x * wish.x + this.vel.z * wish.z;
    const add = maxSpeed - cur;
    if (add <= 0) return;
    let acc = accel * maxSpeed * dt;
    if (acc > add) acc = add;
    this.vel.x += wish.x * acc;
    this.vel.z += wish.z * acc;
  }

  private applyFriction(dt: number, friction: number) {
    const hs = this.speed;
    if (hs < 0.02) {
      this.vel.x = 0;
      this.vel.z = 0;
      return;
    }
    const control = Math.max(hs, 4);
    const drop = control * friction * dt;
    const ns = Math.max(0, hs - drop) / hs;
    this.vel.x *= ns;
    this.vel.z *= ns;
  }

  // ------------------------------------------------------ camera (render rate)
  updateCamera(renderDt: number) {
    const mv = this.input.locked ? this.input.moveAxis() : { x: 0, y: 0 };
    const eye =
      this.crouching || this.mode === PlayerMode.Slide
        ? CFG.eyeSlide
        : CFG.eyeStand;
    this.cam.update({
      pos: this.pos,
      eyeHeight: eye,
      speed: this.speed,
      grounded: this.grounded,
      moving: this.speed > 0.6,
      strafe: mv.x,
      wallRunSide: this.parkour.wallSide,
      sprinting: this.input.isDown("ShiftLeft", "ShiftRight"),
      dt: renderDt,
    });
  }
}
