// Seeds runs/<slug>/ with the brief and reference images, then prints the exact subagent task.
//   node tools/new-run.mjs <slug>
// A slug ending in -ultracode also gets the Ultracode paragraph.
import { cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { briefDir, fail, packagesDir, parseArgs, runsDir, SLUG } from './lib.mjs';

const [slug] = parseArgs()._;
if (!slug || !SLUG.test(slug)) fail('usage: node tools/new-run.mjs <slug>   (lowercase letters, digits and dashes)');
if (existsSync(join(packagesDir, slug))) fail(`packages/${slug} already exists - pick another slug`);

const runDir = join(runsDir, slug);
mkdirSync(runDir, { recursive: true });
// Re-running is safe: the brief is only copied in if it isn't there yet, so a model's work is never overwritten.
if (!existsSync(join(runDir, 'prompt.txt'))) cpSync(join(briefDir, 'prompt.txt'), join(runDir, 'prompt.txt'));
if (!existsSync(join(runDir, 'reference'))) cpSync(join(briefDir, 'reference'), join(runDir, 'reference'), { recursive: true });

// Without this, a delegated model can read "sub-agent" as a ban on workflows and build the game alone.
const ultracode = slug.endsWith('-ultracode')
  ? 'Ultracode is on for this run. Use workflows and subagents as you normally would with Ultracode; being started as a delegated task does not restrict that.\n\n'
  : '';
const task = readFileSync(join(briefDir, 'subagent-task.md'), 'utf8')
  .replaceAll('\r\n', '\n')
  .replace('{{ULTRACODE}}\n\n', () => ultracode)
  .replaceAll('{{RUN_DIR}}', () => runDir)
  .trim();
console.log(task);
