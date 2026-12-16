/**
 * Focused visual diagnostics: body view visibility + collision blocking.
 * Same isolation rules as headless.mjs: headless, simulated pointer lock,
 * fullscreen/keyboard lock disabled. Run: node tests/probe.mjs
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 5199;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(process.execPath, [path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(PORT), '--strictPort'], {
  cwd: ROOT,
  stdio: ['ignore', 'pipe', 'pipe'],
});
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(`http://localhost:${PORT}/`)).ok) break;
  } catch {}
  await sleep(250);
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-size=640,360', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
  defaultViewport: { width: 640, height: 360 },
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', String(e)));
await page.evaluateOnNewDocument(() => {
  let lockedEl = null;
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => lockedEl });
  Element.prototype.requestPointerLock = function () {
    lockedEl = this;
    setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
    return Promise.resolve();
  };
  document.exitPointerLock = () => {
    lockedEl = null;
    setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
  };
  Element.prototype.requestFullscreen = () => Promise.resolve();
  if (navigator.keyboard) navigator.keyboard.lock = () => Promise.resolve();
});
await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle0' });
await page.waitForFunction('window.__ROOFTOP_FLOW__');
await page.click('#btn-start');
await sleep(400);

const st = () =>
  page.evaluate(() => {
    const a = window.__ROOFTOP_FLOW__;
    return { s: a.playerState, z: +a.pos.z.toFixed(2), x: +a.x.toFixed(2), y: +a.pos.y.toFixed(2), h: +a.height.toFixed(2), sp: +a.speed.toFixed(1) };
  });

await page.evaluate(() => window.__ROOFTOP_FLOW__.teleport(0, 31, 68.5, Math.PI));
await page.keyboard.down('w');
await page.keyboard.down('Shift');
for (let i = 0; i < 40; i++) {
  const q = await st();
  if (q.sp > 8 && q.z < 72) break;
  await sleep(30);
}
await page.screenshot({ path: path.join(ROOT, 'tests', 'shots', 'probe-sprint.png') });
console.log('moving:', JSON.stringify(await st()), await page.evaluate(() => window.__ROOFTOP_FLOW__.bodyInfo()));

await page.evaluate(() => document.dispatchEvent(new MouseEvent('mousemove', { movementX: 0, movementY: 300 })));
await sleep(150);
await page.screenshot({ path: path.join(ROOT, 'tests', 'shots', 'probe-lookdown.png') });
await page.evaluate(() => document.dispatchEvent(new MouseEvent('mousemove', { movementX: 0, movementY: -300 })));

for (let i = 0; i < 16; i++) {
  console.log(i, JSON.stringify(await st()));
  await sleep(120);
}
console.log('pushes:', JSON.stringify(await page.evaluate(() => window.__ROOFTOP_FLOW__.pushes())));

await browser.close();
server.kill();
process.exit(0);
