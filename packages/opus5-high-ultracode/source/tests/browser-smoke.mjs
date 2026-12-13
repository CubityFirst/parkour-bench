/**
 * Head-less browser smoke test for ROOFTOP FLOW.
 *
 * Deliberately dependency-free: it serves `dist/` from a tiny node http server
 * and drives Chrome over the DevTools Protocol using node's built-in WebSocket.
 *
 * Safety properties required by the test policy:
 *   - Chrome runs with `--headless=new`, so it never takes desktop focus.
 *   - No real mouse or keyboard input is generated. Keys are delivered as
 *     synthetic DOM KeyboardEvents from inside the page.
 *   - Pointer lock is SIMULATED by a script injected before navigation.
 *   - Fullscreen and the Keyboard Lock API are stubbed out / removed.
 *
 * Usage:  npm run build && node tests/browser-smoke.mjs [--keep-shots]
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
const SHOT_DIR = join(ROOT, 'tests', 'screenshots');
const PORT = 5391;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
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

/* ------------------------------------------------------------------ server */

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let p = decodeURIComponent(url.pathname);
      if (p === '/' || p === '') p = '/index.html';
      const file = join(DIST, p.replace(/^\/+/, ''));
      if (!file.startsWith(DIST)) {
        res.writeHead(403).end('forbidden');
        return;
      }
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((ok) => server.listen(PORT, '127.0.0.1', () => ok(server)));
}

/* ------------------------------------------------------------------ chrome */

function findChrome() {
  for (const c of CHROME_CANDIDATES) if (existsSync(c)) return c;
  return null;
}

async function launchChrome(userDataDir) {
  const bin = findChrome();
  if (!bin) throw new Error('No Chrome/Chromium binary found; cannot run browser tests.');
  const proc = spawn(
    bin,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-sync',
      '--mute-audio',
      '--window-size=960,540',
      // Prefer the real GPU; Chrome falls back to SwiftShader on its own when
      // there is none. --enable-unsafe-swiftshader keeps that fallback allowed.
      '--ignore-gpu-blocklist',
      '--enable-gpu-rasterization',
      '--enable-unsafe-swiftshader',
      '--disable-dev-shm-usage',
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );

  const wsUrl = await new Promise((ok, fail) => {
    let buf = '';
    const timer = setTimeout(() => fail(new Error('Chrome did not report a DevTools endpoint')), 30000);
    proc.stderr.on('data', (d) => {
      buf += String(d);
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) {
        clearTimeout(timer);
        ok(m[1]);
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      fail(new Error(`Chrome exited early (${code}): ${buf.slice(-400)}`));
    });
  });

  return { proc, wsUrl };
}

/* --------------------------------------------------------------------- cdp */

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = [];
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { ok, fail } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) fail(new Error(`${msg.error.message} (${JSON.stringify(msg.params ?? {})})`));
        else ok(msg.result);
      } else if (msg.method) {
        for (const l of this.listeners) l(msg);
      }
    });
  }

  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((ok, fail) => {
      ws.addEventListener('open', ok, { once: true });
      ws.addEventListener('error', () => fail(new Error(`cannot connect to ${url}`)), { once: true });
    });
    return new CDP(ws);
  }

  on(fn) {
    this.listeners.push(fn);
  }

  send(method, params = {}, sessionId) {
    const id = ++this.id;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    this.ws.send(JSON.stringify(payload));
    return new Promise((ok, fail) => {
      this.pending.set(id, { ok, fail });
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          fail(new Error(`CDP timeout: ${method}`));
        }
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

/* ------------------------------------------------------------------- suite */

const results = [];
let failures = 0;

function check(name, pass, detail = '') {
  results.push({ name, pass, detail });
  if (!pass) failures++;
  const mark = pass ? 'PASS' : 'FAIL';
  console.log(`  [${mark}] ${name}${detail ? ` - ${detail}` : ''}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Injected into every document BEFORE any page script runs.
 * Simulates pointer lock and neutralises fullscreen / keyboard lock.
 */
const PRELUDE = `
(() => {
  let locked = null;
  Object.defineProperty(document, 'pointerLockElement', {
    configurable: true,
    get: () => locked,
  });
  Element.prototype.requestPointerLock = function () {
    locked = this;
    document.dispatchEvent(new Event('pointerlockchange'));
    return Promise.resolve();
  };
  document.exitPointerLock = function () {
    locked = null;
    document.dispatchEvent(new Event('pointerlockchange'));
  };
  // Make absolutely sure the game cannot grab the desktop.
  Element.prototype.requestFullscreen = function () { return Promise.reject(new Error('disabled')); };
  document.exitFullscreen = function () { return Promise.resolve(); };
  try {
    Object.defineProperty(navigator, 'keyboard', { configurable: true, get: () => undefined });
  } catch (e) { /* ignore */ }

  window.__TEST_LOG__ = { errors: [], warnings: [] };
  window.addEventListener('error', (e) => {
    window.__TEST_LOG__.errors.push(String(e.message || e.error));
  });
  window.addEventListener('unhandledrejection', (e) => {
    window.__TEST_LOG__.errors.push('unhandledrejection: ' + String(e.reason));
  });
  const realError = console.error.bind(console);
  console.error = (...a) => { window.__TEST_LOG__.errors.push(a.map(String).join(' ')); realError(...a); };
  const realWarn = console.warn.bind(console);
  console.warn = (...a) => { window.__TEST_LOG__.warnings.push(a.map(String).join(' ')); realWarn(...a); };
})();
`;

async function run() {
  if (!existsSync(DIST)) {
    console.error('dist/ not found. Run `npm run build` first.');
    process.exit(2);
  }
  await mkdir(SHOT_DIR, { recursive: true });

  const server = await startServer();
  const userDataDir = join(os.tmpdir(), `rooftop-flow-cdp-${process.pid}`);
  const { proc, wsUrl } = await launchChrome(userDataDir);
  const browser = await CDP.connect(wsUrl);

  let sessionId;
  try {
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
    ({ sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true }));

    const S = (method, params) => browser.send(method, params, sessionId);

    await S('Page.enable');
    await S('Runtime.enable');
    await S('Log.enable');
    await S('Page.addScriptToEvaluateOnNewDocument', { source: PRELUDE });
    await S('Emulation.setDeviceMetricsOverride', {
      width: 960,
      height: 540,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const evaluate = async (expr, awaitPromise = false) => {
      const r = await S('Runtime.evaluate', {
        expression: expr,
        returnByValue: true,
        awaitPromise,
      });
      if (r.exceptionDetails) {
        throw new Error(
          `page exception: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`,
        );
      }
      return r.result.value;
    };

    const shot = async (name) => {
      const { data } = await S('Page.captureScreenshot', { format: 'png' });
      await writeFile(join(SHOT_DIR, `${name}.png`), Buffer.from(data, 'base64'));
    };

    console.log('\n== boot ==');
    await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html` });
    await sleep(1200);
    // Give WebGL + the procedural world generation time on software rendering.
    for (let i = 0; i < 40; i++) {
      const ready = await evaluate('!!window.__ROOFTOP_FLOW__');
      if (ready) break;
      await sleep(500);
    }

    check('debug API is exposed', await evaluate('!!window.__ROOFTOP_FLOW__'));
    check(
      'canvas created',
      await evaluate('!!document.querySelector("#app canvas")'),
    );
    check('menu is on screen', await evaluate('!!document.querySelector("[data-testid=menu-root]")'));
    check(
      'start button exists',
      await evaluate('!!document.querySelector("[data-testid=start-button]")'),
    );

    let errors = await evaluate('window.__TEST_LOG__.errors.slice()');
    check('no console errors on boot', errors.length === 0, errors.slice(0, 3).join(' | '));
    await shot('01-menu');

    console.log('\n== start run ==');
    await evaluate('document.querySelector("[data-testid=start-button]").click()');
    await sleep(600);
    check('phase is playing', (await evaluate('window.__ROOFTOP_FLOW__.phase')) === 'playing');

    const spawnState = await evaluate('window.__ROOFTOP_FLOW__.state()');
    check(
      'player spawns on solid ground',
      spawnState.grounded === true || Math.abs(spawnState.vy) < 1,
      `grounded=${spawnState.grounded} y=${spawnState.y.toFixed(2)} vy=${spawnState.vy.toFixed(2)}`,
    );
    await shot('02-spawn');

    const gpu = await evaluate('window.__ROOFTOP_FLOW__.gpu()');
    console.log(`  (webgl renderer: ${gpu})`);

    console.log('\n== sprint ==');
    const before = await evaluate('window.__ROOFTOP_FLOW__.state()');
    await evaluate(
      'window.__ROOFTOP_FLOW__.setYaw(0);' +
        'window.__ROOFTOP_FLOW__.key("KeyW", true);' +
        'window.__ROOFTOP_FLOW__.key("ShiftLeft", true);' +
        'window.__ROOFTOP_FLOW__.step(1.8);',
    );
    const sprinting = await evaluate('window.__ROOFTOP_FLOW__.state()');
    check(
      'sprinting reaches top speed',
      sprinting.speed > 8.5,
      `speed=${sprinting.speed.toFixed(2)} m/s`,
    );
    check(
      'player actually moved along +X',
      sprinting.x - before.x > 8,
      `dx=${(sprinting.x - before.x).toFixed(2)} m`,
    );
    await shot('03-sprint');

    console.log('\n== jump ==');
    const preJump = await evaluate('window.__ROOFTOP_FLOW__.state()');
    await evaluate('window.__ROOFTOP_FLOW__.key("Space", true); window.__ROOFTOP_FLOW__.step(0.15);');
    const midJump = await evaluate('window.__ROOFTOP_FLOW__.state()');
    check('jump produces upward velocity', midJump.vy > 2, `vy=${midJump.vy.toFixed(2)}`);
    check('jump lifts the player', midJump.y > preJump.y + 0.2, `dy=${(midJump.y - preJump.y).toFixed(2)}`);
    await evaluate(
      'window.__ROOFTOP_FLOW__.key("Space", false); window.__ROOFTOP_FLOW__.step(1.4);',
    );
    const landed = await evaluate('window.__ROOFTOP_FLOW__.state()');
    check('player lands again', landed.grounded === true, `mode=${landed.mode} y=${landed.y.toFixed(2)}`);

    console.log('\n== slide ==');
    await evaluate('window.__ROOFTOP_FLOW__.key("ControlLeft", true); window.__ROOFTOP_FLOW__.step(0.25);');
    const sliding = await evaluate('window.__ROOFTOP_FLOW__.state()');
    check('slide changes stance', sliding.stance === 'slide', `stance=${sliding.stance}`);
    check('slide lowers the camera', sliding.eyeHeight < 1.2, `eye=${sliding.eyeHeight.toFixed(2)}`);
    await shot('04-slide');
    await evaluate('window.__ROOFTOP_FLOW__.key("ControlLeft", false); window.__ROOFTOP_FLOW__.step(0.9);');
    const stood = await evaluate('window.__ROOFTOP_FLOW__.state()');
    check('player stands back up', stood.stance === 'stand', `stance=${stood.stance}`);

    await evaluate(
      'window.__ROOFTOP_FLOW__.key("KeyW", false); window.__ROOFTOP_FLOW__.key("ShiftLeft", false);' +
        'window.__ROOFTOP_FLOW__.step(0.4);',
    );

    console.log('\n== look and strafe handedness ==');
    // Regression guard. Forward is (cos yaw, sin yaw) and camera.rotation.y is
    // -(yaw + PI/2), which puts +Z on the RIGHT of the screen. So turning right
    // must INCREASE yaw, and the right-strafe key must move the player toward
    // +Z. Both of these were inverted at one point, and nothing else in the
    // suite notices: the physics is perfectly self-consistent either way.
    const spawn0 = (await evaluate('window.__ROOFTOP_FLOW__.checkpointSpawns()'))[0];
    await evaluate(
      `(() => { const g = window.__ROOFTOP_FLOW__;` +
        ` g.teleport(${spawn0.x}, ${spawn0.y}, ${spawn0.z}); g.setLook(0, 0); g.step(0.2); })()`,
    );
    await sleep(200);
    const yawBefore = (await evaluate('window.__ROOFTOP_FLOW__.state()')).yaw;
    await evaluate(
      'window.dispatchEvent(new MouseEvent("mousemove", { movementX: 140, movementY: 0 }))',
    );
    await sleep(250);
    const yawAfter = (await evaluate('window.__ROOFTOP_FLOW__.state()')).yaw;
    check(
      'mouse right turns right',
      yawAfter > yawBefore + 0.02,
      `yaw ${yawBefore.toFixed(3)} -> ${yawAfter.toFixed(3)} (must increase)`,
    );

    const strafed = await evaluate(
      `(() => { const g = window.__ROOFTOP_FLOW__;` +
        ` g.teleport(${spawn0.x}, ${spawn0.y}, ${spawn0.z}); g.setLook(0, 0);` +
        ` g.key("KeyD", true); g.step(0.6); g.key("KeyD", false);` +
        ` const s = g.state(); g.step(0.2); return s; })()`,
    );
    check(
      'strafe right moves toward +Z',
      strafed.z > spawn0.z + 0.8,
      `z ${spawn0.z.toFixed(2)} -> ${strafed.z.toFixed(2)}`,
    );
    const strafedL = await evaluate(
      `(() => { const g = window.__ROOFTOP_FLOW__;` +
        ` g.teleport(${spawn0.x}, ${spawn0.y}, ${spawn0.z}); g.setLook(0, 0);` +
        ` g.key("KeyA", true); g.step(0.6); g.key("KeyA", false);` +
        ` const s = g.state(); g.step(0.2); return s; })()`,
    );
    check(
      'strafe left moves toward -Z',
      strafedL.z < spawn0.z - 0.8,
      `z ${spawn0.z.toFixed(2)} -> ${strafedL.z.toFixed(2)}`,
    );

    console.log('\n== every checkpoint is standable ==');
    const cpReport = await evaluate(
      `(async () => {
         const g = window.__ROOFTOP_FLOW__;
         const out = [];
         for (const cp of g.checkpointSpawns()) {
           g.teleport(cp.x, cp.y, cp.z);
           g.step(0.5);
           const s = g.state();
           out.push({ name: cp.name, grounded: s.grounded, dy: +(s.y - cp.y).toFixed(2), y: +s.y.toFixed(2) });
         }
         return out;
       })()`,
      true,
    );
    for (const cp of cpReport) {
      check(
        `checkpoint "${cp.name}" lands on solid roof`,
        cp.grounded === true && Math.abs(cp.dy) < 3.5,
        `grounded=${cp.grounded} drop=${cp.dy} m`,
      );
    }

    console.log('\n== performance ==');
    const fps = await evaluate(
      `(async () => {
        let n = 0; const t0 = performance.now();
        await new Promise((ok) => {
          const tick = () => { n++; if (performance.now() - t0 > 3000) ok(); else requestAnimationFrame(tick); };
          requestAnimationFrame(tick);
        });
        return n / ((performance.now() - t0) / 1000);
      })()`,
      true,
    );
    const software = /swiftshader|llvmpipe|software/i.test(gpu);
    check(
      software ? 'renders frames continuously (software GL)' : 'holds 60 fps',
      software ? fps > 0.5 : fps > 55,
      `${fps.toFixed(1)} fps on ${gpu}`,
    );
    const info = await evaluate('window.__ROOFTOP_FLOW__.rendererInfo()');
    check('draw calls are modest', info.calls < 400, `${info.calls} draw calls, ${info.triangles} tris`);

    console.log('\n== pause / resume ==');
    await evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape" }))');
    await sleep(400);
    check('escape pauses', (await evaluate('window.__ROOFTOP_FLOW__.phase')) === 'paused');
    await shot('05-pause');
    await evaluate('document.querySelector("[data-testid=resume-button]").click()');
    await sleep(400);
    check('resume returns to play', (await evaluate('window.__ROOFTOP_FLOW__.phase')) === 'playing');

    console.log('\n== respawn ==');
    await evaluate('window.__ROOFTOP_FLOW__.teleport(20, -500, 0); window.__ROOFTOP_FLOW__.step(0.3);');
    const respawned = await evaluate('window.__ROOFTOP_FLOW__.state()');
    check('falling respawns at a checkpoint', respawned.y > -100, `y=${respawned.y.toFixed(1)}`);

    console.log('\n== finish ==');
    const finished = await evaluate(
      `(async () => {
         const g = window.__ROOFTOP_FLOW__;
         const f = g.finishPoint();
         g.teleport(f.x, f.y + 0.5, f.z);
         g.step(0.3);
         await new Promise((r) => setTimeout(r, 400));
         return g.phase;
       })()`,
      true,
    );
    check('crossing the finish ends the run', finished === 'finished', `phase=${finished}`);
    check(
      'finish screen shown',
      await evaluate('!!document.querySelector("[data-testid=finish-screen]")'),
    );
    check(
      'best time is persisted',
      await evaluate('!!localStorage.getItem("rooftopflow.best.v1")'),
    );
    await shot('06-finish');

    console.log('\n== error log ==');
    errors = await evaluate('window.__TEST_LOG__.errors.slice()');
    check('no runtime errors during play', errors.length === 0, errors.slice(0, 4).join(' | '));
    const warnings = await evaluate('window.__TEST_LOG__.warnings.slice()');
    if (warnings.length) console.log(`  (warnings: ${warnings.slice(0, 4).join(' | ')})`);
  } finally {
    browser.close();
    proc.kill();
    server.close();
    await sleep(300);
    await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }

  console.log(`\n${results.length - failures}/${results.length} checks passed.`);
  if (process.argv.includes('--keep-shots')) console.log(`Screenshots: ${SHOT_DIR}`);
  process.exit(failures ? 1 : 0);
}

run().catch((err) => {
  console.error('\nTest harness error:', err);
  process.exit(2);
});
