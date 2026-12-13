/** Capture menu + gameplay screenshots (headless, swiftshader) for visual review. */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const OUT = path.resolve(__dirname, 'shots');
const PORT = 5220;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PREINJECT = `(() => {
  let locked=null;
  Object.defineProperty(document,'pointerLockElement',{get:()=>locked,configurable:true});
  Element.prototype.requestPointerLock=function(){locked=this;document.dispatchEvent(new Event('pointerlockchange'));};
  document.exitPointerLock=function(){locked=null;document.dispatchEvent(new Event('pointerlockchange'));};
  Element.prototype.requestFullscreen=function(){return Promise.resolve();};
})();`;

function startServer() {
  return new Promise((resolve) => {
    const s = http.createServer(async (req, res) => {
      let u = decodeURIComponent((req.url || '/').split('?')[0]);
      if (u === '/') u = '/index.html';
      const fp = path.join(DIST, u);
      if (!fp.startsWith(DIST) || !existsSync(fp)) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
      res.end(await readFile(fp));
    });
    s.listen(PORT, () => resolve(s));
  });
}

async function main() {
  const { mkdir } = await import('node:fs/promises');
  await mkdir(OUT, { recursive: true });
  const server = await startServer();
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--headless=new', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1280,720'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  await page.evaluateOnNewDocument(PREINJECT);
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await page.waitForSelector('#btn-start');
  await sleep(1000);
  await page.screenshot({ path: path.join(OUT, 'menu.png') });

  await page.evaluate(() => document.getElementById('btn-start').click());
  await sleep(800);
  await page.screenshot({ path: path.join(OUT, 'play-start.png') });

  // Look around a touch via camera yaw and move forward into section 2.
  await page.evaluate(() => {
    const inp = window.__game.getTestHandles().input;
    inp.setKeyForTest('KeyW', true);
    inp.setKeyForTest('ShiftLeft', true);
  });
  await sleep(1800);
  await page.screenshot({ path: path.join(OUT, 'play-run.png') });

  // Teleport the player near the wall-run section for a look (test handle).
  await page.evaluate(() => {
    const p = window.__game.getTestHandles().player;
    p.velocity.set(0, 0, 0);
    p.position.set(162, 37.1, 2);
    p.prevPosition.set(162, 37.1, 2);
  });
  await sleep(700);
  await page.screenshot({ path: path.join(OUT, 'play-wallrun-area.png') });

  await browser.close();
  server.close();
  console.log('shots written to', OUT);
}
main();
