import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import { CHECKPOINTS, ROOFS } from '../src/world/Course.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import type { PlayerInput } from '../src/player/PlayerController.ts';
import { TUNING } from '../src/player/Tuning.ts';
import { createPlayer, idleInput, ROUTE, runBot } from './bot.ts';

/** A flat floor with its top at y = 0, plus whatever the test adds. */
function flatWorld(build: (world: CollisionWorld) => void = () => {}): PlayerController {
  const world = new CollisionWorld();
  world.add({ x: 0, z: 0, width: 200, depth: 200, minY: -10, maxY: 0 });
  build(world);
  const player = new PlayerController(world, []);
  player.respawn(0, 0, 0, 0);
  return player;
}

function simulate(player: PlayerController, seconds: number, input: Partial<PlayerInput>, dt: number = TUNING.step, each?: () => void): void {
  const state = { ...idleInput(), ...input };
  for (let t = 0; t < seconds - 1e-9; t += dt) {
    player.step(dt, state);
    state.jumpPressed = state.slidePressed = state.actionPressed = false;
    each?.();
  }
}

test('the whole course can be completed on the intended line', () => {
  const run = runBot(ROUTE);
  assert.ok(run.finished, `stopped at waypoint ${run.waypoint}`);
  assert.ok(run.time > 45 && run.time < 90, `took ${run.time.toFixed(1)} s`);
  const used = new Set(run.events.map(({ event }) => event.type));
  for (const move of ['jump', 'slide-start', 'wallrun-start', 'vault', 'mantle', 'zipline-start'] as const) {
    assert.ok(used.has(move), `the route never uses ${move}`);
  }
});

test('the course works at other physics rates', () => {
  for (const rate of [90, 144, 240]) {
    const run = runBot(ROUTE, { dt: 1 / rate });
    assert.ok(run.finished, `${rate} Hz stopped at waypoint ${run.waypoint}`);
  }
});

test('every checkpoint is a safe place to stand', () => {
  for (const checkpoint of CHECKPOINTS) {
    const player = createPlayer();
    player.respawn(checkpoint.x, checkpoint.y, checkpoint.z, checkpoint.yaw);
    assert.ok(player.body.grounded && Math.abs(player.body.y - checkpoint.y) < 0.01, checkpoint.name);
    simulate(player, 1, { yaw: checkpoint.yaw });
    assert.ok(Math.hypot(player.body.x - checkpoint.x, player.body.z - checkpoint.z) < 0.01, `${checkpoint.name} pushes the player`);
  }
});

test('a plain jump cannot replace the wall run', () => {
  const player = createPlayer();
  player.respawn(43, -3, -184.8, -Math.PI / 2);
  const input = { ...idleInput(), forward: 1, sprint: true, yaw: -Math.PI / 2 };
  let jumped = false;
  for (let t = 0; t < 6 && player.body.y > -20; t += TUNING.step) {
    input.jumpPressed = !jumped && player.body.x > 51.6;
    input.jumpHeld = jumped = jumped || input.jumpPressed;
    player.step(TUNING.step, input);
  }
  assert.ok(player.body.y <= -20, `landed at ${player.body.x.toFixed(1)}`);
});

/** Sprints straight ahead from a checkpoint, jumping at the given x or z, and reports the modes used. */
function sprintFrom(index: number, offset: number, jumpWhen: (x: number, z: number) => boolean, seconds: number): Set<string> {
  const start = CHECKPOINTS[index];
  const player = createPlayer();
  player.respawn(start.x, start.y, start.z, start.yaw);
  const input = { ...idleInput(), forward: 1, sprint: true, yaw: start.yaw + offset };
  const modes = new Set<string>();
  for (let t = 0; t < seconds; t += TUNING.step) {
    input.jumpPressed = !input.jumpHeld && jumpWhen(player.body.x, player.body.z);
    input.jumpHeld ||= input.jumpPressed;
    player.step(TUNING.step, input);
    modes.add(player.mode);
  }
  return modes;
}

test('running straight on from a checkpoint reaches the wall and the zipline', () => {
  for (const offset of [-0.03, 0, 0.03]) {
    assert.ok(sprintFrom(3, offset, (x) => x > 51.4, 2).has('wallrun'), `glass wall, ${offset}`);
    assert.ok(sprintFrom(5, offset, () => false, 1.6).has('zipline'), `zipline, ${offset}`);
  }
});

test('outer parapets stop the runner instead of helping them over the edge', () => {
  for (const jumpAt of [-3, -4, -5, -6, -7, -8]) {
    const player = createPlayer();
    player.respawn(0, 0, -14, Math.PI / 2);
    const input = { ...idleInput(), forward: 1, yaw: Math.PI / 2, actionPressed: false };
    let prompted = false;
    for (let t = 0; t < 3; t += TUNING.step) {
      input.jumpPressed = !input.jumpHeld && player.body.x < jumpAt;
      input.jumpHeld ||= input.jumpPressed;
      input.actionPressed = player.body.x < -9 && !prompted;
      prompted ||= input.actionPressed;
      if (player.mode === 'mantle' || player.mode === 'vault') assert.fail(`${player.mode} at the edge, jump at ${jumpAt}`);
      if (player.body.y < -1) break;
      player.step(TUNING.step, input);
    }
  }
});

test('the vent field cannot be crossed without sliding', () => {
  for (const x of [15, 26, 37.5]) {
    const { world } = createPlayer().body;
    for (let z = -196.1; z < -170.9; z += 0.05) {
      assert.ok(!world.isFree(x, z, TUNING.radius, -2.6, -3 + TUNING.standHeight), `gap at ${x}, ${z.toFixed(2)}`);
    }
  }
});

test('jump height does not depend on the step size and follows the key', () => {
  const apex = (dt: number, held: boolean) => {
    const player = flatWorld();
    let top = 0;
    simulate(player, 1.2, { jumpPressed: true, jumpHeld: held }, dt, () => { top = Math.max(top, player.body.y); });
    return top;
  };
  const heights = [60, 120, 240].map((rate) => apex(1 / rate, true));
  assert.ok(Math.max(...heights) - Math.min(...heights) < 0.08, heights.join(', '));
  assert.ok(apex(TUNING.step, false) < heights[1] * 0.65);
});

test('sprinting is faster than jogging and stops quickly', () => {
  const player = flatWorld();
  simulate(player, 2, { forward: 1 });
  assert.ok(Math.abs(player.body.speed - TUNING.jogSpeed) < 0.1);
  simulate(player, 2, { forward: 1, sprint: true });
  assert.ok(Math.abs(player.body.speed - TUNING.sprintSpeed) < 0.1);
  simulate(player, 0.5, {});
  assert.equal(player.body.speed, 0);
});

test('coyote time and jump buffering forgive bad timing', () => {
  const ledge = () => {
    const world = new CollisionWorld();
    world.add({ x: 0, z: 0, width: 10, depth: 10, minY: -10, maxY: 0 });
    const player = new PlayerController(world, []);
    player.respawn(0, 0, 0, 0);
    while (player.body.grounded) simulate(player, TUNING.step, { forward: 1, sprint: true });
    return player;
  };
  const late = ledge();
  simulate(late, 0.08, { forward: 1 });
  simulate(late, TUNING.step, { forward: 1, jumpPressed: true, jumpHeld: true });
  assert.ok(late.body.vy > 5);
  const tooLate = ledge();
  simulate(tooLate, 0.25, { forward: 1 });
  simulate(tooLate, TUNING.step, { forward: 1, jumpPressed: true, jumpHeld: true });
  assert.ok(tooLate.body.vy < 0);

  const early = flatWorld();
  simulate(early, TUNING.step, { jumpPressed: true, jumpHeld: true });
  while (early.body.vy > 0 || early.body.y > 0.35) simulate(early, TUNING.step, { jumpHeld: true });
  let jumps = 0;
  simulate(early, 0.3, { jumpPressed: true, jumpHeld: true }, TUNING.step, () => early.drainEvents((e) => { if (e.type === 'jump') jumps++; }));
  assert.ok(jumps >= 1);
});

test('sliding goes under low obstacles, standing does not', () => {
  const build = (world: CollisionWorld) => world.add({ x: 0, z: -20, width: 12, depth: 2, minY: 1.16, maxY: 2.4 });
  const blocked = flatWorld(build);
  simulate(blocked, 5, { forward: 1, sprint: true });
  assert.ok(blocked.body.z > -19);

  const slider = flatWorld(build);
  while (slider.body.z > -16) simulate(slider, TUNING.step, { forward: 1, sprint: true });
  simulate(slider, 0.8, { forward: 1, sprint: true, slidePressed: true, slideHeld: true });
  simulate(slider, 0.5, { forward: 1, sprint: true });
  assert.ok(slider.body.z < -21.5 && slider.body.height === TUNING.standHeight);
});

test('stopping under a duct leaves the player crouched but free to crawl out', () => {
  const player = flatWorld((world) => world.add({ x: 0, z: -30, width: 12, depth: 30, minY: 1.16, maxY: 2.4 }));
  const height = () => player.body.height;
  while (player.body.z > -14) simulate(player, TUNING.step, { forward: 1, sprint: true });
  simulate(player, 0.6, { forward: 1, slidePressed: true, slideHeld: true });
  simulate(player, 1, {});
  assert.ok(height() === TUNING.crouchHeight && player.body.z < -16 && player.body.z > -44);
  simulate(player, 9, { forward: 1 });
  assert.ok(player.body.z < -46 && height() === TUNING.standHeight);
});

test('vaults clear low obstacles and refuse tall walls', () => {
  const attempt = (height: number) => {
    const player = flatWorld((world) => world.add({ x: 0, z: -20, width: 12, depth: 1, minY: 0, maxY: height }));
    while (player.body.z > -17.5) simulate(player, TUNING.step, { forward: 1, sprint: true });
    simulate(player, 1, { forward: 1, sprint: true, actionPressed: true });
    return player.body;
  };
  const vaulted = attempt(1.05);
  assert.ok(vaulted.z < -22 && vaulted.speed > 9);
  assert.ok(attempt(3.5).z > -19.2);
});

test('a wall can be run once per jump, never climbed forever', () => {
  const player = flatWorld((world) => world.add({ x: 1.2, z: -60, width: 1, depth: 110, minY: 0, maxY: 30, wallRun: true }));
  simulate(player, 1.8, { forward: 1, sprint: true });
  let runs = 0;
  let top = 0;
  const watch = () => {
    top = Math.max(top, player.body.y);
    player.drainEvents((e) => { if (e.type === 'wallrun-start') runs++; });
  };
  simulate(player, 0.6, { forward: 1, sprint: true, jumpPressed: true, jumpHeld: true, yaw: -0.15 }, TUNING.step, watch);
  assert.equal(player.mode, 'wallrun');
  // Mash jump while steering back into the wall.
  for (let i = 0; i < 40; i++) simulate(player, 0.08, { forward: 1, sprint: true, jumpPressed: true, jumpHeld: true, yaw: -0.6 }, TUNING.step, watch);
  assert.ok(top < 5, `reached ${top.toFixed(1)} m`);
  assert.ok(runs >= 1);
});

test('brushing a corner keeps the speed, running into a wall does not', () => {
  const attempt = (edge: number) => {
    const player = flatWorld((world) => world.add({ x: edge + 5, z: -20, width: 10, depth: 4, minY: 0, maxY: 6 }));
    simulate(player, 3.2, { forward: 1, sprint: true });
    return player.body;
  };
  const brushed = attempt(0.1);
  assert.ok(brushed.z < -24 && brushed.speed > 9.5);
  assert.ok(attempt(-1).z > -18);
});

test('nothing tunnels, sinks or turns into NaN under random input', () => {
  let seed = 12345;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  for (let round = 0; round < 60; round++) {
    const start = CHECKPOINTS[round % CHECKPOINTS.length];
    const player = createPlayer();
    player.respawn(start.x, start.y, start.z, start.yaw);
    const input = { ...idleInput(), yaw: start.yaw };
    for (let t = 0; t < 30 && player.body.y > start.y - 25; t += TUNING.step) {
      if (random() < 0.02) input.forward = random() < 0.85 ? 1 : -1;
      if (random() < 0.02) input.strafe = Math.floor(random() * 3) - 1;
      if (random() < 0.01) input.sprint = random() < 0.8;
      if (random() < 0.03) input.yaw += (random() - 0.5) * 2;
      if (random() < 0.02) input.slideHeld = random() < 0.4;
      if (random() < 0.05) input.jumpHeld = random() < 0.6;
      input.jumpPressed = random() < 0.02;
      input.slidePressed = input.slideHeld && random() < 0.05;
      input.actionPressed = random() < 0.02;
      player.step(TUNING.step, input);
      player.drainEvents(() => {});
      const { x, y, z, vx, vy, vz } = player.body;
      assert.ok([x, y, z, vx, vy, vz].every(Number.isFinite), 'state is not finite');
      for (const roof of ROOFS) {
        const inside = x > roof.minX + 0.05 && x < roof.maxX - 0.05 && z > roof.minZ + 0.05 && z < roof.maxZ - 0.05
          && y < roof.top - 0.45 && y > (roof.base ?? -90);
        assert.ok(!inside || player.mode === 'vault' || player.mode === 'mantle',
          `round ${round}: inside a building at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)} (${player.mode})`);
      }
    }
  }
});

test('respawning clears velocity and any move in progress', () => {
  const player = createPlayer();
  player.respawn(83, -4.5, -190, 0);
  simulate(player, 0.6, { forward: 1, sprint: true, slidePressed: true, slideHeld: true });
  player.respawn(0, 0, 1.5, 0);
  assert.equal(player.body.speed, 0);
  assert.equal(player.body.vy, 0);
  assert.equal(player.mode, 'ground');
  assert.equal(player.body.height, TUNING.standHeight);
});
