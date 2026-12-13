import { chromium } from 'playwright-core';

// Install before navigation, including in child frames. Never forward capture
// requests to the desktop, even when a game requires lock to accept input.
export function isolateInput() {
  let target = null;
  const change = () => setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
  Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => target });
  Object.defineProperty(Element.prototype, 'requestPointerLock', {
    value: async function () { target = this; change(); },
  });
  Object.defineProperty(Document.prototype, 'exitPointerLock', {
    value() { if (target) { target = null; change(); } },
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.exitPointerLock();
  }, true);
  const deny = async () => { throw new DOMException('Disabled in benchmark', 'NotAllowedError'); };
  for (const key of ['requestFullscreen', 'webkitRequestFullscreen', 'webkitRequestFullScreen']) {
    if (key in Element.prototype) Object.defineProperty(Element.prototype, key, { value: deny });
  }
  if (navigator.keyboard) Object.defineProperty(navigator.keyboard, 'lock', { value: deny });
}

export async function launchTestBrowser(args = []) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args });
  return {
    async newContext(options) {
      const context = await browser.newContext(options);
      await context.addInitScript(isolateInput);
      return context;
    },
    async newPage(options) {
      const page = await browser.newPage(options);
      await page.context().addInitScript(isolateInput);
      return page;
    },
    close: () => browser.close(),
  };
}
