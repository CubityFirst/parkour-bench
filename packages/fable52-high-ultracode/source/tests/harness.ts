/**
 * A tiny dependency-free test helper.
 *
 *   import { test, assert, assertNear } from './harness';
 *
 *   test('sprint is faster than walking', () => {
 *     assert(sprintSpeed > walkSpeed, 'sprint must be faster');
 *   });
 *
 * Tests are registered by `test()` and executed in order. A test fails when
 * its function throws (the assert helpers throw) or rejects. Test functions
 * may be async.
 *
 * `npm test` (tests/run-all.ts) imports every tests/*.test.ts file and then
 * runs everything. A test file can also be run on its own
 * (`npx tsx tests/movement.test.ts`): the registered tests then start by
 * themselves. Either way the process exit code is non-zero when a test fails.
 */

/**
 * The project has no Node type definitions installed (it is a browser game),
 * so the one Node global the tests need is declared by hand.
 */
declare const process: { exitCode?: number | string; argv: string[] };

export type TestFunction = () => void | Promise<void>;

interface RegisteredTest {
  name: string;
  fn: TestFunction;
  /** Group label, normally the file the test comes from. */
  group: string;
}

export interface TestSummary {
  passed: number;
  failed: number;
  failures: { name: string; message: string }[];
}

const registered: RegisteredTest[] = [];
let currentGroup = '';
let autoRun = true;
let autoRunScheduled = false;

/** Registers a test. */
export function test(name: string, fn: TestFunction): void {
  registered.push({ name, fn, group: currentGroup });
  // When no runner took control, run by ourselves once the test file has been evaluated.
  if (autoRun && !autoRunScheduled) {
    autoRunScheduled = true;
    setTimeout(() => {
      if (autoRun) void runRegisteredTests();
    }, 0);
  }
}

/** Used by run-all.ts: label the tests registered from now on (one group per file). */
export function setGroup(name: string): void {
  currentGroup = name;
}

/** Used by run-all.ts: the runner will call `runRegisteredTests()` itself. */
export function disableAutoRun(): void {
  autoRun = false;
}

/**
 * Runs every registered test, prints a report and a summary, sets
 * `process.exitCode` to 1 on failure. With a `filter`, only tests whose file
 * or name contains that text (case-insensitive) are run.
 */
export async function runRegisteredTests(filter = ''): Promise<TestSummary> {
  const summary: TestSummary = { passed: 0, failed: 0, failures: [] };
  const started = Date.now();
  const wanted = filter.toLowerCase();
  let group = '';
  for (const entry of registered) {
    if (wanted && !`${entry.group} ${entry.name}`.toLowerCase().includes(wanted)) continue;
    if (entry.group !== group) {
      group = entry.group;
      console.log(`\n${group}`);
    }
    const testStarted = Date.now();
    try {
      await entry.fn();
      summary.passed++;
      console.log(`  ok    ${entry.name} (${Date.now() - testStarted} ms)`);
    } catch (error) {
      summary.failed++;
      const message = error instanceof Error ? error.message : String(error);
      summary.failures.push({ name: entry.name, message });
      console.log(`  FAIL  ${entry.name}`);
      for (const line of message.split('\n')) console.log(`          ${line}`);
      if (error instanceof Error && !(error instanceof AssertionError) && error.stack) {
        console.log(error.stack.split('\n').slice(1, 6).join('\n'));
      }
    }
  }
  registered.length = 0;
  const seconds = ((Date.now() - started) / 1000).toFixed(2);
  console.log(`\n${summary.passed} passed, ${summary.failed} failed (${seconds} s)`);
  if (summary.failed > 0) {
    console.log('\nFailed tests:');
    for (const failure of summary.failures) console.log(`  - ${failure.name}: ${failure.message.split('\n')[0]}`);
    process.exitCode = 1;
  }
  return summary;
}

// ---------------------------------------------------------------------------
// Assertions
// ---------------------------------------------------------------------------

export class AssertionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AssertionError';
  }
}

function describe(value: unknown): string {
  if (typeof value === 'number') return Number.isInteger(value) ? String(value) : value.toFixed(4);
  if (typeof value === 'string') return `"${value}"`;
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

function fail(what: string, message?: string): never {
  throw new AssertionError(message ? `${message}\n${what}` : what);
}

/** Fails unless `condition` is truthy. */
export function assert(condition: unknown, message?: string): asserts condition {
  if (!condition) fail('expected a truthy value', message);
}

/** Strict equality (===). */
export function assertEqual<T>(actual: T, expected: T, message?: string): void {
  if (actual !== expected) fail(`expected ${describe(expected)}, got ${describe(actual)}`, message);
}

/** |actual - expected| <= tolerance. */
export function assertNear(actual: number, expected: number, tolerance: number, message?: string): void {
  if (!(Math.abs(actual - expected) <= tolerance)) {
    fail(`expected ${describe(expected)} +- ${describe(tolerance)}, got ${describe(actual)}`, message);
  }
}

/** actual > limit. */
export function assertGreater(actual: number, limit: number, message?: string): void {
  if (!(actual > limit)) fail(`expected a value > ${describe(limit)}, got ${describe(actual)}`, message);
}

/** actual < limit. */
export function assertLess(actual: number, limit: number, message?: string): void {
  if (!(actual < limit)) fail(`expected a value < ${describe(limit)}, got ${describe(actual)}`, message);
}

/** min <= actual <= max. */
export function assertBetween(actual: number, min: number, max: number, message?: string): void {
  if (!(actual >= min && actual <= max)) {
    fail(`expected a value in [${describe(min)}, ${describe(max)}], got ${describe(actual)}`, message);
  }
}

/** Fails unless `fn` throws. */
export function assertThrows(fn: () => unknown, message?: string): void {
  try {
    fn();
  } catch {
    return;
  }
  fail('expected the function to throw', message);
}
