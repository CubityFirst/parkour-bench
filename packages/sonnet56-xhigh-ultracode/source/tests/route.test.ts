import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runRoute } from './bot.ts';

test('the course can be completed from start to finish', () => {
  const run = runRoute();
  const trace = run.log.join('\n');
  assert.equal(run.game.falls, 0, `fell:\n${trace}`);
  assert.ok(run.game.finished, `stuck at "${run.step}":\n${trace}`);
  assert.equal(run.game.checkpoint, run.game.level.checkpoints.length - 1, 'every checkpoint was reached');
  // A clean scripted run is near the fastest line; people take 60 to 120 seconds.
  assert.ok(run.game.time > 45 && run.game.time < 100, `unexpected clean-run time ${run.game.time.toFixed(2)}s`);
});

test('the route exercises every parkour move', () => {
  const run = runRoute();
  const seen = new Set(run.events.map((e) => e.type));
  for (const type of ['jump', 'spring', 'slide-start', 'wallrun-start', 'walljump', 'vault', 'mantle', 'zip-start', 'checkpoint', 'finish']) {
    assert.ok(seen.has(type as never), `never happened: ${type}`);
  }
  const sides = new Set(run.events.flatMap((e) => (e.type === 'wallrun-start' ? [e.side] : [])));
  assert.deepEqual([...sides].sort(), [-1, 1], 'both left and right wall runs are on the route');
});
