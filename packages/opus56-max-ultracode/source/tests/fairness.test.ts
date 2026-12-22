import { check, gaussian, level, random, route, runCourse, test } from './harness';

/**
 * A person does not hit marks to the millisecond. These runs press every key a
 * little early or late and wander sideways, and count how often each leg of the
 * course still works out.
 */
const last = level.checkpoints.length - 1;

function successRate(leg: number, timing: number, drift: number, runs: number, sprint = true): { rate: number; falls: Map<number, number> } {
  let good = 0;
  const falls = new Map<number, number>();
  for (let i = 0; i < runs; i++) {
    const next = random(leg * 7919 + i * 104729 + 17);
    const late = route.map(() => gaussian(next, timing));
    const side = route.map(() => gaussian(next, drift));
    const run = runCourse({
      from: leg, until: leg === last ? undefined : leg + 1, timeLimit: 40, sprint,
      lateness: (index) => late[index] ?? 0, drift: (index) => side[index] ?? 0,
    });
    if (run.finished) good++;
    else falls.set(run.waypoint, (falls.get(run.waypoint) ?? 0) + 1);
  }
  return { rate: good / runs, falls };
}

level.checkpoints.forEach((checkpoint, leg) => {
  test(`"${checkpoint.name}" forgives human timing`, () => {
    const steady = successRate(leg, 0.05, 0.2, 300);
    const sloppy = successRate(leg, 0.1, 0.35, 300);
    const where = (falls: Map<number, number>): string => [...falls]
      .sort((a, b) => b[1] - a[1]).slice(0, 4)
      .map(([index, count]) => { const w = route[Math.min(index, route.length - 1)]!; return `wp${index}@f${w.f}:${count}`; }).join(' ');
    const note = `steady ${(steady.rate * 100).toFixed(0)}%, sloppy ${(sloppy.rate * 100).toFixed(0)}% ${where(sloppy.falls)}`;
    check(steady.rate >= 0.97, `${note} | steady misses: ${where(steady.falls)}`);
    check(sloppy.rate >= 0.88, note);
    return note;
  });
});
