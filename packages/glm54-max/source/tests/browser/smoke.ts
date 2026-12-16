/**
 * Headless browser smoke test.
 *
 * - Uses the system Edge/Chrome in headless mode through puppeteer-core, so no
 *   window is ever shown and no desktop focus or real input is involved.
 * - Pointer lock is simulated BEFORE navigation; fullscreen and keyboard lock
 *   are disabled for the whole page.
 * - Drives the game through real DOM key events and synthetic mouse movement,
 *   then lets the route bot play the level from start to finish.
 *
 * Run with: npm run build && npm run test:browser
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '../../dist');
const shots = path.resolve(here, 'screenshots');
fs.mkdirSync(shots, { recursive: true });

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function findBrowser(): string | null {
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH ?? '',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

function startServer(): Promise<{ server: http.Server; port: number }> {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    let file = path.join(dist, decodeURIComponent(url.pathname));
    if (url.pathname === '/' || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      file = path.join(dist, 'index.html');
    }
    res.setHeader('Content-Type', MIME[path.extname(file)] ?? 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      resolve({ server, port });
    });
  });
}

const POINTER_LOCK_STUB = (): void => {
  let locked: Element | null = null;
  Object.defineProperty(Document.prototype, 'pointerLockElement', {
    get: () => locked,
    configurable: true,
  });
  Element.prototype.requestPointerLock = function (this: Element): Promise<void> {
    locked = this;
    setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
    return Promise.resolve();
  };
  Document.prototype.exitPointerLock = function (this: Document): void {
    if (locked) {
      locked = null;
      setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
    }
  };
  // Fullscreen and keyboard lock are disabled for the whole test session.
  Element.prototype.requestFullscreen = function (): Promise<void> {
    return Promise.reject(new Error('fullscreen disabled in headless tests'));
  };
  Object.defineProperty(Document.prototype, 'fullscreenElement', { get: () => null, configurable: true });
  Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false, configurable: true });
  if (navigator.keyboard) navigator.keyboard.lock = (): Promise<void> => Promise.reject(new Error('keyboard lock disabled in headless tests'));
};

const failures: string[] = [];
function check(cond: boolean, message: string): void {
  if (cond) console.log(`PASS  ${message}`);
  else {
    failures.push(message);
    console.log(`FAIL  ${message}`);
  }
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function main(): Promise<number> {
  const executablePath = findBrowser();
  if (!executablePath) {
    console.log('FAIL  no Edge/Chrome executable found');
    return 1;
  }
  const { server, port } = await startServer();
  const userDataDir = path.join(process.env.OPENCODE_TEMP ?? path.join(os.tmpdir(), 'opencode'), 'rooftop-flow-profile');
  fs.mkdirSync(userDataDir, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    userDataDir,
    args: [
      '--headless=new',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--disable-extensions',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--window-size=1280,720',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  const consoleErrors: string[] = [];
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') consoleErrors.push(`[${msg.type()}] ${msg.text()}`);
    });
    page.on('pageerror', (err) => consoleErrors.push(`[pageerror] ${err.message}`));
    await page.evaluateOnNewDocument(POINTER_LOCK_STUB);

    const url = `http://127.0.0.1:${port}/`;
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game?.ready === true, { timeout: 60000 });
    console.log(`      loaded ${url}`);

    const initial = await page.evaluate(() => window.__game!.state());
    check(initial.state === 'menu', 'game boots into the main menu');
    check(initial.drawCalls > 0, `world is drawing (${initial.drawCalls} draw calls)`);
    const menuFrame = await page.evaluate(() => window.__game!.sampleFrame());
    check(menuFrame.spread > 15, `menu backdrop renders a non-blank frame (spread ${menuFrame.spread}, mean ${menuFrame.mean.join(',')})`);
    await page.screenshot({ path: path.join(shots, '01-menu.png') });

    // ---- Start via the real button (a trusted DOM click in headless).
    await page.click('#btn-start');
    await sleep(300);
    let s = await page.evaluate(() => window.__game!.state());
    check(s.state === 'playing', 'Start Game begins the run');
    check(s.locked === true, 'pointer lock is requested on start (simulated)');
    check(await page.evaluate(() => !document.getElementById('hud')?.classList.contains('hidden')), 'HUD is visible in game');

    // ---- Keyboard movement.
    const z0 = s.pos.z;
    await page.keyboard.down('KeyW');
    await sleep(700);
    s = await page.evaluate(() => window.__game!.state());
    check(s.pos.z < z0 - 1, `W moves the player forward (z ${z0.toFixed(2)} -> ${s.pos.z.toFixed(2)})`);
    await page.keyboard.down('ShiftLeft');
    await sleep(900);
    s = await page.evaluate(() => window.__game!.state());
    check(s.speed > 8.5, `Shift sprints (speed ${s.speed.toFixed(2)} m/s)`);
    const y0 = s.pos.y;
    await page.keyboard.down('Space');
    await sleep(180);
    s = await page.evaluate(() => window.__game!.state());
    check(s.pos.y > y0 + 0.3, `Space jumps (y ${y0.toFixed(2)} -> ${s.pos.y.toFixed(2)}, state ${s.playerState})`);
    await page.keyboard.up('Space');
    await page.waitForFunction(() => window.__game!.state().grounded, { timeout: 5000 });
    await page.keyboard.down('ControlLeft');
    await sleep(150);
    s = await page.evaluate(() => window.__game!.state());
    check(s.playerState === 'slide', `Ctrl while sprinting slides (state ${s.playerState})`);
    await page.screenshot({ path: path.join(shots, '02-slide.png') });
    await page.keyboard.up('ControlLeft');
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyW');
    await page.waitForFunction(() => window.__game!.state().speed < 0.1, { timeout: 8000 });

    // ---- Mouse look through synthetic movement events.
    const yaw0 = (await page.evaluate(() => window.__game!.state())).yaw;
    await page.evaluate(() => {
      for (let i = 0; i < 10; i++) document.dispatchEvent(new MouseEvent('mousemove', { movementX: 20, movementY: 5, bubbles: true }));
    });
    await sleep(100);
    s = await page.evaluate(() => window.__game!.state());
    check(Math.abs(s.yaw - yaw0) > 0.1, `mouse movement turns the camera (yaw ${yaw0.toFixed(3)} -> ${s.yaw.toFixed(3)})`);
    check(s.pitch < 0, 'mouse movement pitches the camera');

    // ---- Pause / resume / restart.
    await page.keyboard.press('Escape');
    await sleep(200);
    s = await page.evaluate(() => window.__game!.state());
    check(s.state === 'paused', 'Esc pauses the game');
    check(await page.evaluate(() => !document.getElementById('pause')?.classList.contains('hidden')), 'pause menu is shown');
    await page.screenshot({ path: path.join(shots, '03-pause.png') });
    await page.click('#btn-resume');
    await sleep(200);
    s = await page.evaluate(() => window.__game!.state());
    check(s.state === 'playing' && s.locked === true, 'Resume returns to play and re-locks the pointer');

    // Checkpoint + respawn via R.
    await page.evaluate(() => window.__game!.teleport(0, -0.4, -50, 0));
    await sleep(250);
    s = await page.evaluate(() => window.__game!.state());
    check(s.checkpoint === 0, `checkpoint 0 reached when entering its trigger (got ${s.checkpoint})`);
    await page.evaluate(() => window.__game!.teleport(0, -0.4, -35, 0));
    await sleep(200);
    await page.keyboard.press('KeyR');
    await sleep(200);
    s = await page.evaluate(() => window.__game!.state());
    check(Math.abs(s.pos.z - -50.6) < 0.1 && Math.abs(s.pos.y - -0.38) < 0.05, `R restarts from the latest checkpoint (pos ${s.pos.x.toFixed(1)}, ${s.pos.y.toFixed(2)}, ${s.pos.z.toFixed(1)})`);

    // ---- Falling off the roof respawns at the checkpoint.
    await page.evaluate(() => window.__game!.teleport(0, -0.4, -31.6, 0));
    await page.waitForFunction(() => window.__game!.state().respawns > 0, { timeout: 8000 });
    s = await page.evaluate(() => window.__game!.state());
    check(Math.abs(s.pos.z - -50.6) < 0.1, `falling off a roof respawns at the checkpoint (respawns ${s.respawnCount ?? s.respawns})`);

    // ---- Scenic screenshots from key spots.
    const spots: Array<[string, number, number, number, number, number]> = [
      ['04-tutorial', 0, 0.02, 8, 0, -0.05],
      ['05-wallrun-gap', 7.5, -0.8, -158, 0.25, -0.08],
      ['06-finish-gate', -42, -5.8, -290, 0, 0.02],
    ];
    for (const [name, x, y, z, yaw, pitch] of spots) {
      await page.evaluate(
        (a: { x: number; y: number; z: number; yaw: number; pitch: number }) => {
          window.__game!.teleport(a.x, a.y, a.z, a.yaw);
          document.dispatchEvent(new MouseEvent('mousemove', { movementY: a.pitch / 0.0022, bubbles: true }));
        },
        { x, y, z, yaw, pitch },
      );
      await sleep(500);
      await page.screenshot({ path: path.join(shots, `${name}.png`) });
    }
    const stats = await page.evaluate(() => window.__game!.sampleFrame());
    check(stats.spread > 20, `gameplay frame is non-blank (spread ${stats.spread}, mean ${stats.mean.join(',')})`);

    // ---- Full playthrough by the route bot through the real game loop.
    await page.click('#btn-start');
    await sleep(200);
    await page.evaluate(() => window.__game!.setBot(true));
    console.log('      bot is running the level...');
    const started = Date.now();
    await page.waitForFunction(() => window.__game!.state().finished, { timeout: 240000, polling: 500 });
    s = await page.evaluate(() => window.__game!.state());
    check(s.finished, `level completed from start to finish in the browser (sim time ${s.time.toFixed(2)} s, ${s.fps} fps, wall ${((Date.now() - started) / 1000).toFixed(0)} s)`);
    await sleep(400);
    s = await page.evaluate(() => window.__game!.state());
    check(s.state === 'finished', 'finish screen is shown after crossing the line');
    const finishVisible = await page.evaluate(() => !document.getElementById('finish')?.classList.contains('hidden'));
    check(finishVisible, 'LEVEL COMPLETE panel is visible');
    const finishText = await page.evaluate(() => document.getElementById('finish-time')?.textContent ?? '');
    check(/^\d\d:\d\d\.\d\d\d$/.test(finishText), `completion time is displayed (${finishText})`);
    const best = await page.evaluate(() => localStorage.getItem('rooftop-flow.best.v1'));
    check(best !== null && Number(best) > 0, `best time saved locally (${best})`);
    await page.screenshot({ path: path.join(shots, '07-finish.png') });

    await page.evaluate(() => window.__game!.setBot(false));
    await page.click('#btn-finish-restart');
    await sleep(300);
    s = await page.evaluate(() => window.__game!.state());
    check(s.state === 'playing' && s.time < 1 && Math.abs(s.pos.z - 8) < 0.5, 'Restart begins a fresh run at the start');

    const realErrors = consoleErrors.filter((e) => !/SwiftShader|GPU stall|WebGL: INVALID|GroupMarkerNotSet|Autoplay|Multiple instances of Three/i.test(e));
    check(realErrors.length === 0, `no console errors or page errors (${realErrors.length})`);
    if (realErrors.length) console.log(realErrors.slice(0, 10).join('\n'));
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`\n${failures.length === 0 ? 'ALL CHECKS PASSED' : `${failures.length} check(s) failed`}`);
  return failures.length ? 1 : 0;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
