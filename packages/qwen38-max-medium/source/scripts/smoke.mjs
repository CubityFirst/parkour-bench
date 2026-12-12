/**
 * Headless smoke test: serves the built game, loads it in headless Chrome/Edge
 * with SwiftShader WebGL, starts a run through the debug hook and verifies
 * each core mechanic (sprint, slide, vault, wall-run, finish, fall respawn)
 * by driving real key events. Waits on in-game conditions (headless rendering
 * is slow, so wall-clock sleeps would desync from the simulation).
 * Captures screenshots and reports console/page errors.
 *
 * Usage: npm run build && npm run smoke
 */
import { spawn, execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = resolve(import.meta.dirname, '..');
const PORT = 4173;
const URL = `http://localhost:${PORT}/`;

const CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];

function findBrowser() {
  for (const c of CANDIDATES) if (existsSync(c)) return c;
  return null;
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('preview server did not start');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browserPath = findBrowser();
if (!browserPath) {
  console.error('No Chrome/Edge executable found; skipping smoke test.');
  process.exit(0);
}

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: ROOT,
  stdio: 'ignore',
  shell: true
});

const errors = [];
const failures = [];

try {
  await waitForServer(URL);

  const browser = await puppeteer.launch({
    executablePath: browserPath,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-gpu-sandbox',
      '--enable-unsafe-swiftshader',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--window-size=1280,720'
    ]
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(`http ${res.status()} ${res.url()}`);
  });

  await page.goto(URL, { waitUntil: 'networkidle0', timeout: 30000 });
  await sleep(1500);
  await page.screenshot({ path: resolve(ROOT, 'smoke-menu.png') });

  const getState = () =>
    page.evaluate(() => {
      const p = window.__rooftopFlow.player;
      return { x: p.pos.x, y: p.pos.y, z: p.pos.z, speed: p.speed, mode: p.mode, grounded: p.grounded };
    });

  const teleport = (x, y, z, yaw = Math.PI) =>
    page.evaluate(
      (x, y, z, yaw) => {
        const rf = window.__rooftopFlow;
        rf.player.respawn(new rf.player.pos.constructor(x, y, z), yaw);
        rf.rig.reset(yaw);
      },
      x,
      y,
      z,
      yaw
    );

  /** Waits for an in-page condition on the debug state. */
  const waitCond = (fn, label, timeout = 8000) =>
    page
      .waitForFunction(fn, { timeout, polling: 50 })
      .catch(() => failures.push(`timeout waiting for: ${label}`));

  // ---- start run, sprint forward ----
  const started = await page.evaluate(() => {
    const rf = window.__rooftopFlow;
    if (!rf) return false;
    rf.game.startRun();
    rf.input.debugAxis = { x: 0, y: 1 };
    rf.input.debugSprint = true;
    return true;
  });
  if (!started) failures.push('debug hook __rooftopFlow missing');
  await waitCond(() => window.__rooftopFlow.player.pos.z > 5 && window.__rooftopFlow.player.speed > 8, 'sprint');
  const run = await getState();
  console.log('sprint:', JSON.stringify(run));
  await page.screenshot({ path: resolve(ROOT, 'smoke-run.png') });

  // ---- slide under the tutorial gate (z=24) ----
  await teleport(0, 20, 16);
  await waitCond(() => window.__rooftopFlow.player.pos.z > 20.2 && window.__rooftopFlow.player.grounded, 'slide approach');
  await page.keyboard.down('ControlLeft');
  await waitCond(() => window.__rooftopFlow.player.mode === 'slide', 'slide mode');
  const sliding = await getState();
  await waitCond(() => window.__rooftopFlow.player.pos.z > 26, 'slide pass gate');
  await page.keyboard.up('ControlLeft');
  await waitCond(() => window.__rooftopFlow.player.mode === 'ground', 'stand after slide');
  const afterSlide = await getState();
  console.log('slide:', JSON.stringify(sliding), '->', JSON.stringify(afterSlide));
  if (sliding.mode !== 'slide') failures.push('slide mode not entered');
  if (afterSlide.z < 26) failures.push('slide did not pass under the gate');

  // ---- vault the tutorial block (z=14) ----
  await teleport(0, 20, 8);
  await waitCond(
    () => window.__rooftopFlow.player.pos.z > 12.55 && window.__rooftopFlow.player.pos.z < 13.2,
    'vault approach'
  );
  await page.keyboard.press('KeyE');
  await waitCond(() => window.__rooftopFlow.player.mode === 'vault', 'vault mode');
  const vaulting = await getState();
  await waitCond(() => window.__rooftopFlow.player.pos.z > 15.5, 'vault clear block');
  const afterVault = await getState();
  console.log('vault:', JSON.stringify(vaulting), '->', JSON.stringify(afterVault));
  if (vaulting.mode !== 'vault') failures.push('vault mode not entered');
  if (afterVault.z < 15.5) failures.push('vault did not clear the block');

  // ---- wall-run section 4 (wall at x=-4.35, gap z 214..221) ----
  await teleport(-3.75, 18.5, 206);
  await waitCond(() => window.__rooftopFlow.player.pos.z > 210.5 && window.__rooftopFlow.player.grounded, 'wall approach');
  await page.keyboard.press('Space');
  await waitCond(() => window.__rooftopFlow.player.mode === 'wallrun', 'wallrun mode');
  const walling = await getState();
  await page.screenshot({ path: resolve(ROOT, 'smoke-wallrun.png') });
  await waitCond(() => window.__rooftopFlow.player.grounded && window.__rooftopFlow.player.pos.z > 222, 'wallrun cross');
  const afterWall = await getState();
  console.log('wallrun:', JSON.stringify(walling), '->', JSON.stringify(afterWall));
  if (walling.mode !== 'wallrun') failures.push('wall-run mode not entered');
  if (afterWall.z < 222 || !afterWall.grounded) failures.push('wall-run did not cross the gap');

  // ---- second wall-run (section 5, wall at x=4.35, gap z 272..278.5) ----
  await teleport(3.75, 17.5, 262);
  await waitCond(() => window.__rooftopFlow.player.pos.z > 267 && window.__rooftopFlow.player.grounded, 'wall2 approach');
  await page.keyboard.press('Space');
  await waitCond(() => window.__rooftopFlow.player.mode === 'wallrun', 'wallrun2 mode');
  const walling2 = await getState();
  await waitCond(() => window.__rooftopFlow.player.grounded && window.__rooftopFlow.player.pos.z > 279, 'wallrun2 cross');
  const afterWall2 = await getState();
  console.log('wallrun2:', JSON.stringify(walling2), '->', JSON.stringify(afterWall2));
  if (walling2.mode !== 'wallrun') failures.push('second wall-run not entered');
  if (afterWall2.z < 279 || !afterWall2.grounded) failures.push('second wall-run did not cross');

  // ---- finish trigger ----
  await teleport(0, 16, 358);
  await waitCond(() => window.__rooftopFlow.state.phase === 'finished', 'finish phase');
  const finished = await page.evaluate(() => window.__rooftopFlow.state.phase);
  console.log('phase at finish line:', finished);
  if (finished !== 'finished') failures.push('finish trigger did not fire');
  await page.screenshot({ path: resolve(ROOT, 'smoke-finish.png') });

  // ---- fall respawn ----
  await page.evaluate(() => window.__rooftopFlow.game.startRun());
  await teleport(0, 12, 217); // in the wall-run gap, below the fall threshold soon
  await waitCond(() => window.__rooftopFlow.player.pos.y > 15 && Math.abs(window.__rooftopFlow.player.pos.z) < 3, 'fall respawn', 10000);
  const respawned = await getState();
  console.log('after fall:', JSON.stringify(respawned));
  if (respawned.y < 15 || Math.abs(respawned.z) > 3) failures.push('fall respawn did not restore checkpoint');

  await browser.close();
} catch (e) {
  failures.push(String((e && e.message) || e));
} finally {
  // kill the whole process tree (shell wrapper + vite child) synchronously,
  // otherwise process.exit() below strands the preview server
  try {
    execSync(`taskkill /PID ${server.pid} /T /F`, { stdio: 'ignore' });
  } catch {
    server.kill();
  }
}

const realErrors = errors.filter((e) => !e.includes('favicon'));
if (realErrors.length) {
  console.error('RUNTIME ERRORS:');
  for (const e of realErrors) console.error(' -', e);
}
if (failures.length) {
  console.error('SMOKE FAILURES:');
  for (const f of failures) console.error(' -', f);
  process.exit(1);
}
console.log('SMOKE OK');
process.exit(0);
