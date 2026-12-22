import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ResolutionGovernor } from '../src/core/ResolutionGovernor.ts';

/** Run for `seconds`, with the frame time a function of the current quality. */
function feed(g: ResolutionGovernor, seconds: number, frameTime: (quality: number) => number): number {
  let changes = 0;
  for (let t = 0; t < seconds; ) {
    const dt = frameTime(g.quality);
    t += dt;
    if (g.sample(dt)) changes++;
  }
  return changes;
}

test('a smooth machine keeps full resolution', () => {
  const g = new ResolutionGovernor();
  assert.equal(feed(g, 60, () => 1 / 60), 0);
});

test('a 30 Hz cap is recognised and resolution is restored', () => {
  const g = new ResolutionGovernor();
  feed(g, 20, () => 1 / 30);
  assert.equal(g.quality, 1);
  assert.equal(feed(g, 120, () => 1 / 30), 0, 'and stays put');
});

test('a slow graphics card gets a lower resolution, even behind vsync rounding', () => {
  const g = new ResolutionGovernor();
  feed(g, 20, (q) => (q > 0.7 ? 1 / 30 : 1 / 60));
  assert.ok(g.quality < 0.7, `quality ${g.quality}`);
});

test('a setting on the edge is retried less and less often', () => {
  const g = new ResolutionGovernor();
  const edge = (q: number): number => (q > 0.9 ? 1 / 45 : 1 / 60);
  feed(g, 60, edge);
  const later = feed(g, 240, edge);
  assert.ok(later <= 6, `${later} changes in four minutes`);
});

test('resolution comes back after a slow spell', () => {
  const g = new ResolutionGovernor();
  feed(g, 12, (q) => 0.04 * q * q);
  assert.ok(g.quality < 1);
  feed(g, 60, () => 1 / 60);
  assert.equal(g.quality, 1);
});
