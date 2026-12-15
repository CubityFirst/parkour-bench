import fs from 'node:fs';
import path from 'node:path';
import { ARTIFACTS, openHarness } from './harness.mjs';
import { autopilotInPage } from './autopilot-core.mjs';

const { browser, page, logs } = await openHarness({ width: 1440, height: 900 });

let checks = 0;
function ok(condition, message) {
  if (!condition) throw new Error(`ASSERTION FAILED: ${message}`);
  checks += 1;
  console.log(`  ok ${String(checks).padStart(2, '0')} - ${message}`);
}
function approx(actual, expected, tolerance, message) {
  ok(Math.abs(actual - expected) <= tolerance, `${message} (got ${actual}, expected ${expected} ±${tolerance})`);
}
function formatTime(seconds) {
  const totalMs = Math.floor(Math.max(0, seconds) * 1000);
  const minutes = Math.floor(totalMs / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

const waitVisible = (selector, timeout = 25000) =>
  page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const cs = getComputedStyle(el);
      return cs.visibility === 'visible' && parseFloat(cs.opacity) > 0.85 && el.getBoundingClientRect().width > 1;
    },
    selector,
    { polling: 100, timeout },
  );

const waitHidden = (selector, timeout = 25000) =>
  page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel);
      if (!el) return true;
      const cs = getComputedStyle(el);
      return cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05 || el.getBoundingClientRect().width < 1;
    },
    selector,
    { polling: 100, timeout },
  );

const state = () => page.evaluate(() => window.__rooftopFlow.getState());
const pressEscape = () =>
  page.evaluate(() =>
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true })),
  );
const capture = async (name) => {
  await page.screenshot({ path: path.join(ARTIFACTS, name) });
};

// ---------------------------------------------------------------------------
console.log('\n[1] Boot, main menu, controls modal, settings persistence');
// ---------------------------------------------------------------------------
await waitVisible('.screen-main');
let s = await state();
ok(s.phase === 'menu', 'game boots into the main menu');
ok(s.settings.mouseSensitivity === 1 && s.settings.cameraMotion === true, 'default settings are loaded');
ok((await page.textContent('.screen-main [data-el="best"]')).trim() === '--:--.---', 'no best run exists initially');
ok((await page.locator('#btn-start').isVisible()) && (await page.locator('#btn-controls-main').isVisible()), 'Start Game and Controls buttons are visible');
approx(parseFloat(await page.locator('#main-sens').inputValue()), 1, 0.001, 'sensitivity slider shows 1.00');
ok((await page.locator('.screen-main .seg-btn[data-motion="full"]').getAttribute('class')).includes('is-active'), 'Full camera motion is selected by default');

await page.click('#btn-controls-main');
await waitVisible('.modal.is-open');
const controlsText = await page.textContent('.modal-panel');
ok(/CONTROLS/i.test(controlsText) && /Vault/i.test(controlsText) && /Slide/i.test(controlsText) && /Restart checkpoint/i.test(controlsText), 'controls modal lists all key bindings');
ok(/KB|kbd/i.test(await page.innerHTML('.modal-panel')), 'controls modal uses keycap chips');
await page.screenshot({ path: path.join(ARTIFACTS, '40-menu-controls.png') });
await page.click('#btn-controls-close');
await waitHidden('.modal');

// Change settings
await page.evaluate(() => {
  const slider = document.querySelector('#main-sens');
  slider.value = '1.6';
  slider.dispatchEvent(new Event('input', { bubbles: true }));
});
await page.click('.screen-main .seg-btn[data-motion="reduced"]');
await page.waitForTimeout(150);
s = await state();
approx(s.settings.mouseSensitivity, 1.6, 0.001, 'sensitivity slider updates live settings');
ok(s.settings.cameraMotion === false, 'camera motion toggle switches to reduced');
ok((await page.textContent('.screen-main [data-sens-val]')).trim() === '1.60', 'slider output reflects 1.60');
ok((await page.locator('.screen-pause .seg-btn[data-motion="reduced"]').getAttribute('class')).includes('is-active'), 'pause-menu motion control stays in sync');
const storedSettings = await page.evaluate(() => JSON.parse(localStorage.getItem('rooftop-flow-settings-v1')));
approx(storedSettings.mouseSensitivity, 1.6, 0.001, 'settings persisted in localStorage');
ok(storedSettings.cameraMotion === false, 'reduced motion persisted in localStorage');

await page.reload({ waitUntil: 'load' });
await page.waitForFunction(() => document.documentElement.dataset.gameReady === 'true' && window.__rooftopFlow);
await waitVisible('.screen-main');
s = await state();
approx(s.settings.mouseSensitivity, 1.6, 0.001, 'sensitivity survives page reload');
ok(s.settings.cameraMotion === false, 'camera motion setting survives page reload');
approx(parseFloat(await page.locator('#main-sens').inputValue()), 1.6, 0.001, 'slider position restored after reload');
ok((await page.locator('.screen-main .seg-btn[data-motion="reduced"]').getAttribute('class')).includes('is-active'), 'reduced motion selection restored after reload');

// Restore defaults for gameplay tests
await page.evaluate(() => {
  const slider = document.querySelector('#main-sens');
  slider.value = '1';
  slider.dispatchEvent(new Event('input', { bubbles: true }));
});
await page.click('.screen-main .seg-btn[data-motion="full"]');
await page.waitForTimeout(100);
s = await state();
approx(s.settings.mouseSensitivity, 1, 0.001, 'sensitivity reset to 1.0');
ok(s.settings.cameraMotion === true, 'full camera motion restored');

// ---------------------------------------------------------------------------
console.log('\n[2] Start run, pointer lock, real DOM input wiring, slide');
// ---------------------------------------------------------------------------
await page.click('#btn-start');
await page.waitForFunction(() => window.__rooftopFlow.getState().phase === 'playing');
const locked = await page.evaluate(() => document.pointerLockElement === document.getElementById('game-canvas'));
ok(locked, 'starting the run captures pointer lock (simulated headless)');
await waitVisible('#hud.hud--visible');
await waitHidden('.screen-main');
s = await state();
ok(s.player.x === 0 && Math.abs(s.player.z - 8) < 0.01 && Math.abs(s.player.y - 60.001) < 0.01, 'player spawns at the start of the tutorial roof');
ok((await page.textContent('[data-el="obj-title"]')).trim() === 'FIRST STEPS', 'HUD objective shows section 1');
ok((await page.textContent('[data-el="cp-count"]')).trim() === '0 / 4', 'HUD checkpoint tracker starts at 0 / 4');
ok((await page.textContent('[data-el="timer"]')).trim() === '00:00.000' || /^00:00\.\d{3}$/.test((await page.textContent('[data-el="timer"]')).trim()), 'HUD timer starts near zero');

// Real DOM key events -> fixed simulation -> movement
await page.evaluate(() => {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true, cancelable: true }));
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', bubbles: true, cancelable: true }));
  window.__rooftopFlow.advance(0.3);
});
s = await state();
ok(s.player.z < 6.6 && s.player.speed > 8.5, `DOM key events drive sprinting (z=${s.player.z.toFixed(2)}, speed=${s.player.speed.toFixed(2)})`);
ok((await page.textContent('[data-el="flow-state"]')).trim() === 'SPRINT', 'HUD speedometer shows SPRINT');
ok((await page.textContent('[data-el="hint-text"]')).trim().length > 0, 'contextual hint is displayed on the start roof');
await page.screenshot({ path: path.join(ARTIFACTS, '41-playing-hud.png') });
await page.evaluate(() => {
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true, cancelable: true }));
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', bubbles: true, cancelable: true }));
  window.__rooftopFlow.advance(0.5);
});
s = await state();
ok(s.player.speed < 0.2, 'releasing keys brings the runner to a stop');

// Mouse look
await page.evaluate(() => {
  const ev = new MouseEvent('mousemove', { bubbles: true });
  Object.defineProperty(ev, 'movementX', { value: 150 });
  Object.defineProperty(ev, 'movementY', { value: -30 });
  document.dispatchEvent(ev);
  window.__rooftopFlow.advance(1 / 120);
});
s = await state();
ok(s.camera.yaw < -0.25, `mouse movement right turns camera right (yaw=${s.camera.yaw.toFixed(3)})`);
ok(s.camera.pitch > 0.03, `mouse movement up pitches camera up (pitch=${s.camera.pitch.toFixed(3)})`);
await page.evaluate(() => window.__rooftopFlow.setView(0, 0));

// Slide: height/camera change, under-duct traversal, auto stand
const slideInfo = await page.evaluate(() => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0, 60, 8, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  dbg.advance(0.32);
  dbg.tap('KeyC');
  dbg.advance(0.27);
  const mid = dbg.getState();
  const midHintClass = document.querySelector('[data-el="hint"]').className;
  dbg.advance(0.62);
  const exit = dbg.getState();
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
  return {
    mid: { state: mid.player.state, height: mid.player.height, camY: mid.camera.y, z: mid.player.z, fov: mid.camera.fov, hint: midHintClass },
    exit: { state: exit.player.state, height: exit.player.height, z: exit.player.z, camY: exit.camera.y },
  };
});
ok(slideInfo.mid.state === 'sliding', 'Ctrl/C starts a slide while sprinting');
approx(slideInfo.mid.height, 0.9, 0.001, 'sliding lowers the collision height to 0.9 m');
ok(slideInfo.mid.camY < 60.95, `sliding lowers the camera (y=${slideInfo.mid.camY.toFixed(2)})`);
ok(slideInfo.mid.z < 3.8 && slideInfo.mid.z > 1.0, 'the slide carries the player underneath the low duct');
ok(slideInfo.mid.fov > 82, `speed-dependent FOV widens while sliding (fov=${slideInfo.mid.fov.toFixed(1)})`);
ok(slideInfo.mid.hint.includes('is-hidden'), 'contextual hint hides while performing a move');
ok(slideInfo.exit.state === 'normal', 'the player stands back up after clearing the duct');
approx(slideInfo.exit.height, 1.8, 0.001, 'collision height returns to 1.8 m after the slide');

// Slide jump-out: check jump exit works at speed with headroom
const slideJump = await page.evaluate(() => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0, 59.2, -19.6, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  dbg.advance(0.35);
  dbg.tap('KeyC');
  dbg.advance(0.15);
  const before = dbg.getState();
  dbg.key('Space', true);
  dbg.advance(0.12);
  const after = dbg.getState();
  dbg.key('Space', false);
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
  return { before: before.player, after: after.player };
});
ok(slideJump.before.state === 'sliding', 'set up slide for jump-out test');
ok(slideJump.after.state === 'normal' && !slideJump.after.grounded && slideJump.after.vy > 0, 'Space cancels a slide into a jump');

// Variable jump height: quick tap vs holding Space
const jumpInfo = await page.evaluate(() => {
  const dbg = window.__rooftopFlow;
  dbg.setView(0, 0);
  const measure = (holdTime) => {
    dbg.teleport(0, 59.2, -22.5, 0);
    dbg.advance(0.05);
    const base = dbg.getState().player.y;
    dbg.key('Space', true);
    let maxY = base;
    let released = false;
    for (let i = 0; i < 130; i++) {
      if (!released && (i + 1) / 120 >= holdTime) {
        dbg.key('Space', false);
        released = true;
      }
      dbg.advance(1 / 120);
      const st = dbg.getState();
      if (st.player.y > maxY) maxY = st.player.y;
    }
    dbg.key('Space', false);
    dbg.advance(0.25);
    return maxY - base;
  };
  return { short: measure(0.04), full: measure(0.45) };
});
ok(jumpInfo.full > 1.25 && jumpInfo.full < 1.6, `holding Space gives a full jump (apex ${jumpInfo.full.toFixed(2)} m)`);
ok(jumpInfo.short < 1.0 && jumpInfo.full - jumpInfo.short > 0.4, `tapping Space gives a lower jump (apex ${jumpInfo.short.toFixed(2)} m vs ${jumpInfo.full.toFixed(2)} m)`);

// Coyote time: jump shortly after running off a ledge
const coyote = await page.evaluate(() => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0, 59.2, -26.5, 0);
  dbg.setView(0, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  let leftAt = -1;
  for (let i = 0; i < 400; i++) {
    if (!dbg.getState().player.grounded) {
      leftAt = dbg.getState().time;
      break;
    }
    dbg.advance(1 / 120);
  }
  dbg.advance(0.06);
  const before = dbg.getState().player;
  dbg.key('Space', true);
  dbg.advance(0.03);
  const after = dbg.getState().player;
  dbg.key('Space', false);
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
  return {
    leftAt,
    beforeGrounded: before.grounded,
    beforeVy: before.vy,
    afterVy: after.vy,
    afterGrounded: after.grounded,
    height: after.height,
  };
});
ok(coyote.leftAt > 0 && !coyote.beforeGrounded && coyote.beforeVy < 0, 'runner steps off the edge into a fall');
ok(coyote.afterVy > 2 && !coyote.afterGrounded, `coyote time allows jumping just after leaving the ledge (vy=${coyote.afterVy.toFixed(2)})`);

// Jump buffering: pressing Space just before touching down triggers a fresh jump
const buffer = await page.evaluate(() => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0, 59.2, -22.5, 0);
  dbg.setView(0, 0);
  dbg.advance(0.08);
  dbg.key('Space', true);
  dbg.advance(0.38);
  dbg.key('Space', false);
  dbg.advance(0.2);
  const falling = dbg.getState().player;
  dbg.key('Space', true);
  dbg.advance(0.11);
  const bounced = dbg.getState().player;
  dbg.key('Space', false);
  dbg.advance(0.9);
  return {
    falling: { grounded: falling.grounded, vy: falling.vy },
    bounced: { grounded: bounced.grounded, vy: bounced.vy },
  };
});
ok(!buffer.falling.grounded && buffer.falling.vy < 0, 'runner is falling toward the roof before touchdown');
ok(!buffer.bounced.grounded && buffer.bounced.vy > 2, `jump buffered just before landing fires on touchdown (vy=${buffer.bounced.vy.toFixed(2)})`);

// Wall-running + wall-jump (right wall of section 4)
const wallJump = await page.evaluate(() => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(1.4, 59.4, -111.2, 0);
  dbg.setView(0, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  let attached = false;
  let jumpPressed = false;
  for (let i = 0; i < 900; i++) {
    const s = dbg.getState();
    const u = Math.max(-7, Math.min(7, 1.97 - s.player.x - 0.2 * s.player.vx));
    dbg.setView(Math.atan2(-u, 3.0), 0);
    if (!jumpPressed && s.player.z <= -115.03 && s.player.grounded) {
      dbg.key('Space', true);
      jumpPressed = true;
    }
    dbg.advance(1 / 120);
    if (dbg.getState().player.state === 'wallrun') {
      attached = true;
      break;
    }
  }
  dbg.key('Space', false);
  dbg.advance(0.15);
  const onWall = dbg.getState().player;
  dbg.key('Space', true);
  dbg.advance(0.06);
  const afterJump = dbg.getState().player;
  dbg.key('Space', false);
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
  return {
    attached,
    onWall: { state: onWall.state, side: onWall.wallSide, x: onWall.x, y: onWall.y },
    after: { state: afterJump.state, vx: afterJump.vx, vy: afterJump.vy, vz: afterJump.vz, wallSide: afterJump.wallSide, grounded: afterJump.grounded },
  };
});
ok(wallJump.attached && wallJump.onWall.state === 'wallrun' && wallJump.onWall.side === 'right', 'jumping beside the right red wall starts a wall-run');
approx(wallJump.onWall.x, 2.048, 0.02, 'wall-run glues the player alongside the wall face');
ok(wallJump.after.state === 'normal' && wallJump.after.grounded === false && wallJump.after.vx < -3 && wallJump.after.vy > 3, `Space wall-jumps away from the wall with an upward boost (vx=${wallJump.after.vx.toFixed(2)}, vy=${wallJump.after.vy.toFixed(2)})`);
ok(wallJump.after.vz < -7, 'wall-jump preserves forward momentum along the wall');

// Ledge recovery (mantle) onto a roof edge from just below
const mantleInfo = await page.evaluate(() => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0, 58.35, -16.3, 0);
  dbg.key('KeyW', true);
  dbg.advance(0.06);
  const mid = dbg.getState();
  dbg.advance(0.4);
  const end = dbg.getState();
  dbg.key('KeyW', false);
  const tip = dbg.getState();
  return {
    mid: { state: mid.player.state, y: mid.player.y, z: mid.player.z },
    end: { state: end.player.state, grounded: end.player.grounded, y: end.player.y, z: end.player.z },
  };
});
ok(mantleInfo.mid.state === 'mantle', 'reaching a rooftop edge from just below triggers ledge recovery');
ok(mantleInfo.end.state === 'normal' && mantleInfo.end.grounded, 'mantle finishes standing on the roof');
approx(mantleInfo.end.y, 59.2, 0.01, 'mantle places the player on the upper roof surface');

// ---------------------------------------------------------------------------
console.log('\n[3] Pause / resume, pointer lock loss, pause controls');
// ---------------------------------------------------------------------------
await pressEscape();
await waitVisible('.screen-pause.is-active');
s = await state();
ok(s.phase === 'paused', 'Escape pauses the run');
ok((await page.evaluate(() => document.pointerLockElement)) === null, 'pausing releases pointer lock');
const pausedTime = s.time;
await page.waitForTimeout(450);
s = await state();
ok(s.time === pausedTime, 'run timer is frozen while paused');
ok((await page.textContent('[data-el="pause-info"]')).includes('CHECKPOINT'), 'pause panel shows run time and checkpoint');
await capture('42-pause.png');

await page.click('#btn-controls-pause');
await waitVisible('.modal.is-open');
await pressEscape();
await waitHidden('.modal');
s = await state();
ok(s.phase === 'paused' && (await page.locator('.screen-pause').getAttribute('class')).includes('is-active'), 'Escape closes the controls modal without resuming the game');

// settings sync while paused
await page.evaluate(() => {
  const slider = document.querySelector('#pause-sens');
  slider.value = '1.25';
  slider.dispatchEvent(new Event('input', { bubbles: true }));
});
s = await state();
approx(s.settings.mouseSensitivity, 1.25, 0.001, 'pause-menu sensitivity slider works');
approx(parseFloat(await page.locator('#main-sens').inputValue()), 1.25, 0.001, 'main-menu slider mirrors pause-menu change');
await page.evaluate(() => {
  const slider = document.querySelector('#pause-sens');
  slider.value = '1';
  slider.dispatchEvent(new Event('input', { bubbles: true }));
});

await page.click('#btn-resume');
await page.waitForFunction(() => window.__rooftopFlow.getState().phase === 'playing');
await waitHidden('.screen-pause');
ok(await page.evaluate(() => document.pointerLockElement === document.getElementById('game-canvas')), 'Resume Run recaptures pointer lock');
await page.evaluate(() => window.__rooftopFlow.advance(0.1));
s = await state();
ok(s.time > pausedTime, 'timer resumes after unpausing');

// Simulate the browser dropping pointer lock (what happens when Esc is pressed in a real browser)
await page.evaluate(() => document.exitPointerLock());
await waitVisible('.screen-pause.is-active');
s = await state();
ok(s.phase === 'paused', 'losing pointer lock automatically pauses the run');
await page.click('#btn-resume');
await page.waitForFunction(() => window.__rooftopFlow.getState().phase === 'playing');
await waitHidden('.screen-pause');

// ---------------------------------------------------------------------------
console.log('\n[4] Checkpoints, fall respawn, manual R respawn, pause restarts');
// ---------------------------------------------------------------------------
const cpInfo = await page.evaluate(() => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(3, 59.4, -66.8, 0);
  dbg.advance(1 / 30);
  const st = dbg.getState();
  return {
    state: st,
    cpCount: document.querySelector('[data-el="cp-count"]').textContent.trim(),
    toastVisible: document.querySelector('[data-el="toast"]').classList.contains('is-visible'),
    toastTitle: document.querySelector('[data-el="toast-title"]').textContent.trim(),
    pipDone: document.querySelectorAll('.cp-pip.is-done').length,
  };
});
ok(cpInfo.state.checkpoint === 1 && cpInfo.state.stats.checkpoints === 1, 'touching checkpoint 1 activates and saves it');
ok(cpInfo.cpCount === '1 / 4' && cpInfo.pipDone === 1, 'HUD checkpoint tracker updates to 1 / 4');
ok(cpInfo.toastVisible && /SKYLINE JUMPS CLEAR/.test(cpInfo.toastTitle), 'checkpoint toast announces the saved checkpoint');

// Falling off the roof triggers a respawn at checkpoint 1
const fallInfo = await page.evaluate(() => {
  const dbg = window.__rooftopFlow;
  const t0 = dbg.getState().time;
  dbg.teleport(0, 57, -45, 0);
  dbg.advance(1.3);
  const mid = dbg.getState();
  const midFade = document.querySelector('[data-el="fade"]').classList.contains('is-visible');
  dbg.advance(0.55);
  const end = dbg.getState();
  return {
    t0,
    mid: { respawning: mid.respawning, falls: mid.stats.falls, fade: midFade, time: mid.time },
    end: { ...end.player, respawning: end.respawning, falls: end.stats.falls, time: end.time, checkpoint: end.checkpoint, fade: document.querySelector('[data-el="fade"]').classList.contains('is-visible') },
  };
});
ok(fallInfo.mid.respawning && fallInfo.mid.fade, 'falling below the rooftops starts a white-out respawn');
ok(fallInfo.mid.falls === 1, 'falling increments the respawn counter');
approx(fallInfo.end.x, 3, 0.05, 'respawn returns to checkpoint 1 X');
approx(fallInfo.end.y, 59.4, 0.03, 'respawn returns to checkpoint 1 Y');
approx(fallInfo.end.z, -66.8, 0.05, 'respawn returns to checkpoint 1 Z');
approx(fallInfo.end.speed, 0, 0.05, 'respawn resets movement speed');
ok(fallInfo.end.state === 'normal' && fallInfo.end.grounded && !fallInfo.end.respawning && !fallInfo.end.fade, 'respawn leaves the player standing and clears the fade');
ok(fallInfo.end.time > fallInfo.t0 + 1.7, 'timer keeps running through falls and respawns');

// Manual R respawn
const rInfo = await page.evaluate(() => {
  const dbg = window.__rooftopFlow;
  dbg.teleport(0, 59.4, -63.8, 0);
  dbg.advance(0.1);
  const before = dbg.getState();
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', bubbles: true, cancelable: true }));
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyR', bubbles: true, cancelable: true }));
  dbg.advance(0.12);
  const during = dbg.getState();
  dbg.advance(0.6);
  const after = dbg.getState();
  return { before, during, after };
});
ok(rInfo.during.respawning, 'pressing R starts an immediate checkpoint respawn');
approx(rInfo.after.player.x, 3, 0.05, 'R respawn returns to checkpoint X');
approx(rInfo.after.player.z, -66.8, 0.05, 'R respawn returns to checkpoint Z');
ok(rInfo.after.stats.falls === 1, 'manual checkpoint restart does not count as a fall');
approx(rInfo.after.player.vx, 0, 0.05, 'R respawn resets velocity');

// Pause -> Restart Checkpoint keeps timer and checkpoint
await pressEscape();
await waitVisible('.screen-pause.is-active');
const beforePauseRestart = await state();
await page.click('#btn-restart-checkpoint');
await page.waitForFunction(() => window.__rooftopFlow.getState().phase === 'playing');
await waitHidden('.screen-pause');
s = await state();
ok(s.checkpoint === 1, 'Restart Checkpoint keeps saved checkpoint');
approx(s.player.x, 3, 0.05, 'Restart Checkpoint teleports to saved checkpoint X');
ok(s.time >= beforePauseRestart.time, 'Restart Checkpoint keeps the run timer');
ok(await page.evaluate(() => document.pointerLockElement === document.getElementById('game-canvas')), 'Restart Checkpoint recaptures pointer lock');

// Pause -> Restart Run resets everything
await pressEscape();
await waitVisible('.screen-pause.is-active');
await page.click('#btn-restart-pause');
await page.waitForFunction(() => window.__rooftopFlow.getState().phase === 'playing');
await waitHidden('.screen-pause');
s = await state();
ok(s.checkpoint === 0 && s.stats.falls === 0, 'Restart Run resets checkpoints and stats');
approx(s.player.z, 8, 0.05, 'Restart Run returns to the start roof');
ok(s.time < 0.5, `Restart Run resets the timer (time=${s.time.toFixed(2)})`);
ok((await page.textContent('[data-el="cp-count"]')).trim() === '0 / 4', 'HUD checkpoint tracker resets');
ok((await page.textContent('[data-el="obj-title"]')).trim() === 'FIRST STEPS', 'HUD objective resets to section 1');

// ---------------------------------------------------------------------------
console.log('\n[5] Full level completion (scripted run through real physics)');
// ---------------------------------------------------------------------------
await page.waitForTimeout(300);
const run = await page.evaluate(autopilotInPage);
const runStates = run.log.filter((e) => e.ev.startsWith('state:')).map((e) => e.ev);
ok(run.final.phase === 'complete', 'autopilot completes the level and triggers the finish line');
ok(run.final.checkpoint === 4 && run.final.stats.checkpoints === 4, 'all 4 checkpoints are activated in order');
ok(run.final.stats.falls === 0, 'full run completes without any falls');
ok(run.final.time > 15 && run.final.time < 60, `completion time is in a sensible range (${run.final.time.toFixed(2)}s)`);
ok(run.jumpsDone.length === 14, `all 14 intended jumps were performed (${run.jumpsDone.join(', ')})`);
ok(run.log.some((e) => e.ev === 'jump:wall1') && run.log.some((e) => e.ev === 'jump:wall2'), 'both wall-run gaps were used');
ok(run.log.some((e) => e.ev === 'jump:start-gap'), 'short tutorial gap was cleared');
ok(runStates.includes('state:normal->sliding'), 'run used sliding');
ok(runStates.includes('state:normal->wallrun'), 'run used wall-running');
ok(runStates.includes('state:normal->vault'), 'run used vaulting');

// Finish screen assertions
await waitVisible('.screen-finish.is-active');
await page.waitForFunction(
  () => parseFloat(getComputedStyle(document.querySelector('[data-el="newbest"]')).opacity) > 0.9,
  null,
  { polling: 100 },
);
const finishUI = await page.evaluate(() => {
  const title = document.querySelector('.finish-title').textContent.replace(/\s+/g, ' ').trim();
  const nb = document.querySelector('[data-el="newbest"]');
  return {
    title,
    time: document.querySelector('[data-el="finish-time"]').textContent.trim(),
    best: document.querySelector('[data-el="finish-best"]').textContent.trim(),
    newBestVisible: nb.classList.contains('is-visible') && getComputedStyle(nb).opacity === '1',
    cps: document.querySelector('[data-el="finish-cps"]').textContent.trim(),
    speed: document.querySelector('[data-el="finish-speed"]').textContent.trim(),
    falls: document.querySelector('[data-el="finish-falls"]').textContent.trim(),
    restartBtn: document.querySelector('#btn-finish-restart')?.textContent.replace(/\s+/g, ' ').trim(),
    menuBtn: document.querySelector('#btn-finish-menu')?.textContent.replace(/\s+/g, ' ').trim(),
    hudVisibleClass: document.getElementById('hud').classList.contains('hud--visible'),
    pointerLocked: document.pointerLockElement !== null,
    storedBest: JSON.parse(localStorage.getItem('rooftop-flow-best-v1') || 'null'),
  };
});
ok(finishUI.title === 'LEVEL COMPLETE', `finish screen shows "LEVEL COMPLETE" (got "${finishUI.title}")`);
ok(finishUI.time === formatTime(run.final.time), `finish screen shows completion time ${finishUI.time}`);
ok(finishUI.best === formatTime(run.final.time), `best time is saved and shown as ${finishUI.best}`);
ok(finishUI.newBestVisible, 'NEW BEST badge appears on the first completion');
ok(finishUI.cps === '4 / 4', 'finish screen reports 4 / 4 checkpoints');
ok(finishUI.falls === '0', 'finish screen reports 0 respawns');
ok(/^\d+\.\d M\/S$/.test(finishUI.speed), `finish screen reports top speed (${finishUI.speed})`);
ok(/RESTART RUN/i.test(finishUI.restartBtn) && /MAIN MENU/i.test(finishUI.menuBtn), 'finish screen has Restart and Main Menu buttons');
ok(!finishUI.hudVisibleClass, 'in-game HUD hides behind the finish screen');
ok(!finishUI.pointerLocked, 'pointer lock releases when the level is completed');
approx(finishUI.storedBest.time, run.final.time, 0.001, 'best time stored locally in localStorage');
await capture('43-finish-screen.png');

// ---------------------------------------------------------------------------
console.log('\n[6] Restart from finish, slower second run keeps best, main menu, quit');
// ---------------------------------------------------------------------------
const bestTime = run.final.time;
await page.click('#btn-finish-restart');
await page.waitForFunction(() => window.__rooftopFlow.getState().phase === 'playing');
await waitHidden('.screen-finish');
s = await state();
ok(s.checkpoint === 0 && s.player.z > 7.9 && s.time < 1.0, 'Restart Run from finish screen resets the run');
approx(s.bestRun.time, bestTime, 0.001, 'best time is retained after restarting');
ok(await page.evaluate(() => document.pointerLockElement === document.getElementById('game-canvas')), 'Restart Run from finish recaptures pointer lock');

// Spend 27s idle, then cross the finish line for a slower run.
const slowRun = await page.evaluate(() => {
  const dbg = window.__rooftopFlow;
  dbg.advance(27);
  dbg.teleport(2.4, 56.4, -255.9, 0);
  dbg.setView(0, 0);
  dbg.key('KeyW', true);
  dbg.key('ShiftLeft', true);
  dbg.advance(2.5);
  dbg.key('KeyW', false);
  dbg.key('ShiftLeft', false);
  return dbg.getState();
});
ok(slowRun.phase === 'complete', 'second run completes through the finish arch');
ok(slowRun.stats.time > bestTime + 1, `second run is slower (${slowRun.stats.time.toFixed(2)}s > ${bestTime.toFixed(2)}s)`);
approx(slowRun.bestRun.time, bestTime, 0.001, 'slower run does not overwrite the best time');
await waitVisible('.screen-finish.is-active');
const finishUI2 = await page.evaluate(() => ({
  time: document.querySelector('[data-el="finish-time"]').textContent.trim(),
  best: document.querySelector('[data-el="finish-best"]').textContent.trim(),
  newBestClass: document.querySelector('[data-el="newbest"]').classList.contains('is-visible'),
  storedBest: JSON.parse(localStorage.getItem('rooftop-flow-best-v1') || 'null'),
}));
ok(finishUI2.time === formatTime(slowRun.stats.time), 'finish screen shows the slower completion time');
ok(finishUI2.best === formatTime(bestTime), 'finish screen keeps showing the previous best time');
ok(!finishUI2.newBestClass, 'NEW BEST badge does not appear for a slower run');
approx(finishUI2.storedBest.time, bestTime, 0.001, 'localStorage best time remains unchanged');

// Main menu from finish
await page.click('#btn-finish-menu');
await waitVisible('.screen-main.is-active');
await waitHidden('.screen-finish');
s = await state();
ok(s.phase === 'menu' && (await page.evaluate(() => document.pointerLockElement)) === null, 'Main Menu button returns to the menu and releases pointer lock');
ok((await page.textContent('[data-el="best"]')).trim() === formatTime(bestTime), 'best time is displayed on the main menu');
ok(!(await page.evaluate(() => document.getElementById('hud').classList.contains('hud--visible'))), 'HUD is hidden on the main menu');
await capture('44-menu-with-best.png');

// Start again, then quit from pause
await page.click('#btn-start');
await page.waitForFunction(() => window.__rooftopFlow.getState().phase === 'playing');
s = await state();
approx(s.bestRun.time, bestTime, 0.001, 'best time carries into the next run');
ok(s.checkpoint === 0 && s.time < 1.0, 'new run after quitting starts fresh');
await pressEscape();
await waitVisible('.screen-pause.is-active');
await page.click('#btn-quit-pause');
await waitVisible('.screen-main.is-active');
await waitHidden('.screen-pause');
s = await state();
ok(s.phase === 'menu', 'Quit to Main Menu from pause works');
ok((await page.textContent('[data-el="best"]')).trim() === formatTime(bestTime), 'best time persists after quitting');

// Reload -> best time still there
await page.reload({ waitUntil: 'load' });
await page.waitForFunction(() => document.documentElement.dataset.gameReady === 'true' && window.__rooftopFlow);
await waitVisible('.screen-main.is-active');
ok((await page.textContent('[data-el="best"]')).trim() === formatTime(bestTime), 'best time persists across a full page reload');

// ---------------------------------------------------------------------------
console.log('\n[7] Runtime errors & cleanup');
// ---------------------------------------------------------------------------
const errors = logs.filter((l) => l.includes('[pageerror]') || l.includes('[error]'));
ok(errors.length === 0, `no console errors or page errors (${errors.length})`);
if (errors.length) console.log(errors.join('\n'));
const isolation = await page.evaluate(() => window.__testIsolation);
ok(isolation.pointerLock === 'simulated' && isolation.fullscreen === 'disabled' && isolation.keyboardLock === 'disabled', 'test ran headless with simulated pointer lock and disabled fullscreen/keyboard lock');

fs.writeFileSync(
  path.join(ARTIFACTS, 'e2e-summary.json'),
  JSON.stringify({ checks, bestTime, runTime: run.final.time, stats: run.final.stats, isolation }, null, 2),
);
console.log(`\nALL ${checks} CHECKS PASSED`);
await browser.close();
