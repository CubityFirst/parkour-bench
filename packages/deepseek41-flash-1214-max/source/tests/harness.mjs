import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

export const GAME_URL = process.env.GAME_URL || 'http://127.0.0.1:5173/';
export const ARTIFACTS = path.resolve('tests/artifacts');
fs.mkdirSync(ARTIFACTS, { recursive: true });

async function launchIsolatedBrowser(args) {
  if (process.env.CHROME_PATH) {
    return chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true, args });
  }
  let lastError = null;
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, headless: true, args });
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(
    `Could not launch a local Chrome/Edge in headless mode. Set CHROME_PATH to a Chromium browser executable. ${lastError ?? ''}`,
  );
}

/**
 * Launches headless Chromium with Pointer Lock simulated before navigation and
 * Fullscreen / Keyboard Lock disabled. No real mouse/keyboard or desktop focus is used.
 */
export async function openHarness(viewport = { width: 1440, height: 900 }) {
  const browser = await launchIsolatedBrowser([
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--hide-scrollbars',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--mute-audio',
  ]);
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    // Isolated headless test setup: pointer lock is simulated before any page script runs;
    // fullscreen and keyboard lock are disabled so the test can never capture the desktop.
    let lockedElement = null;
    Object.defineProperty(Document.prototype, 'pointerLockElement', {
      configurable: true,
      get() {
        return lockedElement;
      },
    });
    Object.defineProperty(Element.prototype, 'requestPointerLock', {
      configurable: true,
      value: function requestPointerLock() {
        lockedElement = this;
        document.dispatchEvent(new Event('pointerlockchange'));
        return Promise.resolve();
      },
    });
    Object.defineProperty(Document.prototype, 'exitPointerLock', {
      configurable: true,
      value: function exitPointerLock() {
        lockedElement = null;
        document.dispatchEvent(new Event('pointerlockchange'));
      },
    });
    Object.defineProperty(Element.prototype, 'requestFullscreen', {
      configurable: true,
      value: () => Promise.reject(new Error('Fullscreen disabled in headless test')),
    });
    Object.defineProperty(Document.prototype, 'exitFullscreen', {
      configurable: true,
      value: () => Promise.reject(new Error('Fullscreen disabled in headless test')),
    });
    try {
      if (navigator.keyboard) {
        Object.defineProperty(navigator.keyboard, 'lock', {
          configurable: true,
          value: () => Promise.reject(new Error('Keyboard lock disabled in headless test')),
        });
      }
      Object.defineProperty(navigator, 'keyboard', {
        configurable: true,
        get: () => ({ lock: () => Promise.reject(new Error('Keyboard lock disabled in headless test')), unlock: () => {} }),
      });
    } catch {
      // ignore
    }
    try {
      Object.defineProperty(navigator, 'userActivation', {
        configurable: true,
        get: () => ({ isActive: true, hasBeenActive: true }),
      });
    } catch {
      // ignore
    }
    window.__testIsolation = { fullscreen: 'disabled', keyboardLock: 'disabled', pointerLock: 'simulated' };
  });

  const page = await context.newPage();
  const logs = [];
  page.on('console', (msg) => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', (err) => logs.push(`[pageerror] ${err.message}`));
  await page.goto(GAME_URL, { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.dataset.gameReady === 'true' && window.__rooftopFlow, null, {
    timeout: 30000,
  });
  return { browser, context, page, logs };
}

export async function screenshot(page, name) {
  const file = path.join(ARTIFACTS, name);
  await page.waitForTimeout(120);
  await page.screenshot({ path: file });
  return file;
}

export function summarizeState(s) {
  return {
    t: +s.time.toFixed(2),
    pos: [s.player.x, s.player.y, s.player.z].map((v) => +v.toFixed(2)),
    vel: [s.player.vx, s.player.vy, s.player.vz].map((v) => +v.toFixed(2)),
    speed: +s.player.speed.toFixed(2),
    state: s.player.state,
    grounded: s.player.grounded,
    cp: s.checkpoint,
    section: s.section,
    respawning: s.respawning,
    phase: s.phase,
  };
}
