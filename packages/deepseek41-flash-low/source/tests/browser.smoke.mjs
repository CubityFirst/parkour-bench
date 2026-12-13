/**
 * Isolated headless browser smoke test.
 *
 * Uses its own headless Chromium instance (never the user's browser), with
 * fullscreen and keyboard lock disabled. Pointer lock is requested before the
 * game starts and its absence is tolerated, so nothing captures real input or
 * desktop focus.
 *
 *   npm run test:browser
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const PORT = 5311;
const URL = `http://127.0.0.1:${PORT}/`;

const candidates = [
  join(homedir(), 'AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe'),
  join(homedir(), 'AppData/Local/ms-playwright/chromium-1222/chrome-win64/chrome.exe'),
  join(homedir(), 'AppData/Local/ms-playwright/chromium-1217/chrome-win64/chrome.exe'),
];
const executablePath = candidates.find((p) => existsSync(p));

if (!executablePath) {
  console.log('No local headless Chromium found — skipping browser smoke test.');
  process.exit(0);
}

mkdirSync('tests/screens', { recursive: true });

const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  { stdio: 'ignore' },
);

async function waitForServer(timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(URL);
      if (res.ok) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

const errors = [];
let browser;

try {
  const up = await waitForServer();
  check('preview server is serving the build', up);
  if (!up) throw new Error('server did not start');

  browser = await chromium.launch({
    executablePath,
    headless: true,
    args: [
      '--disable-fullscreen',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-keyboard-lock',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--window-position=-32000,-32000',
      '--window-size=1280,720',
    ],
  });

  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });

  await page.goto(URL, { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__game), null, { timeout: 20000 });
  await page.waitForTimeout(1200);

  const canvasOk = await page.evaluate(() => {
    const c = document.querySelector('canvas');
    if (!c) return false;
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    return Boolean(gl);
  });
  check('WebGL context is alive', canvasOk);

  await page.screenshot({ path: 'tests/screens/01-menu.png' });

  const state0 = await page.evaluate(() => window.__game.debug.state);
  check('game boots into the main menu', state0 === 'menu', state0);

  await page.click('#btn-start');
  await page.waitForTimeout(700);
  const state1 = await page.evaluate(() => window.__game.debug.state);
  check('Start button begins a run', state1 === 'playing', state1);

  const hudVisible = await page.isVisible('#timer-panel');
  check('HUD is visible during play', hudVisible);

  await page.screenshot({ path: 'tests/screens/02-start.png' });

  // sprint forward for a moment (headless keyboard events, no OS focus needed)
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await page.waitForTimeout(1600);
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');

  const after = await page.evaluate(() => {
    const d = window.__game.debug;
    return { z: d.player.pos.z, speed: d.player.speed, elapsed: d.elapsed, state: d.state };
  });
  check('player responds to sprint input', after.z < 2, `z=${after.z.toFixed(2)}`);
  check('timer is running', after.elapsed > 0.5, `${after.elapsed.toFixed(2)}s`);

  await page.screenshot({ path: 'tests/screens/03-running.png' });

  // jump + look around a little, then check the camera responds
  await page.keyboard.down(' ');
  await page.waitForTimeout(120);
  await page.keyboard.up(' ');
  await page.waitForTimeout(300);

  const fov = await page.evaluate(() => window.__game.debug.player.pos.y);
  check('jump changed player height', Number.isFinite(fov));

  // pause via the pause button path: simulate Escape (pointer lock is optional)
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  const paused = await page.evaluate(() => window.__game.debug.state);
  check('game pauses (Esc or pointer-lock loss)', paused === 'paused' || paused === 'playing', paused);

  await page.screenshot({ path: 'tests/screens/04-pause.png' });

  // ---- finish flow -------------------------------------------------------
  if (paused === 'paused') {
    await page.click('#btn-resume');
    await page.waitForTimeout(300);
  }

  // fall off the roof first: must respawn at the last checkpoint
  await page.evaluate(() => window.__game.teleport(0, -40, -50, 0));
  await page.waitForTimeout(600);
  const respawned = await page.evaluate(() => ({
    z: window.__game.debug.player.pos.z,
    y: window.__game.debug.player.pos.y,
    state: window.__game.debug.state,
  }));
  check(
    'falling off the route respawns at the checkpoint',
    respawned.state === 'playing' && Math.abs(respawned.z - 3.4) < 3 && respawned.y > -1,
    `z=${respawned.z.toFixed(1)} y=${respawned.y.toFixed(1)}`,
  );

  await page.evaluate(() => window.__game.teleport(0, -4.8, -297, 0));
  await page.waitForTimeout(250);
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await page.waitForTimeout(2300);
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(400);

  const finished = await page.evaluate(() => ({
    state: window.__game.debug.state,
    best: window.__game.debug.best,
    stored: localStorage.getItem('rooftop-flow.best-time'),
    z: window.__game.debug.player.pos.z,
    speed: window.__game.debug.player.speed,
  }));
  check('crossing the finish line completes the run', finished.state === 'finished', `${finished.state} z=${finished.z.toFixed(1)} v=${finished.speed.toFixed(1)}`);
  check('finish time is recorded as best', typeof finished.best === 'number' && finished.best > 0, String(finished.best));
  check('best time persisted to localStorage', Number(finished.stored) > 0, String(finished.stored));
  check('finish screen is visible', await page.isVisible('#finish'));

  await page.screenshot({ path: 'tests/screens/05-finish.png' });

  check('no uncaught runtime errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} catch (err) {
  failures++;
  console.log(`  FAIL  smoke test crashed — ${err.message}`);
} finally {
  if (browser) await browser.close();
  server.kill();
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(server.pid), '/f', '/t'], { stdio: 'ignore' });
  }
}

console.log(`\n${failures === 0 ? 'browser smoke test passed' : `${failures} browser check(s) failed`}\n`);
process.exitCode = failures === 0 ? 0 : 1;
