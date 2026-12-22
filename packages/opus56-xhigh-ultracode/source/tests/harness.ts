import { createMoveInput, type MoveInput } from '../src/player/MoveInput';
import { PlayerController, type PlayerEvent } from '../src/player/PlayerController';
import { TUNING } from '../src/player/tuning';
import { CollisionWorld } from '../src/world/CollisionWorld';
import type { Collider, Vec3, Zipline } from '../src/world/types';

export const STEP = TUNING.fixedStep;

/** A box collider for test scenes: centre (x, z), bottom y0, top y1, full extents w (X) and d (Z). */
export interface BoxSpec {
  x?: number;
  z?: number;
  y0?: number;
  y1: number;
  w: number;
  d: number;
  yaw?: number;
  /** Turns the box into a ramp that climbs from this height towards local -Z. */
  yLow?: number;
  wallRun?: boolean;
  climb?: boolean;
  guide?: boolean;
}

export function makeColliders(specs: readonly BoxSpec[]): Collider[] {
  return specs.map((s, id) => {
    const yaw = s.yaw ?? 0;
    return {
      id,
      shape: s.yLow === undefined ? 'box' : 'ramp',
      x: s.x ?? 0,
      z: s.z ?? 0,
      y0: s.y0 ?? 0,
      y1: s.y1,
      yLow: s.yLow ?? s.y0 ?? 0,
      hw: s.w / 2,
      hd: s.d / 2,
      yaw,
      cos: Math.cos(yaw),
      sin: Math.sin(yaw),
      surface: 'concrete',
      wallRun: s.wallRun ?? true,
      climb: s.climb ?? true,
      guide: s.guide ?? false,
    };
  });
}

/** Large floor whose top is at y = 0. */
export const FLOOR: BoxSpec = { y0: -5, y1: 0, w: 400, d: 400 };

/** A player in a small world, driven step by step and checked after every step. Yaw 0 runs towards -Z. */
export class Sandbox {
  readonly world: CollisionWorld;
  readonly player: PlayerController;
  readonly events: PlayerEvent[] = [];
  readonly input: MoveInput = createMoveInput();
  time = 0;
  private readonly checker: InvariantChecker;

  constructor(specs: readonly BoxSpec[], ziplines: readonly Zipline[] = []) {
    this.world = new CollisionWorld(makeColliders(specs));
    this.player = new PlayerController(this.world, ziplines);
    this.player.onEvent = (event) => this.events.push(event);
    this.checker = new InvariantChecker(this.world, this.player);
    this.place(0, 0, 0);
  }

  place(x: number, y: number, z: number, yaw = 0): this {
    this.player.respawn({ x, y, z }, yaw);
    this.checker.reset();
    Object.assign(this.input, createMoveInput(), { yaw });
    this.events.length = 0;
    return this;
  }

  /** Sets held keys. Presses are derived from keys that were not held before. */
  hold(keys: Partial<Pick<MoveInput, 'forward' | 'strafe' | 'sprint' | 'jumpHeld' | 'crouchHeld' | 'interactHeld' | 'yaw'>>): this {
    const { input } = this;
    if (keys.jumpHeld && !input.jumpHeld) input.jumpPressed = true;
    if (keys.crouchHeld && !input.crouchHeld) input.crouchPressed = true;
    if (keys.interactHeld && !input.interactHeld) input.interactPressed = true;
    Object.assign(input, keys);
    return this;
  }

  step(count = 1): this {
    for (let i = 0; i < count; i++) {
      this.player.step(STEP, this.input);
      this.time += STEP;
      const problem = this.checker.check();
      if (problem) throw new Error(`After ${this.time.toFixed(3)} s: ${problem}`);
      this.input.jumpPressed = this.input.crouchPressed = this.input.interactPressed = false;
    }
    return this;
  }

  run(seconds: number, each?: (box: Sandbox) => void): this {
    const steps = Math.round(seconds / STEP);
    for (let i = 0; i < steps; i++) {
      this.step();
      each?.(this);
    }
    return this;
  }

  /** Sprints straight ahead with the given view direction. */
  sprint(yaw = this.input.yaw): this {
    return this.hold({ forward: 1, sprint: true, yaw });
  }

  /** Steps until the condition holds. Returns false if that did not happen in time. */
  until(condition: (box: Sandbox) => boolean, seconds = 6): boolean {
    for (let t = 0; t < seconds; t += STEP) {
      if (condition(this)) return true;
      this.step();
    }
    return condition(this);
  }

  count(type: PlayerEvent['type']): number {
    return this.events.filter((event) => event.type === type).length;
  }
}

/**
 * Things that must hold after every single step, whatever the player does.
 * Returns a description of the first violation, or null.
 */
export class InvariantChecker {
  private readonly before: Vec3 = { x: 0, y: 0, z: 0 };
  private guidedTime = 0;
  private stuckTime = 0;

  constructor(
    private readonly world: CollisionWorld,
    private readonly player: PlayerController,
    private readonly maxSpeed = 18,
  ) {}

  reset(): void {
    Object.assign(this.before, this.player.position);
    this.guidedTime = this.stuckTime = 0;
  }

  check(): string | null {
    const { player, before, world } = this;
    const { position: p, velocity: v, physics } = player;
    const guided = player.state === 'vault' || player.state === 'mantle' || player.state === 'zip';

    if (![p.x, p.y, p.z, v.x, v.y, v.z, player.stateTime].every(Number.isFinite)) return 'not a finite number';
    if (player.speed > this.maxSpeed) return `too fast: ${player.speed.toFixed(1)} m/s`;
    if (v.y > 20 || v.y < -TUNING.air.terminalSpeed - 0.01) return `vertical speed ${v.y.toFixed(1)} m/s`;

    this.guidedTime = guided && player.state !== 'zip' ? this.guidedTime + STEP : 0;
    if (this.guidedTime > 1.2) return `stuck in ${player.state}`;

    // Crouching under something always leaves a way out: the runner is never pinned by the ceiling.
    const pinned = player.crouched && player.state === 'slide' && player.speed < 0.5;
    this.stuckTime = pinned ? this.stuckTime + STEP : 0;
    if (this.stuckTime > 1) return 'stuck in a slide';

    const moved = Math.hypot(p.x - before.x, p.z - before.z);
    const rose = p.y - before.y;
    if (moved > 0.26) return `jumped ${moved.toFixed(2)} m sideways in one step (${player.state})`;
    if (rose > 0.5) return `jumped ${rose.toFixed(2)} m up in one step (${player.state})`;

    // Guided moves follow a path that was checked with a slightly slimmer body.
    const slack = guided ? 0.12 : 0.06;
    if (world.overlaps(p.x, p.y + slack, p.z, TUNING.body.radius - slack, physics.height - 2 * slack)) {
      return `inside a collider (${player.state})`;
    }

    // Sank through a surface while its footprint was underneath the body axis the whole time?
    for (const c of world.near(p.x, p.z, 0.01)) {
      if (c.shape !== 'box' || before.y < c.y1 - 1e-3 || p.y > c.y1 - 0.02) continue;
      if (contains(c, before) && contains(c, p)) return `fell through the top of collider ${c.id}`;
    }
    Object.assign(before, p);
    return null;
  }
}

function contains(c: Collider, p: Vec3): boolean {
  const dx = p.x - c.x;
  const dz = p.z - c.z;
  return Math.abs(dx * c.cos - dz * c.sin) < c.hw - 0.01 && Math.abs(dx * c.sin + dz * c.cos) < c.hd - 0.01;
}
