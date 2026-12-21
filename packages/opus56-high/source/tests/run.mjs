// Loads the TypeScript tests through Vite, so no separate test runner is needed.
// `node tests/run.mjs` runs everything in three parallel processes;
// `node tests/run.mjs 0/3` runs one group on its own.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const GROUPS = 3;
const self = fileURLToPath(import.meta.url);
const group = process.argv[2];

if (!group) {
  const codes = await Promise.all(
    Array.from({ length: GROUPS }, (_, i) => new Promise((resolve) => {
      let output = '';
      const child = spawn(process.execPath, [self, `${i}/${GROUPS}`]);
      child.stdout.on('data', (d) => (output += d));
      child.stderr.on('data', (d) => (output += d));
      child.on('close', (code) => {
        console.log(output.trimEnd());
        resolve(code);
      });
    })),
  );
  process.exit(codes.some((code) => code !== 0) ? 1 : 0);
}

const [shard, of] = group.split('/').map(Number);
const { createServer } = await import('vite');
const server = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true, include: [] },
});
let failed = 1;
try {
  const { runTests } = await server.ssrLoadModule('/tests/game.test.ts');
  failed = runTests(shard, of);
} finally {
  await server.close();
}
process.exit(failed ? 1 : 0);
