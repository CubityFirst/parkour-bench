/**
 * Static source audit: enforces the architectural rules in SPEC.md section 0
 * that the TypeScript compiler cannot check.
 *
 *   node tests/audit.mjs
 */

import { readFile, readdir } from 'node:fs/promises';
import { join, resolve, relative, dirname } from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PROJECT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const SRC = join(PROJECT, 'src');

/** Modules that must never import three or touch the DOM. */
const THREE_FREE = [
  'core/MathUtils.ts',
  'core/Constants.ts',
  'core/Types.ts',
  'world/CollisionWorld.ts',
  'world/Props.ts',
  'world/LevelData.ts',
  'player/PlayerPhysics.ts',
  'player/ParkourSystem.ts',
  'player/PlayerController.ts',
  'dev/RouteRunner.ts',
];

/** Modules that must also be deterministic (no Math.random). */
const DETERMINISTIC = [...THREE_FREE, 'world/CityGenerator.ts'];

let failed = 0;
const problems = [];
function fail(file, msg) {
  failed++;
  problems.push(`${file}: ${msg}`);
}

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (e.name.endsWith('.ts')) out.push(p);
  }
  return out;
}

const files = await walk(SRC);
console.log(`auditing ${files.length} TypeScript files under src/`);

for (const abs of files) {
  const rel = relative(SRC, abs).split('\\').join('/');
  const src = await readFile(abs, 'utf8');
  // Strip comments and string literals so the checks do not trip on prose.
  const code = src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');

  /* --- relative imports must carry the .ts extension --- */
  const importRe = /\b(?:import|export)\b[^;'"]*?from\s*['"]([^'"]+)['"]/g;
  const bareImportRe = /\bimport\s*['"]([^'"]+)['"]/g;
  for (const re of [importRe, bareImportRe]) {
    let m;
    while ((m = re.exec(code))) {
      const spec = m[1];
      if (!spec.startsWith('.')) continue;
      if (spec.endsWith('.css')) continue;
      if (!spec.endsWith('.ts')) fail(rel, `relative import without .ts extension: "${spec}"`);
      else {
        const target = resolve(dirname(abs), spec);
        if (!existsSync(target)) fail(rel, `import target does not exist: "${spec}"`);
      }
    }
  }

  /* --- no syntax Node's type-stripping cannot erase --- */
  if (/\b(?<!const\s)enum\s+\w/.test(code)) fail(rel, 'uses enum (not erasable by Node type-stripping)');
  if (/\bnamespace\s+\w+\s*\{/.test(code)) fail(rel, 'uses namespace');
  // A parameter property is a modifier in PARAMETER position, i.e. directly
  // after "(" or ",". "route: readonly RouteNode[]" is a type, not a modifier.
  for (const ctor of code.matchAll(/constructor\s*\(([^)]*)\)/g)) {
    for (const seg of ctor[1].split(',')) {
      if (/^\s*(private|public|protected|readonly)\s+\w/.test(seg)) {
        fail(rel, `uses a constructor parameter property (not erasable): "${seg.trim()}"`);
      }
    }
  }
  if (/^\s*@\w+/m.test(code)) fail(rel, 'uses decorators');

  /* --- only `three` may come from node_modules --- */
  let m2;
  const anyImport = /\b(?:import|export)\b[^;'"]*?from\s*['"]([^'"]+)['"]/g;
  while ((m2 = anyImport.exec(code))) {
    const spec = m2[1];
    if (spec.startsWith('.') || spec.startsWith('node:')) continue;
    if (spec === 'three' || spec.startsWith('three/')) continue;
    fail(rel, `imports a disallowed dependency: "${spec}"`);
  }

  /* --- three-free modules --- */
  if (THREE_FREE.includes(rel)) {
    if (/from\s*['"]three/.test(code)) fail(rel, 'must not import three');
    for (const api of ['document.', 'window.', 'localStorage', 'navigator.', 'requestAnimationFrame']) {
      if (code.includes(api)) fail(rel, `must not touch the DOM/browser API: ${api}`);
    }
  }

  /* --- determinism --- */
  if (DETERMINISTIC.includes(rel) && /Math\.random\s*\(/.test(code)) {
    fail(rel, 'uses Math.random() in a module that must be deterministic');
  }

  /* --- the game must never grab the screen or the keyboard --- */
  if (/requestFullscreen|webkitRequestFullscreen/.test(code)) {
    fail(rel, 'calls requestFullscreen - the game must never take over the screen');
  }
  if (/keyboard\s*\.\s*lock\s*\(/.test(code)) {
    fail(rel, 'calls navigator.keyboard.lock()');
  }

  /* --- no unfinished work --- */
  const todo = code.match(/\b(TODO|FIXME|XXX|not implemented|NotImplemented)\b/i);
  if (todo) fail(rel, `leftover marker: ${todo[0]}`);

  /* --- Constants must be the single source of truth for tuning --- */
  if (rel === 'core/Constants.ts' && !/export const GRAVITY/.test(code)) {
    fail(rel, 'Constants.ts was modified and lost GRAVITY');
  }
}

/* --- the built page must use relative asset URLs --- */
const distIndex = join(PROJECT, 'dist', 'index.html');
if (existsSync(distIndex)) {
  const html = await readFile(distIndex, 'utf8');
  const rootRel = html.match(/\b(?:src|href)\s*=\s*"\/(?!\/)[^"]*"/g);
  if (rootRel) fail('dist/index.html', `root-relative asset URLs break sub-path hosting: ${rootRel.join(', ')}`);
  if ((html.match(/\uFFFD/g) || []).length) fail('dist/index.html', 'contains replacement characters');
}

console.log('-'.repeat(60));
if (failed) {
  console.log(`audit.mjs: ${failed} problem(s)`);
  for (const p of problems) console.log(`  * ${p}`);
  process.exit(1);
}
console.log('audit.mjs: clean');
