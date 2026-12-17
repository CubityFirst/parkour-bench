/**
 * Headless browser check for ROOFTOP FLOW.
 *
 *   node tools/browser-check.mjs            full run (screenshots, feel, audio, perf)
 *   node tools/browser-check.mjs --shots    screenshots + basic flow only (faster)
 *
 * Starts its own vite dev server on a free port in 5391-5399, drives the game in headless
 * Chrome (GPU, never a visible window) with a simulated pointer lock, writes screenshots to
 * tools/shots/ and a summary to tools/shots/report.json. Besides the menu / HUD / feel / audio
 * / performance checks it plays the tutorial with real key events only, and replays the
 * scripted full-level run of tests/route.ts through the real game loop to the finish screen. Exits non-zero on any console
 * error/warning, page error, failed request or failed assertion. Always kills the server.
 */
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { recordBotRun } from './record-bot.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'tools', 'shots');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SHOTS_ONLY = process.argv.includes('--shots');
mkdirSync(SHOTS, { recursive: true });

const problems = []; // console errors / warnings / page errors / failed requests
const failures = []; // failed assertions
const report = { shots: [], checks: {}, perf: {}, feel: {}, audio: {}, keyboardRun: {}, replay: {} };

function check(name, ok, detail = '') {
  report.checks[name] = ok ? 'ok' : `FAIL ${detail}`;
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${name}${detail ? '  ' + detail : ''}`);
  if (!ok) failures.push(`${name} ${detail}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------------ */
/* Dev server                                                           */
/* ------------------------------------------------------------------ */

function portOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    socket.setTimeout(400);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
    socket.once('error', () => resolve(false));
  });
}

async function anyPortOpen(port) {
  if (await portOpen(port)) return true;
  // vite may bind to ::1 only
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '::1' });
    socket.setTimeout(400);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
    socket.once('error', () => resolve(false));
  });
}

async function startVite() {
  let port = 0;
  for (let p = 5391; p <= 5399; p++) {
    if (!(await anyPortOpen(p))) { port = p; break; }
  }
  if (!port) throw new Error('no free port in 5391-5399');
  // tools/serve.mjs is vite's dev server with hot reload off (see the note in that file).
  const child = spawn(process.execPath, [path.join(ROOT, 'tools', 'serve.mjs'), String(port)], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  child.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error('vite exited early:\n' + log);
    if (await anyPortOpen(port)) return { child, port };
    await sleep(150);
  }
  stopVite({ child, port });
  throw new Error('vite did not start:\n' + log);
}

function stopVite(server) {
  if (!server || server.child.exitCode !== null) return;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/PID', String(server.child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      server.child.kill('SIGKILL');
    }
  } catch {
    try { server.child.kill(); } catch { /* already gone */ }
  }
}

/* ------------------------------------------------------------------ */
/* Page helpers                                                         */
/* ------------------------------------------------------------------ */

/** Runs before any page script. mode: 'ok' | 'reject' | 'absent'. */
function initScript(mode) {
  window.__probe = { fullscreen: 0, keyboardLock: 0, lockRequests: 0, connects: 0, disconnects: 0, contexts: 0 };
  let locked = null;
  Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => locked });
  if (mode === 'absent') {
    Element.prototype.requestPointerLock = undefined;
  } else {
    Element.prototype.requestPointerLock = function () {
      window.__probe.lockRequests++;
      const target = this;
      if (mode === 'reject') {
        setTimeout(() => document.dispatchEvent(new Event('pointerlockerror')), 0);
        return Promise.reject(new DOMException('refused', 'NotSupportedError'));
      }
      return new Promise((resolve) => {
        setTimeout(() => {
          locked = target;
          document.dispatchEvent(new Event('pointerlockchange'));
          resolve();
        }, 0);
      });
    };
  }
  document.exitPointerLock = function () {
    setTimeout(() => {
      if (!locked) return;
      locked = null;
      document.dispatchEvent(new Event('pointerlockchange'));
    }, 0);
  };
  Element.prototype.requestFullscreen = function () {
    window.__probe.fullscreen++;
    return Promise.resolve();
  };
  try {
    const kb = navigator.keyboard || {};
    kb.lock = () => { window.__probe.keyboardLock++; return Promise.resolve(); };
    if (!navigator.keyboard) Object.defineProperty(navigator, 'keyboard', { configurable: true, value: kb });
  } catch { /* not available */ }

  // Audio graph bookkeeping for the leak check.
  const NativeCtx = window.AudioContext;
  if (NativeCtx) {
    window.AudioContext = class extends NativeCtx {
      constructor(...args) { super(...args); window.__probe.contexts++; window.__probe.ctx = this; }
    };
    const connect = AudioNode.prototype.connect;
    const disconnect = AudioNode.prototype.disconnect;
    AudioNode.prototype.connect = function (...args) { window.__probe.connects++; return connect.apply(this, args); };
    AudioNode.prototype.disconnect = function (...args) { window.__probe.disconnects++; return disconnect.apply(this, args); };
  }
}

async function newPage(browser, mode) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.addInitScript(initScript, mode);
  const tag = `[${mode}]`;
  page.on('console', (msg) => {
    const type = msg.type();
    if (type === 'error' || type === 'warning') {
      problems.push(`${tag} console.${type}: ${msg.text()}`);
      console.log(`   !! console.${type}: ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => {
    problems.push(`${tag} pageerror: ${err.message}`);
    console.log(`   !! pageerror: ${err.stack || err.message}`);
  });
  page.on('requestfailed', (req) => {
    problems.push(`${tag} requestfailed: ${req.url()} ${req.failure()?.errorText ?? ''}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) problems.push(`${tag} http ${res.status()}: ${res.url()}`);
  });
  return page;
}

async function shot(page, name, what) {
  const file = path.join(SHOTS, `${name}.png`);
  await page.screenshot({ path: file });
  report.shots.push({ file, what });
}

const phase = (page) => page.evaluate(() => window.__rf.state);
const snap = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__rf.snapshot)));
const clickButton = (page, screen, label) =>
  page.locator(`.menu-screen--${screen} button`, { hasText: label }).first().click();

async function waitPhase(page, wanted, timeout = 3000) {
  await page.waitForFunction((w) => window.__rf.state === w, wanted, { timeout }).catch(() => undefined);
  return (await phase(page)) === wanted;
}

/** Samples camera + player values every animation frame for `seconds`. */
function sample(page, seconds) {
  return page.evaluate(
    (duration) =>
      new Promise((resolve) => {
        const g = window.__rf.game;
        const out = [];
        const t0 = performance.now();
        const tick = (now) => {
          const s = g.player.snapshot;
          const cam = g.view.camera;
          out.push({
            t: (now - t0) / 1000,
            fov: cam.fov,
            roll: cam.rotation.z,
            pitchOffset: cam.rotation.x - s.pitch,
            // camera height relative to the un-animated eye position
            eyeOffset: cam.position.y - (g.view.feet.y + s.eyeHeight),
            eye: s.eyeHeight,
            lateral: Math.hypot(cam.position.x - g.view.feet.x, cam.position.z - g.view.feet.z),
            speed: s.speed,
            state: s.state,
            wallSide: s.wallSide,
            y: s.position.y,
          });
          if (now - t0 < duration * 1000) requestAnimationFrame(tick);
          else resolve(out);
        };
        requestAnimationFrame(tick);
      }),
    seconds,
  );
}

const range = (rows, key) => {
  let min = Infinity;
  let max = -Infinity;
  for (const r of rows) { if (r[key] < min) min = r[key]; if (r[key] > max) max = r[key]; }
  return { min, max, span: max - min };
};
const last = (rows) => rows[rows.length - 1];
const r3 = (n) => Math.round(n * 1000) / 1000;

async function releaseAll(page) {
  for (const key of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'ControlLeft', 'KeyE']) {
    await page.keyboard.up(key);
  }
}

/** Places the player airborne beside a wall-run surface, moving along it. Returns true if a run started. */
async function tryWallRun(page) {
  const candidates = await page.evaluate(() => {
    const g = window.__rf.game;
    const radius = g.player.config.radius;
    const list = [];
    for (const box of g.data.boxes) {
      if (!box.wallRun) continue;
      const [cx, cy, cz] = box.center;
      const [sx, sy, sz] = box.size;
      const alongZ = sz >= sx;
      const length = alongZ ? sz : sx;
      if (length < 6 || sy < 2) continue;
      // Run at the height the route passes this wall: the nearest checkpoint's roof level.
      let near = g.data.spawn.position;
      let best = Infinity;
      for (const cp of g.data.checkpoints) {
        const d = Math.hypot(cp.position[0] - cx, cp.position[2] - cz);
        if (d < best) { best = d; near = cp.position; }
      }
      const feetY = Math.min(Math.max(near[1] + 1.6, cy - sy / 2 + 0.5), cy + sy / 2 - 1.6);
      for (const side of [-1, 1]) {
        for (const dir of [-1, 1]) {
          const offset = (alongZ ? sx : sz) / 2 + radius + 0.08;
          const start = -dir * (length / 2 - 1.5);
          const pos = alongZ ? [cx + side * offset, feetY, cz + start] : [cx + start, feetY, cz + side * offset];
          const vel = alongZ ? [0, 0, dir * 9] : [dir * 9, 0, 0];
          const yaw = Math.atan2(-vel[0], -vel[2]);
          list.push({ pos, vel, yaw });
        }
      }
    }
    return list;
  });
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  let found = null;
  for (const c of candidates) {
    await page.evaluate((c) => {
      const g = window.__rf.game;
      g.player.respawn(c.pos, c.yaw);
      const b = g.player.physics.body;
      b.vx = c.vel[0]; b.vy = 1.5; b.vz = c.vel[2];
      b.onGround = false;
      g.view.snap();
    }, c);
    const rows = await sample(page, 0.5);
    if (rows.some((r) => r.state === 'wallrun')) {
      const more = await sample(page, 0.5);
      found = rows.concat(more.map((r) => ({ ...r, t: r.t + 0.5 })));
      await shot(page, '10-wall-run', 'Mid wall run: camera leaning into the emerald wall');
      break;
    }
  }
  await releaseAll(page);
  return found;
}

/* ------------------------------------------------------------------ */
/* Main (debug) run                                                     */
/* ------------------------------------------------------------------ */

async function mainRun(browser, url) {
  const page = await newPage(browser, 'ok');
  await page.goto(`${url}/?debug=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__rf, null, { timeout: 15000 });
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* ignore */ } });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__rf, null, { timeout: 15000 });
  await sleep(1200);

  check('menu: phase is menu', (await phase(page)) === 'menu');
  await shot(page, '01-main-menu', 'Main menu over the drifting start-roof camera');

  await clickButton(page, 'main', 'Controls');
  await sleep(500);
  await shot(page, '02-controls', 'Controls reference screen');
  await clickButton(page, 'controls', 'Back');
  await sleep(300);

  // --- Start ------------------------------------------------------------
  await clickButton(page, 'main', 'Start Run');
  check('start: phase is playing', await waitPhase(page, 'playing'));
  await sleep(700);
  check('start: pointer lock engaged', await page.evaluate(() => window.__rf.game.input.isLocked));
  check('start: AudioContext created', await page.evaluate(() => window.__rf.game.audio.isReady && window.__probe.contexts === 1));
  await shot(page, '03-spawn', 'Gameplay at the spawn, HUD visible');

  const info = await page.evaluate(() => {
    const g = window.__rf.game;
    return { checkpoints: g.data.checkpoints.map((c) => ({ name: c.name, yaw: c.yaw })), spawnYaw: g.data.spawn.yaw, finish: g.data.finish };
  });

  // Extra looks from the spawn for the skyline critique.
  const spawnLooks = [
    ['03b-spawn-left', info.spawnYaw + 1.2, 0.05, 'Spawn roof, looking left across the skyline'],
    ['03c-spawn-right', info.spawnYaw - 1.2, 0.05, 'Spawn roof, looking right across the skyline'],
    ['03d-spawn-back', info.spawnYaw + Math.PI, 0.1, 'Spawn roof, looking behind (toward the sun)'],
    ['03e-spawn-feet', info.spawnYaw, -1.25, 'Spawn roof, looking down at the feet'],
  ];
  for (const [name, yaw, pitch, what] of spawnLooks) {
    await page.evaluate(([y, p]) => window.__rf.game.player.setLook(y, p), [yaw, pitch]);
    await sleep(250);
    await shot(page, name, what);
  }
  // Over the edge of the start roof: the sense of height.
  await page.evaluate(() => {
    const g = window.__rf.game;
    const [sx, sy, sz] = g.data.spawn.position;
    // The roof slab under the spawn: the widest box whose top is at the spawn's feet.
    let roof = null;
    for (const b of g.data.boxes) {
      const top = b.center[1] + b.size[1] / 2;
      if (Math.abs(top - sy) > 0.05) continue;
      if (Math.abs(sx - b.center[0]) > b.size[0] / 2 || Math.abs(sz - b.center[2]) > b.size[2] / 2) continue;
      if (!roof || b.size[0] * b.size[2] > roof.size[0] * roof.size[2]) roof = b;
    }
    const edgeX = roof.center[0] - roof.size[0] / 2;
    g.player.respawn([edgeX + 0.9, sy, sz - 2], 0);
    g.player.setLook(Math.PI / 2 - 0.45, -0.62);
    g.view.snap();
  });
  await sleep(400);
  await shot(page, '03f-edge-down', 'Start roof edge, looking down and along the street canyon');
  await page.evaluate(() => window.__rf.game.player.setLook(Math.PI / 2, -1.2));
  await sleep(250);
  await shot(page, '03g-edge-straight-down', 'Start roof edge, looking almost straight down to street level');
  await page.evaluate(() => window.__rf.teleportToCheckpoint(-1));
  await sleep(200);
  await page.evaluate((y) => window.__rf.game.player.setLook(y, 0), info.spawnYaw);

  // --- Movement -----------------------------------------------------------
  const before = await snap(page);
  const timeBefore = await page.evaluate(() => window.__rf.game.state.time);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  await sleep(2000);
  const moving = await snap(page);
  const timeAfter = await page.evaluate(() => window.__rf.game.state.time);
  await releaseAll(page);
  const moved = Math.hypot(moving.position.x - before.position.x, moving.position.z - before.position.z);
  check('move: W+Shift changes position', moved > 5, `moved ${moved.toFixed(2)} m`);
  check('move: timer runs', timeAfter - timeBefore > 1.5, `dt ${(timeAfter - timeBefore).toFixed(2)} s`);
  const hudTime = await page.evaluate(() => document.querySelector('.hud-timer')?.textContent ?? '');
  check('hud: timer text updates', /[1-9]/.test(hudTime), `"${hudTime}"`);

  // --- Action shots: sprint, slide, jump (arms and legs must not block the view) ----
  await page.evaluate(() => window.__rf.teleportToCheckpoint(-1));
  await sleep(300);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  await sleep(900);
  await shot(page, '11-sprint', 'Mid sprint on the start roof: pumping arms, wider FOV');
  await page.evaluate(() => window.__rf.teleportToCheckpoint(-1));
  await sleep(550);
  await page.keyboard.down('ControlLeft');
  await sleep(260);
  await shot(page, '12-slide', 'Mid slide: lowered camera');
  await page.keyboard.up('ControlLeft');
  await releaseAll(page);
  await page.evaluate(() => window.__rf.teleportToCheckpoint(-1));
  await sleep(300);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  await sleep(700);
  await page.keyboard.down('Space');
  await sleep(280);
  await page.evaluate(() => window.__rf.game.player.addLook(0, -0.5));
  await sleep(60);
  await shot(page, '13-jump', 'Mid sprint-jump, looking slightly down');
  await releaseAll(page);

  // --- Jump ---------------------------------------------------------------
  await page.evaluate(() => window.__rf.teleportToCheckpoint(-1));
  await sleep(400);
  const ground = await snap(page);
  await page.keyboard.down('Space');
  const jumpRows = await sample(page, 0.9);
  await page.keyboard.up('Space');
  const apex = range(jumpRows, 'y').max - ground.position.y;
  check('jump: Space leaves the ground', apex > 0.8 && ground.onGround, `apex ${apex.toFixed(2)} m`);
  await sleep(500);
  check('jump: lands again', (await snap(page)).onGround);

  // --- Checkpoints ----------------------------------------------------------
  for (let i = 0; i < info.checkpoints.length; i++) {
    const cp = info.checkpoints[i];
    await page.evaluate((index) => window.__rf.teleportToCheckpoint(index), i);
    await sleep(500);
    const n = String(i + 1);
    await page.evaluate((y) => window.__rf.game.player.setLook(y, -0.04), cp.yaw);
    await sleep(200);
    await shot(page, `04-cp${n}-forward`, `Checkpoint ${n} (${cp.name}), looking along the route`);
    await page.evaluate((y) => window.__rf.game.player.setLook(y, -1.25), cp.yaw);
    await sleep(200);
    await shot(page, `04-cp${n}-feet`, `Checkpoint ${n} (${cp.name}), looking down at the feet`);
    await page.evaluate((y) => window.__rf.game.player.setLook(y + 2.4, 0.12), cp.yaw);
    await sleep(200);
    await shot(page, `04-cp${n}-back`, `Checkpoint ${n} (${cp.name}), looking back over the shoulder`);
    const s = await snap(page);
    check(`checkpoint ${n}: player stands on a roof`, s.onGround, `y ${s.position.y.toFixed(2)}`);
  }

  // --- Pause / resume ---------------------------------------------------------
  await page.evaluate(() => window.__rf.teleportToCheckpoint(-1));
  await sleep(300);
  await page.evaluate(() => document.exitPointerLock());
  check('pause: losing the lock pauses', await waitPhase(page, 'paused'));
  await sleep(450);
  const pauseVisible = await page.locator('.menu-screen--pause').isVisible();
  check('pause: pause menu visible', pauseVisible);
  await shot(page, '05-pause', 'Pause menu');
  const pausedTime = await page.evaluate(() => window.__rf.game.state.time);
  await sleep(300);
  check('pause: timer frozen', (await page.evaluate(() => window.__rf.game.state.time)) === pausedTime);
  await clickButton(page, 'pause', 'Resume');
  check('pause: Resume returns to playing', await waitPhase(page, 'playing'));
  await sleep(300);
  check('pause: lock re-engaged', await page.evaluate(() => window.__rf.game.input.isLocked));

  if (!SHOTS_ONLY) {
    await feelChecks(page, info);
    await audioChecks(page);
    await perfCheck(page);
  }

  // --- Finish -------------------------------------------------------------------
  await page.evaluate(() => window.__rf.teleportToCheckpoint(window.__rf.game.data.checkpoints.length - 1));
  await sleep(300);
  await page.evaluate(() => {
    const g = window.__rf.game;
    const f = g.data.finish;
    // Stand a few metres short of the trigger, facing it, for a beauty shot of the marker.
    const feetY = f.center[1] - f.size[1] / 2;
    g.player.respawn([f.center[0], feetY, f.center[2] + f.size[2] / 2 + 9], 0);
    g.player.setLook(0, 0.1);
    g.view.snap();
  });
  await sleep(600);
  await shot(page, '06-finish-approach', 'Approaching the finish marker');
  await page.evaluate(() => {
    const g = window.__rf.game;
    const f = g.data.finish;
    g.player.respawn([f.center[0], f.center[1] - f.size[1] / 2 + 0.05, f.center[2]], 0);
  });
  check('finish: trigger ends the run', await waitPhase(page, 'finished'));
  // The jump key is usually still being pressed when the finish screen (Restart focused) opens.
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await sleep(300);
  check('finish: a jump press right after finishing does not restart', (await phase(page)) === 'finished');
  await sleep(600);
  const finishText = await page.evaluate(() => {
    const s = document.querySelector('.menu-screen--finish');
    const numbers = [...s.querySelectorAll('.menu-result-number')].map((n) => n.textContent);
    return { heading: s.querySelector('.menu-heading')?.textContent, numbers, visible: !s.hidden };
  });
  check('finish: LEVEL COMPLETE shown', finishText.visible && finishText.heading === 'LEVEL COMPLETE');
  check('finish: time and best time shown', finishText.numbers.length === 2 && finishText.numbers.every((t) => /\d/.test(t)), JSON.stringify(finishText.numbers));
  check('finish: best time saved locally', await page.evaluate(() => Number(localStorage.getItem('rooftop-flow.bestTime')) > 0));
  await shot(page, '07-level-complete', 'LEVEL COMPLETE screen with time and best time');

  await clickButton(page, 'finish', 'Restart');
  check('restart: back to playing', await waitPhase(page, 'playing'));
  await sleep(400);
  const restarted = await page.evaluate(() => {
    const g = window.__rf.game;
    const s = g.player.snapshot.position;
    const sp = g.data.spawn.position;
    return { d: Math.hypot(s.x - sp[0], s.z - sp[2]), time: g.state.time };
  });
  check('restart: player at spawn, timer reset', restarted.d < 0.5 && restarted.time === 0, JSON.stringify(restarted));

  // Quit to menu shows the best time on the main menu.
  await page.evaluate(() => document.exitPointerLock());
  await waitPhase(page, 'paused');
  await sleep(600); // menu buttons ignore activation for a moment after the pause screen opens
  await clickButton(page, 'pause', 'Quit to menu');
  check('quit: back to menu', await waitPhase(page, 'menu'));
  await sleep(700);
  check('quit: menu camera is back at the base field of view', await page.evaluate(() => Math.abs(window.__rf.game.view.camera.fov - 80) < 0.01));
  await shot(page, '08-main-menu-best', 'Main menu after a run, showing the saved best time');

  const probe = await page.evaluate(() => ({ fullscreen: window.__probe.fullscreen, keyboardLock: window.__probe.keyboardLock }));
  check('never requests fullscreen or keyboard lock', probe.fullscreen === 0 && probe.keyboardLock === 0, JSON.stringify(probe));
  await page.context().close();
}

/* ------------------------------------------------------------------ */
/* Camera feel                                                          */
/* ------------------------------------------------------------------ */

async function feelRun(page, reduce) {
  const out = {};
  await page.evaluate((r) => window.__rf.game.settings.update({ reduceMotion: r }), reduce);

  // Sprint: FOV opens and the head bobs; both settle after stopping.
  await page.evaluate(() => window.__rf.teleportToCheckpoint(-1));
  await sleep(300);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  const sprint = await sample(page, 1.3);
  // Slide straight out of the sprint.
  await page.keyboard.down('ControlLeft');
  const slide = await sample(page, 0.6);
  await releaseAll(page);
  const settle = await sample(page, 2.2);
  const steady = sprint.filter((r) => r.t > 0.6);
  out.fovSprintMax = r3(range(sprint, 'fov').max);
  out.fovSlideMax = r3(range(slide, 'fov').max);
  out.fovSettled = r3(last(settle).fov);
  out.bobSpan = r3(range(steady, 'eyeOffset').span);
  out.bobLateral = r3(range(steady, 'lateral').max);
  out.slideEyeMin = r3(range(slide, 'eye').min);
  out.slideEntered = slide.some((r) => r.state === 'slide');
  out.slidePitchKick = r3(range(slide, 'pitchOffset').min);
  out.eyeSettled = r3(last(settle).eye);
  out.offsetSettled = r3(Math.abs(last(settle).eyeOffset));

  // Strafe roll.
  await page.evaluate(() => window.__rf.teleportToCheckpoint(-1));
  await sleep(300);
  await page.keyboard.down('KeyD');
  const strafe = await sample(page, 0.6);
  await releaseAll(page);
  out.strafeRollDeg = r3((range(strafe, 'roll').min * 180) / Math.PI);

  // Landing dip: drop 3 m onto the spawn roof.
  await page.evaluate(() => {
    const g = window.__rf.game;
    window.__rf.teleportToCheckpoint(-1);
    g.player.physics.body.y += 3;
    g.player.physics.body.onGround = false;
    g.view.snap();
  });
  const land = await sample(page, 1.6);
  out.landDipMin = r3(range(land, 'eyeOffset').min);
  out.landDipSettled = r3(Math.abs(last(land).eyeOffset));

  // Wall run tilt.
  const wall = await tryWallRun(page);
  if (wall) {
    const running = wall.filter((r) => r.state === 'wallrun');
    const side = running[0].wallSide;
    const peak = side > 0 ? range(running, 'roll').min : range(running, 'roll').max;
    out.wallSide = side;
    out.wallRollDeg = r3((peak * 180) / Math.PI);
    out.wallLeansIntoWall = Math.sign(peak) === -side;
  } else {
    out.wallRollDeg = null;
  }
  await page.evaluate(() => window.__rf.teleportToCheckpoint(-1));
  const after = await sample(page, 1.2);
  out.rollSettledDeg = r3((Math.abs(last(after).roll) * 180) / Math.PI);
  return out;
}

async function feelChecks(page) {
  const full = await feelRun(page, false);
  const reduced = await feelRun(page, true);
  await page.evaluate(() => window.__rf.game.settings.update({ reduceMotion: false }));
  report.feel = { full, reduced };
  console.log('   feel full   ', JSON.stringify(full));
  console.log('   feel reduced', JSON.stringify(reduced));

  check('feel: FOV opens at sprint speed', full.fovSprintMax > 82, `${full.fovSprintMax}`);
  check('feel: FOV settles back to base', Math.abs(full.fovSettled - 80) < 0.3, `${full.fovSettled}`);
  check('feel: head bob engages', full.bobSpan > 0.015 && full.bobSpan < 0.09, `${full.bobSpan} m`);
  check('feel: slide lowers the camera', full.slideEntered && full.slideEyeMin < 1.0, `${full.slideEyeMin} m`);
  check('feel: camera returns to standing height', Math.abs(full.eyeSettled - 1.62) < 0.02 && full.offsetSettled < 0.01, `${full.eyeSettled} / ${full.offsetSettled}`);
  check('feel: strafe roll engages', full.strafeRollDeg < -0.4 && full.strafeRollDeg > -3, `${full.strafeRollDeg} deg`);
  check('feel: landing dip engages and settles', full.landDipMin < -0.03 && full.landDipMin > -0.5 && full.landDipSettled < 0.01, `${full.landDipMin} m / ${full.landDipSettled}`);
  check('feel: wall-run tilt engages', full.wallRollDeg !== null && Math.abs(full.wallRollDeg) > 5 && full.wallLeansIntoWall, `${full.wallRollDeg} deg`);
  check('feel: roll settles', full.rollSettledDeg < 0.2, `${full.rollSettledDeg} deg`);

  check('reduced: no head bob', reduced.bobSpan < 0.003 && reduced.bobLateral < 0.003, `${reduced.bobSpan}`);
  check('reduced: no strafe roll', Math.abs(reduced.strafeRollDeg) < 0.05, `${reduced.strafeRollDeg}`);
  check('reduced: no landing dip', Math.abs(reduced.landDipMin) < 0.003, `${reduced.landDipMin}`);
  check('reduced: FOV change halved', reduced.fovSprintMax - 80 < (full.fovSprintMax - 80) * 0.6, `${reduced.fovSprintMax}`);
  check('reduced: wall tilt reduced', reduced.wallRollDeg !== null && Math.abs(reduced.wallRollDeg) < Math.abs(full.wallRollDeg) * 0.5, `${reduced.wallRollDeg}`);
  check('reduced: slide still lowers the camera', reduced.slideEyeMin < 1.0, `${reduced.slideEyeMin}`);
}

/* ------------------------------------------------------------------ */
/* Audio                                                                */
/* ------------------------------------------------------------------ */

async function audioChecks(page) {
  const result = await page.evaluate(async () => {
    const g = window.__rf.game;
    const a = g.audio;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const errors = [];
    const call = (name, fn) => { try { fn(); } catch (e) { errors.push(`${name}: ${e.message}`); } };
    call('resume', () => a.resume());
    call('footstep', () => a.footstep(false));
    await wait(80);
    call('footstep sprint', () => a.footstep(true));
    call('jump', () => a.jump(false));
    call('wall jump', () => a.jump(true));
    call('land soft', () => a.land(3));
    call('land hard', () => a.land(20));
    call('land NaN', () => a.land(Number.NaN));
    call('swish', () => a.swish(false));
    call('swish heavy', () => a.swish(true));
    call('slide start', () => a.startSlide());
    call('wallrun start', () => a.startWallRun());
    for (const v of [0, 4, 9.5, 14, 100, Number.NaN]) call(`wind ${v}`, () => a.setSpeed(v));
    await wait(200);
    call('slide stop', () => a.stopSlide());
    call('wallrun stop', () => a.stopWallRun());
    call('checkpoint', () => a.checkpoint());
    call('finish', () => a.finish());
    call('respawn', () => a.respawn());
    call('uiClick', () => a.uiClick());
    call('volume', () => { a.setVolume(0); a.setVolume(1); a.setVolume(0.7); });
    await wait(1600);

    // Leak check: every one-shot must disconnect its nodes once it has ended.
    const p = window.__probe;
    const liveBefore = p.connects - p.disconnects;
    let played = 0;
    for (let i = 0; i < 200; i++) {
      const c0 = p.connects;
      call('footstep loop', () => a.footstep(i % 2 === 0));
      if (p.connects > c0) played++;
      await wait(90);
    }
    await wait(700);
    const liveAfter = p.connects - p.disconnects;
    return { errors, state: p.ctx?.state, contexts: p.contexts, liveBefore, liveAfter, played };
  });
  report.audio = result;
  console.log('   audio', JSON.stringify(result));
  check('audio: no exceptions from any sound', result.errors.length === 0, result.errors.join('; '));
  check('audio: single running AudioContext', result.contexts === 1 && result.state === 'running', `${result.contexts} / ${result.state}`);
  check('audio: 200 footsteps were played', result.played >= 190, `${result.played}`);
  check('audio: no node leak across 200 footsteps', result.liveAfter - result.liveBefore <= 0, `live connections ${result.liveBefore} -> ${result.liveAfter}`);
}

/* ------------------------------------------------------------------ */
/* Performance                                                          */
/* ------------------------------------------------------------------ */

async function perfCheck(page) {
  await page.evaluate(() => window.__rf.teleportToCheckpoint(-1));
  await sleep(500);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  const perf = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const g = window.__rf.game;
        const frames = [];
        let calls = 0;
        let triangles = 0;
        let cpu = 0;
        // CPU cost of one whole frame callback (simulation + render submission).
        const originalRender = g.renderer.render;
        const render = originalRender.bind(g.renderer);
        let renderMs = 0;
        g.renderer.render = (scene, camera) => {
          const t = performance.now();
          render(scene, camera);
          renderMs += performance.now() - t;
        };
        const t0 = performance.now();
        let prev = t0;
        const tick = (now) => {
          frames.push(now - prev);
          prev = now;
          const info = g.renderer.info.render;
          if (info.calls > calls) calls = info.calls;
          if (info.triangles > triangles) triangles = info.triangles;
          cpu = renderMs;
          if (now - t0 < 5000) requestAnimationFrame(tick);
          else {
            g.renderer.render = originalRender;
            frames.shift();
            frames.sort((a, b) => a - b);
            const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
            resolve({
              frames: frames.length,
              avgFrameMs: avg,
              fps: 1000 / avg,
              p95FrameMs: frames[Math.floor(frames.length * 0.95)],
              maxFrameMs: frames[frames.length - 1],
              renderCpuMsPerFrame: cpu / frames.length,
              drawCalls: calls,
              triangles,
              geometries: g.renderer.info.memory.geometries,
              textures: g.renderer.info.memory.textures,
              programs: g.renderer.info.programs.length,
            });
          }
        };
        requestAnimationFrame(tick);
      }),
  );
  await releaseAll(page);
  for (const k of Object.keys(perf)) perf[k] = Math.round(perf[k] * 100) / 100;
  report.perf = perf;
  console.log('   perf', JSON.stringify(perf));
  check('perf: about 60 fps while sprinting', perf.fps > 55, `${perf.fps} fps`);
  check('perf: draw calls in the low hundreds or less', perf.drawCalls <= 250, `${perf.drawCalls}`);
}

/* ------------------------------------------------------------------ */
/* Variants                                                             */
/* ------------------------------------------------------------------ */

async function noDebugRun(browser, url) {
  const page = await newPage(browser, 'ok');
  await page.goto(`${url}/`, { waitUntil: 'load' });
  await page.waitForSelector('.menu-screen--main button', { timeout: 15000 });
  await sleep(800);
  check('no-debug: window.__rf is undefined', await page.evaluate(() => typeof window.__rf === 'undefined'));
  await clickButton(page, 'main', 'Start Run');
  await sleep(800);
  const hudVisible = await page.evaluate(() => {
    const hud = document.querySelector('.hud');
    return !!hud && !hud.hidden && getComputedStyle(hud).visibility !== 'hidden';
  });
  check('no-debug: game starts (HUD shown, menu hidden)', hudVisible && !(await page.locator('.menu-screen--main').isVisible()));
  check('no-debug: still no window.__rf', await page.evaluate(() => typeof window.__rf === 'undefined'));
  await page.context().close();
}

async function lockVariantRun(browser, url, mode) {
  const page = await newPage(browser, mode);
  await page.goto(`${url}/?debug=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__rf, null, { timeout: 15000 });
  await sleep(600);
  await clickButton(page, 'main', 'Start Run');
  check(`lock ${mode}: game still starts`, await waitPhase(page, 'playing'));
  await sleep(500);
  check(`lock ${mode}: still playing after the refusal`, (await phase(page)) === 'playing');
  if (mode === 'reject') {
    const hint = await page.evaluate(() => document.querySelector('.hud-hint')?.textContent ?? '');
    check('lock reject: the capture hint outranks the tutorial hint', /CAPTURE THE MOUSE/.test(hint), `"${hint}"`);
  }
  const before = await snap(page);
  await page.keyboard.down('KeyW');
  await sleep(900);
  await page.keyboard.up('KeyW');
  const after = await snap(page);
  const moved = Math.hypot(after.position.x - before.position.x, after.position.z - before.position.z);
  check(`lock ${mode}: keyboard moves the player`, moved > 2, `${moved.toFixed(2)} m`);
  if (mode === 'reject') {
    await page.keyboard.press('KeyD');
    const requests = await page.evaluate(() => window.__probe.lockRequests);
    check('lock reject: the lock is asked for again on a later key press', requests >= 2, `${requests} requests`);
  }
  // Drag-look without the lock.
  await page.mouse.move(800, 450);
  await page.mouse.down();
  await page.mouse.move(900, 450, { steps: 5 });
  await page.mouse.up();
  await sleep(150);
  const turned = await snap(page);
  check(`lock ${mode}: drag turns the view`, Math.abs(turned.yaw - after.yaw) > 0.02, `${(turned.yaw - after.yaw).toFixed(3)} rad`);
  await shot(page, `09-no-lock-${mode}`, `Gameplay with pointer lock ${mode === 'absent' ? 'unsupported' : 'refused'}`);
  await page.keyboard.press('Escape');
  check(`lock ${mode}: Esc pauses`, await waitPhase(page, 'paused'));
  await sleep(600);
  await clickButton(page, 'pause', 'Resume');
  check(`lock ${mode}: Resume works`, await waitPhase(page, 'playing'));
  await page.context().close();
}

/* ------------------------------------------------------------------ */
/* Real key events: spawn to checkpoint 1                               */
/* ------------------------------------------------------------------ */

/**
 * Plays the tutorial stretch the way a player does: key events only (W + Shift, E at the low
 * wall, Ctrl under the duct, Space at the gap). The debug hook is only read, never written.
 */
async function keyboardTutorialRun(browser, url) {
  const page = await newPage(browser, 'ok');
  await page.goto(`${url}/?debug=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__rf, null, { timeout: 15000 });
  await sleep(500);
  await clickButton(page, 'main', 'Start Run');
  check('keys: run starts', await waitPhase(page, 'playing'));
  await sleep(400);

  const marks = await page.evaluate(() => {
    const g = window.__rf.game;
    const find = (id) => {
      const b = g.data.boxes.find((x) => x.id === id);
      return { minZ: b.center[2] - b.size[2] / 2, maxZ: b.center[2] + b.size[2] / 2 };
    };
    window.__keys = { respawns: 0, events: [] };
    g.player.on('respawn', () => window.__keys.respawns++);
    for (const name of ['vault', 'slideStart', 'jump']) g.player.on(name, () => window.__keys.events.push(name));
    return { wall: find('vault:A'), duct: find('duct:A'), roof: find('roof:A') };
  });
  const untilZ = (z) => page.waitForFunction((limit) => window.__rf.snapshot.position.z < limit, z, { timeout: 8000, polling: 'raf' });

  let ok = true;
  try {
    await page.keyboard.down('KeyW');
    await page.keyboard.down('ShiftLeft');
    await untilZ(marks.wall.maxZ + 1.6);
    await page.keyboard.press('KeyE');
    await untilZ(marks.duct.maxZ + 3);
    await page.keyboard.down('ControlLeft');
    await untilZ(marks.duct.minZ - 0.8);
    await page.keyboard.up('ControlLeft');
    await untilZ(marks.roof.minZ + 0.7);
    await page.keyboard.down('Space');
    await sleep(350);
    await page.keyboard.up('Space');
    await page.waitForFunction(() => window.__rf.game.checkpoints.currentIndex >= 0, null, { timeout: 6000, polling: 'raf' });
  } catch (error) {
    ok = false;
    console.log('   keyboard run stalled:', error.message.split('\n')[0]);
  }
  await sleep(250);
  await shot(page, '14-keys-checkpoint-1', 'Checkpoint 1 reached with key events only (toast and progress pip)');
  await releaseAll(page);
  const result = await page.evaluate(() => {
    const g = window.__rf.game;
    const p = g.player.snapshot.position;
    return {
      checkpoint: g.checkpoints.currentIndex,
      time: g.state.time,
      respawns: window.__keys.respawns,
      events: window.__keys.events,
      position: [p.x, p.y, p.z].map((n) => Math.round(n * 100) / 100),
      toast: document.querySelector('.hud-toast, .hud-checkpoint')?.textContent ?? '',
    };
  });
  report.keyboardRun = result;
  console.log('   keyboard run', JSON.stringify(result));
  check('keys: checkpoint 1 reached from the spawn', ok && result.checkpoint === 0, `checkpoint index ${result.checkpoint}`);
  check('keys: no fall / respawn on the way', result.respawns === 0, `${result.respawns} respawns`);
  check('keys: E vaulted, Ctrl slid, Space jumped', ['vault', 'slideStart', 'jump'].every((e) => result.events.includes(e)), result.events.join(' '));
  check('keys: run timer ran', result.time > 3 && result.time < 15, `${result.time.toFixed(2)} s`);

  // Tab must not take the keyboard away mid-run.
  const tabPrevented = await page.evaluate(() => {
    const event = new KeyboardEvent('keydown', { code: 'Tab', key: 'Tab', cancelable: true, bubbles: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
  check('keys: Tab is swallowed during a run', tabPrevented);
  const asks = await page.evaluate(() => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
  check('keys: leaving the page mid-run asks for confirmation', asks);
  await page.context().close();
}

/* ------------------------------------------------------------------ */
/* Full-level replay                                                    */
/* ------------------------------------------------------------------ */

/** Replays the recorded bot run (tests/route.ts) through the real game loop, start to finish. */
async function replayRun(browser, url) {
  const run = await recordBotRun();
  console.log(`   recorded bot run: ${run.frames.length} steps, ${run.finishTime.toFixed(2)} s`);
  const page = await newPage(browser, 'ok');
  await page.goto(`${url}/?debug=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__rf, null, { timeout: 15000 });
  await page.evaluate(() => { try { localStorage.clear(); } catch { /* ignore */ } });
  await sleep(500);
  await page.evaluate((frames) => {
    const g = window.__rf.game;
    window.__replay = { respawns: -1, checkpoints: [], pauses: 0 };
    g.player.on('respawn', () => window.__replay.respawns++);
    g.state.onPhaseChange((next) => { if (next === 'paused') window.__replay.pauses++; });
    const reach = g.state.reachCheckpoint.bind(g.state);
    g.state.reachCheckpoint = (index) => { window.__replay.checkpoints.push([index, g.state.time]); return reach(index); };
    window.__rf.replay(frames);
  }, run.frames);
  check('replay: run starts', await waitPhase(page, 'playing'));

  const shots = [
    ['jump5', '15-replay-rooftop-jump', 'Section 2, mid jump between rooftops (replayed run)'],
    ['slide2', '16-replay-slide', 'Section 3, sliding under the ducts (replayed run)'],
    ['wallrun1', '17-replay-wall-run', 'Section 4, wall run across the gap (replayed run)'],
    ['wallrun2', '18-replay-combo-wall-run', 'Section 5, wall run on the left (replayed run)'],
    ['jump16', '19-replay-final-sprint', 'Section 6, jumping toward the finish (replayed run)'],
  ].filter(([mark]) => mark in run.marks).sort((a, b) => run.marks[a[0]] - run.marks[b[0]]);
  for (const [mark, name, what] of shots) {
    const reached = await page
      .waitForFunction((i) => window.__rf.replayIndex >= i || window.__rf.replayIndex < 0, run.marks[mark], { timeout: 90000, polling: 'raf' })
      .then(() => true, () => false);
    if (reached) await shot(page, name, what);
  }

  const finished = await waitPhase(page, 'finished', (run.finishTime + 30) * 1000);
  await sleep(900);
  const result = await page.evaluate(() => {
    const g = window.__rf.game;
    const s = document.querySelector('.menu-screen--finish');
    const p = g.player.snapshot.position;
    return {
      phase: g.state.phase,
      time: g.state.time,
      respawns: window.__replay.respawns,
      pauses: window.__replay.pauses,
      checkpoints: window.__replay.checkpoints,
      position: [p.x, p.y, p.z].map((n) => Math.round(n * 100) / 100),
      heading: s.querySelector('.menu-heading')?.textContent,
      numbers: [...s.querySelectorAll('.menu-result-number')].map((n) => n.textContent),
      visible: !s.hidden,
      best: Number(localStorage.getItem('rooftop-flow.bestTime')),
    };
  });
  report.replay = { botFinishTime: run.finishTime, botSections: run.sections, ...result };
  console.log('   replay', JSON.stringify(result));
  check('replay: the whole level is completed in the browser', finished, `phase ${result.phase} at ${JSON.stringify(result.position)}`);
  check('replay: all checkpoints taken in order', result.checkpoints.map((c) => c[0]).join() === run.checkpoints.map((_, i) => i).join(), JSON.stringify(result.checkpoints));
  check('replay: never fell or respawned', result.respawns === 0 && result.pauses === 0, `${result.respawns} respawns, ${result.pauses} pauses`);
  check('replay: browser time matches the headless bot', Math.abs(result.time - run.finishTime) < 0.05, `${result.time.toFixed(3)} s vs ${run.finishTime.toFixed(3)} s`);
  check('replay: LEVEL COMPLETE with a time', result.visible && result.heading === 'LEVEL COMPLETE' && /\d/.test(result.numbers[0] ?? ''), JSON.stringify(result.numbers));
  check('replay: best time saved', Math.abs(result.best - result.time) < 0.01, `${result.best}`);
  await shot(page, '20-replay-level-complete', 'LEVEL COMPLETE after the replayed full run');
  await page.context().close();
}

/* ------------------------------------------------------------------ */

let server = null;
let browser = null;
let exitCode = 0;
try {
  server = await startVite();
  const url = `http://localhost:${server.port}`;
  console.log(`vite on ${url}`);
  browser = await chromium.launch({
    headless: true,
    executablePath: CHROME,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'],
  });
  await mainRun(browser, url);
  await keyboardTutorialRun(browser, url);
  if (!SHOTS_ONLY) await replayRun(browser, url);
  await noDebugRun(browser, url);
  await lockVariantRun(browser, url, 'reject');
  await lockVariantRun(browser, url, 'absent');
} catch (error) {
  console.error('browser-check crashed:', error);
  exitCode = 2;
} finally {
  if (browser) await browser.close().catch(() => undefined);
  const port = server?.port;
  stopVite(server);
  if (port) {
    await sleep(400);
    const stillOpen = await anyPortOpen(port);
    console.log(stillOpen ? `WARNING: port ${port} is still open` : `vite stopped, port ${port} closed`);
    if (stillOpen) exitCode = exitCode || 3;
  }
}

report.problems = problems;
report.failures = failures;
writeFileSync(path.join(SHOTS, 'report.json'), JSON.stringify(report, null, 2));
console.log(`\n${problems.length} console/network problem(s), ${failures.length} failed check(s)`);
for (const p of problems) console.log('  problem:', p);
for (const f of failures) console.log('  failed :', f);
if (!exitCode && (problems.length || failures.length)) exitCode = 1;
process.exit(exitCode);
