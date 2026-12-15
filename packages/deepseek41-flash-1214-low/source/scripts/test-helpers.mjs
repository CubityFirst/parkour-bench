// Shared helpers for the headless test scripts.
//
// Testing policy (see README): tests are headless-only. Pointer lock is mocked
// before navigation, fullscreen and keyboard lock are disabled, and no real
// desktop focus, mouse or keyboard input is ever captured.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const GAME_URL = process.env.GAME_URL || 'http://127.0.0.1:5173/';

export function findChrome() {
  const envPath = process.env.CHROME_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;

  const home = os.homedir();
  const candidates = [];
  if (process.platform === 'win32') {
    const roots = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
    for (const root of roots) {
      candidates.push(path.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'));
      candidates.push(path.join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
      candidates.push(path.join(root, 'Chromium', 'Application', 'chrome.exe'));
    }
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    candidates.push('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
    candidates.push('/Applications/Chromium.app/Contents/MacOS/Chromium');
  } else {
    candidates.push('/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser');
    candidates.push('/usr/bin/microsoft-edge', '/snap/bin/chromium');
  }
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  // Last resort: a Playwright-managed Chromium if one happens to be installed.
  try {
    const bundled = chromium.executablePath();
    if (bundled && fs.existsSync(bundled)) return bundled;
  } catch {
    /* ignore */
  }
  return null;
}

export const HEADLESS_ARGS = [
  '--disable-features=FullscreenAPI,KeyboardLock',
  '--disable-fullscreen',
  '--hide-scrollbars',
  '--mute-audio',
  '--disable-background-networking',
  '--no-first-run',
  '--no-default-browser-check',
];

export async function launchHeadless() {
  const executablePath = findChrome();
  const options = { headless: true, args: HEADLESS_ARGS };
  if (executablePath) options.executablePath = executablePath;
  else options.channel = 'chrome';
  return chromium.launch(options);
}

/**
 * Installs the pointer-lock / fullscreen / keyboard-lock test doubles. Must be
 * called on the BrowserContext BEFORE the page navigates.
 */
export async function installPointerLockMock(context) {
  await context.addInitScript(() => {
    let locked = null;
    Object.defineProperty(Document.prototype, 'pointerLockElement', {
      configurable: true,
      get() {
        return locked;
      },
    });
    Element.prototype.requestPointerLock = function requestPointerLock() {
      locked = this;
      document.dispatchEvent(new Event('pointerlockchange'));
      return Promise.resolve();
    };
    Document.prototype.exitPointerLock = function exitPointerLock() {
      locked = null;
      document.dispatchEvent(new Event('pointerlockchange'));
    };
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('fullscreen disabled for tests'));
    Element.prototype.webkitRequestFullscreen = () => Promise.reject(new Error('fullscreen disabled for tests'));
    if (navigator.keyboard && typeof navigator.keyboard.lock === 'function') {
      navigator.keyboard.lock = () => Promise.reject(new Error('keyboard lock disabled for tests'));
    }
  });
}
