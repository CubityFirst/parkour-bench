import { createMoveInput, type MoveInput } from '../src/player/MoveInput';
import { PlayerController } from '../src/player/PlayerController';
import { clamp, createRandom, wrapAngle } from '../src/util/math';
import { CollisionWorld } from '../src/world/CollisionWorld';
import type { Level } from '../src/world/Level';
import type { Vec3 } from '../src/world/types';
import { CourseRunner, ROUTE } from './courseRunner';
import { InvariantChecker, STEP } from './harness';

type Agent = () => MoveInput;
export type AgentKind = 'masher' | 'seeker' | 'drunk';

export interface Violation {
  kind: AgentKind;
  seed: number;
  time: number;
  message: string;
  position: Vec3;
}

export interface FuzzReport {
  seconds: number;
  highest: number;
  timeInState: Record<string, number>;
  violations: Violation[];
}

/** Sets a held key and reports the press. */
function toggle(input: MoveInput, key: 'jump' | 'crouch' | 'interact'): void {
  const down = !input[`${key}Held`];
  input[`${key}Held`] = down;
  input[`${key}Pressed`] = down;
}

function clearPresses(input: MoveInput): void {
  input.jumpPressed = input.crouchPressed = input.interactPressed = false;
}

/** Hammers random keys and swings the mouse around. */
function masher(random: () => number): Agent {
  const input = createMoveInput();
  input.yaw = random() * Math.PI * 2;
  let turn = 0;
  return () => {
    clearPresses(input);
    if (random() < 0.02) input.forward = random() < 0.75 ? 1 : random() < 0.5 ? 0 : -1;
    if (random() < 0.015) input.strafe = [-1, 0, 0, 1][Math.floor(random() * 4)];
    if (random() < 0.01) input.sprint = random() < 0.8;
    if (random() < 0.04) toggle(input, 'jump');
    if (random() < 0.025) toggle(input, 'crouch');
    if (random() < 0.02) toggle(input, 'interact');
    if (random() < 0.03) turn = (random() - 0.5) * 8;
    if (random() < 0.002) input.yaw += Math.PI * (random() - 0.5) * 2;
    input.yaw += turn * STEP;
    return input;
  };
}

/** Runs at whatever stands nearby, and uses every move on it. */
function seeker(random: () => number, world: CollisionWorld, player: PlayerController): Agent {
  const input = createMoveInput();
  input.forward = 1;
  let target: { x: number; z: number } = { ...player.position };
  let timeLeft = 0;
  return () => {
    clearPresses(input);
    timeLeft -= STEP;
    if (timeLeft <= 0) {
      timeLeft = 1 + random() * 2.5;
      const { x, y, z } = player.position;
      const around = world.near(x, z, 14).filter((c) => c.y1 > y - 1.5 && c.y0 < y + 3);
      const c = around[Math.floor(random() * around.length)];
      const a = (random() * 2 - 1) * (c?.hw ?? 5) * 1.1;
      const b = (random() * 2 - 1) * (c?.hd ?? 5) * 1.1;
      target = c ? { x: c.x + a * c.cos + b * c.sin, z: c.z - a * c.sin + b * c.cos } : { x: x + a, z: z + b };
      input.sprint = random() < 0.85;
      input.strafe = random() < 0.2 ? (random() < 0.5 ? 1 : -1) : 0;
    }
    const wanted = Math.atan2(player.position.x - target.x, player.position.z - target.z);
    input.yaw += clamp(wrapAngle(wanted - input.yaw), -6 * STEP, 6 * STEP);
    if (random() < 0.03) toggle(input, 'jump');
    if (random() < 0.02) toggle(input, 'crouch');
    if (random() < 0.02) toggle(input, 'interact');
    return input;
  };
}

/** Follows the route, but wobbles, strafes, lets go of keys and presses extra ones. */
function drunk(random: () => number, bot: CourseRunner, player: PlayerController): Agent {
  const input = createMoveInput();
  let wobble = 0;
  let drift = 0;
  let strafe = 0;
  let forward = 1;
  let walkTime = 0;
  const extra = { jump: false, crouch: false, interact: false };
  return () => {
    Object.assign(input, bot.update(STEP, player));
    drift += ((random() - 0.5) * 2.2 - drift * 1.2) * 0.06;
    wobble += (drift - wobble) * 0.1;
    input.yaw += wobble * 0.5;
    if (random() < 0.01) strafe = [-1, 0, 0, 0, 1][Math.floor(random() * 5)];
    if (random() < 0.004) forward = random() < 0.85 ? 1 : 0;
    if (random() < 0.004) walkTime = random() * 0.8;
    walkTime -= STEP;
    input.strafe = strafe;
    input.forward = forward;
    if (walkTime > 0) input.sprint = false;
    for (const key of ['jump', 'crouch', 'interact'] as const) {
      if (random() < 0.008) {
        extra[key] = !extra[key];
        input[`${key}Pressed`] ||= extra[key];
      }
      input[`${key}Held`] ||= extra[key];
    }
    return input;
  };
}

/** A random free spot near the running line. */
function randomSpawn(random: () => number, level: Level, world: CollisionWorld): Vec3 {
  for (;;) {
    const i = 1 + Math.floor(random() * (level.path.length - 1));
    const a = level.path[i - 1];
    const b = level.path[i];
    const t = random();
    const x = a.x + (b.x - a.x) * t + (random() - 0.5) * 9;
    const z = a.z + (b.z - a.z) * t + (random() - 0.5) * 9;
    const ground = world.supportBelow(x, z, 0.3, Math.max(a.y, b.y) + 1, Math.min(a.y, b.y) - 4);
    if (ground && !world.overlaps(x, ground.y + 0.02, z, 0.35, 1.78)) return { x, y: ground.y, z };
  }
}

/** Lets random players loose on the course and checks the invariants after every step. */
export function fuzz(level: Level, seconds: number, firstSeed: number, kinds: AgentKind[] = ['masher', 'seeker', 'drunk']): FuzzReport {
  const world = new CollisionWorld(level.colliders);
  const player = new PlayerController(world, level.ziplines);
  const checker = new InvariantChecker(world, player);
  const report: FuzzReport = { seconds: 0, highest: 0, timeInState: {}, violations: [] };

  for (let seed = firstSeed; report.seconds < seconds; seed++) {
    const random = createRandom(seed);
    const kind = kinds[seed % kinds.length];
    let agent: Agent;
    if (kind === 'drunk') {
      const checkpoint = level.checkpoints[Math.floor(random() * level.checkpoints.length)];
      player.respawn(checkpoint.spawn, checkpoint.yaw);
      agent = drunk(random, CourseRunner.fromCheckpoint(level, checkpoint.index, ROUTE), player);
    } else {
      player.respawn(randomSpawn(random, level, world), 0);
      agent = kind === 'masher' ? masher(random) : seeker(random, world, player);
    }
    checker.reset();

    const life = kind === 'drunk' ? 40 : 14;
    for (let time = 0; time < life && player.position.y > 52; time += STEP) {
      player.step(STEP, agent());
      report.seconds += STEP;
      report.timeInState[player.state] = (report.timeInState[player.state] ?? 0) + STEP;
      report.highest = Math.max(report.highest, player.position.y);
      const message = checker.check();
      if (message) {
        report.violations.push({ kind, seed, time, message, position: { ...player.position } });
        break;
      }
    }
  }
  return report;
}
