/**
 * End-to-end check of the real game in a headless browser.
 *
 *   npm run test:browser
 *
 * Everything stays inside a headless Chrome with its own throw-away profile: no window
 * is opened, and the real mouse and keyboard are never touched. Pointer lock is simulated
 * by a script injected before the page loads, fullscreen and keyboard lock are disabled,
 * audio is muted, and all "input" is synthetic DOM events dispatched inside the page.
 *
 * Flags:  --attach   use an already running dev server and Chrome (ports below)
 *         --shots    also write screenshots to .browser/shots/
 * Env:    CHROME_PATH, PARAPET_PORT (default 5871), PARAPET_CDP_PORT (default 9871)
 */
import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openGame } from './page.ts';
import type { GamePage } from './page.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = Number(process.env.PARAPET_PORT ?? 5871);
const CDP_PORT = Number(process.env.PARAPET_CDP_PORT ?? 9871);
const ATTACH = process.argv.includes('--attach');
const SHOTS = process.argv.includes('--shots');
const URL = `http://127.0.0.1:${PORT}/?manual&quality=high`;

function findChrome(): string | null {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const c of candidates) if (c && existsSync(c)) return c;
  return null;
}

const children: ChildProcess[] = [];
let browser: ChildProcess | null = null;
let profileDir = '';

const delay = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Resolves when the process has exited, or after the timeout. */
function exited(child: ChildProcess, timeoutMs: number): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
  return new Promise((done) => {
    const timer = setTimeout(done, timeoutMs);
    child.once('exit', () => {
      clearTimeout(timer);
      done();
    });
  });
}

/** Stops what `launch` started and removes the throw-away browser profile. */
async function cleanup(): Promise<void> {
  if (browser) {
    // Ask the browser to quit by itself first, so every one of its processes lets go
    // of the profile folder; only then fall back to killing it.
    try {
      const version = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json()) as { webSocketDebuggerUrl: string };
      const ws = new WebSocket(version.webSocketDebuggerUrl);
      await new Promise<void>((resolve, reject) => {
        ws.addEventListener('open', () => resolve(), { once: true });
        ws.addEventListener('error', () => reject(new Error('websocket error')), { once: true });
      });
      ws.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
      await exited(browser, 5000);
    } catch {
      // not reachable any more
    }
  }
  for (const c of children) {
    try {
      if (c.exitCode === null && c.signalCode === null) c.kill();
    } catch {
      // already gone
    }
  }
  if (profileDir) {
    for (let attempt = 0; attempt < 25 && existsSync(profileDir); attempt++) {
      try {
        rmSync(profileDir, { recursive: true, force: true });
      } catch {
        // a browser process may hold a file for a moment longer
      }
      if (existsSync(profileDir)) await delay(200);
    }
    if (existsSync(profileDir)) console.log(`note: could not remove ${profileDir} (it is git-ignored and safe to delete)`);
  }
}

async function launch(): Promise<boolean> {
  const chrome = findChrome();
  if (!chrome) {
    console.log('SKIP  no Chrome / Chromium found (set CHROME_PATH to run the browser checks)');
    return false;
  }
  children.push(
    spawn(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
      cwd: ROOT,
      stdio: 'ignore',
    }),
  );
  profileDir = join(ROOT, '.browser', `profile-${process.pid}`);
  mkdirSync(profileDir, { recursive: true });
  children.push(
    (browser = spawn(
      chrome,
      [
        '--headless=new',
        `--remote-debugging-port=${CDP_PORT}`,
        `--user-data-dir=${profileDir}`,
        '--use-angle=d3d11',
        '--enable-gpu',
        '--ignore-gpu-blocklist',
        '--mute-audio',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--disable-background-networking',
        '--disable-sync',
        '--disable-component-update',
        '--window-size=1600,900',
        'about:blank',
      ],
      { stdio: 'ignore' },
    )),
  );
  // Wait for the dev server.
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/`);
      if (res.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('the dev server did not start');
}

// ------------------------------------------------------------------------- helpers

let failures = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}

/** Advances the game by `n` frames of 1/60 s. */
const frames = (page: GamePage, n: number): Promise<void> => page.evaluate(`(() => { const g = window.__parapet; for (let i = 0; i < ${n}; i++) g.tick(1 / 60); })()`);
const key = (page: GamePage, type: 'keydown' | 'keyup', code: string): Promise<void> =>
  page.evaluate(`window.dispatchEvent(new KeyboardEvent('${type}', { code: '${code}', bubbles: true, cancelable: true }))`);
const state = (page: GamePage): Promise<string> => page.evaluate('window.__parapet.state');
const shot = async (page: GamePage, name: string): Promise<void> => {
  if (SHOTS) await page.screenshot(join(ROOT, '.browser', 'shots', `${name}.png`));
};

async function run(): Promise<void> {
  let page = await openGame({ debugPort: CDP_PORT, url: URL, fresh: true });

  // ---- title screen
  const menu = await page.evaluate<{ title: string; h1: string; start: string; disabled: boolean; controls: number; settings: number; text: string; isolated: boolean }>(`(() => {
    const b = document.querySelector('[data-act=start]');
    return {
      title: document.title, h1: document.querySelector('.brand h1').textContent, start: b.textContent.trim(), disabled: b.disabled,
      controls: document.querySelectorAll('.menu .control').length, settings: document.querySelectorAll('.menu .setting').length,
      text: document.body.innerText, isolated: window.__isolated === true,
    };
  })()`);
  check('isolation script ran before the page', menu.isolated);
  check('title screen shows the game title', menu.title === 'PARAPET' && menu.h1 === 'PARAPET');
  check('start button is ready', menu.start === 'RUN' && !menu.disabled, menu.start);
  check('controls and settings are listed', menu.controls === 8 && menu.settings >= 5, `${menu.controls} controls, ${menu.settings} settings`);
  check('settings include sensitivity and camera motion', /Mouse sensitivity/.test(menu.text) && /Reduce camera motion/.test(menu.text));
  await frames(page, 30);
  await page.sleep(500);
  await shot(page, 's1-menu');

  // ---- settings persist
  await page.evaluate(`(() => {
    const range = document.querySelector('.menu .setting input[type=range]');
    range.value = '1.5'; range.dispatchEvent(new Event('input', { bubbles: true }));
    const toggle = document.querySelector('.menu .setting-toggle input');
    toggle.checked = true; toggle.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  const stored = await page.evaluate<{ sensitivity: number; reduceMotion: boolean }>(`JSON.parse(localStorage.getItem('parapet.settings'))`);
  const applied = await page.evaluate<number>('window.__parapet.fp.motion');
  check('settings are saved and applied', stored.sensitivity === 1.5 && stored.reduceMotion === true && applied < 1, JSON.stringify(stored));
  await page.evaluate(`(() => { const t = document.querySelector('.menu .setting-toggle input'); t.checked = false; t.dispatchEvent(new Event('change', { bubbles: true })); })()`);

  // ---- start
  await page.evaluate(`document.querySelector('[data-act=start]').click()`);
  await page.sleep(100);
  await frames(page, 5);
  const started = await page.evaluate<{ state: string; locked: boolean; hud: boolean; fullscreen: boolean; time: number }>(`(() => {
    const g = window.__parapet;
    return { state: g.state, locked: document.pointerLockElement === document.getElementById('view'), hud: !document.querySelector('.hud').classList.contains('hidden'), fullscreen: !!document.fullscreenElement, time: g.stats.time };
  })()`);
  check('start: playing with the (simulated) pointer locked', started.state === 'playing' && started.locked && started.hud);
  check('fullscreen stays off in the test', !started.fullscreen);
  check('the clock waits for the first input', started.time === 0);

  // ---- keyboard movement and mouse look
  const z0 = await page.evaluate<number>('window.__parapet.player.body.z');
  await key(page, 'keydown', 'KeyW');
  await key(page, 'keydown', 'ShiftLeft');
  await frames(page, 60);
  const moved = await page.evaluate<{ z: number; speed: number; time: number; fov: number; base: number }>(
    `(() => { const g = window.__parapet; return { z: g.player.body.z, speed: g.player.speed, time: g.stats.time, fov: g.fp.camera.fov, base: g.fp.baseFov }; })()`,
  );
  check('W + Shift: sprinting forward', moved.z < z0 - 5 && moved.speed > 8, `moved ${(z0 - moved.z).toFixed(1)} m, ${moved.speed.toFixed(1)} m/s`);
  check('the clock runs once the player moves', moved.time > 0.9);
  check('field of view widens at speed', moved.fov > moved.base + 4, `${moved.base.toFixed(1)} -> ${moved.fov.toFixed(1)}`);
  await page.evaluate(`document.dispatchEvent(new MouseEvent('mousemove', { movementX: 120, movementY: 40, bubbles: true }))`);
  await frames(page, 2);
  const look = await page.evaluate<{ yaw: number; pitch: number }>(`({ yaw: window.__parapet.fp.yaw, pitch: window.__parapet.fp.pitch })`);
  check('mouse look turns the camera (sensitivity applied)', Math.abs(look.yaw + 120 * 0.0021 * 1.5) < 1e-6 && look.pitch < 0, `yaw ${look.yaw.toFixed(3)}`);
  await key(page, 'keydown', 'Space');
  await frames(page, 6);
  const air = await page.evaluate<boolean>('!window.__parapet.player.body.onGround');
  await key(page, 'keyup', 'Space');
  check('Space jumps', air);
  await frames(page, 60);
  await shot(page, 's2-running');

  // ---- pause / resume
  await key(page, 'keydown', 'Escape');
  await key(page, 'keyup', 'Escape');
  await frames(page, 2);
  const paused = await page.evaluate<{ state: string; locked: boolean; shown: boolean; time: number }>(
    `(() => { const g = window.__parapet; return { state: g.state, locked: !!document.pointerLockElement, shown: !document.querySelector('.pause').classList.contains('hidden'), time: g.stats.time }; })()`,
  );
  check('Esc pauses and releases the pointer', paused.state === 'paused' && !paused.locked && paused.shown);
  await page.sleep(450);
  await shot(page, 's3-paused');
  await frames(page, 30);
  const still = await page.evaluate<number>('window.__parapet.stats.time');
  check('the clock stops while paused', still === paused.time);
  await page.evaluate(`document.querySelector('.pause [data-act=resume]').click()`);
  await page.sleep(100);
  await frames(page, 2);
  check('Resume returns to the run', (await state(page)) === 'playing' && (await page.evaluate<boolean>('!!document.pointerLockElement')));

  // ---- losing the pointer lock pauses
  await page.sleep(1600); // past the grace period that follows a (re)capture
  await page.evaluate('document.exitPointerLock()');
  await page.sleep(50);
  await frames(page, 2);
  check('losing pointer lock pauses the game', (await state(page)) === 'paused');
  await page.evaluate(`document.querySelector('.pause [data-act=resume]').click()`);
  await page.sleep(100);
  await frames(page, 2);

  // ---- R restarts from the checkpoint
  await key(page, 'keyup', 'KeyW');
  await key(page, 'keyup', 'ShiftLeft');
  await key(page, 'keydown', 'KeyR');
  await key(page, 'keyup', 'KeyR');
  await frames(page, 40);
  const reset = await page.evaluate<{ z: number; resets: number; cp: number }>(
    `(() => { const g = window.__parapet; return { z: g.player.body.z, resets: g.stats.resets, cp: g.tracker.current }; })()`,
  );
  const spawn0 = await page.evaluate<number>('window.__parapet.level.checkpoints[window.__parapet.tracker.current].spawnZ');
  check('R restarts from the checkpoint', Math.abs(reset.z - spawn0) < 0.01 && reset.resets === 1, `z ${reset.z.toFixed(2)}`);

  // ---- falling respawns
  await page.evaluate(`(() => { const g = window.__parapet; g.player.teleport(30, 2, -20); })()`);
  let fell = false;
  for (let i = 0; i < 12 && !fell; i++) {
    await frames(page, 30);
    fell = await page.evaluate<boolean>('window.__parapet.stats.falls === 1 && window.__parapet.player.body.onGround');
  }
  const after = await page.evaluate<{ x: number; z: number; state: string }>(`(() => { const g = window.__parapet; return { x: g.player.body.x, z: g.player.body.z, state: g.state }; })()`);
  check('falling off respawns at the checkpoint', fell && Math.abs(after.z - spawn0) < 0.5 && after.state === 'playing', `x ${after.x.toFixed(1)} z ${after.z.toFixed(1)}`);

  // ---- a complete run, driven by the scripted bot through the real game loop
  await page.evaluate(`(async () => {
    const g = window.__parapet;
    const { Bot } = await import('/tests/sim.ts');
    const { ROUTE } = await import('/tests/route.ts');
    document.querySelector('.pause')?.classList.contains('hidden');
    g.pause();
    document.querySelector('.pause [data-act=restart]').click();
    await new Promise((r) => setTimeout(r, 100));
    const bot = new Bot({ player: g.player, input: g.pinput }, ROUTE);
    g.driver = () => bot.tick();
  })()`);
  const result = await page.evaluate<{ frames: number; state: string; shown: boolean }>(`(() => {
    const g = window.__parapet;
    let n = 0;
    while (n < 9000 && g.menu.visible !== 'finish') { g.tick(1 / 60); n++; }
    g.driver = null;
    return { frames: n, state: g.state, shown: g.menu.visible === 'finish' };
  })()`);
  const finish = await page.evaluate<{ heading: string; time: string; tag: string; best: string | null; splits: number; falls: number; stat: number; cps: number }>(`(() => {
    const g = window.__parapet;
    return {
      heading: document.querySelector('.finish h2').textContent, time: document.querySelector('.finish [data-ref=time]').textContent,
      tag: document.querySelector('.finish [data-ref=tag]').textContent, best: localStorage.getItem('parapet.best'),
      splits: document.querySelectorAll('.finish .split').length, falls: g.stats.falls, stat: g.stats.time, cps: g.tracker.current,
    };
  })()`);
  check('the bot finishes the course in the real game', result.shown && result.state === 'finished', `${result.frames} frames, ${finish.stat.toFixed(2)} s, ${finish.falls} falls`);
  check('finish screen: LEVEL COMPLETE with the time', finish.heading === 'LEVEL COMPLETE' && /^\d:\d\d\.\d\d$/.test(finish.time), finish.time);
  check('run length is in the 55-120 s window', finish.stat > 55 && finish.stat < 120);
  check('all checkpoints were collected', finish.cps === 9 && finish.splits === 6);
  check('best time is saved locally', finish.best !== null && Math.abs(Number(finish.best) - finish.stat) < 0.001 && finish.tag === 'FIRST FINISH', String(finish.best));
  await page.sleep(500);
  await shot(page, 's4-finish');

  // ---- restart from the finish screen
  await page.evaluate(`document.querySelector('.finish [data-act=again]').click()`);
  await page.sleep(100);
  await frames(page, 3);
  const again = await page.evaluate<{ state: string; time: number; cp: number; z: number; hudBest: string }>(
    `(() => { const g = window.__parapet; return { state: g.state, time: g.stats.time, cp: g.tracker.current, z: g.player.body.z, hudBest: document.querySelector('.hud-best').textContent }; })()`,
  );
  check('Restart begins a fresh run', again.state === 'playing' && again.time === 0 && again.cp === 0);
  check('HUD shows the best time', /BEST\s+\d:\d\d\.\d\d/.test(again.hudBest), again.hudBest);

  // ---- back to the menu, then reload: the record survives
  await key(page, 'keydown', 'Escape');
  await key(page, 'keyup', 'Escape');
  await frames(page, 2);
  await page.evaluate(`document.querySelector('.pause [data-act=quit]').click()`);
  await frames(page, 3);
  check('Main menu button returns to the title screen', (await state(page)) === 'menu');
  const problems = page.problems.slice();
  page.close();

  page = await openGame({ debugPort: CDP_PORT, url: URL });
  const best = await page.evaluate<string>(`document.querySelector('[data-ref=best]').textContent`);
  check('best time is shown after a reload', best === finish.time, best);
  await frames(page, 20);
  await page.sleep(400);
  await shot(page, 's5-menu-best');
  problems.push(...page.problems);
  check('no console errors or warnings', problems.length === 0, problems.slice(0, 3).join(' | '));
  page.close();
}

try {
  const ready = ATTACH ? true : await launch();
  if (ready) {
    await run();
    console.log(failures === 0 ? '\nBrowser checks passed.' : `\n${failures} browser check(s) failed.`);
  }
} catch (err) {
  failures++;
  console.error(err);
} finally {
  await cleanup();
}
process.exit(failures === 0 ? 0 : 1);
