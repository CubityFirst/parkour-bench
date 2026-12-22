/**
 * Headless end-to-end check of the built game. Never touches the real desktop:
 * Chrome runs headless, pointer lock is stubbed before navigation, and all
 * input is synthetic DOM events dispatched inside the page.
 *
 *   npm run build && node tests/browser.mjs
 */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import { preview } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = path.join(root, 'tests', 'shots');
mkdirSync(shots, { recursive: true });
const PORT = 5391;
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const server = await preview({ root, preview: { port: PORT, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--window-size=1280,720', '--disable-features=KeyboardLock'],
  defaultViewport: { width: 1280, height: 720 },
});
let failures = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; };

try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  // Simulated pointer lock + disabled fullscreen / keyboard lock, installed before any page script.
  await page.evaluateOnNewDocument(() => {
    let locked = null;
    Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => locked });
    Element.prototype.requestPointerLock = function () {
      locked = this;
      queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
      return Promise.resolve();
    };
    Document.prototype.exitPointerLock = function () {
      locked = null;
      queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
    };
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('fullscreen disabled in tests'));
    if (navigator.keyboard) navigator.keyboard.lock = () => Promise.reject(new Error('keyboard lock disabled in tests'));
  });

  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.loftline && document.querySelector('.screen.main.on'));
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({ path: path.join(shots, '01-menu.png') });
  check(await page.evaluate(() => document.querySelector('.brand h1').textContent === 'LOFTLINE'), 'main menu shows the title');

  // Controls sheet opens and closes.
  await page.evaluate(() => document.querySelector('.main [data-act="controls"]').click());
  check(await page.evaluate(() => document.querySelector('.sheet').classList.contains('on')), 'controls sheet opens');
  await page.screenshot({ path: path.join(shots, '02-controls.png') });
  await page.evaluate(() => document.querySelector('[data-act="closeControls"]').click());

  // Settings controls work.
  await page.evaluate(() => {
    const r = document.querySelector('.main [data-set="sens"]');
    r.value = '1.5';
    r.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('.main [data-set="motion"]').click();
  });
  check(await page.evaluate(() => window.loftline.controller.sensitivity === 1.5 && window.loftline.rig.motion < 1), 'sensitivity and camera motion settings apply');
  await page.evaluate(() => {
    const r = document.querySelector('.main [data-set="sens"]');
    r.value = '1';
    r.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('.main [data-set="motion"]').click();
  });

  await page.evaluate(() => document.querySelector('[data-act="start"]').click());
  await page.waitForFunction(() => window.loftline.state === 'playing');
  check(true, 'Start Game enters play with the pointer locked');

  // Autopilot: drives the real input path (key + mousemove events) along the intended route.
  await page.evaluate(() => {
    const g = window.loftline;
    const plan = {
      lane: [[0, 0], [45, 2.5], [62, 4], [82, 0.7], [112, 0], [141, 2.62], [163, -1], [176, -4.5], [189, -7.62], [212, -1], [226, 2],
        [322, 5.62], [357, 0], [366, 2], [398, 4], [414, 2]],
      jumps: [35.4, 59.4, 79.4, 148.9, 160.5, 185.4, 198.3, 209.5, 239.4, 261.4, 269.9, 278.4, 286.9, 318.4, 343.9, 355.5, 379.4, 395.4, 410.4],
      slides: [[21, 27], [116, 122.5], [124.5, 130.5], [131.5, 141], [218, 225], [300, 306], [308.5, 314]],
      vaults: [[11.6, 13], [172.6, 174], [250.6, 252]],
    };
    const down = new Set();
    const key = (code, on) => {
      if (on === down.has(code)) return;
      if (on) down.add(code); else down.delete(code);
      document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true }));
    };
    let jumpIdx = 0;
    let jumpRelease = 0;
    let lastS = 0;
    window.__auto = { falls: 0, seen: {} };
    const tick = () => {
      if (g.state !== 'playing') { for (const c of [...down]) key(c, false); if (g.state === 'finished') return; }
      else {
        const p = g.physics;
        const s = -p.z;
        if (s < lastS - 3) { // respawned: re-arm jumps
          jumpIdx = plan.jumps.findIndex((j) => j > s);
          if (jumpIdx < 0) jumpIdx = plan.jumps.length;
        }
        lastS = s;
        if (p.wallRun) window.__auto.seen.wallrun = true;
        if (p.sliding) window.__auto.seen.slide = true;
        if (p.maneuver) window.__auto.seen[p.maneuver.kind] = true;
        let tx = 0;
        for (const [ls, lx] of plan.lane) if (s >= ls) tx = lx;
        const yaw = Math.atan2(-(tx - p.x), 5);
        const dYaw = yaw - g.controller.yaw;
        const dPitch = -0.08 - g.controller.pitch;
        const k = 0.0022 * g.controller.sensitivity;
        document.dispatchEvent(new MouseEvent('mousemove', { movementX: -dYaw / k, movementY: -dPitch / k }));
        key('KeyW', true);
        key('ShiftLeft', true);
        key('ControlLeft', plan.slides.some(([a, b]) => s >= a && s <= b));
        const vault = plan.vaults.some(([a, b]) => s >= a && s <= b);
        if (vault && !down.has('KeyE')) key('KeyE', true);
        if (!vault) key('KeyE', false);
        const now = performance.now();
        if (jumpIdx < plan.jumps.length && s >= plan.jumps[jumpIdx]) {
          key('Space', false);
          key('Space', true);
          jumpRelease = now + 600;
          jumpIdx++;
        } else if (down.has('Space') && now > jumpRelease) key('Space', false);
      }
      setTimeout(tick, 4);
    };
    tick();
  });

  const marks = [[5, '03-start'], [22, '04-slide'], [57, '05-rooftops'], [104, '06-bridge'], [146, '07-wall-approach'], [154, '08-wallrun'],
    [171, '09-vault'], [203, '10-wallrun-left'], [272, '11-pads'], [316, '12-ledge'], [349, '13-wallrun-3'], [420, '14-final']];
  let mi = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    const st = await page.evaluate(() => ({ state: window.loftline.state, s: -window.loftline.physics.z, falls: window.loftline.falls }));
    if (st.state === 'finished') break;
    if (mi < marks.length && st.s >= marks[mi][0]) {
      await page.screenshot({ path: path.join(shots, `${marks[mi][1]}.png`) });
      mi++;
    } else {
      await new Promise((r) => setTimeout(r, 15));
    }
  }
  const end = await page.evaluate(() => ({
    state: window.loftline.state, time: window.loftline.runTime, falls: window.loftline.falls,
    cps: window.loftline.checkpoints.current + 1, total: window.loftline.checkpoints.total, seen: window.__auto.seen,
    title: document.querySelector('.finish h2').textContent, shown: document.querySelector('.screen.finish').classList.contains('on'),
    timeText: document.querySelector('[data-out="time"]').textContent, bestText: document.querySelector('[data-out="best"]').textContent,
    stored: localStorage.getItem('loftline.best.v1'), locked: document.pointerLockElement !== null,
  }));
  console.log(JSON.stringify(end));
  check(end.state === 'finished' && end.shown && end.title === 'LEVEL COMPLETE', 'the course can be finished in the real game and shows LEVEL COMPLETE');
  check(end.cps === end.total, `all checkpoints collected (${end.cps}/${end.total})`);
  check(end.falls === 0, `intended route needs no falls (${end.falls})`);
  check(end.seen.wallrun && end.seen.slide && end.seen.vault && end.seen.mantle, 'wall run, slide, vault and mantle all triggered through real input events');
  check(end.timeText === end.bestText && Number(end.stored) > 0, `time shown and best time stored locally (${end.timeText})`);
  check(!end.locked, 'pointer released on the finish screen');
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: path.join(shots, '15-finish.png') });

  // Restart, then pause via pointer-lock loss (what Esc does), resume, fall, respawn.
  await page.evaluate(() => document.querySelector('.finish [data-act="restart"]').click());
  await page.waitForFunction(() => window.loftline.state === 'playing');
  check(await page.evaluate(() => window.loftline.runTime === 0 && Math.abs(window.loftline.physics.z) < 0.01), 'Restart resets the run');
  await page.evaluate(() => document.exitPointerLock());
  await page.waitForFunction(() => window.loftline.state === 'paused');
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: path.join(shots, '16-pause.png') });
  const frozen = await page.evaluate(async () => {
    const a = window.loftline.runTime;
    await new Promise((r) => setTimeout(r, 300));
    return window.loftline.runTime === a;
  });
  check(frozen, 'pause stops the simulation and the timer');
  await page.evaluate(() => document.querySelector('.pause [data-act="resume"]').click());
  await page.waitForFunction(() => window.loftline.state === 'playing');
  check(true, 'Resume returns to play');

  // Walk off the side: should respawn at the start with velocity cleared.
  await page.evaluate(() => {
    const g = window.loftline;
    g.physics.respawn(-12, 0.05, -10);
    g.physics.vx = -6;
  });
  await page.waitForFunction(() => window.loftline.falls === 1, { timeout: 10000 });
  const re = await page.evaluate(() => { const p = window.loftline.physics; return { x: p.x, z: p.z, v: Math.hypot(p.vx, p.vz) }; });
  check(Math.abs(re.x) < 0.01 && Math.abs(re.z) < 0.01 && re.v < 0.01, 'falling respawns at the checkpoint with velocity reset');

  // Frame pacing.
  const fps = await page.evaluate(() => new Promise((res) => {
    let n = 0; const t = performance.now();
    const f = () => { n++; if (performance.now() - t > 2000) res(n / 2); else requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }));
  console.log(`headless fps ~${fps.toFixed(0)}`);
  const info = await page.evaluate(() => { const i = window.loftline.renderer.info; return { calls: i.render.calls, tris: i.render.triangles }; });
  console.log(`draw calls ${info.calls}, triangles ${info.tris}`);
  check(errors.length === 0, `no console or page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}
console.log(failures === 0 ? '\nAll browser checks passed.' : `\n${failures} browser check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
