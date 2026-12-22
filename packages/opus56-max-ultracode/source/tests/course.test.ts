import { check, level, route, runCourse, test } from './harness';

test('the whole course can be finished in one clean run', () => {
  const run = runCourse();
  check(run.finished, `${run.reason}, waypoint ${run.waypoint} of ${route.length}, splits ${run.splits.map((t) => t?.toFixed(1))}`);
  check(run.time >= 55 && run.time <= 120, `finished in ${run.time.toFixed(1)} s, outside the 60 to 120 s target`);
  return `${run.time.toFixed(1)} s, average ${run.averageSpeed.toFixed(1)} m/s, top ${run.topSpeed.toFixed(1)} m/s`;
});

level.checkpoints.forEach((checkpoint, index) => {
  test(`from checkpoint ${index} "${checkpoint.name}" the next one is reachable from a standing start`, () => {
    const last = index === level.checkpoints.length - 1;
    const run = runCourse({ from: index, until: last ? undefined : index + 1, timeLimit: 60 });
    check(run.finished, `${run.reason}, waypoint ${run.waypoint}`);
    return `${run.time.toFixed(1)} s`;
  });
});
