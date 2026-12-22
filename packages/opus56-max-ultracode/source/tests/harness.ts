import { PlayerController } from '../src/player/PlayerController';
import { idleIntent, type PlayerEvent, type PlayerIntent } from '../src/player/PlayerState';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { buildLevel, type Level } from '../src/world/Level';
import { createRoute, ScriptedRunner, type RunnerOptions } from './runner';

export interface TestCase {
  title: string;
  run: () => string | void | Promise<string | void>;
}

export const tests: TestCase[] = [];

export function test(title: string, run: TestCase['run']): void {
  tests.push({ title, run });
}

export function check(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

export const STEP = 1 / 120;
export const level: Level = buildLevel();
export const route = createRoute(level);

/** A bare flat floor with whatever else a test adds, and a runner standing on it. */
export function arena(build: (world: CollisionWorld) => void = () => {}): { world: CollisionWorld; player: PlayerController } {
  const world = new CollisionWorld();
  world.addBox(0, 0, 400, 400, -10, 0);
  build(world);
  const player = new PlayerController(world, []);
  player.spawn(0, 0, 0);
  return { world, player };
}

/** Steps a runner for a while. The callback fills in the intent for each step. */
export function drive(
  player: PlayerController, seconds: number, control: (intent: PlayerIntent, time: number) => void, dt = STEP,
): PlayerEvent[] {
  const events: PlayerEvent[] = [];
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    const intent = idleIntent();
    control(intent, i * dt);
    player.step(intent, dt);
    events.push(...player.events);
    player.events.length = 0;
  }
  return events;
}

export interface RunOptions extends RunnerOptions {
  dt?: number;
  /** Stop when this checkpoint is reached (defaults to the finish). */
  until?: number;
  onStep?: (player: PlayerController, time: number, waypoint: number) => void;
  timeLimit?: number;
}

export interface RunResult {
  finished: boolean;
  time: number;
  /** Time each checkpoint was reached. */
  splits: number[];
  topSpeed: number;
  averageSpeed: number;
  reason: string;
  waypoint: number;
  events: PlayerEvent[];
}

/** Sends a scripted runner through the real course with the real physics. */
export function runCourse(options: RunOptions = {}): RunResult {
  const dt = options.dt ?? STEP;
  let checkpoint = options.from ?? 0;
  const start = level.checkpoints[checkpoint]!;
  const player = new PlayerController(level.collision, level.ziplines);
  player.spawn(start.x, start.y, start.z);
  const runner = new ScriptedRunner(route, start, options);
  const { body } = player;
  const splits: number[] = [];
  const events: PlayerEvent[] = [];
  let time = 0;
  let travelled = 0;
  let topSpeed = 0;

  const result = (finished: boolean, reason: string): RunResult => ({
    finished, time, splits, topSpeed, averageSpeed: travelled / Math.max(time, dt), reason, waypoint: runner.index, events,
  });

  const limit = options.timeLimit ?? 150;
  while (time < limit) {
    const { x, z } = body;
    player.step(runner.steer(body, dt), dt);
    time += dt;
    travelled += Math.hypot(body.x - x, body.z - z);
    topSpeed = Math.max(topSpeed, body.speed);
    events.push(...player.events);
    player.events.length = 0;
    options.onStep?.(player, time, runner.index);

    if (body.y < level.checkpoints[checkpoint]!.fallY) return result(false, `fell at ${describe(body.x, body.y, body.z)}`);
    for (let i = level.checkpoints.length - 1; i > checkpoint; i--) {
      if (!level.checkpoints[i]!.zone.contains(body.x, body.y, body.z)) continue;
      checkpoint = i;
      splits[i] = time;
      if (options.until !== undefined && i >= options.until) return result(true, 'reached checkpoint');
      break;
    }
    if (level.finish.contains(body.x, body.y, body.z)) return result(true, 'finished');
  }
  return result(false, `ran out of time at ${describe(body.x, body.y, body.z)} (${body.mode})`);
}

export function describe(x: number, y: number, z: number): string {
  return `(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`;
}

/** Small repeatable random generator, so a failing test fails the same way every time. */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roughly normal, zero mean, given standard deviation. */
export function gaussian(next: () => number, deviation: number): number {
  return (next() + next() + next() + next() - 2) * Math.sqrt(3) * deviation;
}
