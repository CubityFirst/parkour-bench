/**
 * Headless browser smoke test.
 *
 * Verifies the built game boots, starts, renders via WebGL (swiftshader) and
 * responds to movement input — with NO real desktop input and NO focus capture:
 *   - Pointer Lock is stubbed BEFORE navigation (never engages the real cursor).
 *   - Fullscreen and Keyboard Lock are disabled.
 *   - Movement is injected through the in-game test handle (Input.setKeyForTest),
 *     never through OS-level key/mouse events.
 *
 * Serves ./dist on a private port and drives a local Chrome via puppeteer-core.
 */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const PORT = 5219;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      try {
        let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
        if (urlPath === '/') urlPath = '/index.html';
        const filePath = path.join(DIST, urlPath);
        if (!filePath.startsWith(DIST) || !existsSync(filePath)) {
          console.log('    [404]', urlPath);
          res.writeHead(404);
          res.end('not found');
          return;
        }
        const data = await readFile(filePath);
        res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
        res.end(data);
      } catch (e) {
        res.writeHead(500);
        res.end(String(e));
      }
    });
    server.listen(PORT, () => resolve(server));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Script injected before any page script runs: neutralise focus-grabbing APIs.
const PREINJECT = `
  (() => {
    let locked = null;
    Object.defineProperty(document, 'pointerLockElement', { get: () => locked, configurable: true });
    Element.prototype.requestPointerLock = function () {
      locked = this;
      document.dispatchEvent(new Event('pointerlockchange'));
    };
    document.exitPointerLock = function () {
      locked = null;
      document.dispatchEvent(new Event('pointerlockchange'));
    };
    Element.prototype.requestFullscreen = function () { return Promise.resolve(); };
    // Disable Keyboard Lock entirely.
    try { Object.defineProperty(navigator, 'keyboard', { get: () => undefined, configurable: true }); } catch {}
  })();
`;

async function main() {
  if (!existsSync(DIST)) {
    console.error('dist/ not found — run `npm run build` first.');
    process.exit(1);
  }
  if (!existsSync(CHROME)) {
    console.error('Chrome not found at', CHROME, '— skipping browser smoke test.');
    process.exit(0); // skip rather than fail per testing constraint
  }

  const server = await startServer();
  const errors = [];
  let browser;
  let failed = 0;
  const check = (name, cond, detail = '') => {
    if (cond) console.log(`  \u2713 ${name}`);
    else { console.log(`  \u2717 ${name} ${detail}`); failed++; }
  };

  try {
    browser = await puppeteer.launch({
      executablePath: CHROME,
      headless: 'new',
      args: [
        '--headless=new',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--window-size=1280,720',
        '--mute-audio',
      ],
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    await page.evaluateOnNewDocument(PREINJECT);

    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

    console.log('\n=== ROOFTOP FLOW browser smoke test ===\n');

    await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load', timeout: 20000 });
    await page.waitForSelector('#game-canvas', { timeout: 8000 });
    await page.waitForSelector('#btn-start', { timeout: 8000 });
    await sleep(600); // let first frames render

    check('game object constructed', await page.evaluate(() => !!window.__game));

    // Start the game (synthetic DOM click — not an OS mouse event).
    await page.evaluate(() => document.getElementById('btn-start').click());
    await sleep(400);

    const phase = await page.evaluate(() => window.__game.getTestHandles().state.phase);
    check('phase is "playing" after Start', phase === 'playing', `phase=${phase}`);

    const startX = await page.evaluate(() => window.__game.getTestHandles().player.position.x);

    // Drive forward + sprint via the in-game test handle (no OS input).
    await page.evaluate(() => {
      const inp = window.__game.getTestHandles().input;
      inp.setKeyForTest('KeyW', true);
      inp.setKeyForTest('ShiftLeft', true);
    });
    await sleep(2200);
    const afterX = await page.evaluate(() => window.__game.getTestHandles().player.position.x);
    check('player sprints forward', afterX > startX + 4, `startX=${startX.toFixed(2)} afterX=${afterX.toFixed(2)}`);
    check('player stays on the roof (no fall-through)', await page.evaluate(() => window.__game.getTestHandles().player.position.y) > 30);

    // Jump edge.
    await page.evaluate(() => {
      const inp = window.__game.getTestHandles().input;
      inp.setKeyForTest('Space', true);
    });
    await sleep(120);
    await page.evaluate(() => window.__game.getTestHandles().input.setKeyForTest('Space', false));
    await sleep(500);
    check('player is airborne or grounded after jump (no crash)', await page.evaluate(() => {
      const p = window.__game.getTestHandles().player;
      return Number.isFinite(p.position.x) && Number.isFinite(p.position.y);
    }));

    // Stop moving.
    await page.evaluate(() => {
      const inp = window.__game.getTestHandles().input;
      inp.setKeyForTest('KeyW', false);
      inp.setKeyForTest('ShiftLeft', false);
    });

    check('no console errors or uncaught exceptions', errors.length === 0, errors.join(' | '));
  } catch (err) {
    console.log('  \u2717 smoke test threw', String(err));
    failed++;
  } finally {
    if (browser) await browser.close();
    server.close();
  }

  console.log(`\n=== smoke: ${failed === 0 ? 'PASS' : 'FAIL'} (${errors.length} console errors) ===\n`);
  process.exit(failed === 0 ? 0 : 1);
}

main();
