import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Vector3 } from 'three';
import { createRandom } from '../src/core/math.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import { RUN, TICK } from '../src/player/tuning.ts';
import { Checkpoints } from '../src/world/Checkpoints.ts';
import { buildLevel } from '../src/world/Level.ts';
import { Bot, newInput, ROUTE, SECTIONS, type BotStep } from './bot.ts';

const level = buildLevel();

describe('the route', () => {
  it('can be finished, takes about a minute at best, and uses every move', () => {
    const checkpoints = new Checkpoints(level);
    const reached: string[] = [];
    let finishedAt = 0;
    const result = new Bot(level).run({
      onTick: (bot) => {
        const { body } = bot.player;
        const checkpoint = checkpoints.update(body.position, body.grounded);
        if (checkpoint) reached.push(checkpoint.name);
        if (!finishedAt && checkpoints.isFinished(body.position)) finishedAt = bot.time;
      },
    });
    assert.ok(result.finished, `stopped after step ${result.step}`);
    assert.deepEqual(reached, level.checkpoints.map(({ name }) => name));
    assert.ok(finishedAt >= 60 && finishedAt <= 120, `finished in ${finishedAt.toFixed(2)} s`);
    const used = new Set(result.events.map(({ event }) => event));
    for (const move of ['jump', 'slide', 'vault', 'wallRun', 'wallJump', 'mantle', 'zipline'] as const) {
      assert.ok(used.has(move), `no ${move}`);
    }
    assert.equal(used.has('bump'), false, 'ran into something');
  });

  it('can be continued from every checkpoint', () => {
    level.checkpoints.forEach((checkpoint, i) => {
      const { spawn, yaw, name } = checkpoint;
      const result = new Bot(level).run({
        start: { x: spawn.x, y: spawn.y, z: spawn.z, yaw },
        route: SECTIONS.slice(i + 1).flat(),
      });
      assert.ok(result.finished, `from ${name}: stopped after step ${result.step}`);
    });
  });

  // Slower and less exact players: keys pressed early or late, wandering aim.
  for (const [timingError, aimError, share] of [
    [0.4, 0.4, 1],
    [0.9, 0.7, 0.97],
    [1.2, 1, 0.94],
  ] as const) {
    it(`forgives keys ${timingError} m early or late and aim off by ${aimError} m`, () => {
      const random = createRandom(Math.round(timingError * 100));
      const bot = new Bot(level);
      const runs = 60;
      let clean = 0;
      for (let i = 0; i < runs; i++) if (bot.run({ timingError, aimError, random, maxTime: 100 }).finished) clean++;
      assert.ok(clean >= runs * share, `${clean} of ${runs} runs were clean`);
    });
  }

  it('asks for sprinting on the big gaps', () => {
    const result = new Bot(level).run({ sprint: false });
    assert.equal(result.finished, false);
  });

  it('has gaps by the long wall that a plain jump cannot cross', () => {
    // Straight across, as fast as anyone can be, and well away from the wall.
    const across: BotStep[] = [{ to: [143.6, -110] }, { to: [143.6, -117.5], press: 'jump' }, { to: [143.6, -140] }];
    const { spawn } = level.checkpoints[2] as (typeof level.checkpoints)[number];
    const bot = new Bot(level);
    const result = bot.run({
      start: { x: spawn.x, y: spawn.y, z: spawn.z, yaw: -Math.PI / 2 },
      route: across,
      onTick: ({ player }) => {
        player.momentum = 1;
      },
    });
    assert.ok(bot.player.topSpeed > RUN.sprintSpeed + 1);
    assert.equal(result.finished, false);
  });

  it('has railings that hold a sprinting player on the roof', () => {
    // Straight at a side that is never the way on, with and without a key.
    for (const [x, y, z, yaw] of [
      [0, 0, -25.8, Math.PI / 2],
      [0, 0, -36.5, -Math.PI / 2],
      [10.5, 0, 0, Math.PI],
      [-25, -31.4, -264.5, 0],
      [-25, -31.4, -264.5, Math.PI],
    ] as const) {
      for (const key of ['none', 'vaultPressed', 'slidePressed'] as const) {
        const player = new PlayerController(level.kit.collision, level.kit.ziplines);
        const start = new Vector3(x, y, z);
        player.respawn(start);
        const input = { ...newInput(), yaw };
        for (let tick = 0; tick < 480; tick++) {
          if (key !== 'none') input[key] = tick % 10 === 0;
          player.update(TICK, input);
        }
        const { position } = player.body;
        assert.ok(position.distanceTo(start) > 5, 'got to the edge');
        assert.ok(Math.abs(position.y - y) < 1e-6, `left (${x}, ${z}) at ${position.toArray().map((v) => v.toFixed(2))} with ${key}`);
      }
    }
  });

  it('is described in the same order by its checkpoints and by the bot', () => {
    assert.equal(SECTIONS.length, level.checkpoints.length + 1);
    assert.ok(ROUTE.length > 40);
  });
});
