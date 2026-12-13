// Bundles a TypeScript entry with esbuild (shipped with Vite) and runs it in Node.
//   node tools/run.mjs tools/mechanics.ts
// Used by `npm run check`; no browser involved.
import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const entries = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (entries.length === 0) {
  console.error('usage: node tools/run.mjs <entry.ts> [...entries]');
  process.exit(2);
}

const outDir = fs.mkdtempSync(path.join(root, 'node_modules', '.sim-'));
let failed = false;
try {
  for (const entry of entries) {
    const outfile = path.join(outDir, path.basename(entry).replace(/\.ts$/, '.mjs'));
    await build({
      entryPoints: [path.resolve(root, entry)],
      outfile,
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node20',
      external: ['three'],
      logLevel: 'error',
    });
    const r = spawnSync(process.execPath, [outfile, ...process.argv.slice(2).filter((a) => a.startsWith('--'))], {
      stdio: 'inherit',
      cwd: root,
    });
    if (r.status !== 0) failed = true;
  }
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
