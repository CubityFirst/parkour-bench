import { expect, it } from 'vitest';
import { buildLevel } from '../src/world/Level';
import { fuzz } from './randomPlayers';

/** Deterministic: the same seeds give the same players. Needs a few seconds, more on a slow machine. */
it('survives two hours of random players without breaking an invariant', () => {
  const report = fuzz(buildLevel(), 7200, 1);
  expect(report.violations).toEqual([]);
  // Nobody gets on top of the tall buildings beside the course (86 m and more).
  expect(report.highest).toBeLessThan(87);
  for (const state of ['ground', 'air', 'slide', 'vault', 'mantle', 'wallRun', 'zip']) {
    expect(report.timeInState[state], state).toBeGreaterThan(5);
  }
}, 60_000);
