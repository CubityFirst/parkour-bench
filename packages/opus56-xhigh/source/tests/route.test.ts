import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildLevel } from '../src/world/Level.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import { ROUTE, runCourse } from './support/runner.ts';

const level = buildLevel();
const newPlayer = (): PlayerController => new PlayerController(level.builder.world);

test('the course can be finished cleanly in the intended time', () => {
  const report = runCourse(level, newPlayer());
  assert.ok(report.finished, report.log.slice(-12).join('\n'));
  assert.equal(report.falls, 0);
  assert.equal(report.splits.length, level.checkpoints.length - 1, 'every checkpoint is on the line');
  assert.ok(report.time > 55 && report.time < 90, `took ${report.time.toFixed(1)} s`);
});

test('no jump depends on the momentum bonus', () => {
  const report = runCourse(level, newPlayer(), { noMomentum: true });
  assert.ok(report.finished, report.log.slice(-12).join('\n'));
  assert.equal(report.falls, 0);
});

test('every jump leaves room for early take-offs', () => {
  // Pull each jump back from the edge in turn, with no momentum bonus, and see
  // how much earlier the runner could have pressed the key.
  for (let i = 0; i < ROUTE.length; i++) {
    if (ROUTE[i]!.press !== 'jump') continue;
    const from = ROUTE[i - 1] ?? { x: 0, z: 5 };
    const leg = ROUTE[i]!;
    const length = Math.hypot(leg.x - from.x, leg.z - from.z);
    const early = Math.min(0.8, length * 0.4);
    const route = ROUTE.map((l) => ({ ...l }));
    route[i]!.x -= ((leg.x - from.x) / length) * early;
    route[i]!.z -= ((leg.z - from.z) / length) * early;
    const report = runCourse(level, newPlayer(), { noMomentum: true, route });
    assert.ok(report.finished, `leg ${i} at (${leg.x}, ${leg.z}) fails ${early.toFixed(1)} m early\n${report.log.slice(-8).join('\n')}`);
  }
});

test('the wall-run gaps cannot be jumped outright', () => {
  for (const [jump, kick, start] of [[15, 16, 14], [22, 23, 21]] as const) {
    const player = newPlayer();
    const leg = ROUTE[jump]!;
    const next = ROUTE[kick]!;
    const before = ROUTE[start]!;
    const len = Math.hypot(next.x - leg.x, next.z - leg.z);
    const dir = { x: (next.x - leg.x) / len, z: (next.z - leg.z) / len };
    const y = level.builder.world.support(before.x, before.z, 0.3, 0)!.y;
    // Straight across, a couple of metres clear of the wall, at top speed.
    const away = jump === 15 ? { x: 0, z: 2.6 } : { x: -2.6, z: 0 };
    player.respawn(leg.x + away.x - dir.x * 0.4, y, leg.z + away.z - dir.z * 0.4);
    player.body.vel.x = dir.x * 10.4;
    player.body.vel.z = dir.z * 10.4;
    player.momentum = 1;
    const yaw = Math.atan2(-dir.x, -dir.z);
    let landed = false;
    for (let i = 0; i < 360 && player.body.pos.y > y - 12; i++) {
      player.step(1 / 120, {
        forward: 1, strafe: 0, yaw, sprint: true, jumpHeld: true, slideHeld: false,
        jumpPressed: i === 2, slidePressed: false, vaultPressed: false,
      });
      if (i > 20 && (player.state === 'ground' || player.state === 'mantle')) landed = true;
    }
    assert.ok(!landed, `gap at leg ${jump} was cleared without the wall`);
  }
});

test('results do not depend on the frame rate', () => {
  // The game always steps physics at 1/120 s and only varies how many steps run
  // per frame, so equal step counts must give identical results.
  const a = runCourse(level, newPlayer());
  const b = runCourse(level, newPlayer());
  assert.equal(a.time, b.time);
  // Even a much coarser step still completes the course.
  const coarse = runCourse(level, newPlayer(), { dt: 1 / 60 });
  assert.ok(coarse.finished, coarse.log.slice(-10).join('\n'));
});
