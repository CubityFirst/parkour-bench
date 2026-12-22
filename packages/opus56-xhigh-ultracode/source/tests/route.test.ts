import { describe, expect, it } from 'vitest';
import { createMoveInput } from '../src/player/MoveInput';
import { PlayerController, type PlayerEvent } from '../src/player/PlayerController';
import { TUNING } from '../src/player/tuning';
import { Checkpoints } from '../src/world/Checkpoints';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { buildLevel } from '../src/world/Level';
import { CourseRunner, ROUTE, type RouteStep } from './courseRunner';
import { STEP } from './harness';

const level = buildLevel();
const world = new CollisionWorld(level.colliders);

interface RunResult {
  time: number;
  /** Checkpoints in the order in which they were touched. */
  reached: number[];
  finished: boolean;
  events: PlayerEvent['type'][];
}

/** Runs the route from a checkpoint until the finish, or until route step `lastStep` is done. */
function runCourse(from = 0, route: readonly RouteStep[] = ROUTE, lastStep = Infinity): RunResult {
  const player = new PlayerController(world, level.ziplines);
  const checkpoints = new Checkpoints(level);
  const events: PlayerEvent['type'][] = [];
  player.onEvent = (event) => events.push(event.type);
  const start = level.checkpoints[from];
  player.respawn(start.spawn, start.yaw);
  const bot = CourseRunner.fromCheckpoint(level, from, route);
  const reached: number[] = [];
  let current = from;
  let time = 0;
  let sinceProgress = 0;
  let step = bot.index;
  while (bot.index < lastStep) {
    player.step(STEP, bot.update(STEP, player));
    time += STEP;
    const next = checkpoints.reached(player.position, current);
    if (next > 0) reached.push((current = next));
    if (checkpoints.crossedFinish(player.previousPosition, player.position)) {
      return { time, reached, finished: true, events };
    }
    sinceProgress = bot.index === step ? sinceProgress + STEP : 0;
    step = bot.index;
    if (sinceProgress > 8 || checkpoints.hasFallen(player.position, current)) break;
  }
  return { time, reached, finished: bot.index >= lastStep, events };
}

describe('the course', () => {
  it('can be run from start to finish in the target time, through every checkpoint', () => {
    const run = runCourse();
    expect(run.finished).toBe(true);
    expect(run.reached).toEqual([1, 2, 3, 4, 5, 6]);
    expect(run.time).toBeGreaterThan(60);
    expect(run.time).toBeLessThan(70);
    for (const move of ['jump', 'slideStart', 'vault', 'mantle', 'wallRunStart', 'wallJump', 'zipStart'] as const) {
      expect(run.events, move).toContain(move);
    }
  });

  it.each(level.checkpoints.map((c) => [c.index, c.name] as const))('has a safe respawn at checkpoint %i (%s)', (index) => {
    const { spawn, yaw, killY, trigger } = level.checkpoints[index];
    const { radius, standHeight } = TUNING.body;
    const ground = world.supportBelow(spawn.x, spawn.z, radius - 0.05, spawn.y + 0.05, spawn.y - 0.1);
    expect(ground?.y).toBeCloseTo(spawn.y);
    expect(world.overlaps(spawn.x, spawn.y + 0.07, spawn.z, radius, standHeight)).toBe(false);
    expect(killY).toBeLessThan(spawn.y - 6);

    // Two steps ahead is free, and the view points along the next leg of the route.
    const ahead = { x: spawn.x - Math.sin(yaw) * 2, z: spawn.z - Math.cos(yaw) * 2 };
    expect(world.overlaps(ahead.x, spawn.y + 0.5, ahead.z, radius, 1.2)).toBe(false);
    const step = ROUTE[CourseRunner.fromCheckpoint(level, index).index];
    const target = level.frames[step.section - 1].point(step.f, step.r);
    const dx = target.x - spawn.x;
    const dz = target.z - spawn.z;
    expect((-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / Math.hypot(dx, dz)).toBeGreaterThan(0.85);

    // Standing at the checkpoint also counts as having reached it.
    expect(trigger.w).toBeGreaterThan(20);
    expect(runCourse(index).finished).toBe(true);
  });

  it('forgives every action being done 2 m early or 0.9 m late', () => {
    ROUTE.forEach((step, i) => {
      if (!step.action || step.action === 'run') return;
      for (const offset of [-2, 0.9]) {
        const route = ROUTE.map((s, k) => (k === i ? { ...s, f: s.f + offset } : s));
        const run = runCourse(step.section - 1, route, Math.min(i + 2, ROUTE.length));
        expect(run.finished, `section ${step.section}, f ${step.f}, ${step.action} ${offset} m`).toBe(true);
      }
    });
  });

  it('can be finished by a runner who is 10 % slower', () => {
    const ground = TUNING.ground as { sprintSpeed: number };
    const normal = ground.sprintSpeed;
    ground.sprintSpeed = normal * 0.9;
    try {
      const run = runCourse();
      expect(run.finished).toBe(true);
      expect(run.time).toBeLessThan(120);
    } finally {
      ground.sprintSpeed = normal;
    }
  });
});

describe('wall-run gaps', () => {
  const gaps = [
    { name: 'long wall, first', section: 4, edge: 13.2, landing: 28.6, y: 77.86 },
    { name: 'long wall, second', section: 4, edge: 45, landing: 61.5, y: 77.4 },
    { name: 'alley', section: 5, edge: 45, landing: 73.4, y: 77 },
  ];
  /** The same city, but nobody can hold on to its walls. */
  const smoothWorld = new CollisionWorld(level.colliders.map((c) => ({ ...c, wallRun: false })));

  it.each(gaps)('$name: cannot be crossed by jumping', ({ section, edge, landing, y }) => {
    const frame = level.frames[section - 1];
    const player = new PlayerController(smoothWorld, level.ziplines);
    const input = createMoveInput();
    input.forward = 1;
    input.sprint = true;
    for (const slideFirst of [false, true]) {
      for (const takeOff of [-0.8, -0.2, 0.3, 0.9]) {
        for (const r of [-1.5, 0, 1]) {
          for (const degrees of [-8, 0, 8]) {
            input.yaw = frame.yaw - (degrees * Math.PI) / 180;
            player.respawn(frame.point(edge - 9, r, y), input.yaw);
            let furthest = 0;
            let jumped = false;
            for (let t = 0; t < 4; t += STEP) {
              const { f } = frame.local(player.position.x, player.position.z);
              input.crouchPressed = slideFirst && !input.crouchHeld && f > edge - 3;
              input.crouchHeld = slideFirst && f > edge - 3 && !jumped;
              input.jumpPressed = !jumped && f > edge + takeOff;
              jumped ||= input.jumpPressed;
              input.jumpHeld = jumped;
              player.step(STEP, input);
              if (player.position.y > y - 2) furthest = f;
            }
            expect(furthest).toBeLessThan(landing - 3);
          }
        }
      }
    }
  });
});
