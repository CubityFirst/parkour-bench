/**
 * Headless browser check. Never takes desktop focus or real input:
 * Chrome runs headless, pointer lock is faked before navigation, and the bot
 * presses keys with synthetic in-page events only.
 * Run with: npm run build && npm run test:browser
 */
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import puppeteer from 'puppeteer-core';
import { RULES } from './route.ts';

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 5391;
const SHOTS = 'tools/shots';
mkdirSync(SHOTS, { recursive: true });

const server = await preview({ preview: { port: PORT, strictPort: true, host: '127.0.0.1' }, logLevel: 'silent' });
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--window-size=1280,720', '--disable-features=KeyboardLock'],
  defaultViewport: { width: 1280, height: 720 },
});
const errors: string[] = [];
let failed = false;
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e)}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

  // Simulated pointer lock and disabled fullscreen / keyboard lock, installed before any page script.
  await page.evaluateOnNewDocument(() => {
    let locked: Element | null = null;
    Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => locked });
    Element.prototype.requestPointerLock = function (this: Element) {
      locked = this;
      queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
      return Promise.resolve();
    } as typeof Element.prototype.requestPointerLock;
    Document.prototype.exitPointerLock = function () {
      locked = null;
      queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
    };
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('fullscreen disabled in tests'));
    const nav = navigator as unknown as { keyboard?: { lock?: unknown } };
    if (nav.keyboard) nav.keyboard.lock = () => Promise.reject(new Error('keyboard lock disabled in tests'));
  });

  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => '__dawnline' in window);
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: `${SHOTS}/menu.png` });

  await page.evaluate(() => (document.getElementById('btn-start') as HTMLElement).click());

  // In-page bot: same route as the headless simulation, driven through real key events.
  await page.evaluate((rules) => {
    interface G { phase: string; runTime: number; player: { x: number; y: number; z: number; yaw: number; pitch: number; state: string } }
    const game = (window as unknown as { __dawnline: G }).__dawnline;
    const held = new Set<string>();
    const set = (code: string, down: boolean): void => {
      if (down === held.has(code)) return;
      if (down) held.add(code); else held.delete(code);
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
    };
    const w = window as unknown as { __bot: { states: string[]; fps: number[]; pitch: number } };
    w.__bot = { states: [], fps: [], pitch: 0 };
    let last = performance.now();
    const tick = (now: number): void => {
      if (game.phase !== 'playing') {
        for (const c of [...held]) set(c, false);
        if (game.phase === 'finished') return;
        requestAnimationFrame(tick);
        return;
      }
      w.__bot.fps.push(now - last);
      last = now;
      const p = game.player;
      const d = -p.z;
      let targetX = p.x;
      let jump = false, slide = false, interact = false;
      for (const r of rules) {
        if (d < r.from || d >= r.to) continue;
        if (r.x !== undefined) targetX = r.x;
        if (r.jump) jump = true;
        if (r.slide) slide = true;
        if (r.interact) interact = true;
      }
      p.yaw = Math.atan2(-(targetX - p.x), 3);
      p.pitch = w.__bot.pitch;
      set('KeyW', true);
      set('ShiftLeft', true);
      set('Space', jump);
      set('KeyC', slide);
      set('KeyE', interact);
      if (!w.__bot.states.includes(p.state)) w.__bot.states.push(p.state);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, RULES);

  const shotsAt: [number, string, number][] = [
    [3, 'start', 0], [20, 'slide-gate', 0], [57, 'jumps', -0.1], [110, 'beam', -0.25], [124, 'vents', 0],
    [154, 'wall-approach', 0], [166, 'wallrun', 0], [196, 'combo', 0], [224, 'wallrun-left', -0.9], [251, 'ledge', 0],
    [268, 'final', -0.1], [322, 'finish-arch', 0],
  ];
  const t0 = Date.now();
  let phase = 'playing';
  while (Date.now() - t0 < 110000) {
    const s = await page.evaluate(() => {
      const g = (window as unknown as { __dawnline: { phase: string; player: { z: number } } }).__dawnline;
      return { phase: g.phase, d: -g.player.z };
    });
    phase = s.phase;
    if (phase !== 'playing') break;
    if (shotsAt.length && s.d >= shotsAt[0][0]) {
      const [, name, pitch] = shotsAt.shift() as [number, string, number];
      await page.evaluate((v) => { (window as unknown as { __bot: { pitch: number } }).__bot.pitch = v; }, pitch);
      await new Promise((r) => setTimeout(r, 60));
      await page.screenshot({ path: `${SHOTS}/${name}.png` });
      await page.evaluate(() => { (window as unknown as { __bot: { pitch: number } }).__bot.pitch = 0; });
    } else {
      await new Promise((r) => setTimeout(r, 30));
    }
  }
  await new Promise((r) => setTimeout(r, 500));
  await page.screenshot({ path: `${SHOTS}/finish.png` });

  const report = await page.evaluate(() => {
    const g = (window as unknown as { __dawnline: { phase: string; runTime: number; player: { x: number; y: number; z: number } } }).__dawnline;
    const bot = (window as unknown as { __bot: { states: string[]; fps: number[] } }).__bot;
    const f = bot.fps.slice(30).sort((a, b) => a - b);
    return {
      phase: g.phase,
      runTime: g.runTime,
      d: -g.player.z,
      states: bot.states,
      medianFrameMs: f[Math.floor(f.length / 2)],
      p95FrameMs: f[Math.floor(f.length * 0.95)],
      finishVisible: !(document.getElementById('finish') as HTMLElement).classList.contains('hidden'),
      finishTime: (document.getElementById('finish-time') as HTMLElement).textContent,
      best: localStorage.getItem('dawnline.bestTime'),
      renderer: (() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        const ext = gl?.getExtension('WEBGL_debug_renderer_info');
        return gl && ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown';
      })(),
    };
  });
  console.log(JSON.stringify(report, null, 2));
  if (report.phase !== 'finished' || !report.finishVisible || !report.best) {
    failed = true;
    console.log('FAIL: run did not reach the finish screen');
  }

  // Pause / resume / restart flow via the simulated pointer lock.
  await page.evaluate(() => (document.getElementById('btn-again') as HTMLElement).click());
  await new Promise((r) => setTimeout(r, 300));
  await page.evaluate(() => document.exitPointerLock());
  await new Promise((r) => setTimeout(r, 200));
  const paused = await page.evaluate(() => !(document.getElementById('pause') as HTMLElement).classList.contains('hidden'));
  await page.screenshot({ path: `${SHOTS}/pause.png` });
  await page.evaluate(() => (document.getElementById('btn-resume') as HTMLElement).click());
  await new Promise((r) => setTimeout(r, 200));
  const resumed = await page.evaluate(() => (window as unknown as { __dawnline: { phase: string } }).__dawnline.phase === 'playing');
  console.log(`pause overlay: ${paused ? 'PASS' : 'FAIL'}, resume: ${resumed ? 'PASS' : 'FAIL'}`);
  if (!paused || !resumed) failed = true;
} finally {
  await browser.close();
  await server.close();
}
if (errors.length) {
  failed = true;
  console.log('Runtime errors:\n' + errors.join('\n'));
} else {
  console.log('No runtime errors.');
}
process.exit(failed ? 1 : 0);
