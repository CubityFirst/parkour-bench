/**
 * Test runner: discovers every `*.test.ts` file in this folder, imports them
 * (each registers its tests with `test()` from ./harness) and runs the lot.
 *
 *   npm test                        run everything
 *   npx tsx tests/run-all.ts wall   run only the tests whose file or name contains "wall"
 *
 * Adding a test file needs no change here: drop `tests/<name>.test.ts` in.
 * The exit code is non-zero when any test fails or a test file cannot be loaded.
 */
import { disableAutoRun, runRegisteredTests, setGroup } from './harness';

// The project has no Node type definitions installed (it is a browser game),
// so the few Node pieces used here are typed by hand.
declare const process: { exitCode?: number | string; argv: string[] };
interface NodeFileSystem {
  readdirSync(folder: URL): string[];
}

async function main(): Promise<void> {
  disableAutoRun();
  const testsFolder = new URL('.', import.meta.url);
  // A computed specifier keeps the type checker from looking for Node's own typings.
  const fileSystemModule = 'node:fs';
  const fileSystem = (await import(/* @vite-ignore */ fileSystemModule)) as NodeFileSystem;
  const files = fileSystem
    .readdirSync(testsFolder)
    .filter((name) => name.endsWith('.test.ts'))
    .sort();
  if (files.length === 0) {
    console.log('No test files found (tests/*.test.ts).');
    process.exitCode = 1;
    return;
  }

  let loadErrors = 0;
  for (const file of files) {
    setGroup(file);
    try {
      await import(new URL(file, testsFolder).href);
    } catch (error) {
      loadErrors++;
      console.log(`\n${file}\n  FAIL  could not load the test file`);
      console.log(error instanceof Error ? (error.stack ?? error.message) : String(error));
    }
  }

  await runRegisteredTests(process.argv[2] ?? '');
  if (loadErrors > 0) {
    console.log(`\n${loadErrors} test file(s) could not be loaded.`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
