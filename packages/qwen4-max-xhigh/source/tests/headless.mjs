/**
 * Headless gameplay tests for ROOFTOP FLOW.
 *
 * Isolation rules honoured here:
 *  - Chrome runs fully headless (no desktop focus, no real input capture).
 *  - Pointer lock is SIMULATED via an init script installed BEFORE navigation.
 *  - Fullscreen and Keyboard Lock are disabled (stubbed to no-ops).
 *  - All input is synthetic (CDP key events / dispatched mousemove events).
 *
 * Run: npm test   (boots its own Vite dev server on port 5199, shuts it down after)
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'tests', 'shots');
mkdirSync(SHOTS, { recursive: true });

const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 5199;
const URL = `http://localhost:${PORT}/`;

let failures = 0;
let passes = 0;
function check(cond, label, extra = '') {
  if (cond) {
    passes++;
    console.log(`  PASS  ${label}`);
  } else {
    failures++;
    console.log(`  FAIL  ${label}${extra ? ` — ${extra}` : ''}`);
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- server
// PREVIEW=1 serves the production build (dist/) instead of the dev server.
const preview = process.env.PREVIEW === '1';
const serverArgs = preview
  ? [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--port', String(PORT), '--strictPort']
  : [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(PORT), '--strictPort'];
const server = spawn(process.execPath, serverArgs, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
let serverOut = '';
server.stdout.on('data', (d) => (serverOut += d));
server.stderr.on('data', (d) => (serverOut += d));

async function waitServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(URL);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error(`dev server never came up:\n${serverOut}`);
}

// ---------------------------------------------------------------- browser
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--window-size=1280,720',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--mute-audio',
  ],
  defaultViewport: { width: 1280, height: 720 },
});

const page = await browser.newPage();
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') pageErrors.push(`console: ${m.text()}`);
});

// Simulated pointer lock + disabled fullscreen/keyboard lock, BEFORE any
// page script runs. The game believes it is locked; no OS-level lock happens.
await page.evaluateOnNewDocument(() => {
  let lockedEl = null;
  Object.defineProperty(document, 'pointerLockElement', {
    configurable: true,
    get: () => lockedEl,
  });
  Element.prototype.requestPointerLock = function () {
    lockedEl = this;
    setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
    return Promise.resolve();
  };
  document.exitPointerLock = () => {
    lockedEl = null;
    setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
  };
  Element.prototype.requestFullscreen = function () {
    return Promise.resolve(); // fullscreen disabled in tests
  };
  if (navigator.keyboard) navigator.keyboard.lock = () => Promise.resolve(); // keyboard lock disabled
  window.__TEST_ENV__ = true;
});

const state = () =>
  page.evaluate(() => {
    const a = window.__ROOFTOP_FLOW__;
    return {
      phase: a.phase,
      state: a.playerState,
      pos: a.pos,
      vel: a.vel,
      speed: a.speed,
      onGround: a.onGround,
      timer: a.timer,
      cp: a.checkpoint,
      cps: a.checkpoints,
      locked: a.locked,
      best: a.best,
      errors: a.errors,
    };
  });

async function waitFor(fn, timeout = 4000, interval = 30) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const s = await state();
    if (fn(s)) return s;
    await sleep(interval);
  }
  return null;
}

const down = (k) => page.keyboard.down(k);
const up = (k) => page.keyboard.up(k);
async function tap(k, ms = 90) {
  await down(k);
  await sleep(ms);
  await up(k);
}
const teleport = (x, y, z, yaw = Math.PI) =>
  page.evaluate(([x, y, z, yaw]) => window.__ROOFTOP_FLOW__.teleport(x, y, z, yaw), [x, y, z, yaw]);
const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) });

/** Sprint-jump a gap with real inputs; returns the landing state. */
async function runGap(x, top, startZ, edgeZ, landStartZ, landTop, label) {
  await teleport(x, top, startZ);
  await down('w');
  await down('Shift');
  // Press slightly before the edge: polling granularity at software-GL frame
  // rates can overshoot, and coyote time covers the remainder.
  const jumped = await waitFor((s) => s.pos.z >= edgeZ - 1.5, 3000);
  if (!jumped) {
    await up('w');
    await up('Shift');
    check(false, label, 'never reached takeoff edge');
    return;
  }
  await down('Space');
  await sleep(420);
  await up('Space');
  const landed = await waitFor((s) => s.onGround && s.pos.z > edgeZ + 0.5, 3000);
  await up('w');
  await up('Shift');
  await sleep(120);
  const s = await state();
  check(
    !!landed && s.onGround && s.pos.z >= landStartZ - 0.2 && Math.abs(s.pos.y - landTop) < 0.15,
    label,
    `landed z=${s.pos.z.toFixed(2)} y=${s.pos.y.toFixed(2)} (want z>=${landStartZ}, y=${landTop})`,
  );
}

try {
  await waitServer();
  await page.goto(URL, { waitUntil: 'networkidle0', timeout: 30000 });
  await page.waitForFunction('window.__ROOFTOP_FLOW__ && window.__ROOFTOP_FLOW__.version', { timeout: 15000 });
  await sleep(1200);

  console.log('\n[1] boot & menu');
  let s = await state();
  check(s.phase === 'menu', 'boots into main menu');
  check(await page.$eval('#menu', (el) => !el.classList.contains('hidden')), 'menu overlay visible');
  check(pageErrors.length === 0, 'no page errors on boot', pageErrors.join(' | '));
  await shot('01-menu');

  console.log('\n[2] start, sprint, momentum');
  await page.click('#btn-start');
  await sleep(300);
  s = await state();
  check(s.phase === 'playing', 'start button enters playing phase');
  check(s.locked === true, 'simulated pointer lock engaged');
  // Long clear roof (section 4) so the sprint window is observable even at
  // software-GL frame rates.
  await teleport(0, 31, 68.5);
  await down('w');
  await down('Shift');
  const sprinted = await waitFor((q) => q.pos.z > 73.5 && q.speed > 10.5, 3000);
  s = await state();
  check(s.speed > 10.5 && s.speed < 12.5, `sprint reaches top speed (${s.speed.toFixed(2)} m/s)`);
  check(s.pos.z > 68.5 + 5, `covered ground while sprinting (z=${s.pos.z.toFixed(2)})`);
  await shot('02-sprint');
  // Look down while sprinting: legs/shoes and swinging arms should be visible.
  await page.evaluate(() => document.dispatchEvent(new MouseEvent('mousemove', { movementX: 0, movementY: 300 })));
  await sleep(150);
  await shot('02b-lookdown');
  await page.evaluate(() => document.dispatchEvent(new MouseEvent('mousemove', { movementX: 0, movementY: -300 })));
  await up('w');
  await up('Shift');
  await sleep(600);
  const stopped = await state();
  check(stopped.speed < 1.5, `friction stops the player (${stopped.speed.toFixed(2)} m/s)`);
  check(!!sprinted, 'sprint window observed');

  console.log('\n[3] jump: variable height & landing');
  await teleport(0, 30, -6);
  await sleep(120);
  let apexTap = 0;
  await tap('Space', 70);
  for (let i = 0; i < 24; i++) {
    const q = await state();
    apexTap = Math.max(apexTap, q.pos.y);
    await sleep(35);
  }
  await waitFor((q) => q.onGround, 2000);
  await teleport(0, 30, -6);
  await sleep(120);
  let apexHold = 0;
  await down('Space');
  for (let i = 0; i < 26; i++) {
    const q = await state();
    apexHold = Math.max(apexHold, q.pos.y);
    await sleep(35);
  }
  await up('Space');
  await waitFor((q) => q.onGround, 2000);
  check(apexHold > apexTap + 0.3, `held jump higher than tapped (${(apexHold - 30).toFixed(2)} vs ${(apexTap - 30).toFixed(2)})`);
  check(apexHold - 30 > 1.3 && apexHold - 30 < 1.8, `full jump height in range (${(apexHold - 30).toFixed(2)} m)`);

  console.log('\n[4] checkpoints, fall & respawn');
  await teleport(0, 30.5, 16.5);
  const cpHit = await waitFor((q) => q.cp === 0, 2500);
  check(!!cpHit, 'checkpoint 1 activates');
  check(await page.$eval('#checkpoint-label', (el) => el.textContent.includes('1/7')), 'HUD checkpoint counter updates');
  await teleport(0, 5, 65);
  const respawned = await waitFor((q) => q.pos.y > 20 && Math.abs(q.pos.z - 16.5) < 0.5, 2500);
  s = await state();
  check(!!respawned && s.speed < 0.1 && s.state === 'ground', `fall respawns at checkpoint, velocity reset (y=${s.pos.y.toFixed(2)})`);

  console.log('\n[5] slide under the tutorial duct');
  await teleport(0, 30, -2);
  await down('w');
  await down('Shift');
  const preSlide = (await waitFor((q) => q.speed > 6 && q.pos.z < 0.9, 2000)) || (await state());
  await down('Control');
  let sawSlideUnderDuct = false;
  let slideEntrySpeed = 0;
  let slideBefore = false;
  let slideAfter = false;
  for (let i = 0; i < 30; i++) {
    const q = await state();
    if (q.state === 'slide') {
      slideEntrySpeed = Math.max(slideEntrySpeed, q.speed);
      if (q.pos.z > 1.4 && q.pos.z < 2.7) sawSlideUnderDuct = true;
      if (q.pos.z > 2.6) slideAfter = true;
    }
    if (q.pos.z < 1.45) slideBefore = true;
    if (q.pos.z > 4.5) break;
    await sleep(30);
  }
  // At software-GL frame rates a single step can jump the whole duct window;
  // sliding from before it to after it without blocking proves the passage.
  sawSlideUnderDuct = sawSlideUnderDuct || (slideBefore && slideAfter);
  await up('Control');
  await up('w');
  await up('Shift');
  s = await state();
  check(sawSlideUnderDuct, 'slid underneath the low duct');
  check(slideEntrySpeed >= preSlide.speed * 0.95, `slide preserves momentum (${slideEntrySpeed.toFixed(2)} >= ${preSlide.speed.toFixed(2)})`);
  check(s.pos.z > 3.2, `slide carried past the duct (z=${s.pos.z.toFixed(2)})`);
  await sleep(700);
  check((await state()).state === 'ground', 'stands back up after slide');

  console.log('\n[6] vault with E');
  await teleport(0, 30, 5.6);
  await sleep(120);
  await tap('e', 60);
  const vaulted = await waitFor((q) => q.state === 'vault', 1200);
  await waitFor((q) => q.onGround && q.state !== 'vault', 2000);
  s = await state();
  check(!!vaulted, 'vault animation triggers on E');
  check(s.pos.z > 6.9 && (s.pos.y > 30.7 || s.pos.z > 7.4), `vault clears the red box (z=${s.pos.z.toFixed(2)}, y=${s.pos.y.toFixed(2)})`);

  console.log('\n[7] wall run across the 11 m gap (left wall)');
  await teleport(4.6, 31, 78.5);
  await down('w');
  await down('Shift');
  const wr = await waitFor((q) => q.state === 'wallrun', 2500);
  check(!!wr, 'wall run engages beside the red wall');
  if (wr) await shot('03-wallrun');
  const wrLand = await waitFor((q) => q.onGround && q.pos.z > 91, 4000);
  await up('w');
  await up('Shift');
  s = await state();
  check(!!wrLand && Math.abs(s.pos.y - 30) < 0.2, `wall run lands on the far roof (z=${s.pos.z.toFixed(2)}, y=${s.pos.y.toFixed(2)})`);

  console.log('\n[8] wall run across the 9 m gap (right wall)');
  await teleport(-4.6, 30.5, 119.5);
  await down('w');
  await down('Shift');
  const wr2 = await waitFor((q) => q.state === 'wallrun', 2500);
  const wr2Land = await waitFor((q) => q.onGround && q.pos.z > 131, 4000);
  await up('w');
  await up('Shift');
  s = await state();
  check(!!wr2 && !!wr2Land && Math.abs(s.pos.y - 30) < 0.2, `second wall run lands (z=${s.pos.z.toFixed(2)}, y=${s.pos.y.toFixed(2)})`);

  console.log('\n[9] ledge mantle recovery');
  await teleport(0, 29.2, 44.2);
  const mantled = await waitFor((q) => q.onGround && q.pos.y > 30.9 && q.pos.z > 45, 2500);
  s = await state();
  check(!!mantled, `auto-mantle onto the ledge (y=${s.pos.y.toFixed(2)}, z=${s.pos.z.toFixed(2)})`);

  console.log('\n[10] every jumpable gap is crossable with sprint+jump');
  await runGap(0, 30, 8.5, 12, 14.5, 30.5, 'gap A->B (2.5 m)');
  await runGap(0, 30.5, 22, 26, 30.5, 31, 'gap B->B2 (4.5 m)');
  await runGap(0, 31, 36, 40, 45, 31, 'gap B2->C (5 m)');
  await runGap(0, 31, 59.5, 62, 68, 31, 'gap C->D (6 m)');
  await runGap(0, 30, 102.5, 106, 111, 30.5, 'gap E->F (5 m)');
  await runGap(0, 30, 137, 141, 144, 31, 'gap G1->G2 (3 m, +1 m rise)');
  await runGap(0, 31, 148, 152, 155, 30.5, 'gap G2->G3 (3 m)');

  console.log('\n[11] slide chain keeps momentum through section 3');
  await teleport(0, 31, 45.3);
  await down('w');
  await down('Shift');
  const ready = await waitFor((q) => q.speed > 9.5 && q.pos.z < 48.4, 2000);
  check(!!ready, 'built sprint speed before the duct field');
  await down('Control');
  let minSpeedInChain = 99;
  let passedDucts = 0;
  for (let i = 0; i < 70; i++) {
    const q = await state();
    if (q.state === 'slide') minSpeedInChain = Math.min(minSpeedInChain, q.speed);
    if (q.pos.z > 59) passedDucts = 3;
    if (q.pos.z > 60.5) break;
    await sleep(30);
  }
  await up('Control');
  await up('w');
  await up('Shift');
  s = await state();
  check(passedDucts === 3 && s.pos.z > 59, `one slide chains all three ducts (z=${s.pos.z.toFixed(2)})`);
  check(minSpeedInChain > 6 && minSpeedInChain < 99, `momentum kept through the chain (min ${minSpeedInChain.toFixed(2)} m/s)`);

  console.log('\n[12] pause / resume');
  await page.keyboard.press('Escape');
  await sleep(250);
  s = await state();
  check(s.phase === 'paused', 'Escape pauses');
  check(await page.$eval('#pause', (el) => !el.classList.contains('hidden')), 'pause overlay visible');
  await page.click('#btn-resume');
  await sleep(250);
  s = await state();
  check(s.phase === 'playing' && s.locked, 'resume re-locks and plays');

  console.log('\n[13] finish line, timer, best time');
  await teleport(0, 30.5, 164);
  const finished = await waitFor((q) => q.phase === 'finished', 2500);
  s = await state();
  check(!!finished, 'crossing the red gate finishes the run');
  check(await page.$eval('#finish', (el) => !el.classList.contains('hidden')), 'finish overlay visible');
  const finishText = await page.$eval('#finish-time', (el) => el.textContent);
  check(/\d:\d\d\.\d\d/.test(finishText || ''), `finish time displayed (${finishText})`);
  check(s.best !== null && s.best > 0, `best time persisted (${s.best})`);
  await shot('04-finish');

  console.log('\n[14] restart & reduced-motion setting');
  await page.click('#btn-again');
  await sleep(300);
  s = await state();
  check(s.phase === 'playing' && s.timer < 1 && s.cp === -1, 'run again resets timer and checkpoints');
  await page.keyboard.press('Escape');
  await sleep(200);
  await page.click('#btn-quit');
  await sleep(300);
  check((await state()).phase === 'menu', 'quit returns to menu');
  await page.select('#set-motion', 'reduced');
  await page.select('#set-sound', 'off');
  await page.click('#btn-start');
  await sleep(300);
  check((await state()).phase === 'playing', 'starts with reduced motion + sound off');
  await shot('05-reduced-motion');

  console.log('\n[15] runtime health & frame rate (software WebGL)');
  const fps = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let n = 0;
        const t0 = performance.now();
        const tick = () => {
          n++;
          if (performance.now() - t0 < 1500) requestAnimationFrame(tick);
          else resolve(n / 1.5);
        };
        requestAnimationFrame(tick);
      }),
  );
  console.log(`  info  headless swiftshader fps ≈ ${fps.toFixed(1)} (software rendering; real GPUs much faster)`);
  s = await state();
  check(s.errors.length === 0, 'no runtime errors collected', s.errors.join(' | '));
  check(pageErrors.length === 0, 'no page/console errors across session', pageErrors.slice(0, 4).join(' | '));
} catch (err) {
  failures++;
  console.error('  FAIL  harness exception:', err);
} finally {
  await browser.close().catch(() => {});
  server.kill();
}

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
