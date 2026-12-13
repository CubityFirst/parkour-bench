/**
 * Screenshot tool for ROOFTOP FLOW.
 *
 * Builds nothing - run `npm run build` first - then serves `dist/`, drives
 * head-less Chrome over CDP, teleports the player to a set of named vantage
 * points and writes a PNG for each. Used to iterate on the art direction
 * against `reference/`.
 *
 * Same safety properties as tests/browser-smoke.mjs: `--headless=new`, no real
 * input, pointer lock simulated before navigation, fullscreen/keyboard-lock
 * stubbed out.
 *
 * Usage:
 *   node tests/shot.mjs                        all views at 1280x720
 *   node tests/shot.mjs --width 1920 --height 1080
 *   node tests/shot.mjs --view wallrun,finish  only some views
 *   node tests/shot.mjs --out tests/shots-b    write somewhere else
 *   node tests/shot.mjs --menu                 also capture the menu screens
 */

import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const DIST = join(ROOT, 'dist');


const argv = process.argv.slice(2);
const arg = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : dflt;
};
const WIDTH = Number(arg('width', 1280));
const HEIGHT = Number(arg('height', 720));
const OUT = resolve(ROOT, arg('out', 'tests/shots'));
const ONLY = arg('view', '').split(',').filter(Boolean);
const WANT_MENU = argv.includes('--menu');
// Distinct ports let two screenshot runs coexist (e.g. two agents iterating).
const PORT = Number(arg('port', 5393));

/**
 * Vantage points along the route. `y` is the FEET height; the camera sits at
 * eye height above it. pitch is in radians, negative looks down.
 */
const VIEWS = [
  { name: 'start', x: 3, y: 44, z: 0, yaw: 0, pitch: -0.04 },
  { name: 'tutorial-vault', x: 9, y: 44, z: 0, yaw: 0, pitch: -0.1 },
  { name: 'tutorial-duct', x: 36, y: 44, z: 0, yaw: 0, pitch: -0.05 },
  { name: 'jumps', x: 58, y: 44, z: 0, yaw: 0, pitch: -0.06 },
  { name: 'jumps-edge', x: 96, y: 42, z: 0, yaw: 0, pitch: -0.12 },
  { name: 'gauntlet', x: 158, y: 38, z: 0, yaw: 0, pitch: -0.05 },
  { name: 'wallrun', x: 212, y: 38, z: 0, yaw: 0, pitch: -0.03 },
  { name: 'wallrun-side', x: 218, y: 38, z: -4, yaw: 0.5, pitch: 0.0 },
  { name: 'combination', x: 280, y: 37, z: 0, yaw: 0, pitch: -0.05 },
  { name: 'mantle-ledge', x: 316, y: 37, z: 0, yaw: 0, pitch: -0.02 },
  { name: 'final', x: 386, y: 36.5, z: 0, yaw: 0, pitch: -0.05 },
  { name: 'finish', x: 416, y: 36.5, z: 0, yaw: 0, pitch: -0.02 },
  // Character + skyline framing, not route framing.
  { name: 'skyline', x: 60, y: 44, z: 0, yaw: 1.45, pitch: 0.06 },
  { name: 'look-down', x: 60, y: 44, z: 0, yaw: 0, pitch: -0.95 },
  { name: 'sun-side', x: 160, y: 38, z: 0, yaw: -1.2, pitch: 0.1 },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  join(os.homedir(), 'AppData/Local/Google/Chrome/Application/chrome.exe'),
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

const PRELUDE = `
(() => {
  let locked = null;
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => locked });
  Element.prototype.requestPointerLock = function () {
    locked = this; document.dispatchEvent(new Event('pointerlockchange')); return Promise.resolve();
  };
  document.exitPointerLock = function () {
    locked = null; document.dispatchEvent(new Event('pointerlockchange'));
  };
  Element.prototype.requestFullscreen = function () { return Promise.reject(new Error('disabled')); };
  try { Object.defineProperty(navigator, 'keyboard', { configurable: true, get: () => undefined }); } catch (e) {}
  window.__ERR__ = [];
  window.addEventListener('error', (e) => window.__ERR__.push(String(e.message)));
})();
`;

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = join(DIST, (p === '/' ? '/index.html' : p).replace(/^\/+/, ''));
      if (!file.startsWith(DIST)) return void res.writeHead(403).end();
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((ok) => server.listen(PORT, '127.0.0.1', () => ok(server)));
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { ok, fail } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? fail(new Error(m.error.message)) : ok(m.result);
      }
    });
  }
  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((ok, fail) => {
      ws.addEventListener('open', ok, { once: true });
      ws.addEventListener('error', () => fail(new Error('ws failed')), { once: true });
    });
    return new CDP(ws);
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    this.ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }));
    return new Promise((ok, fail) => {
      this.pending.set(id, { ok, fail });
      setTimeout(() => {
        if (this.pending.delete(id)) fail(new Error(`CDP timeout: ${method}`));
      }, 60000);
    });
  }
  close() {
    try {
      this.ws.close();
    } catch {
      /* ignore */
    }
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  if (!existsSync(DIST)) {
    console.error('dist/ not found - run `npm run build` first.');
    process.exit(2);
  }
  await mkdir(OUT, { recursive: true });

  const bin = CHROME_CANDIDATES.find((c) => existsSync(c));
  if (!bin) throw new Error('No Chrome/Chromium found.');

  const server = await startServer();
  const userDataDir = join(os.tmpdir(), `rooftop-flow-shot-${process.pid}`);
  const proc = spawn(
    bin,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--mute-audio',
      '--hide-scrollbars',
      `--window-size=${WIDTH},${HEIGHT}`,
      '--ignore-gpu-blocklist',
      '--enable-unsafe-swiftshader',
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );

  const wsUrl = await new Promise((ok, fail) => {
    let buf = '';
    const t = setTimeout(() => fail(new Error('no DevTools endpoint')), 30000);
    proc.stderr.on('data', (d) => {
      buf += String(d);
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) {
        clearTimeout(t);
        ok(m[1]);
      }
    });
  });

  const browser = await CDP.connect(wsUrl);
  try {
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
    const S = (m, p) => browser.send(m, p, sessionId);

    await S('Page.enable');
    await S('Runtime.enable');
    await S('Page.addScriptToEvaluateOnNewDocument', { source: PRELUDE });
    await S('Emulation.setDeviceMetricsOverride', {
      width: WIDTH,
      height: HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const evaluate = async (expr) => {
      const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    const shot = async (name) => {
      const { data } = await S('Page.captureScreenshot', { format: 'png' });
      await writeFile(join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
      console.log(`  wrote ${name}.png`);
    };

    await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
    for (let i = 0; i < 60; i++) {
      if (await evaluate('!!window.__ROOFTOP_FLOW__')) break;
      await sleep(400);
    }
    if (!(await evaluate('!!window.__ROOFTOP_FLOW__'))) throw new Error('game never booted');
    await sleep(900);

    if (WANT_MENU) {
      await shot('menu-main');
      await evaluate('document.querySelector("[data-testid=start-button]").click()');
      await sleep(500);
      await evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape" }))');
      await sleep(400);
      await shot('menu-pause');
      await evaluate('document.querySelector("[data-testid=resume-button]").click()');
      await sleep(400);
    } else {
      await evaluate('document.querySelector("[data-testid=start-button]").click()');
      await sleep(600);
    }

    const views = ONLY.length ? VIEWS.filter((v) => ONLY.includes(v.name)) : VIEWS;
    for (const v of views) {
      await evaluate(
        `(() => { const g = window.__ROOFTOP_FLOW__;
           g.teleport(${v.x}, ${v.y}, ${v.z});
           g.setLook(${v.yaw}, ${v.pitch});
           g.step(0.12);
         })()`,
      );
      // A few real frames so damped camera values and the sky settle.
      await sleep(400);
      await evaluate(`window.__ROOFTOP_FLOW__.setLook(${v.yaw}, ${v.pitch})`);
      await sleep(250);
      await shot(v.name);
    }

    if (WANT_MENU) {
      const f = await evaluate('JSON.stringify(window.__ROOFTOP_FLOW__.finishPoint())');
      const p = JSON.parse(f);
      await evaluate(
        `(() => { const g = window.__ROOFTOP_FLOW__; g.teleport(${p.x}, ${p.y + 0.5}, ${p.z}); g.step(0.3); })()`,
      );
      await sleep(700);
      await shot('menu-finish');
    }

    const errs = await evaluate('window.__ERR__.slice()');
    if (errs.length) console.log('  page errors:', errs.slice(0, 5).join(' | '));
  } finally {
    browser.close();
    proc.kill();
    server.close();
    await sleep(250);
    await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }
  console.log(`\nScreenshots in ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
