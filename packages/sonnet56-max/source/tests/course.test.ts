/** The course must be completable, and must actually require the parkour moves. */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FIXED_DT } from '../src/game/config.ts';
import { idleIntent, PlayerController, type Intent } from '../src/player/PlayerController.ts';
import { createCollisionWorld, createLevel } from '../src/world/Level.ts';
import { ROUTE, runCourse } from './bot.ts';

const level = createLevel();
const world = createCollisionWorld(level);

/** Sprint from a point in a straight line, pressing jump when told to. */
function sprint(
  from: { x: number; y: number; z: number },
  yaw: number,
  seconds: number,
  jumpWhen: (p: PlayerController) => boolean,
): PlayerController {
  const player = new PlayerController(world);
  player.respawn(from.x, from.y, from.z);
  let jumped = false;
  for (let t = 0; t < seconds; t += FIXED_DT) {
    const jump: boolean = !jumped && jumpWhen(player);
    jumped ||= jump;
    const intent: Intent = { ...idleIntent(yaw), forward: 1, sprint: true, jump: jumped, jumpPressed: jump };
    player.step(intent, FIXED_DT);
    if (player.body.y < from.y - 8) break;
  }
  return player;
}

describe('course', () => {
  it('can be completed from start to finish without falling', () => {
    const run = runCourse();
    assert.equal(run.falls, 0, `fell near waypoint ${run.waypoint} at ${JSON.stringify(run.position)}`);
    assert.equal(run.finished, true);
    assert.deepEqual(run.checkpoints, [1, 2, 3, 4, 5]);
    assert.ok(run.time > 35 && run.time < 90, `scripted run took ${run.time.toFixed(1)} s`);
  });

  it('uses every parkour move along the way', () => {
    const { events } = runCourse();
    for (const [move, least] of [
      ['jump', 8],
      ['vault', 5],
      ['slideStart', 5],
      ['wallrunStart', 3],
      ['walljump', 2],
      ['mantle', 1],
    ] as const) {
      assert.ok((events[move] ?? 0) >= least, `expected at least ${least} ${move}, got ${events[move] ?? 0}`);
    }
  });

  it('stays completable when every press is a little early or late', () => {
    for (const offset of [-1, 0.8]) {
      const shifted = ROUTE.map((point, i) => {
        if (!point.press) return point;
        const previous = ROUTE[i - 1] ?? { x: 0, z: 4.5 };
        const length = Math.hypot(point.x - previous.x, point.z - previous.z) || 1;
        return {
          ...point,
          x: point.x + ((point.x - previous.x) / length) * offset,
          z: point.z + ((point.z - previous.z) / length) * offset,
        };
      });
      const run = runCourse(shifted);
      assert.equal(run.finished, true, `offset ${offset}: fell near waypoint ${run.waypoint}`);
    }
  });

  // Each wall-run gap, attempted with a plain running jump well away from the wall.
  for (const gap of [
    { name: 'first (right-hand wall)', from: { x: 90, y: -0.5, z: -130 }, edge: -150, landing: -164 },
    { name: 'second (left-hand wall)', from: { x: 93, y: -1.6, z: -167 }, edge: -184, landing: -198 },
    { name: 'third (crosswind)', from: { x: 88, y: -2.6, z: -239.5 }, edge: -244, landing: -258 },
  ]) {
    it(`cannot jump the ${gap.name} gap without the wall`, () => {
      const player = sprint(gap.from, 0, 4, (p) => p.body.z < gap.edge - 0.25);
      assert.ok(player.body.y < gap.from.y - 6, `ended at z=${player.body.z.toFixed(1)} y=${player.body.y.toFixed(1)}`);
      assert.ok(player.body.z > gap.landing, 'must not reach the far roof');
    });
  }

  it('cannot run through the slide ducts upright', () => {
    for (const duct of level.parts.filter((p) => p.kind === 'duct')) {
      const floor = duct.box.minY - 1.15;
      const width = duct.box.maxX - duct.box.minX;
      const depth = duct.box.maxZ - duct.box.minZ;
      const alongZ = width > depth; // the player crosses the short side
      const from = alongZ
        ? { x: (duct.box.minX + duct.box.maxX) / 2, y: floor, z: duct.box.maxZ + 3 }
        : { x: duct.box.minX - 3, y: floor, z: (duct.box.minZ + duct.box.maxZ) / 2 };
      const player = sprint(from, alongZ ? 0 : -Math.PI / 2, 1.5, () => false);
      if (alongZ) assert.ok(player.body.z > duct.box.maxZ, 'walked through a duct');
      else assert.ok(player.body.x < duct.box.minX, 'walked through a duct');
    }
  });

  it('has a clear spawn with floor under it at every checkpoint', () => {
    for (const checkpoint of level.checkpoints) {
      const { x, y, z } = checkpoint.spawn;
      const floor = world.floorBelow(x, z, 0.3, y + 0.05, 0.2);
      assert.equal(floor, y, `${checkpoint.name} has no floor`);
      assert.equal(
        world.overlap({ minX: x - 0.32, maxX: x + 0.32, minY: y, maxY: y + 1.8, minZ: z - 0.32, maxZ: z + 0.32 }),
        null,
        `${checkpoint.name} spawns inside geometry`,
      );
    }
  });
});
