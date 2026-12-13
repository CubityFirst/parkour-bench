import assert from 'node:assert/strict';
import test from 'node:test';
import { launchTestBrowser } from './test-browser.mjs';
import { shoot } from './shoot.mjs';

test('visible browser runs are rejected before launch', async () => {
  await assert.rejects(shoot({ headed: true }), /disabled/);
});

test('only simulated capture is exposed to test pages and frames', async () => {
  const browser = await launchTestBrowser();
  try {
    const page = await browser.newPage();
    await page.goto('data:text/html,<canvas></canvas><iframe srcdoc="<canvas></canvas>"></iframe>');
    for (const frame of page.frames()) {
      const result = await frame.evaluate(async () => {
        const canvas = document.querySelector('canvas');
        // Never exercise native capture, even if the isolation script regresses.
        const simulated = fn => !Function.prototype.toString.call(fn).includes('[native code]');
        if (!simulated(canvas.requestPointerLock) || !simulated(canvas.requestFullscreen))
          throw new Error('Native capture exposed');
        const changed = () => new Promise(resolve =>
          document.addEventListener('pointerlockchange', () => resolve(document.pointerLockElement), { once: true }));
        const acquired = changed();
        await canvas.requestPointerLock();
        const locked = (await acquired) === canvas;
        const released = changed();
        document.exitPointerLock();
        const unlocked = (await released) === null;
        const fullscreen = await canvas.requestFullscreen().catch(e => e.name);
        return { locked, unlocked, fullscreen };
      });
      assert.deepEqual(result, { locked: true, unlocked: true, fullscreen: 'NotAllowedError' });
    }
  } finally {
    await browser.close();
  }
});
