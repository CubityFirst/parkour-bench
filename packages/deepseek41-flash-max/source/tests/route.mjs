/**
 * Route traversal verification.
 *
 * Each segment is executed with virtual inputs and the deterministic test
 * `advance` clock. This validates that every rooftop gap, the launch pad, the
 * second wall run and the finish run are physically completable with the
 * values exposed by the movement system.
 */
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'tests', 'shots');
const CHROME =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const INIT_SCRIPT = `
(() => {
  const gameCanvas = () => document.getElementById('game');
  let fakeLocked = true;
  Object.defineProperty(Document.prototype, 'pointerLockElement', {
    configurable: true,
    get() { return fakeLocked ? gameCanvas() : null; },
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
  Element.prototype.requestFullscreen = function () {
    return Promise.reject(new DOMException('fullscreen disabled for testing', 'NotAllowedError'));
  };
  Object.defineProperty(Document.prototype, 'fullscreenElement', {
    configurable: true,
    get() { return null; },
  });
  if (navigator.keyboard) {
    Object.defineProperty(navigator.keyboard, 'lock', { configurable: true, value: async () => {} });
    Object.defineProperty(navigator.keyboard, 'unlock', { configurable: true, value: () => {} });
  }
})();
`;

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
  page.on('pageerror', (e) => {
    errors.push(String(e));
    console.log('PAGE ERROR', String(e));
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text());
      console.log('CONSOLE ERROR', m.text());
    }
  });
  await page.goto('http://127.0.0.1:5173/?test=1', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.body.dataset.gameReady === 'true', { timeout: 60000 });
  await sleep(600);
  await page.evaluate(() => window.__parkour.start());

  // Runs forward until the takeoff threshold, jumps, and waits to land.
  async function gap(name, setup, options) {
    const { axis, dir, edge, targetY, targetMin, targetMax } = options;
    const state = await page.evaluate(
      ({ setup, axis, dir, edge, targetY, targetMin, targetMax }) => {
        const p = window.__parkour;
        p.releaseAll();
        p.restart();
        p.advance(0.15);
        p.teleport(setup.x, setup.y, setup.z, setup.yaw);
        p.setInput({ forward: true, sprint: true });
        let jumped = false;
        for (let i = 0; i < 220; i++) {
          p.advance(0.04);
          const s = p.state();
          if (s.phase !== 'playing') return s;
          const coord = s.player[axis];
          const nearEdge = dir > 0 ? coord > edge - 0.8 : coord < edge + 0.8;
          if (nearEdge) {
            p.press('jump');
            p.advance(0.04);
            jumped = true;
            break;
          }
        }
        p.advance(1.15);
        p.releaseAll();
        const s = p.state();
        return { ...s, jumped, targetY, targetMin, targetMax };
      },
      { setup, axis, dir, edge, targetY, targetMin, targetMax },
    );

    const onTarget =
      state.phase === 'playing' &&
      state.jumped &&
      state.player.grounded &&
      Math.abs(state.player.y - targetY) < 0.35 &&
      state.player[axis] > targetMin &&
      state.player[axis] < targetMax;
    record(
      `gap: ${name}`,
      onTarget,
      `y=${state.player?.y.toFixed(2)} ${axis}=${state.player?.[axis].toFixed(2)} mode=${state.player?.mode} phase=${state.phase}`,
    );
    return state;
  }

  // 1. Start roof to B — 3.5m.
  let s = await gap(
    'A → B (start, 3.5m)',
    { x: 8, y: 30.02, z: 55, yaw: 0 },
    { axis: 'z', dir: -1, edge: 40, targetY: 29.4, targetMin: 22.2, targetMax: 36.4 },
  );
  await sleep(200);
  await page.screenshot({ path: path.join(SHOTS, 'route-b.png') });
  record(
    'checkpoint 1 covers the whole landing roof',
    s.checkpoint >= 1,
    `cp=${s.checkpoint}`,
  );

  // 2. B → C — 4m.
  s = await gap(
    'B → C (4m)',
    { x: 4, y: 29.42, z: 32, yaw: 0 },
    { axis: 'z', dir: -1, edge: 22, targetY: 28.6, targetMin: 4.2, targetMax: 17.9 },
  );

  // 3. C → D — 6m.
  s = await gap(
    'C → D (6m, drop)',
    { x: 0, y: 28.62, z: 12, yaw: 0 },
    { axis: 'z', dir: -1, edge: 4, targetY: 27.6, targetMin: -13.9, targetMax: -2.2 },
  );

  // 4. D → E — 6m.
  s = await gap(
    'D → E (6m, drop)',
    { x: 0, y: 27.62, z: -6, yaw: 0 },
    { axis: 'z', dir: -1, edge: -14, targetY: 27.0, targetMin: -33.9, targetMax: -20.2 },
  );

  // 5. E → F — 4m.
  s = await gap(
    'E → F (4m)',
    { x: 0, y: 27.02, z: -28, yaw: 0 },
    { axis: 'z', dir: -1, edge: -34, targetY: 27.0, targetMin: -55.9, targetMax: -38.2 },
  );
  await sleep(200);
  await page.screenshot({ path: path.join(SHOTS, 'route-f.png') });

  // 6. G → H via the red launch ledge — 2.4m hop.
  s = await gap(
    'G launch ledge → H',
    { x: 5, y: 27.02, z: -79.2, yaw: -Math.PI / 2 },
    { axis: 'x', dir: 1, edge: 11.5, targetY: 26.2, targetMin: 14.0, targetMax: 38.0 },
  );
  await sleep(200);
  await page.screenshot({ path: path.join(SHOTS, 'route-h.png') });

  // 7. H → I — 5m.
  s = await gap(
    'H → I (5m)',
    { x: 33, y: 26.22, z: -78, yaw: -Math.PI / 2 },
    { axis: 'x', dir: 1, edge: 38, targetY: 25.4, targetMin: 43.0, targetMax: 61.0 },
  );

  // 8. I → J wall run (the second required wall run).
  const wall2 = await page.evaluate(() => {
    const p = window.__parkour;
    p.releaseAll();
    p.restart();
    p.advance(0.15);
    p.teleport(54, 25.42, -61, -Math.PI / 2);
    p.setInput({ forward: true, sprint: true });
    p.advance(0.5);
    const approach = p.state();
    p.press('jump');
    p.advance(0.45);
    const running = p.state();
    p.advance(1.1);
    p.releaseAll();
    const landed = p.state();
    return { approach, running, landed };
  });
  record(
    'second wall run engages',
    wall2.running.player.mode === 'wallrun',
    `mode=${wall2.running.player.mode} x=${wall2.running.player.x.toFixed(2)} z=${wall2.running.player.z.toFixed(2)}`,
  );
  record(
    'second wall run crosses I → J',
    wall2.landed.player.grounded &&
      wall2.landed.player.x > 69.5 &&
      Math.abs(wall2.landed.player.y - 25.4) < 0.35,
    `x=${wall2.landed.player.x.toFixed(2)} y=${wall2.landed.player.y.toFixed(2)} mode=${wall2.landed.player.mode}`,
  );
  await sleep(200);
  await page.screenshot({ path: path.join(SHOTS, 'route-j.png') });

  // 9. J → K — 6m.
  s = await gap(
    'J → K (6m)',
    { x: 83, y: 25.42, z: -80, yaw: 0 },
    { axis: 'z', dir: -1, edge: -88, targetY: 24.6, targetMin: -108.0, targetMax: -94.0 },
  );

  // 10. K → L — 6m.
  s = await gap(
    'K → L (6m)',
    { x: 83, y: 24.62, z: -100, yaw: 0 },
    { axis: 'z', dir: -1, edge: -108, targetY: 23.8, targetMin: -124.0, targetMax: -114.0 },
  );

  // 11. L → M — 6m.
  s = await gap(
    'L → M (6m)',
    { x: 82, y: 23.82, z: -118, yaw: 0 },
    { axis: 'z', dir: -1, edge: -124, targetY: 23.0, targetMin: -140.0, targetMax: -130.0 },
  );

  // 12. M → N — final 6m.
  s = await gap(
    'M → N (final 6m)',
    { x: 82, y: 23.02, z: -134, yaw: 0 },
    { axis: 'z', dir: -1, edge: -140, targetY: 22.2, targetMin: -176.0, targetMax: -146.0 },
  );
  await sleep(200);
  await page.screenshot({ path: path.join(SHOTS, 'route-finish-approach.png') });

  // 13. Finish line from the last landing.
  const finish = await page.evaluate(() => {
    const p = window.__parkour;
    p.releaseAll();
    p.restart();
    p.advance(0.15);
    p.teleport(84, 22.22, -150, 0);
    p.setInput({ forward: true, sprint: true });
    p.advance(1.6);
    p.releaseAll();
    return p.state();
  });
  record('finish trigger is reachable from N', finish.phase === 'complete', finish.phase);
  await sleep(800);
  await page.screenshot({ path: path.join(SHOTS, 'route-finish.png') });

  const render = await page.evaluate(() => window.__parkour.state().render);
  console.log('render stats', render);
  record('no runtime errors', errors.length === 0, errors.join(' | '));
  record('draw calls stay under 450', (render?.calls ?? 0) < 450, `${render?.calls} calls`);
  console.log(`\nSummary: ${results.filter((r) => r.ok).length}/${results.length} passed`);
  await browser.close();
  if (results.some((r) => !r.ok)) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
