import { spawn, spawnSync } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUITES = ['physics.mjs', 'fullrun.mjs', 'ui.mjs', 'realtime.mjs'];

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* server not ready yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Preview server did not start at ${url}`);
}

const port = await freePort();
const url = `http://127.0.0.1:${port}/`;
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const server = spawn(process.execPath, [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: root,
  stdio: 'ignore',
});

let failed = false;
try {
  await waitForServer(url);
  console.log(`\n[playtest] preview server ${url}`);
  for (const suite of SUITES) {
    console.log(`\n[playtest] ── ${suite} ─────────────────────────────────`);
    const res = spawnSync(process.execPath, [path.join(root, 'tests', suite)], {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, GAME_URL: url },
    });
    if (res.status !== 0) failed = true;
  }
} catch (err) {
  console.error('[playtest] failed:', err.message);
  failed = true;
} finally {
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    server.kill('SIGTERM');
  }
}

console.log(failed ? '\n[playtest] SOME SUITES FAILED' : '\n[playtest] ALL SUITES PASSED');
process.exit(failed ? 1 : 0);
