// Isolated headless smoke test for ROOFTOP FLOW.
// Testing constraints honoured:
//  - headless only (never takes desktop focus)
//  - pointer lock is SIMULATED via a stub installed before navigation
//  - fullscreen + keyboard lock are disabled (stubbed to no-ops)
//  - drives the game via its test API + Input hooks, never real OS input
import puppeteer from 'puppeteer-core';

const URL = process.env.SMOKE_URL || 'http://127.0.0.1:5181';
const CHROME =
  process.env.CHROME_PATH ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fail(msg) {
  console.error('FAIL:', msg);
  process.exitCode = 1;
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--window-size=1280,720',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
  ],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => pageErrors.push(String(e)));

  // --- Stub pointer lock / fullscreen / keyboard lock BEFORE navigation ---
  await page.evaluateOnNewDocument(() => {
    const el = () => document.querySelector('canvas') || document.body;
    Object.defineProperty(document, 'pointerLockElement', {
      configurable: true,
      get() {
        return window.__fakeLock ? el() : null;
      },
    });
    Element.prototype.requestPointerLock = function () {
      window.__fakeLock = true;
      document.dispatchEvent(new Event('pointerlockchange'));
    };
    document.exitPointerLock = function () {
      window.__fakeLock = false;
      document.dispatchEvent(new Event('pointerlockchange'));
    };
    // Disable fullscreen + keyboard lock.
    Element.prototype.requestFullscreen = () => Promise.resolve();
    if (navigator.keyboard) navigator.keyboard.lock = () => Promise.resolve();
  });

  await page.goto(URL, { waitUntil: 'networkidle0', timeout: 30000 });
  await sleep(800);

  // Game should be constructed and exposed.
  const hasGame = await page.evaluate(() => !!window.__game && !!window.__game.testApi);
  if (!hasGame) fail('window.__game not available');

  // Start the run (counts as user gesture path), then drive movement.
  await page.evaluate(() => {
    const api = window.__game.testApi;
    api.start();
  });
  await sleep(200);

  const startZ = await page.evaluate(() => window.__game.testApi.player.state.position.z);

  // Hold W + Shift (sprint forward) for a while.
  await page.evaluate(() => {
    const input = window.__game.testApi.input;
    input.setKey('KeyW', true);
    input.setKey('ShiftLeft', true);
  });
  await sleep(2000);

  const afterRunZ = await page.evaluate(() => window.__game.testApi.player.state.position.z);
  const speed = await page.evaluate(() => window.__game.testApi.player.state.speed);

  // Forward is -Z, so z should have DECREASED meaningfully.
  const moved = startZ - afterRunZ;
  if (moved < 3) fail(`player did not sprint forward enough (moved ${moved.toFixed(2)}m)`);
  if (speed < 6) fail(`sprint speed too low (${speed.toFixed(2)} m/s)`);

  // Test a jump: tap Space, expect to leave the ground.
  const jumpOk = await page.evaluate(async () => {
    const { input, player } = window.__game.testApi;
    input.setKey('Space', true);
    let airborne = false;
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => requestAnimationFrame(r));
      if (!player.state.grounded && player.state.velocity.y > 0.5) airborne = true;
    }
    input.setKey('Space', false);
    return airborne;
  });
  if (!jumpOk) fail('jump did not lift the player off the ground');

  // Test a slide: hold Ctrl while moving, expect collision height to shrink.
  const slideOk = await page.evaluate(async () => {
    const { input, player } = window.__game.testApi;
    // Ensure grounded + moving first.
    await new Promise((r) => setTimeout(r, 300));
    input.setKey('ControlLeft', true);
    let crouched = false;
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => requestAnimationFrame(r));
      if (player.state.height < player.state.standHeight - 0.3) crouched = true;
    }
    input.setKey('ControlLeft', false);
    return crouched;
  });
  if (!slideOk) fail('slide did not lower the player height');

  // Test wall-run: launch the player at the Section-4 red wall and confirm the
  // wall-run mode engages (and ideally that it carries onto the far platform).
  const wall = await page.evaluate(async () => {
    const { input, player } = window.__game.testApi;
    ['ControlLeft', 'KeyA', 'KeyD', 'KeyS'].forEach((k) => input.setKey(k, false));
    input.setKey('KeyW', true);
    input.setKey('ShiftLeft', true);
    const s = player.state;
    s.position.set(2.9, 1.4, -116);
    s.velocity.set(0, 1.0, -11.5);
    s.yaw = 0; s.pitch = 0; s.grounded = false; s.mode = 'air';
    s.wallRun = null; s.wallCooldown = 0; s.height = s.standHeight;
    let sawWallrun = false;
    for (let i = 0; i < 240; i++) {
      await new Promise((r) => requestAnimationFrame(r));
      if (player.state.mode === 'wallrun') sawWallrun = true;
    }
    input.setKey('KeyW', false);
    input.setKey('ShiftLeft', false);
    return { sawWallrun, z: +player.state.position.z.toFixed(1), y: +player.state.position.y.toFixed(1) };
  });
  if (!wall.sawWallrun) fail('wall-run did not engage at the red wall');

  // Test fall respawn: drop the player into the void, expect respawn + reset.
  const respawnOk = await page.evaluate(async () => {
    const { input, player } = window.__game.testApi;
    // Release movement keys so the respawned player isn't still sprinting.
    ['KeyW', 'ShiftLeft', 'KeyA', 'KeyD', 'KeyS'].forEach((k) => input.setKey(k, false));
    player.state.position.set(0, -80, -50);
    player.state.velocity.set(0, -20, 0);
    for (let i = 0; i < 30; i++) await new Promise((r) => requestAnimationFrame(r));
    // After respawn the player is back on solid ground near the last checkpoint.
    return player.state.position.y > -40 && Math.abs(player.state.velocity.y) < 2;
  });
  if (!respawnOk) fail('fall did not trigger a respawn');

  // Test finish trigger: place the player on the finish line, expect completion.
  const finishOk = await page.evaluate(async () => {
    const { player, state } = window.__game.testApi;
    player.state.position.set(0, 1.0, -228);
    for (let i = 0; i < 20; i++) await new Promise((r) => requestAnimationFrame(r));
    return state.phase === 'finished';
  });
  if (!finishOk) fail('crossing the finish line did not complete the level');

  // Report.
  console.log(JSON.stringify({
    moved: +moved.toFixed(2),
    speed: +speed.toFixed(2),
    jumpOk,
    slideOk,
    wall,
    respawnOk,
    finishOk,
    consoleErrors,
    pageErrors,
  }, null, 2));

  if (pageErrors.length) fail('uncaught page errors: ' + pageErrors.join(' | '));
  // Ignore benign WebGL/software-renderer warnings; only fail on real errors.
  const realErrors = consoleErrors.filter(
    (e) => !/WebGL|SwiftShader|GroupMarker|Automatic fallback|deprecated|THREE.WebGLRenderer: Context/i.test(e),
  );
  if (realErrors.length) fail('console errors: ' + realErrors.join(' | '));

  if (!process.exitCode) console.log('\nSMOKE TEST PASSED');
} finally {
  await browser.close();
}
