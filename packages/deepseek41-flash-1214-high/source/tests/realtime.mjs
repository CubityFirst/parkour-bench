import { launchGame, startGame, state } from './harness.mjs';

const results = [];
function report(name, ok, detail = '') {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}

const { browser, page, logs } = await launchGame({ viewport: { width: 1024, height: 640 } });
await startGame(page);
const start = await state(page);
report('real-time start + mocked pointer lock', start.phase === 'playing' && start.pointerLocked === true);

// Real keyboard events drive the live (render-loop) simulation.
await page.keyboard.down('KeyW');
await page.keyboard.down('ShiftLeft');
await page.waitForTimeout(2600);
await page.keyboard.up('KeyW');
await page.keyboard.up('ShiftLeft');
const moved = await state(page);
report('real WASD + Shift moves the runner', moved.started && moved.z < 13.6 && moved.time > 0.1, JSON.stringify({ z: +moved.z.toFixed(2), time: +moved.time.toFixed(2), speed: +moved.speed.toFixed(2), started: moved.started }));

// Synthetic pointer-lock mouse movement turns the camera.
await page.evaluate(() => {
  const ev = new MouseEvent('mousemove', { bubbles: true });
  Object.defineProperty(ev, 'movementX', { value: 120 });
  Object.defineProperty(ev, 'movementY', { value: -30 });
  document.dispatchEvent(ev);
});
await page.waitForTimeout(700);
const looked = await state(page);
report('pointer-lock mouse look rotates camera', looked.yaw < -0.05 && looked.pitch > 0.01, JSON.stringify({ yaw: +looked.yaw.toFixed(3), pitch: +looked.pitch.toFixed(3) }));

// M toggles audio mute via the real key handler.
await page.keyboard.press('KeyM');
await page.waitForTimeout(250);
const muted = await page.evaluate(() => window.__rooftopFlow.game.audio.muted);
report('M toggles mute', muted === true, `muted=${muted}`);
await page.keyboard.press('KeyM');

// R triggers a checkpoint respawn through the live loop.
await page.keyboard.press('KeyR');
const t0 = Date.now();
let s = await state(page);
while (s.respawning && Date.now() - t0 < 5000) {
  await page.waitForTimeout(100);
  s = await state(page);
}
await page.waitForTimeout(200);
s = await state(page);
report(
  'R restarts from checkpoint (live loop)',
  s.phase === 'playing' && s.respawning === false && Math.abs(s.z - 14) < 0.01 && Math.abs(s.x) < 0.01 && s.speed === 0 && s.started === true,
  JSON.stringify({ x: s.x, z: s.z, respawning: s.respawning, started: s.started, speed: s.speed }),
);

// Pause/resume via real Esc while running in the live loop.
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
const paused = await state(page);
report('real Esc pauses and frees the mouse', paused.phase === 'paused' && paused.pointerLocked === false);
await page.click('#btn-resume');
await page.waitForTimeout(350);
const resumed = await state(page);
report('Resume re-locks and continues', resumed.phase === 'playing' && resumed.pointerLocked === true);

const errors = logs.filter((l) => l.includes('[pageerror]') || l.includes('[error]'));
report('no console/page errors', errors.length === 0, errors.join(' | '));
console.log(`\nSUMMARY ${results.filter((r) => r.ok).length}/${results.length} passed`);
await browser.close();
if (results.some((r) => !r.ok)) process.exit(1);
