/**
 * Headless browser test for ROOFTOP FLOW.
 *
 * Testing constraints honoured here:
 *   - Chromium runs HEADLESS, so it never takes desktop focus.
 *   - No real mouse or keyboard input is ever captured: the page is driven by
 *     synthetic CDP key events and by the game's own window.__rf test hook.
 *   - Pointer lock is SIMULATED by an init script injected BEFORE navigation,
 *     so the real Pointer Lock API (which does not work headless) is never used.
 *   - requestFullscreen and navigator.keyboard.lock are stubbed out / disabled.
 *
 * Usage:
 *   node tests/browser.test.mjs            # tests the dist/ build
 *   node tests/browser.test.mjs --shots    # also writes screenshots/
 */

import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const PROJECT = resolve(HERE, '..');
const DIST = join(PROJECT, 'dist');
const SHOTS = join(PROJECT, 'screenshots');
const WANT_SHOTS = process.argv.includes('--shots');

/* ---------- locate playwright-core (local, or the bench's copy) ---------- */
const require_ = createRequire(import.meta.url);
function loadPlaywright() {
  const candidates = [
    'playwright-core',
    'G:/scripts/parkour-bench/node_modules/playwright-core',
  ];
  for (const c of candidates) {
    try {
      return require_(c);
    } catch { /* try the next one */ }
  }
  throw new Error('playwright-core not found');
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) || null;
}

/* ---------------------------- static server ---------------------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function serve(root) {
  return new Promise((resolveServer) => {
    const server = createServer(async (req, res) => {
      try {
        const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
        let rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
        const full = normalize(join(root, rel));
        if (!full.startsWith(root + sep) && full !== join(root, 'index.html')) {
          res.writeHead(403).end('forbidden');
          return;
        }
        const body = await readFile(full);
        res.writeHead(200, { 'content-type': MIME[extname(full)] || 'application/octet-stream' });
        res.end(body);
      } catch {
        res.writeHead(404).end('not found');
      }
    });
    server.listen(0, '127.0.0.1', () => resolveServer({ server, port: server.address().port }));
  });
}

/* ----------------------------- init script ----------------------------- */
/**
 * Injected before ANY page script runs.
 *  - Simulates the Pointer Lock API (headless Chromium cannot grant it).
 *  - Disables the Fullscreen API and the Keyboard Lock API outright, so the
 *    game can never grab the screen or the keyboard during a test.
 */
const INIT_SCRIPT = `
(() => {
  let locked = null;
  Object.defineProperty(document, 'pointerLockElement', {
    configurable: true,
    get() { return locked; },
  });
  Element.prototype.requestPointerLock = function () {
    locked = this;
    setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
    return Promise.resolve();
  };
  document.exitPointerLock = function () {
    locked = null;
    setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
  };

  // Fullscreen: disabled. Any attempt resolves without changing anything.
  const noFullscreen = function () { return Promise.reject(new Error('fullscreen disabled in tests')); };
  Element.prototype.requestFullscreen = noFullscreen;
  if (document.documentElement) document.documentElement.requestFullscreen = noFullscreen;
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => null });
  document.exitFullscreen = function () { return Promise.resolve(); };

  // Keyboard Lock: disabled.
  if (navigator.keyboard) {
    navigator.keyboard.lock = function () { return Promise.reject(new Error('keyboard lock disabled in tests')); };
    navigator.keyboard.unlock = function () {};
  }

  window.__TEST_MODE__ = true;
})();
`;

/* ------------------------------ test state ----------------------------- */
let passed = 0;
let failed = 0;
const failures = [];

async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ok   ${name}`);
  } catch (err) {
    failed++;
    failures.push({ name, err });
    console.log(`  FAIL ${name}\n       ${err && err.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

/* --------------------------------- run --------------------------------- */
async function main() {
  if (!existsSync(join(DIST, 'index.html'))) {
    console.error(`No build found at ${DIST}. Run "npm run build" first.`);
    process.exit(2);
  }

  const { chromium } = loadPlaywright();
  const executablePath = findChrome();
  if (!executablePath) {
    console.error('No Chrome/Edge executable found; set CHROME_PATH.');
    process.exit(2);
  }

  const { server, port } = await serve(DIST);
  const base = `http://127.0.0.1:${port}/`;

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: [
      '--headless=new',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-gpu-sandbox',
      '--no-sandbox',
      '--mute-audio',
      '--disable-features=KeyboardLock,Fullscreen',
      '--window-size=1280,720',
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
  });
  await context.addInitScript(INIT_SCRIPT);

  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const missing = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => pageErrors.push(String(e && e.message ? e.message : e)));
  page.on('response', (r) => {
    if (r.status() >= 400) missing.push(`${r.status()} ${r.url()}`);
  });
  page.on('requestfailed', (r) => missing.push(`failed ${r.url()}`));

  const results = { consoleErrors, pageErrors, missing };

  try {
    await page.goto(base, { waitUntil: 'load', timeout: 60000 });

    await check('page loads and exposes the test hook', async () => {
      await page.waitForFunction('!!window.__rf', null, { timeout: 45000 });
      const keys = await page.evaluate(() => Object.keys(window.__rf));
      for (const k of ['start', 'autopilot', 'snapshot', 'state', 'time', 'checkpoint', 'finished', 'fps']) {
        assert(keys.includes(k), `window.__rf is missing ${k}() - found ${keys.join(',')}`);
      }
    });

    await check('WebGL context is alive and the scene has content', async () => {
      const info = await page.evaluate(() => window.__rf.renderInfo && window.__rf.renderInfo());
      assert(info, 'no renderInfo()');
      assert(info.triangles > 5000, `scene looks empty: ${JSON.stringify(info)}`);
      assert(info.drawCalls > 0 && info.drawCalls < 400,
        `unreasonable draw-call count: ${info.drawCalls}`);
    });

    await check('no replacement characters in the rendered UI text', async () => {
      const text = await page.evaluate(() => document.body.innerText || '');
      const count = (text.match(/\uFFFD/g) || []).length;
      assert(count === 0, `${count} replacement characters in the UI`);
    });

    await check('main menu is visible with the title and a start button', async () => {
      const title = await page.evaluate(() => document.body.innerText.toUpperCase());
      assert(title.includes('ROOFTOP FLOW'), 'title not shown');
      const btn = await page.$('#btn-start');
      assert(btn, '#btn-start not found');
      assert(await btn.isVisible(), '#btn-start not visible');
    });

    if (WANT_SHOTS) {
      await mkdir(SHOTS, { recursive: true });
      await page.waitForTimeout(900);
      await page.screenshot({ path: join(SHOTS, 'menu.png') });
    }

    await check('controls and settings screens open and close', async () => {
      await page.click('#btn-controls');
      await page.waitForTimeout(250);
      let txt = (await page.evaluate(() => document.body.innerText)).toUpperCase();
      assert(/WASD|MOVE/.test(txt), 'controls screen does not list the controls');
      await page.click('#btn-back');
      await page.waitForTimeout(250);
      await page.click('#btn-settings');
      await page.waitForTimeout(250);
      const sliders = await page.$$('#menu-root input[type="range"]');
      assert(sliders.length >= 3, `expected sensitivity/motion/volume sliders, found ${sliders.length}`);
      await page.click('#btn-back');
      await page.waitForTimeout(250);

      // Escape must back out of a sub-screen too, and must not start the run
      // or otherwise fall through to the game's own Escape handling.
      await page.click('#btn-controls');
      await page.waitForTimeout(250);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      txt = (await page.evaluate(() => document.body.innerText)).toUpperCase();
      assert(txt.includes('ROOFTOP FLOW'), 'Escape did not return to the main menu');
      assert(
        await (await page.$('#btn-start')).isVisible(),
        'Escape left the controls screen open',
      );
      assert(
        (await page.evaluate(() => window.__rf.state())) === 'menu',
        'Escape in the controls screen leaked through and changed the game phase',
      );
    });

    await check('clicking START begins the run and locks the (simulated) pointer', async () => {
      await page.click('#btn-start');
      await page.waitForTimeout(600);
      const st = await page.evaluate(() => ({
        phase: window.__rf.state(),
        locked: !!document.pointerLockElement,
      }));
      assert(st.phase === 'playing', `phase is ${st.phase}`);
      assert(st.locked, 'pointer lock was not acquired (simulated)');
    });

    await check('the run timer advances while playing', async () => {
      const t0 = await page.evaluate(() => window.__rf.time());
      await page.waitForTimeout(700);
      const t1 = await page.evaluate(() => window.__rf.time());
      // Under SwiftShader the frame rate is ~8 fps, and the fixed-step loop
      // deliberately caps catch-up at MAX_STEPS_PER_FRAME, so game time runs
      // slower than wall time here. All we can assert is that it advances.
      assert(t1 > t0, `timer did not advance: ${t0} -> ${t1}`);
    });

    if (WANT_SHOTS) {
      await page.waitForTimeout(500);
      await page.screenshot({ path: join(SHOTS, 'idle-500.png') });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: join(SHOTS, 'idle-2000.png') });
      await page.waitForTimeout(3000);
      await page.screenshot({ path: join(SHOTS, 'idle-5000.png') });
    }

    await check('synthetic WASD input moves the player', async () => {
      const before = await page.evaluate(() => ({ s: window.__rf.snapshot(), t: window.__rf.time() }));
      await page.keyboard.down('ShiftLeft');
      await page.keyboard.down('KeyW');
      await page.waitForTimeout(1600);
      const mid = await page.evaluate(() => ({ s: window.__rf.snapshot(), t: window.__rf.time() }));
      await page.keyboard.up('KeyW');
      await page.keyboard.up('ShiftLeft');
      const moved = Math.hypot(mid.s.x - before.s.x, mid.s.z - before.s.z);
      const gameSeconds = mid.t - before.t;
      assert(gameSeconds > 0.15, `simulation barely advanced (${gameSeconds.toFixed(2)} s)`);
      // Measured against GAME time, since software rendering throttles the loop.
      const avgSpeed = moved / gameSeconds;
      assert(avgSpeed > 4, `average speed only ${avgSpeed.toFixed(2)} m/s while sprinting`);
      assert(mid.s.speed > 7, `sprint speed too low: ${mid.s.speed}`);
    });

    if (WANT_SHOTS) {
      await page.keyboard.down('ShiftLeft');
      await page.keyboard.down('KeyW');
      await page.waitForTimeout(2000);
      await page.screenshot({ path: join(SHOTS, 'sprint-2000.png') });
      await page.waitForTimeout(3000);
      await page.screenshot({ path: join(SHOTS, 'sprint-5000.png') });
      await page.keyboard.up('KeyW');
      await page.keyboard.up('ShiftLeft');
    }

    await check('Escape pauses and the pause menu resumes', async () => {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(350);
      assert((await page.evaluate(() => window.__rf.state())) === 'paused', 'did not pause');
      const resume = await page.$('#btn-resume');
      assert(resume, '#btn-resume missing');
      await resume.click();
      await page.waitForTimeout(350);
      assert((await page.evaluate(() => window.__rf.state())) === 'playing', 'did not resume');
    });

    await check('R respawns at the last checkpoint without breaking the player', async () => {
      await page.evaluate(() => window.__rf.teleport(0, 400, 0, 0));
      await page.waitForTimeout(200);
      await page.keyboard.press('KeyR');
      await page.waitForTimeout(400);
      const s = await page.evaluate(() => window.__rf.snapshot());
      assert(Number.isFinite(s.x) && Number.isFinite(s.y), 'NaN after respawn');
      assert(s.y < 100, `respawn did not bring the player back down: y=${s.y}`);
      assert(Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(s.vz) < 1, 'velocity not reset on respawn');
    });

    await check('falling off a roof respawns at the last checkpoint', async () => {
      const cp = await page.evaluate(() => window.__rf.checkpoint());
      await page.evaluate(() => {
        const s = window.__rf.snapshot();
        window.__rf.teleport(s.x, -400, s.z, 0);
      });
      await page.waitForTimeout(900);
      const s = await page.evaluate(() => window.__rf.snapshot());
      assert(s.y > -100, `player was not respawned after falling: y=${s.y}`);
      const cp2 = await page.evaluate(() => window.__rf.checkpoint());
      assert(cp2 === cp, `checkpoint changed on respawn: ${cp} -> ${cp2}`);
    });

    await check('sustains a playable frame rate', async () => {
      await page.evaluate(() => window.__rf.autopilot(true));
      await page.waitForTimeout(4000);
      const fps = await page.evaluate(() => window.__rf.fps());
      results.fps = fps;
      console.log(`       software-rendered fps: ${fps.toFixed(1)}`);
      // SwiftShader is ~10-40x slower than a real GPU; this only catches a
      // catastrophic per-frame cost (e.g. rebuilding geometry every frame).
      assert(fps > 4, `frame rate collapsed under software rendering: ${fps.toFixed(1)}`);
    });

    await check('the autopilot completes the level and the finish screen appears', async () => {
      await page.evaluate(() => window.__rf.restartLevel());
      await page.evaluate(() => window.__rf.autopilot(true));
      // Drive the simulation directly rather than waiting on rendered frames:
      // SwiftShader runs at ~8 fps and the loop caps catch-up on purpose, so a
      // real-time run would take 20 minutes of wall clock. advance() runs the
      // identical fixed steps (checkpoints, respawns, finish detection) without
      // drawing, so this still exercises the whole integration.
      const deadline = Date.now() + 180000;
      let finished = false;
      let last = null;
      let simSeconds = 0;
      while (Date.now() < deadline && simSeconds < 200) {
        const st = await page.evaluate(() => {
          window.__rf.advance(2);
          return {
            finished: window.__rf.finished(),
            cp: window.__rf.checkpoint(),
            t: window.__rf.time(),
            s: window.__rf.snapshot(),
          };
        });
        last = st;
        simSeconds = st.t;
        if (st.finished) { finished = true; break; }
      }
      results.autopilot = last;
      assert(finished, `autopilot did not finish in the browser; last state ${JSON.stringify(last)}`);
      const txt = (await page.evaluate(() => document.body.innerText)).toUpperCase();
      assert(txt.includes('LEVEL COMPLETE'), 'finish screen did not show LEVEL COMPLETE');
      const best = await page.evaluate(() => {
        try { return localStorage.getItem('rooftop-flow-best-time'); } catch { return null; }
      });
      assert(best !== null, 'best time was not saved to localStorage');
      if (WANT_SHOTS) {
        // advance() does not draw, so the finish overlay has not been painted
        // yet when the assertions above pass. Wait for it to actually be on
        // screen, or the shot captures the last rendered gameplay frame.
        await page
          .waitForFunction(
            () => {
              const el = document.querySelector('.rf-screen.is-active');
              return el !== null && getComputedStyle(el).opacity === '1';
            },
            null,
            { timeout: 8000 },
          )
          .catch(() => {});
        await page.waitForTimeout(400);
        await page.screenshot({ path: join(SHOTS, 'finish.png') });
      }
    });

    if (WANT_SHOTS) {
      // The finish gate, shot from the run-in: this is the view that showed
      // the marker gate floating above the deck.
      await page.evaluate(() => {
        // The autopilot is still armed from the previous check; leaving it on
        // would steer the player straight back off this deck.
        window.__rf.autopilot(false);
        window.__rf.restartLevel();
        window.__rf.teleport(-70, 1.0, 181, Math.PI);
        window.__rf.advance(0.7);
      });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: join(SHOTS, 'finish-gate.png') });

      // ...and the approach to it, from the pad the last mantle starts on.
      await page.evaluate(() => {
        window.__rf.teleport(-70, -1.0, 174, Math.PI);
        window.__rf.advance(0.7);
      });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: join(SHOTS, 'finish-approach.png') });
    }

    await check('no uncaught page errors', async () => {
      assert(pageErrors.length === 0, `page errors:\n       ${pageErrors.join('\n       ')}`);
    });

    await check('no console errors', async () => {
      assert(consoleErrors.length === 0,
        `console errors:\n       ${consoleErrors.join('\n       ')}`);
    });

    await check('every asset the page requests exists', async () => {
      assert(missing.length === 0, `missing resources:\n       ${missing.join('\n       ')}`);
    });
  } finally {
    await writeFile(join(PROJECT, 'tests', 'browser-report.json'),
      JSON.stringify(results, null, 2)).catch(() => {});
    await browser.close().catch(() => {});
    server.close();
  }

  console.log('-'.repeat(60));
  console.log(`browser.test.mjs: ${passed} passed, ${failed} failed`);
  if (failed) {
    for (const f of failures) console.log(`  * ${f.name}\n    ${f.err && f.err.stack}`);
    process.exit(1);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
