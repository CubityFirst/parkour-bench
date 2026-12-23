// Runs a TypeScript tool (course check, mechanics tests) in Node without extra dependencies:
// Vite bundles the entry for Node, then the bundle is executed with the remaining arguments.
//
//   node tools/run.mjs tools/verify-course.ts [args...]
import { build } from 'vite';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const entry = process.argv[2];
if (!entry) {
  console.error('usage: node tools/run.mjs <tool.ts> [args...]');
  process.exit(2);
}

const name = path.basename(entry).replace(/\.[cm]?tsx?$/, '');
// One output folder per invocation so tools can run side by side.
const outDir = path.join(root, 'node_modules', '.tools', `${name}-${process.pid}`);

let status = 1;
try {
  await build({
    root,
    configFile: false,
    logLevel: 'error',
    build: {
      ssr: path.resolve(root, entry),
      outDir,
      emptyOutDir: true,
      minify: false,
      target: 'node20',
      rollupOptions: { output: { entryFileNames: `${name}.mjs` } },
    },
  });
  const result = spawnSync(process.execPath, [path.join(outDir, `${name}.mjs`), ...process.argv.slice(3)], {
    cwd: root,
    stdio: 'inherit',
  });
  status = result.status ?? 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
process.exit(status);
