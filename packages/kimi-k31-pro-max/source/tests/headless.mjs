import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.join(root, '.playwright-browsers');
const { chromium } = await import('playwright');
const screenshots = path.join(root, 'artifacts');
await mkdir(screenshots, { recursive: true });
const server = spawn(process.execPath, [
  path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'),
  '--host', '127.0.0.1', '--port', '5173', '--strictPort',
], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
let serverOutput = '';
server.stdout.on('data', (chunk) => { serverOutput += chunk; });
server.stderr.on('data', (chunk) => { serverOutput += chunk; });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let browser;
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch('http://127.0.0.1:5173');
      if (response.ok) { ready = true; break; }
    } catch { /* Vite is still starting. */ }
    await sleep(100);
  }
  if (!ready) throw new Error(`Vite did not start.\n${serverOutput}`);

  browser = await chromium.launch({
    headless: true,
    args: ['--use-angle=swiftshader', '--enable-webgl', '--disable-dev-shm-usage'],
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(() => {
    let lockedElement = null;
    Object.defineProperty(Document.prototype, 'pointerLockElement', {
      configurable: true,
      get() { return lockedElement; },
    });
    HTMLElement.prototype.requestPointerLock = function requestPointerLock() {
      lockedElement = this;
      document.dispatchEvent(new Event('pointerlockchange'));
      return Promise.resolve();
    };
    Document.prototype.exitPointerLock = function exitPointerLock() {
      lockedElement = null;
      document.dispatchEvent(new Event('pointerlockchange'));
    };
    HTMLElement.prototype.requestFullscreen = () => Promise.reject(new Error('Fullscreen is disabled in headless tests'));
    Object.defineProperty(navigator, 'keyboard', {
      configurable: true,
      value: { lock: () => Promise.reject(new Error('Keyboard lock is disabled in headless tests')), unlock: () => {} },
    });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });

  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
    console.log(`PASS ${message}`);
  };
  const snapshot = () => page.evaluate(() => {
    const game = window.__FLOW__;
    return {
      state: game.state,
      x: game.player.position.x,
      y: game.player.position.y,
      z: game.player.position.z,
      vx: game.player.velocity.x,
      vy: game.player.velocity.y,
      vz: game.player.velocity.z,
      speed: game.player.speed,
      action: game.player.action,
      height: game.player.height,
      checkpoint: game.checkpoints.current,
      falls: game.stats.falls,
      vaults: game.stats.vaults,
      walls: game.stats.wallRuns,
      wallRunning: game.player.parkour.wallRunning,
      locked: Boolean(document.pointerLockElement),
    };
  });
  const teleport = (x, y, z, vx = 0, vy = 0, vz = 0, grounded = false) => page.evaluate(({ x, y, z, vx, vy, vz, grounded }) => {
    const game = window.__FLOW__;
    game.player.position.set(x, y, z);
    game.player.velocity.set(vx, vy, vz);
    game.player.grounded = grounded;
    game.player.parkour.action = null;
    game.player.parkour.endWallRun();
    game.player.parkour.wallCooldown = 0;
    game.player.parkour.resetAirWalls();
    game.player.yaw = 0;
    game.firstPerson.resetView(0);
  }, { x, y, z, vx, vy, vz, grounded });

  await page.goto('http://127.0.0.1:5173', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__FLOW__));
  assert(await page.locator('#menu-overlay').isVisible(), 'main menu renders');
  assert(await page.evaluate(() => window.__FLOW__.renderer.getContext() instanceof WebGLRenderingContext || window.__FLOW__.renderer.getContext() instanceof WebGL2RenderingContext), 'WebGL renderer initializes');
  await page.screenshot({ path: path.join(screenshots, '01-menu.png') });

  await page.click('#start-button');
  await page.waitForFunction(() => window.__FLOW__.state === 'playing');
  assert((await snapshot()).locked, 'start uses simulated pointer lock');
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  await page.waitForFunction(() => window.__FLOW__.player.speed > 11.4 && window.__FLOW__.player.position.z < 5, null, { timeout: 15000 });
  let state = await snapshot();
  assert(state.speed > 10.5 && state.z < 5, 'WASD + Shift produces forward sprint momentum');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__FLOW__.player.position.y > 0.2, null, { timeout: 10000 });
  state = await snapshot();
  assert(state.y > 0.2 && state.vy > 0, 'Space produces a real jump');
  await page.screenshot({ path: path.join(screenshots, '02-gameplay.png') });
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');

  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.__FLOW__.state === 'paused');
  assert(await page.locator('#pause-overlay').isVisible(), 'Escape opens pause menu');
  await page.click('#resume-button');
  await page.waitForFunction(() => window.__FLOW__.state === 'playing');

  await teleport(0, 0, -8.15, 0, 0, -8, true);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__FLOW__.player.action === 'vault' || window.__FLOW__.player.position.z < -10.2);
  state = await snapshot();
  assert(state.action === 'vault' || state.z < -10.2, 'E triggers an obstacle vault');
  await page.waitForFunction(() => window.__FLOW__.player.position.z < -10.2 && window.__FLOW__.stats.vaults >= 1);
  state = await snapshot();
  assert(state.z < -10.2 && state.vaults >= 1, 'vault carries the player beyond the obstacle');

  await teleport(0, 1.25, -133, 0, 0, -11.8, true);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('ControlLeft');
  await page.waitForFunction(() => window.__FLOW__.player.height < 1 && window.__FLOW__.player.position.z < -142);
  state = await snapshot();
  assert(state.height < 1 && state.z < -142, 'slide lowers collider and clears the low duct');
  await page.keyboard.up('ControlLeft');
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');

  await page.evaluate(() => {
    const game = window.__FLOW__;
    game.player.position.set(0, 1.25, -156);
    game.player.velocity.set(0, 0, 0);
    game.player.height = 0.84;
    game.player.sliding = true;
    game.player.grounded = true;
  });
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.__FLOW__.player.position.z < -157 && window.__FLOW__.player.height === 1.8);
  await page.keyboard.up('KeyW');
  assert(true, 'stopped slider can crawl out from beneath a duct and stand');

  await teleport(2.3, 2.7, -201.5, 0, 0, -11, false);
  await page.waitForFunction(() => window.__FLOW__.player.parkour.wallRunning);
  state = await snapshot();
  assert(state.wallRunning, 'airborne sprint beside red wall starts a wall run');
  await page.screenshot({ path: path.join(screenshots, '03-wall-run.png') });
  await page.keyboard.press('Space');
  await page.waitForFunction(() => !window.__FLOW__.player.parkour.wallRunning && window.__FLOW__.player.velocity.x < -2);
  state = await snapshot();
  assert(!state.wallRunning && state.vx < -2 && state.vy > 2, 'wall jump kicks away from the wall');

  await teleport(2.25, 2.04, -199.5, 0, 0, -11.8, true);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.__FLOW__.player.parkour.wallRunning);
  await page.waitForFunction(() => window.__FLOW__.player.position.z < -224 && window.__FLOW__.player.position.y >= 1.9, null, { timeout: 20000 });
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  assert(true, 'wall run crosses the long gap onto the landing roof');

  await teleport(0, -0.25, -31.15, 0, -1, -4, false);
  await page.waitForFunction(() => window.__FLOW__.player.action === 'mantle' || window.__FLOW__.player.position.y >= 0.49);
  state = await snapshot();
  assert(state.action === 'mantle' || state.y >= 0.49, 'reachable rooftop edge triggers ledge recovery');
  await page.waitForFunction(() => window.__FLOW__.player.action !== 'mantle');

  await teleport(0, 1.25, -100.2, 0, 0, -1, true);
  await page.waitForFunction(() => window.__FLOW__.checkpoints.current >= 1);
  state = await snapshot();
  assert(state.checkpoint >= 1, 'course triggers activate checkpoints');
  await teleport(20, -21, -105);
  await page.waitForFunction(() => window.__FLOW__.stats.falls >= 1 && window.__FLOW__.player.position.y > 1);
  state = await snapshot();
  assert(state.checkpoint >= 1 && state.y > 1 && state.z < -102 && state.falls >= 1, 'fall respawns at the latest checkpoint');

  await teleport(0, 2, -421.5, 0, 0, -8, true);
  await page.waitForFunction(() => window.__FLOW__.state === 'complete');
  state = await snapshot();
  assert(state.state === 'complete', 'crossing the finish gantry completes the level');
  assert(await page.locator('#finish-overlay').isVisible(), 'finish screen displays completion and saved time');
  assert(await page.evaluate(() => Number(localStorage.getItem('rf-best-time')) > 0), 'best time is saved locally');
  await page.screenshot({ path: path.join(screenshots, '04-finish.png') });

  assert(errors.length === 0, `no browser runtime errors${errors.length ? `\n${errors.join('\n')}` : ''}`);
  console.log(`\nAll headless checks passed. Screenshots: ${screenshots}`);
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
