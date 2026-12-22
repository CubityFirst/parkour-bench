import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TUNING } from '../src/player/tuning.ts';
import { floor, hold, jump, player, run, slide, solid } from './helpers.ts';

test('running builds up to sprint speed and stops quickly', () => {
  const p = player([floor()]);
  hold(p, 0.4, run);
  assert.ok(p.speed > TUNING.walkSpeed && p.speed <= TUNING.sprintSpeed + 0.2, `speed ${p.speed}`);
  hold(p, 5, run);
  assert.ok(Math.abs(p.speed - (TUNING.sprintSpeed + TUNING.flowBonus)) < 0.05, `flow speed ${p.speed}`);
  hold(p, 0.5);
  assert.equal(p.speed, 0);
  assert.equal(p.state, 'ground');
});

test('jump height depends on how long the key is held', () => {
  const apex = (heldSeconds: number): number => {
    const p = player([floor()]);
    let max = 0;
    for (let i = 0; i < 180; i++) {
      hold(p, 1 / 120, { jumpPressed: i === 0, jumpHeld: i / 120 < heldSeconds });
      max = Math.max(max, p.position.y);
    }
    return max;
  };
  const tap = apex(1 / 60);
  const full = apex(0.5);
  assert.ok(full > 1.3 && full < 1.6, `full jump ${full}`);
  assert.ok(tap < full * 0.7, `tap ${tap} full ${full}`);
});

test('coyote time still allows a jump just after running off an edge', () => {
  const ledge = solid(0, [-5, 5, -10, 0, -3, 20]);
  const p = player([ledge], { x: 0, y: 0, z: 0 });
  while (p.state === 'ground') hold(p, 1 / 120, run);
  hold(p, 0.08, run);
  const events = hold(p, 0.05, { ...run, ...jump });
  assert.ok(events.some((e) => e.type === 'jump' && e.kind === 'coyote'));
  assert.ok(p.velocity.y > 0);
});

test('a jump pressed just before landing is buffered', () => {
  const p = player([floor()], { x: 0, y: 1.2, z: 0 });
  while (p.position.y > 0.5) hold(p, 1 / 120);
  const events = hold(p, 0.5, jump);
  assert.ok(events.some((e) => e.type === 'jump'));
});

test('cannot fall through a thin floor at terminal velocity, even with long frames', () => {
  const thin = solid(0, [-5, 5, -0.3, 0, -5, 5]);
  for (const dt of [1 / 120, 1 / 30, 0.1]) {
    const { physics } = player([thin], { x: 0, y: 40, z: 0 });
    physics.velocity.y = -TUNING.terminalVelocity;
    for (let i = 0; i < 400 && !physics.grounded; i++) {
      physics.velocity.y = -TUNING.terminalVelocity;
      physics.move(dt);
    }
    assert.equal(physics.grounded, true, `dt ${dt}`);
    assert.ok(Math.abs(physics.position.y) < 1e-6, `y ${physics.position.y}`);
  }
});

test('cannot walk or sprint through a thin wall', () => {
  const wall = solid(1, [-5, 5, 0, 4, -20.2, -20]);
  const p = player([floor(), wall]);
  hold(p, 5, run);
  assert.ok(p.position.z >= -20 + TUNING.halfWidth - 1e-3, `z ${p.position.z}`);
  assert.equal(p.speed, 0);
});

test('slide shrinks the body, passes under a gate and only stands where there is room', () => {
  const gate = solid(1, [-5, 5, 1.15, 5, -22, -12], { noMantle: true, noVault: true }, 'gate');
  const standing = player([floor(), gate]);
  hold(standing, 3, run);
  assert.ok(standing.position.z > -12, 'standing player is stopped by the gate');

  const p = player([floor(), gate]);
  while (p.position.z > -10.5) hold(p, 1 / 120, run);
  hold(p, 0.3, { ...run, ...slide });
  assert.equal(p.state, 'slide');
  assert.equal(p.physics.height, TUNING.crouchHeight);
  hold(p, 1.5, run);
  assert.ok(p.position.z < -15, `got under: z ${p.position.z}`);
  // Nothing may leave the player upright inside the gate.
  for (let i = 0; i < 600; i++) {
    hold(p, 1 / 120, run);
    const inside = p.position.z < -12 + TUNING.halfWidth && p.position.z > -22 - TUNING.halfWidth;
    if (inside) assert.equal(p.physics.height, TUNING.crouchHeight);
  }
  assert.ok(p.position.z < -23, 'crawled out of the far side');
  assert.equal(p.physics.height, TUNING.standHeight);
});

test('low lips are walked over without stopping', () => {
  const lip = solid(1, [-5, 5, 0, 0.3, -12, -11.7]);
  const p = player([floor(), lip]);
  hold(p, 2, run);
  assert.ok(p.position.z < -13);
  assert.ok(p.speed > 8);
});

test('vault hops a low duct and keeps momentum; a tall wall is refused', () => {
  const duct = solid(1, [-5, 5, 0, 0.9, -13, -12.4], {}, 'duct');
  const p = player([floor(), duct]);
  while (p.position.z > -11.2) hold(p, 1 / 120, run);
  const events = hold(p, 0.6, { ...run, usePressed: true });
  assert.ok(events.some((e) => e.type === 'vault'));
  assert.ok(p.position.z < -13.3, `z ${p.position.z}`);
  assert.ok(p.speed > 7);

  const tall = solid(1, [-5, 5, 0, 3, -13, -12.4]);
  const q = player([floor(), tall]);
  while (q.position.z > -11.2) hold(q, 1 / 120, run);
  const refused = hold(q, 0.6, { ...run, usePressed: true });
  assert.ok(!refused.some((e) => e.type === 'vault' || e.type === 'mantle'));
  assert.ok(q.position.z > -12.4);
});

test('a jump that will clear a thin obstacle keeps its speed', () => {
  const duct = solid(1, [-5, 5, 0, 0.85, -13, -12.4], {}, 'duct');
  const late = player([floor(), duct]);
  while (late.position.z > -11.9) hold(late, 1 / 120, run);
  hold(late, 0.8, { ...run, ...jump });
  assert.ok(late.position.z < -16, `z ${late.position.z}`);
  assert.ok(late.speed > 7, `speed ${late.speed}`);
});

test('mantle recovers a ledge when the jump falls short', () => {
  const near = solid(0, [-5, 5, -10, 0, -10, 20]);
  const far = solid(1, [-5, 5, -10, 0.2, -30, -18]);
  const p = player([near, far]);
  while (p.position.z > -10) hold(p, 1 / 120, run);
  const events = hold(p, 1.4, { ...run, ...jump });
  assert.ok(events.some((e) => e.type === 'mantle') || p.position.y >= 0.19, 'reached the far roof');
  assert.ok(p.position.z < -18);
});

test('a runnable wall can be run once, jumped off, and never re-run without landing', () => {
  const start = solid(0, [-5, 5, -10, 0, -5, 20]);
  const wall = solid(1, [-1.6, -0.6, -5, 9, -60, 0], { runnable: true, noMantle: true }, 'wall');
  const p = player([start, wall], { x: -0.2, y: 0, z: 12 });
  while (p.position.z > -4.9) hold(p, 1 / 120, run);
  const events = hold(p, 0.4, { ...run, ...jump });
  assert.ok(events.some((e) => e.type === 'wallRunStart' && e.side === -1), 'wall on the left');
  assert.equal(p.state, 'wallrun');
  const y = p.position.y;
  const after = hold(p, 0.5, run);
  assert.ok(p.position.y > y - 1, 'gravity is reduced on the wall');
  assert.equal(after.filter((e) => e.type === 'wallRunStart').length, 0);
  const kick = hold(p, 0.3, { ...run, ...jump });
  assert.ok(kick.some((e) => e.type === 'jump' && e.kind === 'wall'));
  assert.ok(p.position.x > -0.2, 'kicked away from the wall');
  const later = hold(p, 1.5, { ...run, moveStrafe: -1 });
  assert.equal(later.filter((e) => e.type === 'wallRunStart').length, 0, 'same wall cannot be reused');
});

test('wall running ends on its own after the time limit', () => {
  const start = solid(0, [-5, 5, -10, 0, -5, 20]);
  const wall = solid(1, [-1.6, -0.6, -40, 30, -200, 0], { runnable: true }, 'wall');
  const p = player([start, wall], { x: -0.2, y: 0, z: 12 });
  while (p.position.z > -4.9) hold(p, 1 / 120, run);
  hold(p, 0.3, { ...run, ...jump });
  assert.equal(p.state, 'wallrun');
  hold(p, TUNING.wallRunDuration + 0.2, run);
  assert.notEqual(p.state, 'wallrun');
});

test('falling off the route is detected', () => {
  const roof = solid(0, [-5, 5, -10, 0, -3, 20]);
  const p = player([roof]);
  const events = hold(p, 4, run);
  assert.ok(events.some((e) => e.type === 'fall'));
  assert.ok(p.dead);
  p.respawn({ x: 0, y: 0, z: 0 });
  assert.equal(p.dead, false);
  assert.equal(p.speed, 0);
  assert.equal(p.velocity.y, 0);
  assert.equal(p.state, 'ground');
});

test('the same inputs always produce the same run', () => {
  const trace = (): string => {
    const p = player([floor(), solid(1, [-5, 5, 0, 0.9, -13, -12.4])]);
    hold(p, 0.8, run);
    hold(p, 0.5, { ...run, ...jump });
    hold(p, 0.6, { ...run, ...slide }, 0.3);
    return JSON.stringify([p.position, p.velocity, p.state]);
  };
  assert.equal(trace(), trace());
});
