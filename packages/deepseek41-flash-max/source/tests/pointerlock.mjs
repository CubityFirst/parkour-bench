/**
 * Verifies the real (non-test-mode) pointer-lock pause path using the same
 * pre-navigation pointer lock simulation. Headless only; no real input or focus.
 */
import { chromium } from 'playwright-core';

const CHROME =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const INIT_SCRIPT = `
(() => {
  const gameCanvas = () => document.getElementById('game');
  let fakeLocked = false;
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

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await sleep(1300);
record('menu is visible in normal mode', await page.locator('#menu').isVisible());
record('pointer starts unlocked', await page.evaluate(() => document.pointerLockElement === null));

await page.click('#btn-start');
await sleep(600);
record('start begins gameplay', await page.evaluate(() => !document.getElementById('menu')?.offsetParent));
record(
  'pointer lock is acquired through the real path',
  await page.evaluate(() => document.pointerLockElement === document.getElementById('game')),
);
record('pause is not shown while locked', !(await page.locator('#pause').isVisible()));

// Simulate losing pointer lock (as Escape would do).
await page.evaluate(() => document.exitPointerLock());
await sleep(500);
record('losing pointer lock pauses the run', await page.locator('#pause').isVisible());

// Resume must re-request the lock.
await page.click('#btn-resume');
await sleep(500);
record('resume hides the pause screen', !(await page.locator('#pause').isVisible()));
record(
  'resume reacquires pointer lock',
  await page.evaluate(() => document.pointerLockElement === document.getElementById('game')),
);
record('no runtime errors', errors.length === 0, errors.join(' | '));

console.log(`\nSummary: ${results.filter((r) => r.ok).length}/${results.length} passed`);
await browser.close();
if (results.some((r) => !r.ok)) process.exitCode = 1;
