// Headless gameplay tests: the real movement code against the real level.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FIXED_STEP, MOVE } from '../src/player/constants.ts';
import { IDLE_COMMAND, PlayerController, type Command } from '../src/player/PlayerController.ts';
import { CheckpointSystem } from '../src/world/Checkpoints.ts';
import { intersects, bodyBox } from '../src/world/CollisionWorld.ts';
import { buildLevel } from '../src/world/Level.ts';
import type { Vec3 } from '../src/world/types.ts';
import { Bot } from './bot.ts';

const NORTH = 0;
const EAST = -Math.PI / 2;

function setup(pos: Vec3) {
  const level = buildLevel();
  const player = new PlayerController(level.world, level.ziplines);
  player.reset(pos);
  return { level, player };
}

/** Run for a number of seconds; `input` may vary the command over time. */
function drive(player: PlayerController, seconds: number, input: (t: number, p: PlayerController) => Partial<Command>) {
  const seen = new Set<string>();
  let held: Partial<Command> = {};
  for (let t = 0; t < seconds; t += FIXED_STEP) {
    const next = input(t, player);
    player.step(
      {
        ...IDLE_COMMAND,
        ...next,
        jumpPressed: !!next.jump && !held.jump,
        slidePressed: !!next.slide && !held.slide,
        interactPressed: !!next.interactPressed && !held.interactPressed,
      },
      FIXED_STEP,
    );
    held = next;
    for (const e of player.events) seen.add(e.type);
    player.events = [];
  }
  return seen;
}

function assertNotEmbedded(player: PlayerController) {
  const b = player.body;
  const box = bodyBox(b.pos.x, b.pos.y + 0.02, b.pos.z, MOVE.radius - 0.02, b.height - 0.04);
  const hit = player.world.colliders.find((c) => intersects(box, c));
  assert.equal(hit, undefined, `inside ${hit?.kind} at ${JSON.stringify(b.pos)}`);
}

test('the whole course can be completed with every move', () => {
  const result = new Bot().run(200);
  assert.ok(result.finished, `stopped at "${result.failedAt}" after ${result.time.toFixed(1)}s`);
  for (const move of ['jump', 'slide', 'vault', 'mantle', 'wallrun', 'walljump', 'zip', 'spring'] as const) {
    assert.ok(result.events.has(move), `the run never used ${move}`);
  }
  assert.ok(result.time > 45 && result.time < 120, `unexpected route time ${result.time}`);
});

test('the player is never left inside geometry during a full run', () => {
  const bot = new Bot();
  for (let i = 0; i < 120 * 70; i++) {
    bot.tick();
    bot.player.events = [];
    const mode = bot.player.mode;
    if (mode !== 'vault' && mode !== 'mantle' && mode !== 'zip') assertNotEmbedded(bot.player);
    if (bot.checkpoints.atFinish(bot.player.body.pos)) return;
  }
  assert.fail('did not finish');
});

test('walls and floors stop a player moving absurdly fast', () => {
  const { player } = setup({ x: -6, y: 60, z: 3 });
  player.body.vel = { x: 0, y: 0, z: 900 };
  player.body.move(player.world, FIXED_STEP);
  assert.ok(player.body.pos.z <= 4.5 - MOVE.radius + 1e-6, 'went through the stair house');

  player.reset({ x: 0, y: 90, z: -10 });
  player.body.grounded = false;
  player.body.vel = { x: 0, y: -5000, z: 0 };
  player.body.move(player.world, FIXED_STEP);
  assert.ok(Math.abs(player.body.pos.y - 60) < 1e-6, `fell through the roof to ${player.body.pos.y}`);
});

test('holding jump goes higher than tapping it', () => {
  const peak = (holdFor: number) => {
    const { player } = setup({ x: 0, y: 60, z: -5 });
    let top = 0;
    drive(player, 1, (t, p) => {
      top = Math.max(top, p.body.pos.y - 60);
      return { jump: t >= 0.1 && t < 0.1 + holdFor };
    });
    return top;
  };
  assert.ok(peak(0.5) > 1.15);
  assert.ok(peak(0.03) < peak(0.5) * 0.7);
});

test('coyote time and jump buffering forgive late and early presses', () => {
  // Press jump shortly after walking off the edge of the warm-up deck.
  const late = setup({ x: 0, y: 60, z: -68 });
  let leftAt = -1;
  const seenLate = drive(late.player, 1, (t, p) => {
    if (leftAt < 0 && !p.body.grounded && t > 0.05) leftAt = t;
    return { forward: 1, sprint: true, jump: leftAt > 0 && t > leftAt + 0.07 };
  });
  assert.ok(seenLate.has('jump'));

  // Press jump just before landing: it fires on touchdown.
  const early = setup({ x: 0, y: 60.5, z: -10 });
  early.player.body.grounded = false;
  early.player.mode = 'air';
  const seenEarly = drive(early.player, 0.5, (t) => ({ jump: t > 0.1 }));
  assert.ok(seenEarly.has('jump'));
});

test('a slide passes under a duct that blocks a standing runner', () => {
  const standing = setup({ x: 0, y: 60, z: -32 });
  drive(standing.player, 2, () => ({ forward: 1, sprint: true }));
  assert.ok(standing.player.body.pos.z > -39.4, 'walked through the duct');

  const sliding = setup({ x: 0, y: 60, z: -30 });
  drive(sliding.player, 2, (t) => ({ forward: 1, sprint: true, slide: t > 0.8 }));
  assert.ok(sliding.player.body.pos.z < -41.6, `did not get under: ${sliding.player.body.pos.z}`);
});

test('a slide that stops under a low ceiling keeps crawling and then stands up', () => {
  const { player } = setup({ x: 7, y: 59.6, z: -181.2 });
  // Crouch right before the long duct, with no run-up at all.
  drive(player, 0.3, () => ({ slide: true }));
  drive(player, 0.6, () => ({ forward: 1, slide: true }));
  assert.equal(player.body.height, MOVE.slideHeight);
  // Let go of everything while underneath: the player keeps creeping out.
  drive(player, 3, () => ({}));
  assert.equal(player.body.height, MOVE.standHeight, `stuck at z=${player.body.pos.z}`);
  assertNotEmbedded(player);
});

test('a sprint jump cannot cross either wall-run gap', () => {
  // Jump from the last possible moment, without touching the wall.
  const gaps = [
    { from: { x: 10, y: 59.6, z: -222 }, yaw: EAST, edge: (p: Vec3) => p.x > 22.3, far: (p: Vec3) => p.x >= 33 },
    { from: { x: 46, y: 61.4, z: -269 }, yaw: NORTH, edge: (p: Vec3) => p.z < -276.3, far: (p: Vec3) => p.z <= -287 },
  ];
  for (const gap of gaps) {
    const { player } = setup(gap.from);
    let jumped = false;
    let crossed = false;
    drive(player, 4, (_t, p) => {
      jumped ||= gap.edge(p.body.pos);
      crossed ||= p.body.grounded && gap.far(p.body.pos);
      return { forward: 1, sprint: true, jump: jumped, yaw: gap.yaw };
    });
    assert.equal(crossed, false, `crossed without the wall from ${JSON.stringify(gap.from)}`);
  }
});

test('a wall run ends on its own and cannot be chained on the same wall', () => {
  const { player } = setup({ x: 19, y: 59.6, z: -230.3 });
  player.body.vel = { x: 9, y: 0, z: 0 };
  let runs = 0;
  let longest = 0;
  let current = 0;
  drive(player, 3.5, (t, p) => {
    if (p.mode === 'wallrun') {
      if (current === 0) runs++;
      current += FIXED_STEP;
      longest = Math.max(longest, current);
    } else current = 0;
    // Jump on, then hammer jump to try to climb the wall.
    return { forward: 1, sprint: true, yaw: EAST, jump: t > 0.05 && Math.floor(t / 0.2) % 2 === 0 };
  });
  assert.equal(runs, 1);
  assert.ok(longest <= MOVE.wallRunTime + 0.05);
});

test('vaulting needs a low obstacle: walls and ducts are refused', () => {
  const wall = setup({ x: -6, y: 60, z: 3.6 });
  drive(wall.player, 0.3, () => ({ interactPressed: true, yaw: Math.PI }));
  assert.equal(wall.player.mode, 'ground');
  assert.ok(wall.player.body.pos.z < 4.5);

  const rail = setup({ x: 0, y: 60, z: -18.8 });
  const seen = drive(rail.player, 1, (t) => ({ interactPressed: t > 0.05, forward: 1 }));
  assert.ok(seen.has('vault'));
  assert.ok(rail.player.body.pos.z < -20.8);
});

test('falling respawns at the latest checkpoint and state is cleared', () => {
  const { level, player } = setup({ x: 4, y: 59.6, z: -156 });
  const checkpoints = new CheckpointSystem(level);
  assert.equal(checkpoints.update(player.body.pos)?.name, 'Duct Yard');
  player.body.vel = { x: 30, y: -20, z: 4 };
  player.mode = 'slide';
  player.body.height = MOVE.slideHeight;
  assert.equal(checkpoints.hasFallen({ x: 40, y: 30, z: -160 }), true);
  player.reset(checkpoints.current.spawn);
  assert.equal(player.body.speed, 0);
  assert.equal(player.mode, 'ground');
  assert.equal(player.body.height, MOVE.standHeight);
});

test('every checkpoint spawn is clear and on solid ground', () => {
  const level = buildLevel();
  for (const cp of level.checkpoints) {
    const player = new PlayerController(level.world, level.ziplines);
    player.reset(cp.spawn);
    assertNotEmbedded(player);
    drive(player, 0.5, () => ({}));
    assert.ok(player.body.grounded, `${cp.name} spawns in the air`);
    assert.ok(Math.abs(player.body.pos.y - cp.spawn.y) < 0.05, cp.name);
  }
});

test('every running jump forgives an early take-off', () => {
  const jumps = [
    { name: 'deck to roof B', x: 0, y: 60, edge: -70, far: -73 },
    { name: 'roof B to C', x: 0, y: 60, edge: -95, far: -99 },
    { name: 'roof C to D', x: 2, y: 58.8, edge: -118, far: -122 },
    { name: 'into the switchyard', x: 47, y: 59.6, edge: -248, far: -252 },
    { name: 'over the second gap of Signal Run', x: 47, y: 59.8, edge: -342, far: -346 },
    { name: 'third gap of Signal Run', x: 47, y: 59.2, edge: -362, far: -366.5 },
    { name: 'launch ramp', x: 47, y: 49.5, edge: -480, far: -486 },
  ];
  for (const jump of jumps) {
    for (const early of [0.2, 1.5, 3]) {
      const { player } = setup({ x: jump.x, y: jump.y, z: jump.edge + 8 });
      let jumped = false;
      let landed = false;
      drive(player, 3, (_t, p) => {
        jumped ||= p.body.pos.z <= jump.edge + early;
        landed ||= p.body.grounded && p.body.pos.z < jump.far;
        return { forward: 1, sprint: true, jump: jumped && !landed };
      });
      assert.ok(landed, `${jump.name} failed taking off ${early}m early`);
    }
  }
});

test('wall runs catch from a range of positions and take-off points', () => {
  const attempt = (from: Vec3, yaw: number, jumpNow: (p: Vec3) => boolean, across: (p: Vec3) => boolean) => {
    const { player } = setup(from);
    let jumped = false;
    let ran = false;
    let crossed = false;
    drive(player, 4, (_t, p) => {
      jumped ||= jumpNow(p.body.pos);
      ran ||= p.mode === 'wallrun';
      crossed ||= p.body.grounded && across(p.body.pos);
      return { forward: 1, sprint: true, yaw, jump: jumped && !ran };
    });
    return crossed;
  };
  for (const takeOff of [17, 19, 21.5]) {
    for (const z of [-230.6, -229.7]) {
      assert.ok(
        attempt({ x: 10, y: 59.6, z }, EAST, (p) => p.x >= takeOff, (p) => p.x > 33),
        `billboard wall from x=${takeOff}, z=${z}`,
      );
    }
  }
  for (const takeOff of [-272, -274, -276]) {
    for (const x of [52.8, 53.5]) {
      assert.ok(
        attempt({ x, y: 61.4, z: -269 }, NORTH, (p) => p.z <= takeOff, (p) => p.z < -287),
        `switchyard wall from z=${takeOff}, x=${x}`,
      );
    }
  }
});
