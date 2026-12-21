import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Vector3 } from 'three';
import { createRandom } from '../src/core/math.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import { BODY, JUMP, TICK } from '../src/player/tuning.ts';
import { buildLevel, fallLimit } from '../src/world/Level.ts';
import type { ColliderSpec } from '../src/world/CollisionWorld.ts';
import { Arena, box, floor } from './arena.ts';
import { newInput } from './bot.ts';

describe('solid things', () => {
  it('stop a fall at top speed, even when they are thin', () => {
    const random = createRandom(7);
    for (let i = 0; i < 60; i++) {
      const top = -random() * 3;
      const arena = new Arena([box([-20, 20], [top - 0.1, top], [-20, 20])], new Vector3(0, 40, 0));
      arena.player.body.grounded = false;
      arena.player.state = 'air';
      arena.player.body.velocity.set(random() * 6 - 3, -JUMP.terminalSpeed, random() * 6 - 3);
      arena.input.forward = 0;
      arena.run(1.2);
      assert.ok(Math.abs(arena.at.y - top) < 1e-6, `ended at ${arena.at.y}, floor at ${top}`);
    }
  });

  it('stop a body that is far faster than any runner', () => {
    const random = createRandom(3);
    for (let i = 0; i < 60; i++) {
      const angle = random() * 1.2;
      const speed = 40 + random() * 100;
      const arena = new Arena([floor(), box([-60, 60], [0, 4], [-10.1, -10])], new Vector3(0, 0, random()));
      arena.player.body.velocity.set(Math.sin(angle) * speed, 0, -Math.cos(angle) * speed);
      arena.input.yaw = -angle;
      arena.run(0.5);
      assert.ok(arena.at.z >= -10 + BODY.radius - 0.01, `z ${arena.at.z} at ${speed.toFixed(0)} m/s`);
    }
  });

  it('are slid along rather than stuck to', () => {
    const arena = new Arena([floor(), box([-60, 60], [0, 4], [-12, -10])]);
    arena.input.yaw = -Math.PI / 4;
    arena.run(3);
    assert.ok(arena.at.x > 12, `x ${arena.at.x}`);
  });

  it('let nobody out of an inside corner or through a gap narrower than the body', () => {
    const corner = new Arena([floor(), box([-6, 6], [0, 4], [-7, -6]), box([4, 5], [0, 4], [-6, 6])]);
    corner.input.yaw = -Math.PI / 4;
    corner.run(3);
    assert.ok(corner.at.x < 4 - BODY.radius + 0.01 && corner.at.z > -6 + BODY.radius - 0.01);

    const slit = new Arena([floor(), box([-6, -0.3], [0, 4], [-7, -6]), box([0.3, 6], [0, 4], [-7, -6])]);
    slit.run(3);
    assert.ok(slit.at.z > -6.4, `z ${slit.at.z}`);
  });

  it('are stepped over when low, without a jolt in speed', () => {
    const arena = new Arena([floor(), box([-6, 6], [0, 0.4], [-14, -10])]);
    let slowest = Infinity;
    let highest = 0;
    arena.run(1).run(1.2, () => {
      slowest = Math.min(slowest, arena.speed);
      highest = Math.max(highest, arena.at.y);
    });
    assert.ok(Math.abs(highest - 0.4) < 1e-6);
    assert.ok(slowest > 8.5, `slowed to ${slowest}`);
  });

  it('stop the head under a low ceiling', () => {
    const arena = new Arena([floor(), box([-6, 6], [2.2, 3], [-60, 6])]);
    let highest = 0;
    arena.run(0.5).press('jump').run(0.6, () => (highest = Math.max(highest, arena.at.y)));
    assert.ok(highest <= 2.2 - BODY.standHeight + 1e-6, `rose to ${highest}`);
    assert.ok(highest > 0.3);
  });

  it('hold on slopes in both directions', () => {
    const ramp: ColliderSpec = { x: 0, z: -14, width: 8, depth: 8, bottom: -1, top: 0, rise: 2 };
    const arena = new Arena([floor(), ramp, box([-4, 4], [-1, 2], [-24, -18])]);
    let airborne = 0;
    arena.input.sprint = false;
    arena.until(() => arena.at.z < -20, 6);
    assert.ok(Math.abs(arena.at.y - 2) < 1e-6);
    arena.input.yaw = Math.PI;
    arena.until(() => arena.at.z > -8, 6);
    arena.run(0.2, () => airborne++);
    assert.ok(Math.abs(arena.at.y) < 1e-6);
  });
});

describe('the course', () => {
  /** Deepest overlap of the body with anything solid around it. */
  function overlap(player: PlayerController, world: ReturnType<typeof buildLevel>['kit']['collision']): number {
    const { position, height } = player.body;
    let deepest = 0;
    const hit = { distance: 0, nx: 0, nz: 0, onFace: false };
    for (const collider of world.query(position.x - 1, position.z - 1, position.x + 1, position.z + 1, [])) {
      const low = position.y + BODY.stepHeight + 0.02;
      if (collider.bottom >= position.y + height || collider.highest <= low) continue;
      const depth = BODY.radius - collider.project(position.x, position.z, hit).distance;
      if (collider.topAt(position.x, position.z) <= low) continue;
      deepest = Math.max(deepest, depth);
    }
    return deepest;
  }

  // Someone mashing keys at random, everywhere on the course.
  for (const seed of [11, 12, 13, 14]) {
    it(`never lets a player inside anything (random keys, seed ${seed})`, () => {
      const random = createRandom(seed);
      const level = buildLevel();
      const world = level.kit.collision;
      const player = new PlayerController(world, level.kit.ziplines);
      const spawns = [level.spawn, ...level.checkpoints];
      const input = newInput();
      let at = 0;
      player.respawn((spawns[0] as (typeof spawns)[number]).spawn);
      for (let tick = 0; tick < 120 * 90; tick++) {
        if (tick % 40 === 0) {
          input.forward = random() < 0.85 ? 1 : random() < 0.5 ? 0 : -1;
          input.strafe = random() < 0.6 ? 0 : random() < 0.5 ? -1 : 1;
          input.sprint = random() < 0.8;
          input.slideHeld = random() < 0.25;
          input.jumpHeld = random() < 0.5;
          input.yaw += (random() - 0.5) * 1.6;
        }
        input.jumpPressed = random() < 0.02;
        input.slidePressed = random() < 0.01;
        input.vaultPressed = random() < 0.02;
        player.update(TICK, input);

        const { position } = player.body;
        assert.ok(Number.isFinite(position.x + position.y + position.z), 'position is a number');
        // Vaults and climbs follow a path that was checked before they began.
        if (player.state !== 'vault' && player.state !== 'mantle') {
          const depth = overlap(player, world);
          assert.ok(depth < 0.06, `${depth.toFixed(3)} m inside something at ${position.toArray().map((v) => v.toFixed(2))} (${player.state})`);
        }
        if (position.y < fallLimit(level, position.x, position.z) || tick % 1500 === 1499) {
          at = (at + 1) % spawns.length;
          const next = spawns[at] as (typeof spawns)[number];
          player.respawn(next.spawn);
          input.yaw = next.yaw;
        }
      }
    });
  }
});
