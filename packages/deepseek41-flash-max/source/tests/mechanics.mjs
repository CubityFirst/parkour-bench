/**
 * Headless mechanics verification. All input is virtual; the browser is never
 * focused, no real keyboard/mouse is captured, fullscreen and keyboard lock are
 * disabled, and pointer lock is simulated before navigation.
 */
import { chromium } from 'playwright-core';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'tests', 'shots');
const CHROME =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const INIT_SCRIPT = `
(() => {
  const gameCanvas = () => document.getElementById('game');
  let fakeLocked = true;
  Object.defineProperty(Document.prototype, 'pointerLockElement', {
    configurable: true,
    get() { return fakeLocked ? gameCanvas() : null; },
  });
  Element.prototype.requestPointerLock = function () {
    fakeLocked = true;
    setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
    return Promise.resolve();
  };
  Document.prototype.exitPointerLock = function () {
    fakeLocked = false;
    setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0);
  };
  Element.prototype.requestFullscreen = function () {
    return Promise.reject(new DOMException('fullscreen disabled for testing', 'NotAllowedError'));
  };
  Object.defineProperty(Document.prototype, 'fullscreenElement', {
    configurable: true,
    get() { return null; },
  });
  if (navigator.keyboard) {
    Object.defineProperty(navigator.keyboard, 'lock', { configurable: true, value: async () => {} });
    Object.defineProperty(navigator.keyboard, 'unlock', { configurable: true, value: () => {} });
  }
})();
`;

const results = [];
const record = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: CHROME,
    args: [
      '--headless=new',
      '--disable-gpu-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--disable-features=FullscreenAPI,KeyboardLock',
      '--mute-audio',
      '--window-size=1600,900',
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
  });
  await context.addInitScript({ content: INIT_SCRIPT });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => {
    errors.push(String(error));
    console.log('PAGE ERROR', String(error));
  });
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
      console.log('CONSOLE ERROR', message.text());
    }
  });

  await page.goto('http://127.0.0.1:5173/?test=1', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.body.dataset.gameReady === 'true', { timeout: 60000 });
  await sleep(900);
  await page.evaluate(() => window.__parkour.start());
  await sleep(300);

  // ---------------------------------------------------------------- //
  //  Pointer lock + fullscreen constraints
  // ---------------------------------------------------------------- //
  const constraints = await page.evaluate(() => ({
    pointerLockIsCanvas: document.pointerLockElement === document.getElementById('game'),
    fullscreen: document.fullscreenElement,
    keyboardLock: typeof navigator.keyboard?.lock === 'function',
  }));
  record('pointer lock simulated', constraints.pointerLockIsCanvas);
  record('no fullscreen element', constraints.fullscreen === null);

  // ---------------------------------------------------------------- //
  //  Vault
  // ---------------------------------------------------------------- //
  let vault = await page.evaluate(() => {
    const p = window.__parkour;
    p.teleport(0, 30.02, 58, 0);
    p.setInput({ forward: true, sprint: true });
    p.advance(0.55);
    const before = p.state();
    return {
      before,
      available: before.player.vaultAvailable,
    };
  });
  record('vault target detected at barrier', vault.available, `z=${vault.before.player.z.toFixed(2)}`);

  const afterVault = await page.evaluate(() => {
    const p = window.__parkour;
    p.setInput({ forward: false, sprint: false });
    p.press('interact');
    p.advance(0.48);
    p.releaseAll();
    return p.state();
  });
  record(
    'vault carries the player over the barrier',
    afterVault.player.z < 53.8,
    `z=${afterVault.player.z.toFixed(2)} y=${afterVault.player.y.toFixed(2)} mode=${afterVault.player.mode}`,
  );
  record(
    'vault preserves forward momentum',
    afterVault.player.speed > 4,
    `${afterVault.player.speed.toFixed(2)} m/s`,
  );
  await sleep(200);
  await page.screenshot({ path: path.join(SHOTS, 'after-vault.png') });

  // ---------------------------------------------------------------- //
  //  Jump + gravity + landing
  // ---------------------------------------------------------------- //
  const jump = await page.evaluate(() => {
    const p = window.__parkour;
    p.teleport(0, 30.02, 64, 0);
    p.setInput({ jump: true });
    p.advance(0.25);
    p.press('jump');
    p.advance(0.2);
    const air = p.state();
    p.advance(1.0);
    p.releaseAll();
    const landed = p.state();
    return { air, landed };
  });
  record(
    'jump leaves the ground',
    !jump.air.player.grounded && jump.air.player.y > 30.5,
    `y=${jump.air.player.y.toFixed(2)} mode=${jump.air.player.mode}`,
  );
  record(
    'landing returns to grounded state',
    jump.landed.player.grounded && Math.abs(jump.landed.player.y - 30) < 0.05,
    `y=${jump.landed.player.y.toFixed(2)}`,
  );

  // Variable jump height: tap vs hold.
  const variable = await page.evaluate(() => {
    const p = window.__parkour;
    p.teleport(0, 30.02, 64, 0);
    p.releaseAll();
    p.advance(0.2);
    p.setInput({ jump: true });
    p.press('jump');
    p.advance(0.12);
    p.setInput({ jump: false });
    p.advance(0.15);
    const tap = p.state().player.y;
    p.releaseAll();
    p.teleport(0, 30.02, 64, 0);
    p.advance(0.2);
    p.setInput({ jump: true });
    p.press('jump');
    p.advance(0.27);
    const hold = p.state().player.y;
    p.releaseAll();
    return { tap, hold };
  });
  record(
    'variable jump height responds to hold duration',
    variable.hold > variable.tap + 0.25,
    `tap=${variable.tap.toFixed(2)} hold=${variable.hold.toFixed(2)}`,
  );

  // ---------------------------------------------------------------- //
  //  Slide under a low duct
  // ---------------------------------------------------------------- //
  const slide = await page.evaluate(() => {
    const p = window.__parkour;
    p.teleport(-1, 27.02, -39.5, 0);
    p.setInput({ forward: true, sprint: true });
    p.advance(0.42);
    p.setInput({ crouch: true, jump: false });
    p.press('crouch');
    p.advance(0.55);
    const under = p.state();
    p.advance(0.45);
    const after = p.state();
    p.releaseAll();
    return { under, after };
  });
  record(
    'slide starts and lowers the collision height',
    slide.under.player.height < 1.1,
    `height=${slide.under.player.height.toFixed(2)} mode=${slide.under.player.mode}`,
  );
  record(
    'slide passes under the low ventilation duct',
    slide.under.player.z < -44.6,
    `z=${slide.under.player.z.toFixed(2)}`,
  );
  record(
    'sliding preserves momentum',
    slide.after.player.z < -47 && slide.after.player.speed > 5,
    `z=${slide.after.player.z.toFixed(2)} speed=${slide.after.player.speed.toFixed(2)}`,
  );
  await sleep(200);
  await page.screenshot({ path: path.join(SHOTS, 'slide.png') });

  // ---------------------------------------------------------------- //
  //  Wall run over the long gap
  // ---------------------------------------------------------------- //
  const wall = await page.evaluate(() => {
    const p = window.__parkour;
    p.restart();
    p.advance(0.15);
    p.teleport(8.55, 27.02, -49, 0);
    p.setInput({ forward: true, sprint: true });
    p.advance(0.5);
    const approach = p.state();
    p.press('jump');
    p.advance(0.4);
    const running = p.state();
    p.advance(0.85);
    const crossing = p.state();
    p.advance(1.2);
    p.releaseAll();
    const landed = p.state();
    return { approach, running, crossing, landed };
  });
  record(
    'player approaches the wall-run gap at speed',
    wall.approach.player.speed > 8,
    `${wall.approach.player.speed.toFixed(2)} m/s at z=${wall.approach.player.z.toFixed(2)} mode=${wall.approach.player.mode}`,
  );
  record(
    'wall run engages automatically',
    wall.running.player.mode === 'wallrun',
    `mode=${wall.running.player.mode} z=${wall.running.player.z.toFixed(2)} wall=${wall.running.player.wall?.tag ?? 'none'} y=${wall.running.player.y.toFixed(2)}`,
  );
  record(
    'wall run crosses the long gap',
    wall.crossing.player.z < -63,
    `z=${wall.crossing.player.z.toFixed(2)}`,
  );
  record(
    'player lands on the far rooftop',
    wall.landed.player.grounded && wall.landed.player.z < -66.5,
    `y=${wall.landed.player.y.toFixed(2)} z=${wall.landed.player.z.toFixed(2)} mode=${wall.landed.player.mode}`,
  );
  await sleep(200);
  await page.screenshot({ path: path.join(SHOTS, 'wallrun.png') });

  // ---------------------------------------------------------------- //
  //  Mouse look
  // ---------------------------------------------------------------- //
  const yawBefore = await page.evaluate(() => {
    const p = window.__parkour;
    p.releaseAll();
    p.restart();
    p.advance(0.15);
    p.teleport(0, 30.02, 64, 0);
    const event = new MouseEvent('mousemove', { bubbles: true });
    Object.defineProperty(event, 'movementX', { value: 120 });
    Object.defineProperty(event, 'movementY', { value: 0 });
    document.dispatchEvent(event);
    return p.state().player.yaw;
  });
  await sleep(250);
  const yawAfter = await page.evaluate(() => window.__parkour.state().player.yaw);
  record(
    'mouse look rotates the camera',
    yawAfter < yawBefore - 0.1,
    `before=${yawBefore.toFixed(3)} after=${yawAfter.toFixed(3)}`,
  );

  // Keyboard restart key.
  const keyRestart = await page.evaluate(() => {
    const p = window.__parkour;
    p.teleport(0, 30.02, 55, 0);
    p.advance(0.15);
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', bubbles: true }));
    return true;
  });
  await sleep(300);
  const afterKeyRestart = await page.evaluate(() => window.__parkour.state());
  record(
    'R key restarts from the checkpoint',
    keyRestart && afterKeyRestart.phase === 'playing' && Math.abs(afterKeyRestart.player.z - 68) < 0.4,
    `z=${afterKeyRestart.player.z.toFixed(1)}`,
  );

  // ---------------------------------------------------------------- //
  //  Wall jump
  // ---------------------------------------------------------------- //
  const wallJump = await page.evaluate(() => {
    const p = window.__parkour;
    p.releaseAll();
    p.restart();
    p.advance(0.15);
    p.teleport(8.55, 27.02, -49, 0);
    p.setInput({ forward: true, sprint: true });
    p.advance(0.5);
    p.press('jump');
    p.advance(0.4);
    const running = p.state();
    p.setInput({ jump: true });
    p.press('jump');
    p.advance(0.06);
    const jumped = p.state();
    p.releaseAll();
    return { running, jumped };
  });
  record(
    'wall jump kicks off the wall',
    wallJump.running.player.mode === 'wallrun' &&
      wallJump.jumped.player.mode === 'air' &&
      wallJump.jumped.player.vy > 4 &&
      wallJump.jumped.player.wallCooldown > 0.3,
    `mode=${wallJump.jumped.player.mode} vy=${wallJump.jumped.player.vy.toFixed(2)} cooldown=${wallJump.jumped.player.wallCooldown.toFixed(2)}`,
  );

  // ---------------------------------------------------------------- //
  //  Ledge mantle
  // ---------------------------------------------------------------- //
  const mantle = await page.evaluate(() => {
    const p = window.__parkour;
    p.releaseAll();
    p.restart();
    p.advance(0.15);
    p.teleport(0, 28.82, 36.94, 0);
    p.setInput({ forward: true });
    p.advance(0.8);
    p.releaseAll();
    return p.state();
  });
  record(
    'ledge mantle pulls the player onto the roof',
    mantle.player.grounded &&
      Math.abs(mantle.player.y - 29.4) < 0.2 &&
      mantle.player.z < 36.5,
    `y=${mantle.player.y.toFixed(2)} z=${mantle.player.z.toFixed(2)} mode=${mantle.player.mode}`,
  );

  // ---------------------------------------------------------------- //
  //  Crouch / stand collision height
  // ---------------------------------------------------------------- //
  const crouch = await page.evaluate(() => {
    const p = window.__parkour;
    p.releaseAll();
    p.restart();
    p.advance(0.15);
    p.teleport(0, 30.02, 64, 0);
    p.setInput({ crouch: true });
    p.press('crouch');
    p.advance(0.25);
    const low = p.state();
    p.setInput({ crouch: false });
    p.advance(0.3);
    const high = p.state();
    p.releaseAll();
    return { low, high };
  });
  record(
    'crouching shrinks the collision height',
    Math.abs(crouch.low.player.height - 0.92) < 0.05,
    `height=${crouch.low.player.height.toFixed(2)}`,
  );
  record(
    'standing restores full height when there is headroom',
    Math.abs(crouch.high.player.height - 1.78) < 0.05,
    `height=${crouch.high.player.height.toFixed(2)}`,
  );

  // ---------------------------------------------------------------- //
  //  Checkpoints
  // ---------------------------------------------------------------- //
  const checkpoints = await page.evaluate(() => {
    const p = window.__parkour;
    p.releaseAll();
    p.restart();
    p.advance(0.15);
    p.teleport(0, 29.42, 30.5, 0);
    p.advance(0.2);
    const cp1 = p.state().checkpoint;
    p.teleport(0, 27.02, -24, 0);
    p.advance(0.2);
    const cp2 = p.state().checkpoint;
    p.teleport(7, 27.02, -79.2, 0);
    p.advance(0.2);
    const cp3 = p.state().checkpoint;
    p.teleport(83, 24.62, -101.4, 0);
    p.advance(0.2);
    const cp4 = p.state().checkpoint;
    return { cp1, cp2, cp3, cp4 };
  });
  record('checkpoint 1 activates', checkpoints.cp1 === 1, `cp=${checkpoints.cp1}`);
  record('checkpoint 2 activates', checkpoints.cp2 === 2, `cp=${checkpoints.cp2}`);
  record('checkpoint 3 activates', checkpoints.cp3 === 3, `cp=${checkpoints.cp3}`);
  record('checkpoint 4 activates', checkpoints.cp4 === 4, `cp=${checkpoints.cp4}`);

  // ---------------------------------------------------------------- //
  //  Respawn after a fall
  // ---------------------------------------------------------------- //
  const beforeFall = await page.evaluate(() => {
    const p = window.__parkour;
    p.restart();
    p.advance(0.2);
    p.teleport(0, 20, 20.5, 0);
    p.advance(2.2);
    return p.state();
  });
  record(
    'falling teleports the player back to the last checkpoint',
    beforeFall.phase === 'playing' &&
      beforeFall.player.grounded &&
      Math.abs(beforeFall.player.z - 68) < 0.5 &&
      beforeFall.player.y > 29.9,
    `phase=${beforeFall.phase} x=${beforeFall.player.x.toFixed(1)} y=${beforeFall.player.y.toFixed(2)} z=${beforeFall.player.z.toFixed(1)}`,
  );
  record('fall counter increments', beforeFall.falls >= 1, `falls=${beforeFall.falls}`);

  // ---------------------------------------------------------------- //
  //  Finish trigger
  // ---------------------------------------------------------------- //
  const finish = await page.evaluate(() => {
    const p = window.__parkour;
    p.restart();
    p.advance(0.2);
    p.teleport(84, 22.22, -154, 0);
    p.setInput({ forward: true, sprint: true });
    p.advance(1.4);
    p.releaseAll();
    return p.state();
  });
  record('finish trigger completes the run', finish.phase === 'complete', `phase=${finish.phase}`);
  record('completion time is recorded', finish.time > 0, `${finish.formattedTime}`);
  await sleep(900);
  await page.screenshot({ path: path.join(SHOTS, 'finish.png') });

  // ---------------------------------------------------------------- //
  //  Restart from the finish screen
  // ---------------------------------------------------------------- //
  const restart = await page.evaluate(() => {
    const p = window.__parkour;
    p.start();
    return p.state();
  });
  record(
    'restart resets the run to the spawn',
    restart.phase === 'playing' && Math.abs(restart.player.z - 68) < 0.2 && restart.checkpoint === 0,
    `phase=${restart.phase} z=${restart.player.z.toFixed(1)} cp=${restart.checkpoint}`,
  );

  // ---------------------------------------------------------------- //
  //  Determinism / collision invariants
  // ---------------------------------------------------------------- //
  const collision = await page.evaluate(() => {
    const p = window.__parkour;
    p.releaseAll();
    p.teleport(0, 30.02, 57, 0);
    p.setInput({ forward: true, sprint: true });
    p.advance(1.0);
    const blocked = p.state();
    p.advance(1.0);
    const stillBlocked = p.state();
    p.releaseAll();
    return { blocked, stillBlocked };
  });
  record(
    'solid barrier stops the player',
    collision.blocked.player.z > 54.9 && collision.stillBlocked.player.z > 54.9,
    `z=${collision.stillBlocked.player.z.toFixed(2)}`,
  );
  record(
    'player cannot tunnel through the roof',
    collision.stillBlocked.player.y > 29.9,
    `y=${collision.stillBlocked.player.y.toFixed(3)}`,
  );

  const roofCheck = await page.evaluate(() => {
    const p = window.__parkour;
    p.teleport(13.5, 30.02, 58, 0);
    p.setInput({ forward: true, sprint: true });
    p.advance(2.0);
    const s = p.state();
    p.releaseAll();
    return s;
  });  record(
    'walking off the roof starts a fall / respawn instead of floating',
    roofCheck.falls > 0 || roofCheck.player.y < 29.5,
    `y=${roofCheck.player.y.toFixed(2)} falls=${roofCheck.falls}`,
  );

  console.log(`\nSummary: ${results.filter((r) => r.ok).length}/${results.length} passed`);
  if (errors.length) console.log('page errors:', errors);
  record('no runtime errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  if (results.some((r) => !r.ok)) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
