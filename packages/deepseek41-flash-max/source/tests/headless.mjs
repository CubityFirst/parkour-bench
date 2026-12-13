/**
 * Headless verification for ROOFTOP FLOW.
 *
 * Isolation rules:
 *  - Chrome runs headless; it never takes desktop focus.
 *  - Fullscreen and keyboard lock are disabled before navigation.
 *  - Pointer lock is simulated before navigation by stubbing the API and
 *    dispatching synthetic pointer state; no real mouse or keyboard is captured.
 *  - All gameplay input goes through window.__parkour's virtual input layer.
 */
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'tests', 'shots');
const BASE_URL = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const CHROME =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const INIT_SCRIPT = `
(() => {
  const gameCanvas = () => document.getElementById('game');

  // Pointer lock: simulated before any navigation. Never touch a real mouse.
  let fakeLocked = true;
  Object.defineProperty(Document.prototype, 'pointerLockElement', {
    configurable: true,
    get() {
      return fakeLocked ? gameCanvas() : null;
    },
  });
  Element.prototype.requestPointerLock = function () {
    fakeLocked = true;
    setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
    return Promise.resolve();
  };
  Document.prototype.exitPointerLock = function () {
    fakeLocked = false;
    setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
  };

  // Fullscreen: disabled.
  Element.prototype.requestFullscreen = function () {
    return Promise.reject(new DOMException('fullscreen disabled for testing', 'NotAllowedError'));
  };
  Object.defineProperty(Document.prototype, 'fullscreenElement', {
    configurable: true,
    get() { return null; },
  });

  // Keyboard lock: disabled / inert.
  if (navigator.keyboard) {
    Object.defineProperty(navigator.keyboard, 'lock', {
      configurable: true,
      value: async () => {},
    });
    Object.defineProperty(navigator.keyboard, 'unlock', {
      configurable: true,
      value: () => {},
    });
  }
})();
`;

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function screenshot(page, name) {
  await page.screenshot({ path: path.join(SHOTS, name), fullPage: false });
  console.log(`shot  ${name}`);
}

async function main() {
  await mkdir(SHOTS, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME,
    args: [
      '--headless=new',
      '--disable-gpu-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--disable-features=FullscreenAPI,KeyboardLock',
      '--mute-audio',
      '--window-size=1600,900',
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
  });

  await context.addInitScript({ content: INIT_SCRIPT });

  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => {
    errors.push(String(error));
    console.log('PAGE ERROR:', String(error));
  });
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
      console.log('CONSOLE ERROR:', message.text());
    }
  });

  await page.goto(`${BASE_URL}?test=1`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.body.dataset.gameReady === 'true', { timeout: 60000 });
  await sleep(1800);
  await screenshot(page, 'menu.png');

  const menuState = await page.evaluate(() => ({
    phase: window.__parkour?.state().phase,
    collisions: window.__parkour?.collisions().count,
    best: window.__parkour?.state().best,
    render: window.__parkour?.state().render,
  }));
  console.log('menu state:', JSON.stringify(menuState));
  record('app boots into menu', menuState.phase === 'menu');
  record('collision world built', (menuState.collisions ?? 0) > 20, `${menuState.collisions} boxes`);
  record('renderer draws frames', (menuState.render?.frames ?? 0) > 2, `${menuState.render?.frames} frames`);
  record('no page errors on boot', errors.length === 0, errors.join(' | '));

  await page.evaluate(() => window.__parkour.start());
  await sleep(900);
  await screenshot(page, 'spawn.png');

  const spawn = await page.evaluate(() => window.__parkour.state());
  console.log('spawn state:', JSON.stringify(spawn.player));
  record('game starts in playing phase', spawn.phase === 'playing', spawn.phase);
  record('player spawns on the start roof', Math.abs(spawn.player.y - 30) < 0.2, `y=${spawn.player.y}`);
  record('timer running', spawn.time > 0.3, `t=${spawn.time.toFixed(2)}`);

  const run = await page.evaluate(() => {
    const p = window.__parkour;
    p.setInput({ forward: true, sprint: true });
    p.advance(0.75);
    const state = p.state();
    p.releaseAll();
    return state;
  });
  await sleep(250);
  await screenshot(page, 'sprint.png');
  console.log('run state:', JSON.stringify(run.player));
  record('sprint reaches speed', run.player.speed > 6, `${run.player.speed.toFixed(2)} m/s`);
  record('player travels forward', run.player.z < 62, `z=${run.player.z.toFixed(2)}`);
  record('camera FOV widens with speed', run.camera.fov > 81, `fov=${run.camera.fov.toFixed(1)}`);

  await sleep(300);

  console.log('\nSummary:', results.filter((r) => r.ok).length, '/', results.length, 'passed');
  console.log('shots in', SHOTS);
  if (errors.length) {
    console.log('page errors:', errors);
  }

  await browser.close();
  if (results.some((r) => !r.ok)) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
