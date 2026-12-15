// Starts a private Vite dev server on an ephemeral port, runs one test script
// against it, then shuts the server down. Usage:
//   node scripts/run-with-server.mjs scripts/verify.mjs
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const target = process.argv[2] || 'scripts/verify.mjs';
const targetPath = path.isAbsolute(target) ? target : path.resolve(process.cwd(), target);

const server = await createServer({
  root: path.resolve(here, '..'),
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: false },
});
await server.listen();
const address = server.httpServer?.address();
if (!address || typeof address === 'string') {
  console.error('Could not determine the Vite dev server port.');
  await server.close();
  process.exit(1);
}
const url = `http://127.0.0.1:${address.port}/`;

const child = spawn(process.execPath, [targetPath, ...process.argv.slice(3)], {
  stdio: 'inherit',
  env: { ...process.env, GAME_URL: url },
});
const code = await new Promise((resolve) => child.on('exit', (exitCode) => resolve(exitCode ?? 1)));
await server.close();
process.exit(code);
