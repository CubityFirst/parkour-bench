/**
 * Headless browser smoke test and screenshots. It never touches the desktop: Chrome runs
 * headless, pointer lock is faked before navigation and fullscreen/keyboard lock are stubbed.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const PORT = 5347;
const server = await preview({ preview: { port: PORT, strictPort: true, host: '127.0.0.1' } });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--mute-audio'] });
const errors = [];
let failed = false;
const check = (ok, label) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`); failed ||= !ok; };

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript(() => {
    let locked = null;
    Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => locked });
    Element.prototype.requestPointerLock = function () {
      locked = this;
      queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
      return Promise.resolve();
    };
    Document.prototype.exitPointerLock = function () {
      locked = null;
      queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
    };
    Element.prototype.requestFullscreen = () => Promise.resolve();
    if (navigator.keyboard) navigator.keyboard.lock = () => Promise.resolve();
  });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  mkdirSync('tests/shots', { recursive: true });
  const shot = (name) => page.screenshot({ path: `tests/shots/${name}.png` });
  const state = () => page.evaluate(() => {
    const g = window.__game;
    return { pos: { ...g.player.body.pos }, state: g.player.state, phase: g.run.phase, time: g.run.time };
  });

  await page.goto(`http://127.0.0.1:${PORT}/?debug`);
  await page.waitForFunction(() => window.__game);
  await page.waitForTimeout(1200);
  await shot('01-menu');

  await page.click('[data-action="start"]');
  await page.waitForTimeout(500);
  await shot('02-start');
  const before = await state();
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(900);
  const running = await state();
  check(running.phase === 'playing' && running.pos.z < before.pos.z - 4, 'sprinting moves the runner');
  await page.keyboard.press('KeyC', { delay: 250 });
  await page.keyboard.up('KeyW');
  await page.keyboard.up('Shift');
  check((await state()).time > 0.8, 'timer runs');

  await page.keyboard.press('Escape');
  await page.evaluate(() => document.exitPointerLock());
  await page.waitForTimeout(300);
  check((await state()).phase === 'paused', 'escape pauses');
  await shot('03-pause');
  await page.click('[data-action="resume"]');
  await page.waitForTimeout(200);
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(200);
  check(Math.abs((await state()).pos.z - 3) < 0.3, 'R restarts from checkpoint');

  const view = async (name, x, y, z, yaw = 0, pitch = -0.1, settle = 500) => {
    await page.evaluate((a) => window.__game.teleport(...a), [x, y, z, yaw, pitch]);
    await page.waitForTimeout(settle);
    await shot(name);
  };
  await view('04-tutorial', 0, 40, -4, 0, -0.08);
  await view('05-jumps', 0, 40, -56, 0, -0.18);
  await view('06-vents', 0, 39.3, -119, 0, -0.05);
  await view('07-wallrun', 0, 39.3, -196, -0.22, 0);
  await view('08-combo', 13, 39.3, -239, -Math.PI / 2, -0.08);
  await view('09-final', 76, 39.3, -251, 0, -0.06);
  await view('10-cable', 76, 41.5, -287, 0, -0.2);
  await view('11-finish', 76, 33.4, -488, 0, 0.04);
  await view('16-alley', 76, 35.2, -366, 0, -0.05);
  await view('17-plant', 76, 34.2, -407, 0, -0.05);
  await view('18-leftwall', 76, 34.2, -424, 0.2, 0);
  await view('19-rails', 3, 40, 4, 0.5, -0.3);
  await view('12-lookdown', 0, 40, -10, 0, -1.25);

  // Mid-move shots: wall run and cable ride.
  await page.evaluate(() => window.__game.teleport(2.7, 39.3, -198, 0, 0));
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.__game.player.body.pos.z < -204.3, null, { polling: 'raf' });
  await page.keyboard.down('Space');
  await page.waitForFunction(() => window.__game.player.state === 'wallrun', null, { timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(350);
  check((await state()).state === 'wallrun', 'wall run starts in the browser');
  await shot('13-wallrunning');
  await page.keyboard.up('Space');
  await page.evaluate(() => window.__game.teleport(76, 41.5, -292, 0, -0.55));
  await page.waitForFunction(() => window.__game.player.state === 'zip', null, { timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(900);
  check((await state()).state === 'zip', 'cable grab works');
  await shot('14-zip');
  await page.keyboard.up('KeyW');
  await page.keyboard.up('Shift');

  await page.evaluate(() => window.__game.teleport(0, 39.3, -120, 0, 0));
  await page.keyboard.down('Shift');
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.__game.player.body.pos.z < -126, null, { polling: 'raf' });
  await page.keyboard.down('KeyC');
  await page.waitForTimeout(250);
  check((await state()).state === 'slide', 'C slides');
  await shot('20-slide');
  await page.keyboard.up('KeyC');
  await page.evaluate(() => window.__game.teleport(76, 35.2, -368, 0, -0.15));
  await page.waitForFunction(() => window.__game.player.body.pos.z < -375, null, { polling: 'raf' });
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__game.player.state === 'vault', null, { polling: 'raf', timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(110);
  check((await state()).state === 'vault', 'E vaults');
  await shot('21-vault');
  await page.keyboard.up('KeyW');
  await page.keyboard.up('Shift');

  await page.evaluate(() => window.__game.teleport(0, 25, -60, 0));
  await page.waitForTimeout(300);
  check((await state()).pos.y > 30, 'falling respawns');

  const info = await page.evaluate(async () => {
    const r = window.__game.renderer;
    r.info.autoReset = false;
    r.info.reset();
    const gl = r.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    r.info.reset();
    await new Promise((done) => requestAnimationFrame(done));
    return { calls: r.info.render.calls, tris: r.info.render.triangles, gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) };
  });
  const fps = await page.evaluate(() => new Promise((done) => {
    let n = 0; const t0 = performance.now();
    const tick = () => { if (++n < 120) requestAnimationFrame(tick); else done((n * 1000) / (performance.now() - t0)); };
    requestAnimationFrame(tick);
  }));
  console.log('render', JSON.stringify(info), `fps ${fps.toFixed(0)}`);

  await page.evaluate(() => window.__game.teleport(76, 33.4, -509, 0));
  await page.waitForTimeout(400);
  check((await state()).phase === 'finished', 'finish line completes the level');
  await shot('15-complete');
  check(errors.length === 0, `no console errors ${errors.join(' | ')}`);
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
