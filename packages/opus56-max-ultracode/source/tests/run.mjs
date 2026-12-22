// Runs every tests/*.test.ts file, each in its own process and all at once.
//   npm test            everything
//   npm test -- course  only files whose name contains "course"
import { spawn } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);

if (process.argv[2] === '--file') {
  await runFile(process.argv[3]);
} else {
  const filters = process.argv.slice(2);
  const files = (await readdir(here))
    .filter((name) => name.endsWith('.test.ts'))
    .filter((name) => filters.length === 0 || filters.some((filter) => name.includes(filter)));
  const results = await Promise.all(files.map(runInChild));
  const failed = results.filter((code) => code !== 0).length;
  console.log(failed ? `\n${failed} of ${files.length} test files failed` : `\nAll ${files.length} test files passed`);
  process.exit(failed ? 1 : 0);
}

function runInChild(name) {
  return new Promise((resolve) => {
    let output = '';
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--file', name], { cwd: root });
    child.stdout.on('data', (data) => { output += data; });
    child.stderr.on('data', (data) => { output += data; });
    child.on('close', (code) => {
      console.log(`\n# ${name}\n${output.trimEnd()}`);
      resolve(code);
    });
  });
}

/** Loads one TypeScript test file through Vite, so tests see exactly what the game sees. */
async function runFile(name) {
  const { createServer } = await import('vite');
  const server = await createServer({
    root, configFile: false, logLevel: 'error', appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  let failures = 0;
  try {
    const { tests } = await server.ssrLoadModule('/tests/harness.ts');
    await server.ssrLoadModule(`/tests/${name}`);
    for (const { title, run } of tests) {
      const started = performance.now();
      try {
        const note = await run();
        console.log(`  ok    ${title}${note ? `  [${note}]` : ''}  ${Math.round(performance.now() - started)} ms`);
      } catch (error) {
        failures++;
        console.log(`  FAIL  ${title}\n        ${String(error?.message ?? error).replaceAll('\n', '\n        ')}`);
      }
    }
  } finally {
    await server.close();
  }
  process.exit(failures ? 1 : 0);
}
