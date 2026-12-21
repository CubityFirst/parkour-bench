// Frame-rate and draw-call check in the same isolated headless Chrome as browser.mjs.
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

const server = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { port: 5392, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const extra = process.argv.slice(2);
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11', '--mute-audio', ...extra],
  defaultViewport: { width: 1920, height: 1080 },
});
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => {
    Element.prototype.requestPointerLock = () => Promise.resolve();
    Element.prototype.requestFullscreen = () => Promise.resolve();
    if (navigator.keyboard) navigator.keyboard.lock = () => Promise.resolve();
  });
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.__game);
  const measure = () =>
    page.evaluate(async () => {
      const game = window.__game;
      const r = game.renderer;
      // Count every render call of one frame (world, shadows and body).
      r.info.autoReset = false;
      await new Promise((done) => requestAnimationFrame(done));
      r.info.reset();
      await new Promise((done) => requestAnimationFrame(done));
      const calls = r.info.render.calls;
      const triangles = r.info.render.triangles;
      r.info.autoReset = true;
      const start = performance.now();
      let frames = 0;
      await new Promise((done) => {
        const tick = () => (performance.now() - start < 3000 ? (frames++, requestAnimationFrame(tick)) : done());
        requestAnimationFrame(tick);
      });
      // CPU and GPU cost of one frame, forced to completion by reading a pixel back.
      const gl = r.getContext();
      const pixel = new Uint8Array(4);
      const t0 = performance.now();
      for (let i = 0; i < 60; i++) {
        game.draw(0);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      }
      return { fps: +(frames / 3).toFixed(1), msPerFrame: +((performance.now() - t0) / 60).toFixed(2), calls, triangles };
    });
  console.log('menu   ', await measure());
  await page.click('[data-action="start"]');
  console.log('playing', await measure());
} finally {
  await browser.close();
  await server.close();
}
