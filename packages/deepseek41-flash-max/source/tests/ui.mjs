/**
 * Global UI flow verification: menus, pause, settings, finish and restart.
 * Runs headless; all clicks are synthetic CDP events, no real input is used.
 */
import { chromium } from 'playwright-core';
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
const record = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME,
    args: [
      '--headless=new',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--mute-audio',
      '--window-size=1600,900',
    ],
  });
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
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
  await sleep(900);

  const visible = async (selector) => page.locator(selector).isVisible();
  record('menu is visible on boot', await visible('#menu'));
  record('HUD is hidden on boot', !(await visible('#hud')));
  record('loading overlay is gone', !(await visible('#loading')));

  // Controls overlay from the menu.
  await page.click('#btn-controls');
  record('controls screen opens from menu', await visible('#controls'));
  await page.click('#btn-controls-back');
  record('controls screen closes back to menu', (await visible('#menu')) && !(await visible('#controls')));

  // Settings.
  await page.evaluate(() => {
    const slider = document.getElementById('sensitivity');
    slider.value = '1.7';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const sensitivityLabel = await page.locator('#sensitivity-value').textContent();
  record('sensitivity slider updates label', sensitivityLabel === '1.7', sensitivityLabel ?? '');
  await page.click('#motion-reduced');
  const reducedClass = await page.evaluate(() => document.body.classList.contains('reduced-motion'));
  record('reduced motion setting applies globally', reducedClass);
  await page.click('#sound-off');
  const soundOffActive = await page.evaluate(() =>
    document.getElementById('sound-off')?.classList.contains('active'),
  );
  record('sound toggle updates', soundOffActive === true);

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('rooftop-flow.settings.v1') || '{}'));
  record(
    'settings persist locally',
    stored.sensitivity === 1.7 && stored.reducedMotion === true && stored.sound === false,
    JSON.stringify(stored),
  );
  await page.click('#sound-on');

  // Start via the actual UI.
  await page.click('#btn-start');
  await page.waitForFunction(() => window.__parkour?.state().phase === 'playing', { timeout: 10000 });
  record('start button begins the run', await page.evaluate(() => window.__parkour.state().phase === 'playing'));
  record('HUD shows while playing', await visible('#hud'));
  record('menu hides while playing', !(await visible('#menu')));
  await sleep(500);
  await page.screenshot({ path: path.join(SHOTS, 'ui-gameplay.png') });

  // Pause by dispatching Escape (synthetic; no real keyboard).
  await page.evaluate(() =>
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true })),
  );
  await sleep(300);
  record('escape pauses the run', await page.evaluate(() => window.__parkour.state().phase === 'paused'));
  record('pause screen is visible', await visible('#pause'));
  const pauseTime = await page.locator('#pause-time').textContent();
  record('pause screen shows the run time', !!pauseTime && pauseTime !== '00:00.00', pauseTime ?? '');
  await page.screenshot({ path: path.join(SHOTS, 'ui-pause.png') });

  // Controls from the pause screen.
  await page.click('#btn-pause-controls');
  record('controls open from pause', await visible('#controls'));
  await page.click('#btn-controls-close');
  record('controls close back to pause', (await visible('#pause')) && !(await visible('#controls')));

  // Resume.
  await page.click('#btn-resume');
  await sleep(250);
  record('resume returns to play', await page.evaluate(() => window.__parkour.state().phase === 'playing'));
  record('pause screen hides after resume', !(await visible('#pause')));

  // Restart checkpoint via pause.
  await sleep(400);
  await page.evaluate(() =>
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true })),
  );
  await sleep(250);
  await page.click('#btn-checkpoint');
  await sleep(250);
  const afterCpRestart = await page.evaluate(() => window.__parkour.state());
  record(
    'restart checkpoint returns to spawn when no checkpoint reached',
    afterCpRestart.phase === 'playing' && Math.abs(afterCpRestart.player.z - 68) < 0.3,
    `phase=${afterCpRestart.phase} z=${afterCpRestart.player.z.toFixed(1)}`,
  );

  // Restart level via pause.
  await page.evaluate(() =>
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true })),
  );
  await sleep(250);
  await page.click('#btn-restart');
  await sleep(250);
  const afterRestart = await page.evaluate(() => window.__parkour.state());
  record(
    'restart level resets timer and position',
    afterRestart.phase === 'playing' && afterRestart.time < 1 && Math.abs(afterRestart.player.z - 68) < 0.3,
    `time=${afterRestart.time.toFixed(2)} z=${afterRestart.player.z.toFixed(1)}`,
  );

  // Quit to menu.
  await page.evaluate(() =>
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true })),
  );
  await sleep(250);
  await page.click('#btn-quit');
  await sleep(300);
  record('quit returns to the main menu', await page.evaluate(() => window.__parkour.state().phase === 'menu'));
  record('menu is visible after quit', await visible('#menu'));
  record('HUD hides after quit', !(await visible('#hud')));

  // Start again, finish the run via the deterministic API, check the finish screen.
  await page.click('#btn-start');
  await page.waitForFunction(() => window.__parkour?.state().phase === 'playing', { timeout: 10000 });
  await page.evaluate(() => {
    const p = window.__parkour;
    p.teleport(84, 22.22, -154, 0);
    p.setInput({ forward: true, sprint: true });
    p.advance(1.6);
    p.releaseAll();
  });
  await page.waitForFunction(() => window.__parkour?.state().phase === 'complete', { timeout: 5000 });
  await sleep(700);
  record('finish screen appears', await visible('#finish'));
  record('HUD hides at finish', !(await visible('#hud')));
  const finishTime = await page.locator('#finish-time').textContent();
  const finishBest = await page.locator('#finish-best').textContent();
  record('finish shows a time and best time', !!finishTime && !!finishBest, `${finishTime} / ${finishBest}`);
  await page.screenshot({ path: path.join(SHOTS, 'ui-finish.png') });

  // Best time saved locally.
  const savedBest = await page.evaluate(() => localStorage.getItem('rooftop-flow.best.v1'));
  record('best time saved locally', !!savedBest, savedBest ?? '');

  // Run it again.
  await page.click('#btn-again');
  await sleep(300);
  const again = await page.evaluate(() => window.__parkour.state());
  record(
    'run it again restarts at the spawn',
    again.phase === 'playing' && Math.abs(again.player.z - 68) < 0.3 && again.checkpoint === 0,
    `phase=${again.phase} z=${again.player.z.toFixed(1)}`,
  );

  // Finish again and return to the menu.
  await page.evaluate(() => {
    const p = window.__parkour;
    p.teleport(84, 22.22, -154, 0);
    p.setInput({ forward: true, sprint: true });
    p.advance(1.6);
    p.releaseAll();
  });
  await page.waitForFunction(() => window.__parkour?.state().phase === 'complete', { timeout: 5000 });
  await sleep(500);
  await page.click('#btn-finish-menu');
  await sleep(300);
  record('finish main menu returns to menu', await page.evaluate(() => window.__parkour.state().phase === 'menu'));
  record('best time appears on the menu', (await page.locator('#menu-best').textContent())?.startsWith('BEST'));

  // Settings survived and were applied without errors.
  const pointer = await page.evaluate(() => document.pointerLockElement === document.getElementById('game'));
  record('pointer lock remained simulated', pointer);
  record('no runtime errors', errors.length === 0, errors.join(' | '));

  console.log(`\nSummary: ${results.filter((r) => r.ok).length}/${results.length} passed`);
  await browser.close();
  if (results.some((r) => !r.ok)) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
