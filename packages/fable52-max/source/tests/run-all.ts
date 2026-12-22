/**
 * Minimal test runner (no dependencies): `npm test`.
 * Node runs these TypeScript files directly.
 *
 *   node tests/run-all.ts              run everything
 *   node tests/run-all.ts wall         run the tests whose name contains "wall"
 *   node tests/run-all.ts --verbose    print the course log
 */
import { testCourse } from './course.test.ts';
import {
  testAirControl,
  testCoyoteTime,
  testGroundMovement,
  testJumpBuffer,
  testJumpHeight,
  testLedgeGrab,
  testNoTunnelling,
  testSlide,
  testSteps,
  testVault,
  testWallJump,
  testWallRun,
  testWallRunLimits,
  testZipLine,
} from './physics.test.ts';
import { testDeterminism, testEveryCheckpointRestart, testFuzz, testSloppyPlayers } from './robust.test.ts';
import { testLevelData } from './level.test.ts';

const tests: Array<[string, () => void]> = [
  ['physics: jump height and variable jump', testJumpHeight],
  ['physics: coyote time', testCoyoteTime],
  ['physics: jump buffering', testJumpBuffer],
  ['physics: ground acceleration, top speed, friction', testGroundMovement],
  ['physics: air control is limited, momentum is kept', testAirControl],
  ['physics: steps and kerbs', testSteps],
  ['physics: slide', testSlide],
  ['physics: vault and climb', testVault],
  ['physics: ledge grab', testLedgeGrab],
  ['physics: wall run on both sides', testWallRun],
  ['physics: wall jump', testWallJump],
  ['physics: wall run cannot be exploited', testWallRunLimits],
  ['physics: no tunnelling', testNoTunnelling],
  ['physics: zip line', testZipLine],
  ['level: data is coherent (spawns, city, zip line, menu fly-through)', testLevelData],
  ['course: scripted bot completes the level', testCourse],
  ['course: sloppy players still make it', testSloppyPlayers],
  ['course: every checkpoint restart is completable', testEveryCheckpointRestart],
  ['course: replays are deterministic', testDeterminism],
  ['fuzz: random input never breaks collision', testFuzz],
];

const filter = process.argv.slice(2).find((a) => !a.startsWith('--'));
const selected = filter ? tests.filter(([name]) => name.includes(filter)) : tests;

let failed = 0;
for (const [name, fn] of selected) {
  const start = performance.now();
  try {
    fn();
    console.log(`PASS  ${name}  (${(performance.now() - start).toFixed(0)} ms)`);
  } catch (err) {
    failed++;
    console.log(`FAIL  ${name}`);
    console.log('      ' + (err instanceof Error ? err.message : String(err)));
  }
}
console.log(failed === 0 ? `\nAll ${selected.length} tests passed.` : `\n${failed} of ${selected.length} tests failed.`);
process.exit(failed === 0 ? 0 : 1);
