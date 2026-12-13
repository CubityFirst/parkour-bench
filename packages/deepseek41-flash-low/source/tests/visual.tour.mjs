/**
 * Dev-only visual tour: boots the build in an isolated headless browser,
 * teleports to each section and saves a screenshot. Not part of the test suite.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const PORT = 5312;
const URL = `http://127.0.0.1:${PORT}/`;
const candidates = [
  join(homedir(), 'AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe'),
  join(homedir(), 'AppData/Local/ms-playwright/chromium-1217/chrome-win64/chrome.exe'),
];
const executablePath = candidates.find((p) => existsSync(p));
if (!executablePath) process.exit(0);

mkdirSync('tests/screens', { recursive: true });
const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  { stdio: 'ignore' },
);

const waitForServer = async () => {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(URL)).ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
};

const shots = [
  { name: '10-start', x: 0, y: 0, z: 2, yaw: 0 },
  { name: '11-jumps', x: 0, y: -1, z: -40, yaw: 0 },
  { name: '12-slide', x: 0, y: -3.2, z: -100, yaw: 0 },
  { name: '13-wallrun', x: 6.5, y: -3.2, z: -125, yaw: -0.5 },
  { name: '14-combo', x: 0, y: -3.6, z: -152, yaw: 0 },
  { name: '15-final', x: 0, y: -4.8, z: -292, yaw: 0 },
  { name: '16-lookback', x: 0, y: -3.2, z: -100, yaw: Math.PI },
  { name: '17-gap', x: 0, y: -2.6, z: -76, yaw: 0 },
];

let browser;
try {
  await waitForServer();
  browser = await chromium.launch({
    executablePath,
    headless: true,
    args: [
      '--disable-fullscreen',
      '--disable-keyboard-lock',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--window-position=-32000,-32000',
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(window.__game));
  await page.waitForTimeout(900);
  await page.click('#btn-start');
  await page.waitForTimeout(500);

  for (const s of shots) {
    await page.evaluate((p) => window.__game.teleport(p.x, p.y, p.z, p.yaw), s);
    await page.waitForTimeout(450);
    await page.screenshot({ path: `tests/screens/${s.name}.png` });
  }
  const info = await page.evaluate(() => {
    const g = window.__game;
    return { state: g.debug.state, z: g.debug.player.pos.z };
  });
  console.log('tour complete', info);

  // sprint shot to check the first-person body + FOV
  await page.evaluate(() => window.__game.teleport(6, 0, 2, 0));
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'tests/screens/18-sprint.png' });
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
} catch (e) {
  console.log('tour failed', e.message);
} finally {
  if (browser) await browser.close();
  server.kill();
}
