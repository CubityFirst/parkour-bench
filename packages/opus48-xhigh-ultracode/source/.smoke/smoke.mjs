// Isolated headless render smoke test.
// - No desktop focus, no real mouse/keyboard: headless Chrome only.
// - Pointer lock + fullscreen stubbed BEFORE navigation (per test constraint).
// Usage: node smoke.mjs <baseUrl> <outDir>
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';

const BASE = process.argv[2] || 'http://127.0.0.1:5190/';
const OUT = process.argv[3] || '.';
const CHROME = process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';

const errors = [];
const logs = [];

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'shell',
  args: [
    '--headless=new',
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--window-size=1280,720',
  ],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });

  // Simulate pointer lock being granted and neutralise fullscreen/keyboard lock
  // BEFORE any game script runs.
  await page.evaluateOnNewDocument(() => {
    Element.prototype.requestPointerLock = function () { /* simulated no-op */ };
    Document.prototype.exitPointerLock = function () { /* simulated no-op */ };
    Element.prototype.requestFullscreen = function () { return Promise.resolve(); };
    if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock = () => Promise.resolve();
  });

  page.on('console', async (m) => {
    const t = m.type();
    let text = m.text();
    if (t === 'error') {
      try {
        const parts = await Promise.all(
          m.args().map((a) => a.evaluate((x) => (x && x.stack) ? x.stack : String(x)).catch(() => '')),
        );
        const joined = parts.filter(Boolean).join(' | ');
        if (joined) text = joined;
      } catch { /* ignore */ }
      errors.push(`console.error: ${text}`);
    }
    logs.push(`[${t}] ${text}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.stack || e.message}`));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`);
  });

  await page.goto(BASE, { waitUntil: 'load', timeout: 30000 });
  await page.waitForSelector('canvas', { timeout: 15000 });
  await new Promise((r) => setTimeout(r, 2500)); // let the scene + env map build

  // menu screenshot
  await page.screenshot({ path: `${OUT}/01-menu.png` });

  // Start the run (real in-game button, synthetic click in headless).
  const started = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const start = btns.find((b) => /start/i.test(b.textContent || ''));
    if (start) { start.click(); return true; }
    return false;
  });
  await new Promise((r) => setTimeout(r, 1500));
  await page.screenshot({ path: `${OUT}/02-gameplay.png` });

  // Drive a short burst of movement to exercise the real loop (synthetic keys).
  await page.focus('canvas').catch(() => {});
  for (const k of ['KeyW', 'ShiftLeft']) await page.keyboard.down(k);
  await new Promise((r) => setTimeout(r, 1200));
  await page.keyboard.down('Space');
  await new Promise((r) => setTimeout(r, 120));
  await page.keyboard.up('Space');
  await new Promise((r) => setTimeout(r, 800));
  for (const k of ['KeyW', 'ShiftLeft']) await page.keyboard.up(k);
  await page.screenshot({ path: `${OUT}/03-running.png` });

  // Report runtime state pulled from the page.
  const diag = await page.evaluate(() => ({
    canvasW: document.querySelector('canvas')?.width,
    canvasH: document.querySelector('canvas')?.height,
    hudVisible: !document.getElementById('hud')?.classList.contains('hidden'),
    timer: document.querySelector('.timer')?.textContent,
    speed: document.querySelector('.speed')?.textContent,
  }));

  const summary = { started, diag, errorCount: errors.length, errors, logCount: logs.length };
  writeFileSync(`${OUT}/report.json`, JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
} finally {
  await browser.close();
}

if (errors.length) {
  console.error(`\nSMOKE FAILED with ${errors.length} error(s)`);
  throw new Error('smoke errors');
} else {
  console.log('\nSMOKE OK');
}
