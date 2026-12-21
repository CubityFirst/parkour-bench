/**
 * Isolated headless Chrome session against a private Vite dev server.
 * Pointer lock is faked before navigation, full screen and keyboard lock are
 * disabled, and all input is synthetic inside the headless page, so nothing on
 * the real desktop is ever focused or captured.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const shots = fileURLToPath(new URL('../.tmp/shots/', import.meta.url));

const BROWSERS = [
  process.env.BROWSER_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

function fakeDesktopCapture() {
  let locked = null;
  const changed = () => document.dispatchEvent(new Event('pointerlockchange'));
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => locked });
  Element.prototype.requestPointerLock = function () {
    locked = this;
    queueMicrotask(changed);
    return Promise.resolve();
  };
  Document.prototype.exitPointerLock = function () {
    locked = null;
    queueMicrotask(changed);
  };
  Element.prototype.requestFullscreen = () => Promise.reject(new Error('disabled in tests'));
  Document.prototype.exitFullscreen = () => Promise.resolve();
  Object.defineProperty(Navigator.prototype, 'keyboard', {
    configurable: true,
    get: () => ({ lock: () => Promise.resolve(), unlock: () => {} }),
  });
}

export async function openGame({ width = 1600, height = 900 } = {}) {
  const executablePath = BROWSERS.find((path) => path && existsSync(path));
  if (!executablePath) throw new Error('No Chrome or Edge found; set BROWSER_PATH.');
  mkdirSync(shots, { recursive: true });

  const server = await createServer({ root, logLevel: 'error', server: { port: 5613, strictPort: false } });
  await server.listen();
  const url = server.resolvedUrls.local[0];

  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--no-first-run'],
    defaultViewport: { width, height },
  });
  const page = await browser.newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warn') problems.push(`${message.type()}: ${message.text()}`);
  });
  await page.evaluateOnNewDocument(fakeDesktopCapture);
  await page.goto(`${url}?debug`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game, { timeout: 30000 });

  return {
    page,
    url,
    problems,
    shot: (name) => page.screenshot({ path: `${shots}${name}.png` }),
    close: async () => {
      await browser.close();
      await server.close();
    },
  };
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
