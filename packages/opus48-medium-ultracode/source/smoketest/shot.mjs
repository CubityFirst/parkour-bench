import puppeteer from 'puppeteer-core';

const URL = process.env.SMOKE_URL || 'http://127.0.0.1:5181';
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl',
    '--ignore-gpu-blocklist', '--window-size=1280,720', '--hide-scrollbars'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => (window.__fakeLock ? document.querySelector('canvas') : null) });
    Element.prototype.requestPointerLock = function () { window.__fakeLock = true; document.dispatchEvent(new Event('pointerlockchange')); };
    document.exitPointerLock = function () { window.__fakeLock = false; document.dispatchEvent(new Event('pointerlockchange')); };
    Element.prototype.requestFullscreen = () => Promise.resolve();
  });
  await page.goto(URL, { waitUntil: 'networkidle0' });
  await sleep(600);

  // Menu screenshot.
  await page.screenshot({ path: 'shot-menu.png' });

  await page.evaluate(() => window.__game.testApi.start());
  await sleep(300);

  // Pose the camera at a scenic rooftop viewpoint and render a few frames.
  const poses = [
    { name: 'shot-start.png', pos: [0, 0, -2], yaw: 0, pitch: -0.05 },
    { name: 'shot-jumps.png', pos: [1, 2.6, -37], yaw: 0, pitch: -0.1 },
    { name: 'shot-vents.png', pos: [0, 0.8, -86], yaw: 0, pitch: -0.05 },
    { name: 'shot-wall.png', pos: [2.4, 1.6, -114], yaw: 0, pitch: 0.0 },
  ];
  for (const p of poses) {
    await page.evaluate((pp) => {
      const s = window.__game.testApi.player.state;
      s.position.set(pp.pos[0], pp.pos[1], pp.pos[2]);
      s.velocity.set(0, 0, 0);
      s.yaw = pp.yaw;
      s.pitch = pp.pitch;
    }, p);
    await sleep(350);
    await page.screenshot({ path: p.name });
    console.log('captured', p.name);
  }
} finally {
  await browser.close();
}
