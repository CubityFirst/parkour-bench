/** Tiny zero-dependency test harness. Node 24 runs the .ts sources directly. */

let passed = 0;
let failed = 0;
const failures = [];
let group = '';

export function describe(name, fn) {
  group = name;
  fn();
  group = '';
}

export function it(name, fn) {
  const label = group ? `${group} > ${name}` : name;
  try {
    fn();
    passed++;
    process.stdout.write(`  ok   ${label}\n`);
  } catch (err) {
    failed++;
    failures.push({ label, err });
    process.stdout.write(`  FAIL ${label}\n       ${err && err.message}\n`);
  }
}

export function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

export function near(actual, expected, tol, msg) {
  if (!Number.isFinite(actual) || Math.abs(actual - expected) > tol) {
    throw new Error(
      `${msg || 'value'}: expected ${expected} +/- ${tol}, got ${actual}`
    );
  }
}

export function ge(actual, bound, msg) {
  if (!(actual >= bound)) throw new Error(`${msg || 'value'}: expected >= ${bound}, got ${actual}`);
}

export function le(actual, bound, msg) {
  if (!(actual <= bound)) throw new Error(`${msg || 'value'}: expected <= ${bound}, got ${actual}`);
}

export function finishTests(title) {
  const line = '-'.repeat(60);
  process.stdout.write(`${line}\n${title}: ${passed} passed, ${failed} failed\n`);
  if (failed) {
    process.stdout.write('\nFailures:\n');
    for (const f of failures) process.stdout.write(`  * ${f.label}\n    ${f.err && f.err.stack}\n`);
    process.exit(1);
  }
  process.exit(0);
}
