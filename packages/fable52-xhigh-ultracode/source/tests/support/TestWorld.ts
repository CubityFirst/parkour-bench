/**
 * Test support: build small collision worlds by hand and drive a `PlayerController`
 * through them with held keys, the way the real input layer does.
 */
import { CollisionWorld } from '../../src/world/CollisionWorld';
import type { Collider } from '../../src/world/CollisionWorld';
import { createPlayerConfig } from '../../src/player/PlayerConfig';
import type { PlayerConfig } from '../../src/player/PlayerConfig';
import { PlayerController } from '../../src/player/PlayerController';
import type { InputFrame, PlayerEvent, PlayerEventType, PlayerState } from '../../src/player/PlayerTypes';
import type { ColliderSpec, SpawnPoint } from '../../src/world/types';

/** Yaw values that look exactly along the four axes. */
export const YAW = {
  negZ: 0,
  posZ: Math.PI,
  negX: Math.PI / 2,
  posX: -Math.PI / 2,
} as const;

export function box(
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  flags = 0,
): ColliderSpec {
  return { minX, minY, minZ, maxX, maxY, maxZ, flags };
}

/** A slab whose top face is at `topY`. */
export function slab(minX: number, minZ: number, maxX: number, maxZ: number, topY = 0, thickness = 1): ColliderSpec {
  return box(minX, topY - thickness, minZ, maxX, topY, maxZ);
}

export function buildWorld(boxes: readonly ColliderSpec[]): CollisionWorld {
  const world = new CollisionWorld();
  for (const spec of boxes) world.addBox(spec, spec.flags ?? 0);
  return world;
}

/** Keys held during one tick. `jump`, `slide` and `interact` are turned into press edges by the sim. */
export interface Keys {
  moveX?: number;
  moveZ?: number;
  sprint?: boolean;
  jump?: boolean;
  slide?: boolean;
  interact?: boolean;
  yaw?: number;
  pitch?: number;
}

export type KeySource = Keys | ((sim: Sim) => Keys);

export interface SimOptions {
  config?: Partial<PlayerConfig>;
  spawn?: Partial<SpawnPoint>;
}

export interface LoggedEvent {
  time: number;
  event: PlayerEvent;
}

export class Sim {
  readonly world: CollisionWorld;
  readonly config: PlayerConfig;
  readonly player: PlayerController;
  readonly state: PlayerState;
  readonly log: LoggedEvent[] = [];
  /** Simulated seconds since the sim was created. */
  time = 0;
  ticks = 0;
  yaw = 0;
  pitch = 0;

  private readonly frame: InputFrame;
  private jumpWasHeld = false;
  private slideWasHeld = false;
  private interactWasHeld = false;

  constructor(boxes: readonly ColliderSpec[] | CollisionWorld, options: SimOptions = {}) {
    this.world = boxes instanceof CollisionWorld ? boxes : buildWorld(boxes);
    this.config = createPlayerConfig(options.config);
    this.player = new PlayerController(this.world, this.config);
    this.state = this.player.state;
    this.player.onEvent((event) => this.log.push({ time: this.time, event: { ...event } }));
    const spawn = { x: 0, y: 0, z: 0, yaw: 0, ...options.spawn };
    this.yaw = spawn.yaw;
    this.player.respawn(spawn);
    this.frame = {
      moveX: 0,
      moveZ: 0,
      sprint: false,
      jumpHeld: false,
      jumpPressed: false,
      slideHeld: false,
      slidePressed: false,
      interactPressed: false,
      yaw: this.yaw,
      pitch: 0,
    };
  }

  /** Advances one fixed tick with the given keys held. */
  step(keys: Keys = {}): void {
    const frame = this.frame;
    if (keys.yaw !== undefined) this.yaw = keys.yaw;
    if (keys.pitch !== undefined) this.pitch = keys.pitch;
    const jump = keys.jump === true;
    const slide = keys.slide === true;
    const interact = keys.interact === true;
    frame.moveX = keys.moveX ?? 0;
    frame.moveZ = keys.moveZ ?? 0;
    frame.sprint = keys.sprint === true;
    frame.jumpHeld = jump;
    frame.jumpPressed = jump && !this.jumpWasHeld;
    frame.slideHeld = slide;
    frame.slidePressed = slide && !this.slideWasHeld;
    frame.interactPressed = interact && !this.interactWasHeld;
    frame.yaw = this.yaw;
    frame.pitch = this.pitch;
    this.jumpWasHeld = jump;
    this.slideWasHeld = slide;
    this.interactWasHeld = interact;

    this.player.step(frame);
    this.ticks++;
    this.time = this.ticks * this.config.fixedDt;
  }

  /** Runs for `seconds` of simulated time. `eachTick` is called after every tick. */
  run(seconds: number, keys: KeySource = {}, eachTick?: (sim: Sim) => void): void {
    const count = Math.round(seconds / this.config.fixedDt);
    for (let i = 0; i < count; i++) {
      this.step(typeof keys === 'function' ? keys(this) : keys);
      if (eachTick) eachTick(this);
    }
  }

  /** Runs until `done` returns true (checked after each tick). Returns false when `maxSeconds` ran out first. */
  runUntil(done: (sim: Sim) => boolean, keys: KeySource = {}, maxSeconds = 10, eachTick?: (sim: Sim) => void): boolean {
    const count = Math.round(maxSeconds / this.config.fixedDt);
    for (let i = 0; i < count; i++) {
      this.step(typeof keys === 'function' ? keys(this) : keys);
      if (eachTick) eachTick(this);
      if (done(this)) return true;
    }
    return false;
  }

  respawn(spawn: Partial<SpawnPoint>): void {
    const full = { x: 0, y: 0, z: 0, yaw: 0, ...spawn };
    this.yaw = full.yaw;
    this.player.respawn(full);
  }

  eventsOf<T extends PlayerEventType>(type: T): Extract<PlayerEvent, { type: T }>[] {
    const found: Extract<PlayerEvent, { type: T }>[] = [];
    for (const entry of this.log) {
      if (entry.event.type === type) found.push(entry.event as Extract<PlayerEvent, { type: T }>);
    }
    return found;
  }

  count(type: PlayerEventType): number {
    return this.eventsOf(type).length;
  }

  /** Time of the first event of a type at or after `from`, or -1. */
  timeOf(type: PlayerEventType, from = 0): number {
    for (const entry of this.log) {
      if (entry.event.type === type && entry.time >= from) return entry.time;
    }
    return -1;
  }

  clearEvents(): void {
    this.log.length = 0;
  }

  /** Horizontal speed right now. */
  get speed(): number {
    return Math.hypot(this.state.velocity.x, this.state.velocity.z);
  }

  /**
   * How deep the player's box currently sits inside the world's colliders: the largest,
   * over all overlapping colliders, of the smallest overlap along any axis. 0 when free.
   */
  penetration(): number {
    return penetrationDepth(this.world, this.state, this.config.radius);
  }
}

const overlapScratch: Collider[] = [];

export function penetrationDepth(world: CollisionWorld, state: PlayerState, radius: number): number {
  const position = state.position;
  const minX = position.x - radius;
  const maxX = position.x + radius;
  const minY = position.y;
  const maxY = position.y + state.height;
  const minZ = position.z - radius;
  const maxZ = position.z + radius;
  const count = world.collect(minX, minY, minZ, maxX, maxY, maxZ, overlapScratch);
  let deepest = 0;
  for (let i = 0; i < count; i++) {
    const collider = overlapScratch[i];
    const depth = Math.min(
      maxX - collider.minX,
      collider.maxX - minX,
      maxY - collider.minY,
      collider.maxY - minY,
      maxZ - collider.minZ,
      collider.maxZ - minZ,
    );
    if (depth > deepest) deepest = depth;
  }
  return deepest;
}

/** Small deterministic PRNG (mulberry32): returns a function producing floats in [0, 1). */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Every observable number of the player state, for bit-exact comparisons. */
export function snapshot(state: PlayerState): (number | string | boolean)[] {
  return [
    state.position.x,
    state.position.y,
    state.position.z,
    state.prevPosition.x,
    state.prevPosition.y,
    state.prevPosition.z,
    state.velocity.x,
    state.velocity.y,
    state.velocity.z,
    state.mode,
    state.grounded,
    state.sprinting,
    state.crouching,
    state.height,
    state.eyeHeight,
    state.prevEyeHeight,
    state.speed,
    state.flow,
    state.wallSide,
    state.wallNormal.x,
    state.wallNormal.z,
    state.modeTime,
    state.actionProgress,
    state.airTime,
    state.stridePhase,
    state.context,
  ];
}
