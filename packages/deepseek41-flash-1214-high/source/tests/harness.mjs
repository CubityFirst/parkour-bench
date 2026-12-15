import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const OUT = path.resolve('test-results');
fs.mkdirSync(OUT, { recursive: true });
export const GAME_URL = process.env.GAME_URL || 'http://127.0.0.1:5173/';

/** Locate a Chromium binary: explicit env override → Playwright default → cached builds. */
export function findChrome() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  try {
    const builtIn = chromium.executablePath();
    if (builtIn && fs.existsSync(builtIn)) return builtIn;
  } catch {
    /* fall through to cache scan */
  }
  const cacheRoots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'ms-playwright') : null,
    path.join(os.homedir(), '.cache', 'ms-playwright'),
    path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright'),
  ].filter(Boolean);
  const relativeBins = [
    ['chrome-win64', 'chrome.exe'],
    ['chrome-win', 'chrome.exe'],
    ['chrome-linux64', 'chrome'],
    ['chrome-linux', 'chrome'],
    ['chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'],
    ['chrome-mac-arm64', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'],
  ];
  for (const root of cacheRoots) {
    if (!fs.existsSync(root)) continue;
    const versions = fs
      .readdirSync(root)
      .filter((d) => /^chromium-\d+$/.test(d))
      .sort()
      .reverse();
    for (const v of versions) {
      for (const rel of relativeBins) {
        const candidate = path.join(root, v, ...rel);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  return undefined;
}
export const CHROME = findChrome();

/**
 * Headless-only test harness. Pointer lock is simulated before navigation, and
 * fullscreen + keyboard lock are disabled; no real desktop focus or input is used.
 */
export async function launchGame(options = {}) {
  const viewport = options.viewport ?? { width: 1600, height: 900 };
  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME,
    args: [
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--disable-features=KeyboardLock,FullscreenAPI',
      '--mute-audio',
    ],
  });
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    let locked = null;
    Object.defineProperty(Document.prototype, 'pointerLockElement', {
      configurable: true,
      get() {
        return locked;
      },
    });
    Element.prototype.requestPointerLock = function () {
      locked = this;
      queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
      return Promise.resolve();
    };
    Document.prototype.exitPointerLock = function () {
      if (locked) {
        locked = null;
        queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')));
      }
    };
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('fullscreen disabled in tests'));
    if (navigator.keyboard) {
      try {
        navigator.keyboard.lock = () => Promise.reject(new Error('keyboard lock disabled in tests'));
      } catch {
        /* ignore */
      }
    }
  });
  const page = await context.newPage();
  const logs = [];
  page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${e.stack}`));
  await page.goto(options.url ?? GAME_URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => !!window.__rooftopFlow, null, { timeout: 20000 });
  await page.waitForTimeout(700);
  return { browser, context, page, logs };
}

export async function state(page) {
  return page.evaluate(() => window.__rooftopFlow.state());
}

export async function teleport(page, x, y, z, yaw = 0, pitch = 0) {
  await page.evaluate(([px, py, pz, pyaw, ppitch]) => window.__rooftopFlow.teleport(px, py, pz, pyaw, ppitch), [x, y, z, yaw, pitch]);
  await page.waitForTimeout(80);
}

export async function waitFor(page, predicate, timeout = 15000, interval = 50) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const s = await state(page);
    if (predicate(s)) return s;
    await page.waitForTimeout(interval);
  }
  throw new Error(`waitFor timed out. State: ${JSON.stringify(await state(page))}`);
}

export async function startGame(page) {
  await page.click('#btn-start');
  await page.waitForTimeout(400);
}

export async function holdKeys(page, keys, ms) {
  for (const k of keys) await page.keyboard.down(k);
  await page.waitForTimeout(ms);
  for (const k of keys) await page.keyboard.up(k);
}

export function screenshot(page, name) {
  return page.screenshot({ path: path.join(OUT, name) });
}

export function assert(cond, message) {
  if (!cond) throw new Error(`ASSERT: ${message}`);
}
