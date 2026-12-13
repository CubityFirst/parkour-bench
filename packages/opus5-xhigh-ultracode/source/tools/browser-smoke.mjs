/**
 * Headless browser smoke test for ROOFTOP FLOW.
 *
 * Not part of the game, and not a dependency of it: run it only if you want to
 * check the build in a real browser.
 *
 *   npm run dev -- --port 5191
 *   npm i -D playwright-core && npx playwright install chromium
 *   GAME_URL=http://localhost:5191/ CHROME=<path-to-chrome> node tools/browser-smoke.mjs
 *
 * Constraints honoured:
 *  - runs fully headless; it never takes desktop focus
 *  - pointer lock is SIMULATED by an init script injected BEFORE navigation
 *  - fullscreen and keyboard lock are stubbed to always reject
 *  - every input is a synthetic DOM event; no real mouse or keyboard is read
 */
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const URL = process.env.GAME_URL ?? 'http://localhost:5191/';
const EXEC = process.env.CHROME ?? undefined;
const SHOT_DIR = process.env.SHOT_DIR ?? 'shots';
mkdirSync(SHOT_DIR, { recursive: true });

const browser = await chromium.launch({
  ...(EXEC ? { executablePath: EXEC } : {}),
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const errors = [];
const failedRequests = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});
page.on('response', (r) => {
  if (r.status() >= 400) failedRequests.push(`${r.status()} ${r.url()}`);
});

await page.addInitScript(() => {
  let locked = null;
  Object.defineProperty(document, 'pointerLockElement', { get: () => locked, configurable: true });
  Element.prototype.requestPointerLock = function () {
    locked = this;
    document.dispatchEvent(new Event('pointerlockchange'));
    return Promise.resolve();
  };
  document.exitPointerLock = function () {
    locked = null;
    document.dispatchEvent(new Event('pointerlockchange'));
  };
  Element.prototype.requestFullscreen = () => Promise.reject(new Error('fullscreen disabled in tests'));
  if (navigator.keyboard) navigator.keyboard.lock = () => Promise.reject(new Error('keyboard lock disabled'));
});

await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForFunction(() => Boolean(window.game), null, { timeout: 40000 });
await page.waitForTimeout(1500);

const shot = (name) => page.screenshot({ path: `${SHOT_DIR}/${name}.png` });
await shot('01-menu');

await page.evaluate(() => {
  window.__k = {
    down: (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })),
    up: (code) => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })),
    look: (dx, dy) => document.dispatchEvent(new MouseEvent('mousemove', { movementX: dx, movementY: dy })),
  };
});

await page.click('.screen.open .btn.primary');
await page.waitForTimeout(500);
await shot('02-start');

/**
 * In-page bot: runs inside requestAnimationFrame so it is not throttled by
 * round-trips to Node, and drives the game with synthetic key events only.
 */
const runResult = await page.evaluate(async () => {
  const k = window.__k;
  const g = window.game;
  const log = [];
  const modes = new Set();
  let done = null;
  const finished = new Promise((res) => (done = res));

  /**
   * The route as zones rather than one-shot triggers. A single mistimed press
   * used to leave the bot pressed against an obstacle forever; here each action
   * is held for as long as the player is inside the stretch that needs it, so
   * a missed slide simply becomes a crouch-walk under the same duct.
   */
  const CROUCH_ZONES = [[25.5, 31.8]];   // tutorial duct at x 28.5..30.5
  const VAULT_ZONES = [[15.0, 19.5]];    // tutorial crate at x ~18
  const JUMP_AT = 41.0;                  // roof edge at x 42, next roof at 45.6

  const held = new Set();
  const hold = (code, want) => {
    if (want && !held.has(code)) { held.add(code); k.down(code); }
    else if (!want && held.has(code)) { held.delete(code); k.up(code); }
  };
  const inZone = (x, zones) => zones.some(([a, b]) => x >= a && x <= b);

  let frames = 0;
  let maxSpeed = 0;
  let jumped = false;
  // Stall recovery state.
  let bestX = -Infinity;
  let stalledFrames = 0;
  let backingOff = 0;
  let recoveries = 0;

  const tick = () => {
    const d = g.debug;
    const x = d.pos[0];
    modes.add(d.mode);
    maxSpeed = Math.max(maxSpeed, d.speed);
    frames++;
    if (frames % 20 === 0) log.push(`${d.time.toFixed(1)}s x=${x.toFixed(1)} ${d.mode} ${d.speed.toFixed(1)}m/s`);

    // --- stall detection: no forward progress for ~1 s --------------------
    if (x > bestX + 0.05) { bestX = x; stalledFrames = 0; }
    else stalledFrames++;
    if (stalledFrames > 60 && backingOff === 0) { backingOff = 24; recoveries++; stalledFrames = 0; }

    if (backingOff > 0) {
      // Back up a little and let go of everything, then try the zone again.
      backingOff--;
      hold('KeyW', false);
      hold('ShiftLeft', false);
      hold('ControlLeft', false);
      hold('KeyS', true);
      requestAnimationFrame(tick);
      return;
    }
    hold('KeyS', false);

    const crouching = inZone(x, CROUCH_ZONES);
    hold('KeyW', true);
    // Sprint everywhere except inside a duct, where crouch speed rules anyway.
    hold('ShiftLeft', !crouching);
    hold('ControlLeft', crouching);
    // Vault is edge-triggered, so re-tap it through the whole crate stretch.
    if (inZone(x, VAULT_ZONES) && frames % 12 === 0) {
      k.down('KeyE');
      setTimeout(() => k.up('KeyE'), 50);
    }
    if (!jumped && x > JUMP_AT) {
      k.down('Space');
      setTimeout(() => k.up('Space'), 320);
      jumped = true;
    }

    if (d.checkpoint >= 0 || frames > 2400) {
      for (const code of [...held]) hold(code, false);
      done({ log, modes: [...modes], checkpoint: d.checkpoint, x, frames, maxSpeed, time: d.time, recoveries });
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return finished;
});

await shot('03-checkpoint');
console.log('tutorial run:', JSON.stringify({ ...runResult, log: undefined }));
console.log(runResult.log.slice(0, 14).join('\n'));

// --- pause / resume --------------------------------------------------------
await page.evaluate(() => window.__k.down('Escape'));
await page.waitForTimeout(300);
const paused = await page.evaluate(() => window.game.debug.phase);
await shot('04-pause');
await page.click('.screen.open .btn.primary');
await page.waitForTimeout(300);
const resumed = await page.evaluate(() => window.game.debug.phase);

// --- a look at every section ------------------------------------------------
const SHOTS = [
  [-1, 'start roof', 0, 0],
  [1, 'rooftop jumps', 0, 0],
  [2, 'slide ducts', 0, 0],
  [3, 'alley approach', 0, 0],
  [4, 'after wall run', 0, 0],
  [6, 'ledge climb', 0, 0],
  [7, 'final sprint', 0, 0],
];
for (const [cp, name, dx, dy] of SHOTS) {
  await page.evaluate((i) => window.game.jumpToCheckpoint(i), cp);
  await page.waitForTimeout(260);
  if (dx || dy) await page.evaluate(([x, y]) => window.__k.look(x, y), [dx, dy]);
  await page.waitForTimeout(240);
  await shot(`10-cp${cp + 1}-${name.replace(/\s+/g, '-')}`);
}

// Look down to check the view model does not block the view.
await page.evaluate(() => window.__k.look(0, 700));
await page.waitForTimeout(250);
await shot('11-look-down');

// ...and up, so the sky gradient and clouds are actually in frame.
await page.evaluate(() => window.__k.look(0, -1150));
await page.waitForTimeout(250);
await shot('12-look-up');

const final = await page.evaluate(() => ({ ...window.game.debug }));
await browser.close();

console.log('\n--- RESULT ---');
console.log('pause:', paused, '-> resume:', resumed);
console.log('modes seen:', runResult.modes.join(', '));
console.log('final:', JSON.stringify(final));
console.log('failed requests:', failedRequests.length ? failedRequests : 'none');
console.log('errors:', errors.length ? errors : 'none');

const ok =
  errors.length === 0 &&
  failedRequests.length === 0 &&
  runResult.checkpoint >= 0 &&
  runResult.modes.includes('vault') &&
  runResult.modes.includes('slide') &&
  runResult.modes.includes('air') &&
  paused === 'paused' &&
  resumed === 'playing';
console.log(ok ? '\nSMOKE PASS' : '\nSMOKE FAIL');
process.exit(ok ? 0 : 1);
