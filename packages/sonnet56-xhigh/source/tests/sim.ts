/**
 * Headless checks of movement, collision and the course. Run with `npm test`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { BODY, FIXED_DT, MOVE } from '../src/config.ts';
import { FixedStep } from '../src/game/FixedStep.ts';
import { ResolutionGovernor } from '../src/game/ResolutionGovernor.ts';
import { Run } from '../src/game/Run.ts';
import { emptyInput, PlayerController, type MoveInput } from '../src/player/PlayerController.ts';
import { CollisionWorld, type SolidInit } from '../src/world/CollisionWorld.ts';
import { buildLevel, inZone, type LevelRuntime } from '../src/world/Level.ts';
import { Bot } from './bot.ts';

const level = buildLevel();
const NORTH = 0;
const EAST = -Math.PI / 2;

const floor: SolidInit = { minX: -200, maxX: 200, minY: -10, maxY: 0, minZ: -200, maxZ: 200 };

function sandbox(...solids: SolidInit[]): LevelRuntime {
  const world = new CollisionWorld();
  for (const s of solids) world.add(s);
  return { world, ziplines: [], ramps: [] };
}

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): SolidInit => ({
  minX: x0,
  maxX: x1,
  minY: y0,
  maxY: y1,
  minZ: z0,
  maxZ: z1,
});

function spawn(runtime: LevelRuntime, x: number, y: number, z: number, yaw = NORTH): PlayerController {
  const player = new PlayerController(runtime);
  player.reset(new Vector3(x, y, z), yaw);
  return player;
}

type Drive = (input: MoveInput, player: PlayerController, t: number) => void;

function simulate(player: PlayerController, seconds: number, drive: Drive, each?: () => void): void {
  for (let i = 0; i < Math.round(seconds / FIXED_DT); i++) {
    const input = emptyInput();
    drive(input, player, i * FIXED_DT);
    player.update(input, FIXED_DT);
    each?.();
  }
}

const sprint: Drive = (input) => {
  input.moveZ = 1;
  input.sprint = true;
};

/** True when the body overlaps level geometry. */
function embedded(player: PlayerController, runtime: LevelRuntime): boolean {
  const w = BODY.halfWidth - 0.002;
  const { x, y, z } = player.pos;
  return (
    runtime.world.query(x - w, y + 0.002, z - w, x + w, y + player.height - 0.002, z + w).length > 0
  );
}

test('sprinting accelerates smoothly, builds momentum and coasts to a stop', () => {
  const player = spawn(sandbox(floor), 0, 0, 0);
  simulate(player, 0.15, sprint);
  assert.ok(player.horizontalSpeed > 3, 'quick off the mark');
  assert.ok(player.horizontalSpeed < MOVE.sprintSpeed, 'not instantly at full speed');
  simulate(player, 4, sprint);
  assert.ok(Math.abs(player.horizontalSpeed - MOVE.momentumSpeed) < 0.05);
  simulate(player, 0.6, () => {});
  assert.equal(player.horizontalSpeed, 0);
  assert.equal(player.state, 'ground');
});

test('holding jump goes higher than tapping it', () => {
  const apex = (holdSeconds: number): number => {
    const player = spawn(sandbox(floor), 0, 0, 0);
    let top = 0;
    simulate(
      player,
      1.2,
      (input, _p, t) => {
        input.jumpPressed = t === 0;
        input.jumpHeld = t < holdSeconds;
      },
      () => (top = Math.max(top, player.pos.y)),
    );
    assert.equal(player.state, 'ground');
    return top;
  };
  const tap = apex(0.02);
  const hold = apex(1);
  assert.ok(tap > 0.4 && tap < 0.75, `tap apex ${tap}`);
  assert.ok(hold > 1.15 && hold < 1.35, `full apex ${hold}`);
});

test('coyote time and jump buffering forgive mistimed jumps', () => {
  const ledge = sandbox(box(-5, 5, -10, 0, -5, 5));
  const late = spawn(ledge, 0, 0, 0);
  let leftAt = -1;
  let jumped = false;
  simulate(late, 1.2, (input, p, t) => {
    sprint(input, p, t);
    if (p.state === 'air' && leftAt < 0) leftAt = t;
    if (leftAt >= 0 && !jumped && t - leftAt > 0.07) {
      input.jumpPressed = true;
      input.jumpHeld = true;
      jumped = true;
    }
    if (jumped) input.jumpHeld = true;
  });
  assert.ok(late.events.some((e) => e.type === 'jump'), 'jumped just after leaving the edge');

  const early = spawn(sandbox(floor), 0, 0.5, 0);
  early.state = 'air';
  let pressed = false;
  simulate(early, 0.5, (input, p) => {
    if (!pressed && p.pos.y < 0.2) {
      input.jumpPressed = true;
      pressed = true;
    }
    input.jumpHeld = pressed;
  });
  assert.ok(early.events.some((e) => e.type === 'jump'), 'buffered jump fires on landing');
});

test('movement is identical at 30, 60, 144 and 240 frames per second', () => {
  const run = (fps: number): Vector3 => {
    const player = spawn(sandbox(floor), 0, 0, 0);
    const stepper = new FixedStep();
    let ticks = 0;
    for (let frame = 0; frame < fps * 3 + 2 && ticks < 360; frame++) {
      stepper.advance(1 / fps, (dt) => {
        if (ticks >= 360) return;
        const input = emptyInput();
        input.moveZ = 1;
        input.sprint = true;
        input.jumpPressed = ticks === 120;
        input.jumpHeld = ticks >= 120 && ticks < 150;
        input.slidePressed = ticks === 250;
        input.slideHeld = ticks >= 250;
        player.update(input, dt);
        ticks++;
      });
    }
    assert.equal(ticks, 360);
    return player.pos.clone();
  };
  const reference = run(60);
  for (const fps of [30, 144, 240]) assert.ok(run(fps).distanceTo(reference) < 1e-9, `${fps} fps`);
});

test('extreme speed never tunnels through thin walls or floors', () => {
  const world = sandbox(floor, box(-20, 20, 0, 5, -10.05, -10));
  const player = spawn(world, 0, 0, 0);
  player.state = 'air';
  player.pos.y = 1;
  player.vel.set(0, 0, -900);
  player.update(emptyInput(), FIXED_DT);
  assert.ok(player.pos.z > -10, `stopped before the wall, z=${player.pos.z}`);
  assert.ok(!embedded(player, world));

  const faller = spawn(sandbox(box(-5, 5, -0.05, 0, -5, 5)), 0, 40, 0);
  faller.state = 'air';
  faller.vel.y = -600;
  simulate(faller, 2, () => {});
  assert.ok(Math.abs(faller.pos.y) < 1e-6, `landed, y=${faller.pos.y}`);
});

test('walls stay solid from every angle, sprinting, jumping and sliding', () => {
  const world = sandbox(
    floor,
    box(-6, 6, 0, 8, -6.4, -6),
    box(-6, 6, 0, 8, 6, 6.4),
    box(-6.4, -6, 0, 8, -6.4, 6.4),
    box(6, 6.4, 0, 8, -6.4, 6.4),
  );
  for (let k = 0; k < 16; k++) {
    const player = spawn(world, 0, 0, 0, (k / 16) * Math.PI * 2 + 0.01);
    let ok = true;
    simulate(
      player,
      3,
      (input, p, t) => {
        sprint(input, p, t);
        input.jumpPressed = k % 2 === 0 && Math.round(t / FIXED_DT) % 90 === 0;
        input.jumpHeld = input.jumpPressed;
        input.slidePressed = k % 2 === 1 && Math.round(t / FIXED_DT) % 110 === 0;
        input.slideHeld = k % 2 === 1;
      },
      () => {
        if (embedded(player, world) || Math.abs(player.pos.x) > 6 || Math.abs(player.pos.z) > 6) ok = false;
      },
    );
    assert.ok(ok, `angle ${k} stayed inside the room`);
  }
});

test('sliding passes under a duct that stops a standing player', () => {
  const world = sandbox(floor, box(-4, 4, 1.15, 3.5, -12, -10));
  const walker = spawn(world, 0, 0, 0);
  simulate(walker, 3, sprint);
  assert.ok(walker.pos.z > -10, 'standing player is blocked');

  const slider = spawn(world, 0, 0, 0);
  let lowest: number = BODY.standHeight;
  simulate(
    slider,
    2.2,
    (input, p, t) => {
      sprint(input, p, t);
      input.slidePressed = p.pos.z < -7.5 && p.state === 'ground' && p.pos.z > -8;
      input.slideHeld = p.pos.z < -7.5 && p.pos.z > -11;
    },
    () => (lowest = Math.min(lowest, slider.height)),
  );
  assert.equal(lowest, BODY.lowHeight);
  assert.ok(slider.pos.z < -13, `came out the far side, z=${slider.pos.z}`);
  assert.equal(slider.height, BODY.standHeight);
});

test('stopping under a long duct never leaves the player stuck', () => {
  const world = sandbox(floor, box(-4, 4, 1.15, 3.5, -40, -5));
  const player = spawn(world, 0, 0, 0);
  simulate(player, 1.2, (input, p, t) => {
    sprint(input, p, t);
    input.slidePressed = p.pos.z < -2.5 && p.state === 'ground';
    input.slideHeld = p.pos.z < -2.5;
  });
  assert.ok(player.pos.z < -5, 'went in');
  // Let go of everything, then back out with S.
  simulate(player, 2, () => {});
  simulate(player, 8, (input) => (input.moveZ = -1));
  assert.ok(player.pos.z > -4.5, `crawled back out, z=${player.pos.z}`);
  assert.equal(player.height, BODY.standHeight);
  assert.ok(!embedded(player, world));
});

test('vaulting clears low obstacles, keeps speed and refuses walls', () => {
  const world = sandbox(floor, box(-4, 4, 0, 1, -10.6, -10));
  const player = spawn(world, 0, 0, 0);
  let pressed = false;
  let speedBefore = 0;
  simulate(player, 2, (input, p, t) => {
    sprint(input, p, t);
    if (!pressed && p.pos.z < -8.4) {
      speedBefore = p.horizontalSpeed;
      input.interactPressed = true;
      pressed = true;
    }
  });
  assert.ok(player.events.some((e) => e.type === 'vault'));
  assert.ok(player.pos.z < -14, 'carried on past the obstacle');
  assert.ok(player.horizontalSpeed >= speedBefore - 0.05, 'momentum preserved');

  for (const height of [2.4, 6]) {
    const tall = sandbox(floor, box(-4, 4, 0, height, -10.6, -10));
    const blocked = spawn(tall, 0, 0, -9);
    simulate(blocked, 1, (input, _p, t) => {
      input.moveZ = 1;
      input.interactPressed = t === 0.25;
    });
    assert.ok(!blocked.events.some((e) => e.type === 'vault'), `no vault over ${height} m`);
    assert.ok(blocked.pos.z > -10);
  }
});

test('reachable ledges are mantled and unreachable ones are not', () => {
  const climb = (height: number): PlayerController => {
    const world = sandbox(floor, box(-4, 4, 0, height, -20, -6));
    const player = spawn(world, 0, 0, 0);
    let ok = true;
    simulate(
      player,
      2,
      (input, p, t) => {
        sprint(input, p, t);
        input.jumpPressed = p.pos.z < -4 && p.state === 'ground' && p.pos.y === 0 && t < 1;
        input.jumpHeld = true;
      },
      () => {
        if (player.state !== 'mantle' && embedded(player, world)) ok = false;
      },
    );
    assert.ok(ok);
    return player;
  };
  const high = climb(2.4);
  assert.ok(high.events.some((e) => e.type === 'mantle'));
  assert.ok(high.pos.y > 2.39, `on top, y=${high.pos.y}`);
  const tooHigh = climb(4.2);
  assert.ok(tooHigh.pos.y < 2);
});

test('wall running ends on its own and the same wall cannot be chained', () => {
  const world = sandbox(
    box(-5, 5, -10, 0, -5, 5),
    { ...box(-2, -1.6, -40, 20, -200, 5), runnable: true },
  );
  const attempt = (kickOff: boolean): { starts: number; longest: number; y: number } => {
    const player = spawn(world, -0.9, 0, 4);
    let longest = 0;
    let current = 0;
    let starts = 0;
    let jumped = false;
    simulate(
      player,
      4,
      (input, p, t) => {
        sprint(input, p, t);
        if (!jumped && p.pos.z < -3.5) {
          input.jumpPressed = true;
          jumped = true;
        } else if (kickOff && p.state === 'wallrun' && current > 0.3) {
          input.jumpPressed = true;
        } else if (kickOff && starts > 0 && Math.round(t / FIXED_DT) % 20 === 0) {
          input.jumpPressed = true;
        }
        input.jumpHeld = true;
        // Lean back toward the wall after kicking off it.
        if (kickOff && p.state === 'air' && starts > 0) input.moveX = -1;
      },
      () => {
        current = player.state === 'wallrun' ? current + FIXED_DT : 0;
        longest = Math.max(longest, current);
        starts += player.events.filter((e) => e.type === 'wallStart').length;
        player.events.length = 0;
      },
    );
    return { starts, longest, y: player.pos.y };
  };

  const held = attempt(false);
  assert.equal(held.starts, 1);
  assert.ok(held.longest > 1 && held.longest <= MOVE.wallMaxTime + FIXED_DT, `ran ${held.longest}s`);
  assert.ok(held.y < -5, 'fell once the run was over');

  const kicked = attempt(true);
  assert.equal(kicked.starts, 1, 'no second run on the same wall');
  assert.ok(kicked.y < -5);
});

/**
 * Tries to clear a gap without touching the wall: many take-off points, with
 * full momentum, with and without a slide-jump.
 */
function crossesWithoutWall(x: number, y: number, z: number, yaw: number, reached: (p: Vector3) => boolean): boolean {
  for (let lead = 0; lead <= 2.4; lead += 0.1) {
    for (const slide of [false, true]) {
      const player = spawn(level, x, y, z, yaw);
      player.momentum = 1;
      player.vel.set(-Math.sin(yaw) * MOVE.momentumSpeed, 0, -Math.cos(yaw) * MOVE.momentumSpeed);
      let jumped = false;
      let slid = false;
      let made = false;
      simulate(
        player,
        2.6,
        (input, p, t) => {
          sprint(input, p, t);
          const travelled = Math.hypot(p.pos.x - x, p.pos.z - z);
          if (slide && !slid) {
            input.slidePressed = true;
            slid = true;
          }
          if (slide) input.slideHeld = !jumped;
          if (!jumped && travelled >= 2.6 - lead) {
            input.jumpPressed = true;
            jumped = true;
          }
          input.jumpHeld = jumped;
        },
        () => {
          if (player.state === 'ground' && reached(player.pos)) made = true;
        },
      );
      if (made) return true;
    }
  }
  return false;
}

test('neither wall gap can be crossed with a plain jump', () => {
  // Gap one: run east down the middle of the roof, away from the wall.
  assert.equal(
    crossesWithoutWall(11.4, -0.4, -199, EAST, (p) => p.x > 27 && p.y < -2),
    false,
  );
  // Gap two: run north down the middle of the roof.
  assert.equal(
    crossesWithoutWall(42, -2.4, -249.4, NORTH, (p) => p.z < -265 && p.y < -3),
    false,
  );
});

test('every checkpoint spawns on solid ground with headroom', () => {
  for (const point of level.checkpoints) {
    const player = spawn(level, point.spawn.x, point.spawn.y, point.spawn.z, point.yaw);
    assert.ok(!embedded(player, level), `${point.name} is clear`);
    simulate(player, 0.5, () => {});
    assert.equal(player.state, 'ground', point.name);
    assert.ok(Math.abs(player.pos.y - point.spawn.y) < 0.01, point.name);
    assert.ok(point.spawn.y > point.killY + 3, point.name);
    if (point !== level.checkpoints[0]) assert.ok(inZone(point.zone, point.spawn), `${point.name} zone`);
  }
});

test('falling respawns at the last checkpoint with movement state cleared', () => {
  const run = new Run(buildLevel());
  run.checkpoints.index = 2;
  run.respawn(false);
  run.events.length = 0;
  run.player.pos.set(30, -5, -130);
  run.player.vel.set(4, -20, -9);
  run.player.state = 'air';
  const input = emptyInput();
  input.moveZ = 1;
  for (let i = 0; i < 240 && run.falls === 0; i++) run.step(input, FIXED_DT);
  assert.equal(run.falls, 1);
  assert.deepEqual(run.player.pos.toArray(), run.checkpoints.current.spawn.toArray());
  assert.deepEqual(run.player.vel.toArray(), [0, 0, 0]);
  assert.equal(run.player.state, 'ground');
  assert.equal(run.player.height, BODY.standHeight);
  assert.equal(run.player.momentum, 0);
});

test('the course can be completed from start to finish', () => {
  const run = new Run(buildLevel());
  const bot = new Bot();
  const used = new Set<string>();
  const reached: string[] = [];
  let clipped = 0;
  for (let i = 0; i < 180 / FIXED_DT && !run.finished; i++) {
    run.step(bot.input(run.player, FIXED_DT), FIXED_DT);
    for (const e of run.player.events) used.add(e.type);
    run.player.events.length = 0;
    for (const e of run.events) if (e.type === 'checkpoint') reached.push(e.name);
    run.events.length = 0;
    const state = run.player.state;
    if ((state === 'ground' || state === 'air' || state === 'slide') && embedded(run.player, level)) clipped++;
  }
  assert.ok(run.finished, `stopped at ${run.player.pos.toArray().map((n) => n.toFixed(1))}`);
  assert.equal(run.falls, 0);
  assert.equal(clipped, 0);
  assert.equal(reached.length, level.checkpoints.length - 1);
  for (const move of ['jump', 'slideStart', 'wallStart', 'vault', 'mantle', 'ramp', 'zipStart']) {
    assert.ok(used.has(move), `the route uses ${move}`);
  }
  // A flawless run; people take longer.
  assert.ok(run.time > 50 && run.time < 90, `time ${run.time.toFixed(1)}`);
});

test('random input from every checkpoint never embeds the player', () => {
  let seed = 7;
  const random = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const failures: string[] = [];
  for (const point of level.checkpoints) {
    for (let trial = 0; trial < 6; trial++) {
      const player = spawn(level, point.spawn.x, point.spawn.y, point.spawn.z, point.yaw);
      let held = emptyInput();
      for (let i = 0; i < 20 / FIXED_DT; i++) {
        if (i % 36 === 0) {
          held = emptyInput();
          held.moveZ = random() < 0.8 ? 1 : -1;
          held.moveX = random() < 0.3 ? (random() < 0.5 ? -1 : 1) : 0;
          held.sprint = random() < 0.85;
          held.jumpHeld = random() < 0.45;
          held.slideHeld = random() < 0.2;
          held.jumpPressed = held.jumpHeld;
          held.slidePressed = held.slideHeld;
          held.interactPressed = random() < 0.3;
          player.yaw = point.yaw + (random() - 0.5) * 2.4;
        }
        player.update(held, FIXED_DT);
        held.jumpPressed = held.slidePressed = held.interactPressed = false;
        player.events.length = 0;
        const scripted = player.state === 'vault' || player.state === 'mantle' || player.state === 'zip';
        if (!scripted && embedded(player, level)) {
          failures.push(`${point.name} #${trial} ${player.state} at ${player.pos.toArray().map((n) => n.toFixed(2))}`);
          break;
        }
        if (player.pos.y < point.killY) player.reset(point.spawn, point.yaw);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test('resolution drops only while dropping it actually helps', () => {
  const settle = (frameTime: (ratio: number) => number): number => {
    const governor = new ResolutionGovernor();
    let ratio = 1.5;
    for (let elapsed = 0; elapsed < 40; elapsed += frameTime(ratio)) {
      if (governor.sample(frameTime(ratio), ratio)) ratio = governor.ratio;
    }
    return ratio;
  };
  assert.equal(settle(() => 1 / 60), 1.5, 'a fast machine keeps full resolution');
  assert.equal(settle(() => 1 / 30), 1.5, 'a capped frame rate is left alone');
  assert.ok(settle((ratio) => 0.016 * ratio * ratio + 0.004) < 1.15, 'a slow GPU gets fewer pixels');
});
