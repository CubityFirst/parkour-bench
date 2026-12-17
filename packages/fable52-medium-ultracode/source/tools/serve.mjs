/**
 * Dev server for the automated browser check: plain vite, but with hot reload and file
 * watching switched off so an edit made while a check is running cannot reload the page
 * half-way through it. Usage: node tools/serve.mjs <port>
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] ?? 5391);
const server = await createServer({
  root,
  logLevel: 'warn',
  server: { port, strictPort: true, hmr: false, watch: null, open: false },
});
await server.listen();
console.log(`serving ${root} on http://localhost:${port}`);
