import path from 'node:path';
import { ARTIFACTS, openHarness } from './harness.mjs';

const { browser, page, logs } = await openHarness({ width: 1440, height: 900 });
await page.waitForTimeout(600);
await page.click('#btn-start');
await page.waitForTimeout(2550); // let the intro banner finish

const shot = async (name, setup, { clean = true } = {}) => {
  await page.evaluate(setup);
  await page.evaluate(() => window.__rooftopFlow.freeze(true));
  if (clean) await page.waitForTimeout(2850);
  await page.screenshot({ path: path.join(ARTIFACTS, name) });
  await page.evaluate(() => window.__rooftopFlow.freeze(false));
  console.log('shot', name);
};

const waitVisible = (selector) =>
  page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const cs = getComputedStyle(el);
      return cs.visibility === 'visible' && parseFloat(cs.opacity) > 0.85;
    },
    selector,
    { polling: 100, timeout: 25000 },
  );

await shot('10-sprint.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0, 60, 8, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  dbg.advance(0.27);
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
});

await shot('11-slide.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0, 60, 8, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  dbg.advance(0.32);
  dbg.tap('KeyC');
  dbg.advance(0.27);
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
});

await shot('12-vault.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0, 60, 8, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  dbg.advance(0.32);
  dbg.tap('KeyC');
  let guard = 0;
  while (dbg.getState().player.z > -1.62 && guard++ < 400) dbg.advance(1 / 120);
  dbg.tap('KeyE');
  dbg.advance(0.17);
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
});

await shot('13-s2-jump.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0.5, 59.2, -23.2, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  let jumped = false;
  let hold = 0;
  for (let i = 0; i < 600; i++) {
    const s = dbg.getState();
    if (!jumped && s.player.z <= -28.55) {
      dbg.key('Space', true);
      jumped = true;
    }
    if (jumped) {
      hold += 1 / 120;
      if (hold >= 0.38) dbg.key('Space', false);
      if (hold >= 0.34) break;
    }
    // gentle steer toward s2b lane
    const u = Math.max(-7, Math.min(7, 2.0 - s.player.x - 0.2 * s.player.vx));
    dbg.setView(Math.atan2(-u, 5), 0);
    dbg.advance(1 / 120);
  }
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
  dbg.key('Space', false);
});

await shot('14-cp1.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(3.0, 59.4, -62.9, 0);
  dbg.setView(0, 0.03);
  dbg.advance(1 / 60);
});

await shot('15-s3-ducts.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(2.0, 59.4, -76.1, 0);
  dbg.setView(0, -0.04);
  dbg.advance(1 / 60);
});

await shot('16-s3-slide.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(2.0, 59.4, -77.2, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  let guard = 0;
  while (dbg.getState().player.z > -78.97 && guard++ < 500) dbg.advance(1 / 120);
  dbg.tap('KeyC');
  dbg.advance(0.27);
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
});

await shot('17-wallrun-right.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(1.0, 59.4, -110.3, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  let jumped = false;
  let hold = 0;
  let inWall = 0;
  for (let i = 0; i < 900; i++) {
    const s = dbg.getState();
    const u = Math.max(-7, Math.min(7, 1.97 - s.player.x - 0.2 * s.player.vx));
    dbg.setView(Math.atan2(-u, 3.0), 0);
    if (!jumped && s.player.z <= -115.03) {
      dbg.key('Space', true);
      jumped = true;
    }
    if (jumped) {
      hold += 1 / 120;
      if (hold >= 0.4) dbg.key('Space', false);
    }
    if (dbg.getState().player.state === 'wallrun') {
      inWall += 1 / 120;
      if (inWall >= 0.56) break;
    }
    dbg.advance(1 / 120);
  }
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
  dbg.key('Space', false);
});

await shot('18-flow-vault.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0.5, 58.4, -148.3, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  let pressed = false;
  let hold = 0;
  for (let i = 0; i < 700; i++) {
    const s = dbg.getState();
    if (!pressed && s.player.z <= -151.15) {
      dbg.tap('KeyE');
      pressed = true;
    }
    if (pressed) {
      hold += 1 / 120;
      if (hold >= 0.16) break;
    }
    const u = Math.max(-7, Math.min(7, 0.4 - s.player.x - 0.2 * s.player.vx));
    dbg.setView(Math.atan2(-u, 5.0), 0);
    dbg.advance(1 / 120);
  }
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
});

await shot('19-wallrun-left.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(-3.85, 58.6, -164.6, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  let jumped = false;
  let hold = 0;
  let inWall = 0;
  for (let i = 0; i < 900; i++) {
    const s = dbg.getState();
    const u = Math.max(-7, Math.min(7, -3.93 - s.player.x - 0.2 * s.player.vx));
    dbg.setView(Math.atan2(-u, 3.0), 0);
    if (!jumped && s.player.z <= -169.45) {
      dbg.key('Space', true);
      jumped = true;
    }
    if (jumped) {
      hold += 1 / 120;
      if (hold >= 0.4) dbg.key('Space', false);
    }
    if (dbg.getState().player.state === 'wallrun') {
      inWall += 1 / 120;
      if (inWall >= 0.5) break;
    }
    dbg.advance(1 / 120);
  }
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
  dbg.key('Space', false);
});

await shot('20-s5c-slide.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(-3.8, 58.6, -186.1, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  let guard = 0;
  while (dbg.getState().player.z > -188.55 && guard++ < 500) dbg.advance(1 / 120);
  dbg.tap('KeyC');
  dbg.advance(0.25);
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
});

await shot('21-final-jump.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0.0, 58.2, -210.2, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  let jumped = false;
  let hold = 0;
  for (let i = 0; i < 700; i++) {
    const s = dbg.getState();
    if (!jumped && s.player.z <= -215.95) {
      dbg.key('Space', true);
      jumped = true;
    }
    if (jumped) {
      hold += 1 / 120;
      if (hold >= 0.38) dbg.key('Space', false);
      if (hold >= 0.34) break;
    }
    dbg.advance(1 / 120);
  }
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
  dbg.key('Space', false);
});

await shot('22-finish-arch.png', () => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(2.4, 56.4, -255.9, 0);
  dbg.setView(0, -0.025);
  dbg.advance(1 / 60);
});

// --- Pause menu & controls modal ---
await page.evaluate(() => window.__rooftopFlow.teleport(0, 60, 8, 0));
await page.evaluate(() =>
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true })),
);
await waitVisible('.screen-pause.is-active');
await page.screenshot({ path: path.join(ARTIFACTS, '30-pause.png') });
await page.click('#btn-controls-pause');
await waitVisible('.modal.is-open');
await page.screenshot({ path: path.join(ARTIFACTS, '31-controls-modal.png') });

console.log('LOGS/ERRORS:', logs.filter((l) => l.includes('pageerror') || l.includes('[error]')).join('\n') || 'none');
await browser.close();
