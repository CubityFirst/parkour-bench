// Headless browser test. It never touches the desktop: Chrome runs headless with a
// throwaway profile, pointer lock is faked inside the page before it loads, and
// fullscreen and keyboard lock are stubbed out. Keys go only to that hidden page.

import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const shots = fileURLToPath(new URL('./shots/', import.meta.url));
mkdirSync(shots, { recursive: true });

const chrome = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const server = await createServer({ root, server: { port: 5391, strictPort: false, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--use-angle=d3d11', '--mute-audio', '--window-size=1280,720', '--no-first-run'],
  defaultViewport: { width: 1280, height: 720 },
});

const errors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warn') errors.push(m.text());
  });

  await page.evaluateOnNewDocument(() => {
    let locked = null;
    const changed = () => document.dispatchEvent(new Event('pointerlockchange'));
    Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => locked });
    Element.prototype.requestPointerLock = function () {
      locked = this;
      queueMicrotask(changed);
      return Promise.resolve();
    };
    Document.prototype.exitPointerLock = function () {
      locked = null;
      queueMicrotask(changed);
    };
    Element.prototype.requestFullscreen = () => Promise.resolve();
    if (navigator.keyboard) navigator.keyboard.lock = () => Promise.resolve();
  });

  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.__game);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const state = () =>
    page.evaluate(() => {
      const g = window.__game;
      return { phase: g.phase, pos: { ...g.player.body.pos }, mode: g.player.mode, time: g.time, yaw: g.input.yaw };
    });
  const shot = (name) => page.screenshot({ path: `${shots}${name}.png` });

  await wait(1200);
  await shot('01-menu');

  // Controls screen and back.
  await page.click('[data-screen="main"] [data-action="controls"]');
  await shot('02-controls');
  await page.click('[data-screen="controls"] [data-action="back"]');

  // Start, then real key events.
  await page.click('[data-action="start"]');
  await wait(700);
  assert.equal((await state()).phase, 'playing');
  await shot('03-start');
  const before = await state();
  assert.equal(before.time, 0, 'the clock must wait for the first input');
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  await wait(900);
  await shot('04-sprint');
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  const after = await state();
  assert.ok(after.pos.z < before.pos.z - 4, 'W did not move the player forward');
  assert.ok(after.time > 0.5, 'the clock did not start');

  // Mouse look (synthetic event inside the page only).
  await page.evaluate(() => window.dispatchEvent(new MouseEvent('mousemove', { movementX: 200, movementY: 0 })));
  assert.ok((await state()).yaw < after.yaw - 0.2, 'mouse look did not turn the view');

  await page.keyboard.press('Space', { delay: 60 });
  await wait(150);
  assert.ok((await state()).pos.y > 60.2, 'Space did not jump');
  await wait(900);

  await page.keyboard.press('KeyR');
  await wait(400);
  assert.ok(Math.abs((await state()).pos.z - 2) < 0.1, 'R did not restart from the checkpoint');

  await page.keyboard.press('Escape');
  await wait(200);
  assert.equal((await state()).phase, 'paused');
  await shot('05-pause');
  const frozen = (await state()).time;
  await wait(300);
  assert.equal((await state()).time, frozen, 'time advanced while paused');
  await page.click('[data-screen="pause"] [data-action="resume"]');
  await wait(100);
  assert.equal((await state()).phase, 'playing');

  // Losing pointer lock (what Esc does for real) must pause too.
  await page.evaluate(() => document.exitPointerLock());
  await wait(100);
  assert.equal((await state()).phase, 'paused');
  await page.click('[data-screen="pause"] [data-action="quit"]');

  // Falling off respawns at the checkpoint.
  await page.click('[data-action="start"]');
  await page.evaluate(() => window.__game.player.reset({ x: 30, y: 58, z: -20 }));
  await wait(1800);
  assert.ok(Math.abs((await state()).pos.y - 60) < 0.01, 'no respawn after falling');

  // Full course in the real game loop, steered by the scripted runner.
  await page.click('body');
  await page.keyboard.press('Escape');
  await page.click('[data-screen="pause"] [data-action="restart"]');
  await page.evaluate(async () => {
    const { Bot } = await import('/tests/bot.ts');
    const game = window.__game;
    const bot = new Bot();
    bot.player = game.player;
    game.driver = bot;
  });

  // Screenshot when the runner reaches interesting spots.
  const moments = [
    ['10-vault', (s) => s.mode === 'vault'],
    ['11-slide', (s) => s.mode === 'slide' && s.pos.z < -37 && s.pos.z > -40],
    ['12-gap', (s) => s.mode === 'air' && s.pos.z < -70.5],
    ['13-duct-yard', (s) => s.pos.z < -159 && s.pos.z > -166],
    ['14-turn', (s) => s.pos.z < -212 && s.pos.z > -226 && s.pos.x < 12],
    ['15-wallrun', (s) => s.mode === 'wallrun' && s.pos.x > 25],
    ['16-switchyard', (s) => s.pos.x > 40 && s.pos.z < -240 && s.pos.z > -246],
    ['17-wallrun-2', (s) => s.mode === 'wallrun' && s.pos.z < -278],
    ['18-signal', (s) => s.pos.z < -320 && s.pos.z > -332],
    ['19-cable', (s) => s.mode === 'zip' && s.pos.z < -395],
    ['20-ramp', (s) => s.pos.z < -466 && s.pos.z > -474],
    ['21-finish-roof', (s) => s.pos.z < -489 && s.pos.z > -499],
  ];
  const started = Date.now();
  const taken = new Set();
  let last;
  while (Date.now() - started < 120000) {
    last = await state();
    if (last.phase !== 'playing') break;
    const due = moments.find(([name, when]) => !taken.has(name) && when(last));
    if (due) {
      taken.add(due[0]);
      await shot(due[0]);
    }
    await wait(25);
  }
  await wait(300);
  await shot('22-complete');
  assert.equal(last.phase, 'finished', `run ended in phase ${last.phase} at ${JSON.stringify(last.pos)}`);
  assert.match(await page.$eval('.screen.finish h2', (e) => e.textContent), /LEVEL COMPLETE/);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vermilion-line.best')));
  assert.ok(Math.abs(saved.time - last.time) < 0.02, 'best time was not saved');

  const info = await page.evaluate(() => {
    const r = window.__game.renderer;
    const gl = r.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      calls: r.info.render.calls,
      geometries: r.info.memory.geometries,
      textures: r.info.memory.textures,
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown',
    };
  });

  await page.click('.screen.finish [data-action="restart"]');
  await wait(300);
  assert.equal((await state()).phase, 'playing');

  assert.deepEqual(errors, [], 'console errors or warnings');
  console.log(`PASS  run ${last.time.toFixed(2)}s, ${taken.size}/${moments.length} screenshots`, info);
} finally {
  if (errors.length) console.log('page messages:', errors);
  await browser.close();
  await server.close();
}
