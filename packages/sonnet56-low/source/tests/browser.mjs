// Headless smoke test. Pointer lock is faked before navigation; fullscreen and keyboard lock are disabled.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const server = await createServer({ server: { port: 5391, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--mute-audio'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript(() => {
    let locked = null;
    Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => locked });
    Element.prototype.requestPointerLock = function () { locked = this; document.dispatchEvent(new Event('pointerlockchange')); return Promise.resolve(); };
    Document.prototype.exitPointerLock = function () { locked = null; document.dispatchEvent(new Event('pointerlockchange')); };
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('disabled'));
    if (navigator.keyboard) navigator.keyboard.lock = () => Promise.reject(new Error('disabled'));
  });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://127.0.0.1:5391/');
  await page.waitForTimeout(1500);
  const shot = (name) => page.screenshot({ path: `shots/${name}.png` });
  const g = (fn, arg) => page.evaluate(fn, arg);
  await shot('01-menu');
  await page.click('[data-a=start]');
  await page.waitForTimeout(400);
  await shot('02-start');

  await page.keyboard.down('Shift'); await page.keyboard.down('w');
  await page.waitForTimeout(1000);
  const moved = await g(() => -window.__game.player.body.z);
  console.log('moved with real key events:', moved.toFixed(1));
  if (moved < 5) errors.push('did not move');
  await page.keyboard.up('w'); await page.keyboard.up('Shift');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await shot('03-pause');
  await page.click('[data-a=resume]');
  await page.keyboard.press('r');

  // Vantage points: [name, x, y, distance, yaw, pitch]
  const views = [
    ['04-duct', 0, 0, 24, 0, -0.08], ['05-climb', 0, 0, 98, 0, 0], ['06-bridge', 0, 2.4, 137, 0, -0.18],
    ['07-wall', 0.8, -0.5, 227, -0.1, 0], ['08-relay', 0, -1, 344, 0, -0.05], ['09-cable', 0, -2, 446, 0, -0.3],
    ['10-finish', 0, -9, 489, 0, 0.05], ['11-lookdown', 0, 0, 56, 0, -1.2],
  ];
  for (const [name, x, y, d, yaw, pitch] of views) {
    await g(([x, y, d, yaw, pitch]) => {
      const game = window.__game;
      game.checkpoints.index = game.level.checkpoints.reduce((n, c, i) => (-c.z <= d ? i : n), 0);
      game.player.reset(x, y, -d);
      game.view.face(yaw); game.view.pitch = pitch;
    }, [x, y, d, yaw, pitch]);
    await page.waitForTimeout(350);
    await shot(name);
  }
  const stats = await g(async () => {
    let frames = 0; const t = performance.now();
    await new Promise((done) => { const tick = () => { frames++; performance.now() - t < 2000 ? requestAnimationFrame(tick) : done(); }; tick(); });
    const info = window.__game.renderer.info.render;
    return { fps: frames / 2, calls: info.calls, triangles: info.triangles };
  });
  console.log('render stats:', stats);

  // Cable ride into the finish, driven by the live game loop.
  await g(() => { const game = window.__game; game.checkpoints.index = game.level.checkpoints.length - 2; game.player.reset(0, -2, -450); game.view.face(0); });
  await page.keyboard.down('Shift'); await page.keyboard.down('w');
  await page.waitForFunction(() => window.__game.player.parkour.zip > 0.35, null, { timeout: 8000 });
  await shot('12-riding');
  await page.waitForFunction(() => window.__game.state.mode === 'finished', null, { timeout: 15000 });
  await page.keyboard.up('w'); await page.keyboard.up('Shift');
  await shot('13-complete');
  await page.click('[data-a=restart]');
  const after = await g(() => ({ mode: window.__game.state.mode, time: window.__game.state.time, best: window.__game.state.best }));
  console.log('after restart:', after);
} finally {
  await browser.close();
  await server.close();
}
console.log(errors.length ? errors : 'no console errors');
process.exit(errors.length ? 1 : 0);
