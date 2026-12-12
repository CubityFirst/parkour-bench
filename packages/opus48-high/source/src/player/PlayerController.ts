/**
 * PlayerController — the glue that turns input + collision into movement.
 *
 * fixedUpdate() runs the deterministic physics step (gravity, acceleration,
 * jumping, parkour, collision). frameUpdate() runs once per rendered frame and
 * handles mouse look and all the smoothed camera/body feedback. Keeping physics
 * on a fixed timestep makes jumps and collisions behave identically regardless
 * of frame rate.
 */

import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { PHYS, PlayerPhysics } from './PlayerPhysics';
import { Intent, ParkourSystem } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';
import { PlayerBody } from './PlayerBody';
import { GameState } from '../game/GameState';
import { Input } from '../core/Input';
import { AudioManager } from '../audio/AudioManager';

export class PlayerController {
  readonly physics = new PlayerPhysics();
  readonly parkour: ParkourSystem;
  readonly fpCamera: FirstPersonCamera;
  readonly body: PlayerBody;

  /** Short label describing the current special move, for the HUD. */
  moveLabel = '';

  private world: CollisionWorld;
  private input: Input;
  private audio: AudioManager;

  private _f = new THREE.Vector3();
  private _r = new THREE.Vector3();
  private _wish = new THREE.Vector3();
  private _c = new THREE.Vector3();
  private _h = new THREE.Vector3();

  constructor(
    world: CollisionWorld,
    input: Input,
    state: GameState,
    audio: AudioManager,
    aspect: number,
  ) {
    this.world = world;
    this.input = input;
    this.audio = audio;
    this.parkour = new ParkourSystem(world);
    this.fpCamera = new FirstPersonCamera(aspect, state);
    this.body = new PlayerBody(state);
    this.fpCamera.camera.add(this.body.group);
  }

  get camera(): THREE.PerspectiveCamera {
    return this.fpCamera.camera;
  }

  getFeet(): THREE.Vector3 {
    return this.physics.position;
  }

  getBox(out: THREE.Box3): THREE.Box3 {
    const p = this.physics;
    out.min.set(p.position.x - p.radius, p.position.y, p.position.z - p.radius);
    out.max.set(p.position.x + p.radius, p.position.y + p.height, p.position.z + p.radius);
    return out;
  }

  /** Place the player at a feet position facing a yaw, resetting all state. */
  spawn(feet: THREE.Vector3, yaw: number) {
    const p = this.physics;
    p.position.copy(feet);
    p.velocity.set(0, 0, 0);
    p.height = PHYS.standHeight;
    p.mode = 'air';
    p.onGround = false;
    p.groundTag = null;
    p.sliding = false;
    p.wallRunning = false;
    p.wallSide = 0;
    p.scripted = null;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.airborneTime = 0;
    p.slideTimer = 0;
    p.wallRunTimer = 0;
    p.wallCooldown = 0;
    p.footstepDistance = 0;
    p.canCutJump = false;
    p.landImpact = 0;
    p.drainEvents();
    p.yaw = yaw;
    this.fpCamera.reset(yaw);
    this.fpCamera.update(p, 0.0001);
  }

  private readIntent(): Intent {
    const i = this.input;
    return {
      forward: i.isDown('forward'),
      back: i.isDown('back'),
      left: i.isDown('left'),
      right: i.isDown('right'),
      sprint: i.isDown('sprint'),
      jumpPressed: i.justPressed('jump'),
      slideHeld: i.isDown('slide'),
      slidePressed: i.justPressed('slide'),
      vaultPressed: i.justPressed('vault'),
    };
  }

  // -------------------------------------------------------- FIXED UPDATE
  fixedUpdate(dt: number) {
    const p = this.physics;
    const intent = this.readIntent();

    const wasOnGround = p.onGround;
    const prevAirborne = p.airborneTime;
    const fallSpeed = Math.max(0, -p.velocity.y);

    // Scripted vault / mantle fully owns the step.
    if (p.scripted) {
      this.parkour.updateScripted(p, dt);
      this.updateMoveLabel();
      this.dispatchEvents();
      return;
    }

    // Jump buffering.
    if (intent.jumpPressed) p.jumpBufferTimer = PHYS.jumpBuffer;
    else p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

    // Wish direction from look + input.
    const fwd = p.forward(this._f);
    const right = p.right(this._r);
    const wx = (intent.right ? 1 : 0) - (intent.left ? 1 : 0);
    const wz = (intent.forward ? 1 : 0) - (intent.back ? 1 : 0);
    p.wishX = wx;
    p.wishZ = wz;
    p.sprinting = intent.sprint;
    const wishDir = this._wish.set(
      fwd.x * wz + right.x * wx,
      0,
      fwd.z * wz + right.z * wx,
    );
    if (wishDir.lengthSq() > 1e-4) wishDir.normalize();

    // Start a slide on key press.
    if (intent.slidePressed) this.parkour.tryStartSlide(p);

    // Wall run (maintain or latch). Sets reduced-gravity handling below.
    this.parkour.updateWallRun(p, intent, dt);

    // Coyote time.
    if (p.onGround) p.coyoteTimer = PHYS.coyoteTime;
    else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    // Jump (wall jump / ground jump / coyote).
    if (p.jumpBufferTimer > 0) {
      if (p.wallRunning) {
        this.parkour.wallJump(p);
        p.jumpBufferTimer = 0;
        p.canCutJump = true;
      } else if (p.onGround || p.coyoteTimer > 0) {
        if (p.sliding) this.parkour.endSlide(p);
        p.velocity.y = PHYS.jumpSpeed;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.canCutJump = true;
        p.airborneTime = 0.001;
        p.emit('jump');
      }
    }

    // Variable jump height: releasing early clips upward velocity.
    if (p.canCutJump && !this.input.isDown('jump') && p.velocity.y > 0) {
      p.velocity.y *= PHYS.jumpCutoffFactor;
      p.canCutJump = false;
    }
    if (p.velocity.y <= 0) p.canCutJump = false;

    // Gravity (reduced while wall running, with a clamped descent).
    if (p.wallRunning) {
      p.velocity.y -= PHYS.wallRunGravity * dt;
      if (p.velocity.y < -4) p.velocity.y = -4;
    } else {
      p.velocity.y -= PHYS.gravity * dt;
    }

    // Horizontal acceleration / friction by mode.
    if (!p.wallRunning) {
      if (p.sliding) {
        this.parkour.updateSlide(p, intent, dt);
      } else if (p.onGround) {
        this.parkour.tryStandUp(p);
        p.applyFriction(PHYS.groundFriction, dt);
        let wishSpeed = intent.sprint ? PHYS.sprintSpeed : PHYS.walkSpeed;
        if (p.isCrouched) wishSpeed = PHYS.crouchSpeed;
        if (wishDir.lengthSq() > 0) {
          p.accelerate(wishDir, wishSpeed, PHYS.groundAccel, dt);
        }
      } else {
        const wishSpeed = intent.sprint ? PHYS.sprintSpeed : PHYS.walkSpeed;
        if (wishDir.lengthSq() > 0) {
          p.accelerate(wishDir, wishSpeed, PHYS.airAccel, dt);
        }
      }
    }

    // Resolve against world.
    const res = p.integrate(this.world, dt);

    // Robust ground stickiness when at/descending toward a surface.
    if (!p.wallRunning && p.velocity.y <= 0.001) {
      const c = p.center(this._c);
      const h = p.half(this._h);
      const g = this.world.sampleGround(c, h, 0.25);
      if (g.hit) {
        const dy = p.position.y - g.y;
        if (dy <= 0.25 && dy >= -0.02) {
          p.position.y = g.y;
          p.onGround = true;
          p.groundTag = g.tag;
          if (p.velocity.y < 0) p.velocity.y = 0;
        }
      }
    }

    // Step over small lips when blocked horizontally.
    this.parkour.tryStepUp(p, res.hitWallX, res.hitWallZ);

    // Vault / mantle (manual on E, otherwise forgiving automatic triggers).
    if (intent.vaultPressed) {
      this.parkour.tryVaultOrMantle(p, intent, false);
    } else {
      const wantAuto =
        (p.onGround && p.horizontalSpeed() > PHYS.walkSpeed * 1.1) ||
        (!p.onGround && p.velocity.y < 1.5);
      if (wantAuto) this.parkour.tryVaultOrMantle(p, intent, true);
    }

    // Airborne timer + landing detection.
    if (p.onGround) p.airborneTime = 0;
    else p.airborneTime += dt;

    if (p.onGround && !wasOnGround && prevAirborne > 0.12) {
      p.landImpact = fallSpeed;
      p.emit('land', fallSpeed);
    }

    // Footsteps.
    if (p.onGround && !p.sliding && p.horizontalSpeed() > 1.5) {
      p.footstepDistance += p.horizontalSpeed() * dt;
      if (p.footstepDistance > 2.3) {
        p.footstepDistance = 0;
        p.emit('footstep', p.horizontalSpeed());
      }
    } else {
      p.footstepDistance = Math.min(p.footstepDistance, 2.0);
    }

    this.updateMoveLabel();
    this.dispatchEvents();
  }

  // -------------------------------------------------------- FRAME UPDATE
  frameUpdate(dt: number) {
    const { dx, dy } = this.input.consumeMouse();
    this.fpCamera.applyLook(dx, dy);
    this.fpCamera.update(this.physics, dt);
    this.body.update(this.physics, dt);

    // Wind volume tracks speed.
    const speed = this.physics.horizontalSpeed();
    const wind = clamp01((speed - 4) / (PHYS.sprintSpeed + 3 - 4));
    this.audio.setWind(wind);
  }

  private updateMoveLabel() {
    const p = this.physics;
    if (p.scripted) {
      this.moveLabel = p.scripted.type === 'mantle' ? 'MANTLE' : 'VAULT';
    } else if (p.wallRunning) {
      this.moveLabel = 'WALL RUN';
    } else if (p.sliding) {
      this.moveLabel = 'SLIDE';
    } else if (!p.onGround) {
      this.moveLabel = 'AIRBORNE';
    } else if (p.sprinting && p.horizontalSpeed() > PHYS.walkSpeed + 0.4) {
      this.moveLabel = 'SPRINT';
    } else {
      this.moveLabel = '';
    }
  }

  private dispatchEvents() {
    const events = this.physics.drainEvents();
    for (const e of events) {
      this.audio.trigger(e.type, e.intensity ?? 1);
      if (e.type === 'land') {
        this.fpCamera.onLand(e.intensity ?? 1);
      } else if (e.type === 'vault' || e.type === 'mantle') {
        this.fpCamera.onVault();
        this.body.triggerVault();
      }
    }
  }
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
