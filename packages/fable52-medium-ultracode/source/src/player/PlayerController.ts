/**
 * The player facade used by the game: owns the body, runs exactly one fixed movement
 * step per `step()` call, exposes a live read-only snapshot and emits gameplay events.
 * Pure logic: no DOM, no Three.js - it can be simulated headlessly.
 */
import type {
  InputState,
  MoveState,
  PlayerEventMap,
  PlayerEventName,
  PlayerSnapshot,
  Vec3Tuple,
} from '../core/types';
import type { CollisionWorld } from '../world/CollisionWorld';
import { MovementConfig, type MovementConfigType } from './MovementConfig';
import { ParkourSystem } from './ParkourSystem';
import { PlayerPhysics, type MovementTuning, type PlayerEmit } from './PlayerPhysics';

const MAX_PITCH = Math.PI / 2 - 0.02;
const EYE_SMOOTH_RATE = 13;
const STEP_SMOOTH_RATE = 14;

type Listener<K extends PlayerEventName> = (e: PlayerEventMap[K]) => void;

export class PlayerController {
  readonly config: MovementTuning;
  /** Live object, updated at the end of every step. */
  readonly snapshot: PlayerSnapshot;

  private readonly physics: PlayerPhysics;
  private readonly parkour: ParkourSystem;
  private readonly listeners: { [K in PlayerEventName]?: Listener<K>[] } = {};
  private yaw = 0;
  private pitch = 0;
  private eye: number;
  private stride = 0;
  /** Seconds left in which a buffered E press is still honoured (see interactBufferTime). */
  private interactBuffer = 0;

  constructor(
    readonly world: CollisionWorld,
    config?: Partial<{ [K in keyof MovementConfigType]: number }>,
  ) {
    this.config = { ...MovementConfig, ...config };
    const emit: PlayerEmit = (name, payload) => this.emit(name, payload);
    this.physics = new PlayerPhysics(world, this.config, emit);
    this.parkour = new ParkourSystem(world, this.physics, this.config, emit);
    this.eye = this.config.standEye;
    this.snapshot = {
      position: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      state: 'air',
      onGround: false,
      speed: 0,
      sprinting: false,
      height: this.config.standHeight,
      eyeHeight: this.config.standEye,
      wallSide: 0,
      actionProgress: 0,
    };
    this.writeSnapshot();
  }

  /* ------------------------------------------------------------------ */
  /* Events                                                              */
  /* ------------------------------------------------------------------ */

  /** Subscribes to a player event. Returns an unsubscribe function. */
  on<K extends PlayerEventName>(name: K, cb: (e: PlayerEventMap[K]) => void): () => void {
    let list = this.listeners[name] as Listener<K>[] | undefined;
    if (!list) {
      list = [];
      (this.listeners as Record<string, unknown>)[name] = list;
    }
    list.push(cb);
    const owner = list;
    return () => {
      const i = owner.indexOf(cb);
      if (i >= 0) owner.splice(i, 1);
    };
  }

  private emit<K extends PlayerEventName>(name: K, payload: PlayerEventMap[K]): void {
    const list = this.listeners[name] as Listener<K>[] | undefined;
    if (!list) return;
    for (let i = 0; i < list.length; i++) list[i](payload);
  }

  /* ------------------------------------------------------------------ */
  /* Look                                                                */
  /* ------------------------------------------------------------------ */

  addLook(deltaYaw: number, deltaPitch: number): void {
    this.setLook(this.yaw + deltaYaw, this.pitch + deltaPitch);
  }

  setLook(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch > MAX_PITCH ? MAX_PITCH : pitch < -MAX_PITCH ? -MAX_PITCH : pitch;
    this.snapshot.yaw = this.yaw;
    this.snapshot.pitch = this.pitch;
  }

  /* ------------------------------------------------------------------ */
  /* Simulation                                                          */
  /* ------------------------------------------------------------------ */

  /** Resets velocity and every piece of movement state, then emits 'respawn'. */
  respawn(position: Vec3Tuple, yaw: number): void {
    this.physics.reset(position[0], position[1], position[2]);
    this.parkour.reset();
    this.yaw = yaw;
    this.pitch = 0;
    this.eye = this.config.standEye;
    this.stride = 0;
    this.interactBuffer = 0;
    this.writeSnapshot();
    this.emit('respawn', {});
  }

  /** Exactly one fixed step (the game calls this with dt = 1/120 from its accumulator). */
  step(dt: number, input: InputState): void {
    const physics = this.physics;
    const parkour = this.parkour;
    const b = physics.body;

    // Timers and buffered presses.
    if (b.coyote > 0 && !b.onGround) b.coyote -= dt;
    if (b.landingFriction > 0) b.landingFriction -= dt;
    if (b.jumpBuffer > 0) b.jumpBuffer -= dt;
    if (input.jumpPressed) b.jumpBuffer = this.config.jumpBufferTime;
    if (this.interactBuffer > 0) this.interactBuffer -= dt;
    if (input.interactPressed) this.interactBuffer = this.config.interactBufferTime;
    parkour.tick(dt, input);

    // Look basis (yaw 0 looks down -Z) and the world-space wish direction.
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    const lookX = -sin;
    const lookZ = -cos;
    let wishX = lookX * input.moveZ + cos * input.moveX;
    let wishZ = lookZ * input.moveZ - sin * input.moveX;
    let wishMag = Math.sqrt(wishX * wishX + wishZ * wishZ);
    if (wishMag > 1e-6) {
      wishX /= wishMag;
      wishZ /= wishMag;
      if (wishMag > 1) wishMag = 1;
    } else {
      wishX = wishZ = wishMag = 0;
    }

    this.simulate(dt, input, lookX, lookZ, wishX, wishZ, wishMag);

    // Footsteps: cadence follows speed, only while running on the ground.
    const speed = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    if (parkour.mode === 'none' && b.onGround && speed > 1.2) {
      this.stride += speed * dt;
      const strideLength = b.crouched ? 0.9 : 1.2 + speed * 0.11;
      if (this.stride >= strideLength) {
        this.stride -= strideLength;
        this.emit('footstep', { sprinting: b.sprinting });
      }
    } else if (!b.onGround || parkour.mode !== 'none') {
      // Land mid-stride so the first step after touching down comes quickly.
      this.stride = 0.6;
    }

    // Smoothed eye height (crouch / slide) plus the decaying step-up offset.
    const eyeTarget = b.crouched ? this.config.slideEye : this.config.standEye;
    this.eye += (eyeTarget - this.eye) * (1 - Math.exp(-EYE_SMOOTH_RATE * dt));
    b.stepOffset *= Math.exp(-STEP_SMOOTH_RATE * dt);

    this.writeSnapshot();
  }

  private simulate(
    dt: number,
    input: InputState,
    lookX: number,
    lookZ: number,
    wishX: number,
    wishZ: number,
    wishMag: number,
  ): void {
    const physics = this.physics;
    const parkour = this.parkour;
    const b = physics.body;

    if (parkour.mode === 'vault' || parkour.mode === 'mantle') {
      parkour.updateScripted(dt);
      return;
    }

    // E: vault the obstacle ahead, otherwise climb the ledge ahead. The press is buffered for a
    // moment, so E hit a stride too early at full sprint still vaults when the wall comes in reach.
    if (
      (input.interactPressed || this.interactBuffer > 0) &&
      (parkour.tryVault(lookX, lookZ) || parkour.tryMantle(lookX, lookZ, false))
    ) {
      this.interactBuffer = 0;
      parkour.updateScripted(dt);
      return;
    }

    if (parkour.mode === 'wallrun') {
      if (parkour.updateWallRun(dt, input)) return;
    } else if (parkour.mode === 'slide') {
      parkour.updateSlide(dt, input, wishX, wishZ, wishMag);
      return;
    }

    if (b.onGround) {
      if (parkour.tryStartSlide()) {
        parkour.updateSlide(dt, input, wishX, wishZ, wishMag);
        return;
      }
    } else {
      if (parkour.tryGraceWallJump()) {
        physics.applyGravity(dt, 1);
        physics.move(dt);
        return;
      }
      if (parkour.tryStartWallRun(input, lookX, lookZ)) {
        parkour.updateWallRun(dt, input);
        return;
      }
      if (wishMag > 0.1 && parkour.tryMantle(wishX, wishZ, true)) {
        parkour.updateScripted(dt);
        return;
      }
    }

    physics.step(dt, input, wishX, wishZ, wishMag);
  }

  private writeSnapshot(): void {
    const b = this.physics.body;
    const parkour = this.parkour;
    const s = this.snapshot;
    s.position.x = b.x;
    s.position.y = b.y;
    s.position.z = b.z;
    s.velocity.x = b.vx;
    s.velocity.y = b.vy;
    s.velocity.z = b.vz;
    s.yaw = this.yaw;
    s.pitch = this.pitch;
    let state: MoveState;
    if (parkour.mode !== 'none') state = parkour.mode;
    else state = b.onGround ? 'ground' : 'air';
    s.state = state;
    s.onGround = b.onGround;
    s.speed = Math.sqrt(b.vx * b.vx + b.vz * b.vz);
    s.sprinting = b.sprinting && b.onGround && parkour.mode === 'none';
    s.height = b.height;
    s.eyeHeight = this.eye + b.stepOffset;
    s.wallSide = parkour.wallSide;
    s.actionProgress = parkour.actionProgress;
  }
}
