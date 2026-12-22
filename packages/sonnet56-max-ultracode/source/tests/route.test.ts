import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RunSession } from '../src/game/RunSession.ts';
import { createLevel } from '../src/world/Level.ts';
import { playRoute, ROUTE, type Leg } from './bot.ts';

test('the course can be finished start to finish without falling', () => {
  const result = playRoute(ROUTE);
  assert.ok(result.finished, `stopped at leg ${result.leg}, position ${JSON.stringify(result.position)}\n${result.log.join('\n')}`);
  assert.equal(result.falls, 0);
  // A perfect line; people take longer. The brief asks for 60-120 s successful runs.
  assert.ok(result.time > 45 && result.time < 90, `time ${result.time}`);
  const checkpoints = result.events.flatMap((e) => (e.type === 'checkpoint' ? [e.index] : []));
  assert.deepEqual(checkpoints, [1, 2, 3, 4, 5]);
  const moves = new Set(result.events.map((e) => e.type));
  for (const move of ['jump', 'slideStart', 'vault', 'mantle', 'wallRunStart', 'zipStart', 'finish']) {
    assert.ok(moves.has(move as never), `the route uses ${move}`);
  }
});

const after = (index: number, legs: Leg[]): Leg[] => [...ROUTE.slice(0, index), ...legs];
const indexOfLeg = (x: number, z: number): number => ROUTE.findIndex((l) => l.x === x && l.z === z);

test('the span cannot be crossed without running the wall', () => {
  // Same approach, but stay in the middle of the roof and just jump.
  const start = indexOfLeg(68, -150);
  const result = playRoute(after(start, [{ x: 83.4, z: -157, act: 'jump', hold: 0.5 }, { x: 130, z: -157 }]));
  assert.equal(result.finished, false);
  assert.equal(result.falls, 1);
  assert.ok(result.position.x > 84 && result.position.x < 97.5, `fell into the gap at x=${result.position.x}`);
});

test('walking is not enough for the rooftop jumps', () => {
  const start = indexOfLeg(0, -66);
  const legs = ROUTE.slice(start).map((l) => ({ ...l, sprint: false }));
  const result = playRoute([...ROUTE.slice(0, start), ...legs]);
  assert.equal(result.finished, false);
  assert.equal(result.falls, 1);
});

test('gates stop a player who does not slide', () => {
  const session = new RunSession(createLevel());
  const result = playRoute(
    ROUTE.map((l) => (l.act === 'slide' ? { x: l.x, z: l.z } : l)),
    session,
    20,
  );
  assert.equal(result.finished, false);
  assert.ok(result.position.z > -40, `held at the first gate, z=${result.position.z}`);
});

test('dying returns to the latest checkpoint with the clock still running', () => {
  const session = new RunSession(createLevel());
  const jumpOff: Leg[] = [...ROUTE.slice(0, indexOfLeg(0, -66) + 1), { x: 20, z: -75 }];
  const result = playRoute(jumpOff, session);
  assert.equal(result.falls, 1);
  const time = session.time;
  for (let i = 0; i < 120; i++) session.step({ moveForward: 0, moveStrafe: 0, sprint: false, jumpHeld: false, jumpPressed: false, slideHeld: false, slidePressed: false, usePressed: false }, 0, 1 / 120);
  assert.ok(session.time > time);
  assert.equal(session.checkpoints.index, 1);
  assert.deepEqual(session.controller.position, session.checkpoints.current.spawn);
  assert.equal(session.controller.speed, 0);
});

test('every checkpoint spawn stands on solid ground', () => {
  const level = createLevel();
  const session = new RunSession(level);
  for (const checkpoint of level.checkpoints) {
    session.controller.respawn(checkpoint.spawn);
    assert.equal(session.controller.physics.grounded, true, checkpoint.name);
    const p = session.controller.position;
    assert.ok(session.controller.physics.isFree(p.x, p.y, p.z), `${checkpoint.name} spawn is inside geometry`);
  }
});
