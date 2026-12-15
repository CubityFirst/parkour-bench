// End-to-end headless verification of ROOFTOP FLOW.
//
// Safety: this script only drives a headless Chrome instance. Pointer lock and
// fullscreen are mocked/disabled before navigation, so no desktop focus, real
// mouse or real keyboard input is ever captured.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GAME_URL, installPointerLockMock, launchHeadless } from './test-helpers.mjs';

const URL = GAME_URL;
const OUT = path.resolve('test-output');
fs.mkdirSync(OUT, { recursive: true });

const browser = await launchHeadless();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await installPointerLockMock(context);

const page = await context.newPage();
const consoleErrors = [];
const consoleWarnings = [];
const pageErrors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
  else if (msg.type() === 'warning') consoleWarnings.push(msg.text());
});
page.on('pageerror', (err) => pageErrors.push(err.stack || err.message));

const log = (name, ok, details = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${details ? ' — ' + details : ''}`);
const results = [];
const check = (name, fn, details = '') => {
  try {
    fn();
    results.push({ name, ok: true, details: typeof details === 'function' ? details() : details });
    log(name, true, results[results.length - 1].details);
  } catch (error) {
    results.push({ name, ok: false, details: String(error?.message || error) });
    log(name, false, String(error?.message || error));
    throw error;
  }
};

const waitState = (state, timeout = 8000) =>
  page.waitForFunction((s) => window.__game && window.__game.state === s, state, { timeout });
const getSnapshot = () =>
  page.evaluate(() => {
    const g = window.__game;
    const p = g.player;
    return {
      state: g.state,
      phase: g.state,
      pos: [p.position.x, p.position.y, p.position.z],
      speed: p.getHorizontalSpeed(),
      onGround: p.onGround,
      sliding: p.sliding,
      wallRun: p.wallRunActive,
      vault: p.vault !== null,
      mantle: p.mantle !== null,
      cp: g.checkpoints.currentIndex,
      time: g.elapsed,
      best: g.bestTime,
      locked: document.pointerLockElement ? document.pointerLockElement.id : null,
      hint: document.querySelector('#hud-hint')?.innerText.replace(/\n/g, ' ') ?? '',
      hudVisible: document.querySelector('#hud-root')?.classList.contains('is-visible') ?? false,
      hudTime: document.querySelector('#hud-time')?.textContent ?? '',
      hudSection: document.querySelector('#hud-section')?.textContent ?? '',
      hudCp: document.querySelector('#hud-cp')?.textContent ?? '',
      hudSpeed: document.querySelector('#hud-speed-value')?.textContent ?? '',
      toastTitle: document.querySelector('#hud-toast-title')?.textContent ?? '',
      toastShown: document.querySelector('#hud-toast')?.classList.contains('is-shown') ?? false,
      fade: parseFloat(document.querySelector('#fade')?.style.opacity || '0'),
    };
  });
const releaseKeys = async () => {
  for (const key of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'ControlLeft']) {
    await page.keyboard.up(key).catch(() => {});
  }
};

try {
  // =========================================================================
  // 1. Boot & main menu
  // =========================================================================
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 20000 });
  await page.waitForTimeout(900);

  const boot = await page.evaluate(() => {
    const g = window.__game;
    const gl = g.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      title: document.title,
      menuTitle: document.querySelector('.menu-title')?.innerText.replace(/\n/g, ' '),
      menuActive: document.querySelector('#screen-menu')?.classList.contains('is-active'),
      startVisible: !!document.querySelector('#btn-start')?.offsetParent,
      controlsVisible: !!document.querySelector('#btn-controls')?.offsetParent,
      sensitivity: g.settings.sensitivity,
      reducedMotion: g.settings.reducedMotion,
      soundOn: g.settings.soundOn,
      menuBest: document.querySelector('#menu-best')?.textContent,
      renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      colliders: g.level.world.colliders.length,
      sections: g.level.sections.length,
      checkpoints: g.level.checkpoints.length,
      buildings: g.scene.getObjectByName('BackdropCity')?.children.filter((c) => c.isInstancedMesh).reduce((n, m) => n + m.count, 0) ?? 0,
      calls: g.renderer.info.render.calls,
      triangles: g.renderer.info.render.triangles,
    };
  });
  check('page boots to main menu without errors', () => {
    assert.equal(boot.menuActive, true);
    assert.match(boot.menuTitle, /ROOFTOP\s+FLOW/i);
    assert.equal(boot.startVisible, true);
    assert.equal(boot.controlsVisible, true);
    assert.equal(boot.sections, 6);
    assert.equal(boot.checkpoints, 6);
    assert.ok(boot.colliders > 60, 'expected a populated collision world');
    assert.ok(boot.buildings > 150, 'expected a dense instanced skyline');
  }, () => `title="${boot.menuTitle}", colliders=${boot.colliders}, instancedBuildings=${boot.buildings}, drawCalls=${boot.calls}, tris=${boot.triangles}, GPU=${boot.renderer}`);
  await page.screenshot({ path: path.join(OUT, '30-menu.png') });

  // Controls modal from main menu.
  await page.click('#btn-controls');
  await page.waitForTimeout(180);
  const controlsOpen = await page.evaluate(() => ({
    open: document.querySelector('#modal-controls')?.classList.contains('is-active'),
    rows: document.querySelectorAll('#modal-controls .control-row').length,
    tips: document.querySelectorAll('#modal-controls .tips li').length,
  }));
  check('controls modal opens with key list and parkour notes', () => {
    assert.equal(controlsOpen.open, true);
    assert.ok(controlsOpen.rows >= 8);
    assert.ok(controlsOpen.tips >= 4);
  }, `rows=${controlsOpen.rows}, tips=${controlsOpen.tips}`);
  await page.screenshot({ path: path.join(OUT, '31-controls-modal.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  const afterControls = await page.evaluate(() => ({
    open: document.querySelector('#modal-controls')?.classList.contains('is-active'),
    state: window.__game.state,
  }));
  check('controls modal closed, menu intact', () => {
    assert.equal(afterControls.open, false);
    assert.equal(afterControls.state, 'menu');
  });

  // Settings controls.
  await page.evaluate(() => {
    const input = document.querySelector('#sens-menu');
    input.value = '1.5';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.click('#screen-menu .js-motion button[data-value="reduced"]');
  await page.click('#screen-menu .js-sound button[data-value="off"]');
  await page.waitForTimeout(80);
  const changed = await page.evaluate(() => ({
    settings: { ...window.__game.settings },
    menuOutput: document.querySelector('#screen-menu [data-sens-output]')?.textContent,
    pauseOutput: document.querySelector('#screen-pause [data-sens-output]')?.textContent,
    sens: window.__game.cameraRig.sensitivity,
    reduced: window.__game.cameraRig.reducedMotion,
    stored: JSON.parse(localStorage.getItem('rooftop-flow-settings-v1') || '{}'),
    motionActive: document.querySelector('#screen-menu .js-motion button.is-active')?.dataset.value,
    soundActive: document.querySelector('#screen-menu .js-sound button.is-active')?.dataset.value,
  }));
  check('sensitivity, reduced motion and sound settings apply and persist', () => {
    assert.equal(changed.settings.sensitivity, 1.5);
    assert.equal(changed.settings.reducedMotion, true);
    assert.equal(changed.settings.soundOn, false);
    assert.equal(changed.sens, 1.5);
    assert.equal(changed.reduced, true);
    assert.equal(changed.menuOutput, '1.50');
    assert.equal(changed.pauseOutput, '1.50');
    assert.equal(changed.motionActive, 'reduced');
    assert.equal(changed.soundActive, 'off');
    assert.equal(changed.stored.sensitivity, 1.5);
  }, () => JSON.stringify(changed.settings));
  // Restore defaults for the gameplay portion.
  await page.evaluate(() => {
    const input = document.querySelector('#sens-menu');
    input.value = '1';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.click('#screen-menu .js-motion button[data-value="full"]');
  await page.click('#screen-menu .js-sound button[data-value="on"]');
  await page.waitForTimeout(80);

  // =========================================================================
  // 2. Start run & live tutorial with real keyboard events (headless page only)
  // =========================================================================
  await page.click('#btn-start');
  await waitState('playing');
  await page.waitForTimeout(160);
  const started = await getSnapshot();
  check('Start Run enters gameplay, locks pointer, shows HUD', () => {
    assert.equal(started.state, 'playing');
    assert.equal(started.locked, 'game-canvas');
    assert.equal(started.hudVisible, true);
    assert.ok(started.hint.includes('MOVE'));
    assert.ok(started.pos[1] >= 29.99);
    assert.equal(started.cp, 0);
  }, () => `hint="${started.hint}"`);

  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  await page.waitForFunction(() => window.__game.player.position.z < -0.5, null, { timeout: 3000 });
  const atBarrier = await getSnapshot();
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__game.player.position.z < -5.2, null, { timeout: 3000 });
  const beforeSlide = await getSnapshot();
  await page.keyboard.press('ControlLeft');
  await page.waitForFunction(() => window.__game.player.sliding === true, null, { timeout: 1500 });
  const duringSlide = await getSnapshot();
  await page.waitForFunction(() => window.__game.player.position.z < -10.3, null, { timeout: 4000 });
  const afterDuct = await getSnapshot();
  await page.waitForFunction(
    () => window.__game.player.position.z < -16.35 && window.__game.player.onGround,
    null,
    { timeout: 5000 },
  );
  await page.keyboard.down('Space');
  await page.waitForTimeout(225);
  const midJump = await getSnapshot();
  await page.keyboard.up('Space');
  await page.waitForFunction(
    () => window.__game.player.position.z < -21 && window.__game.player.onGround && window.__game.checkpoints.currentIndex >= 1,
    null,
    { timeout: 5000 },
  );
  const landed = await getSnapshot();
  await releaseKeys();
  await page.waitForTimeout(120);

  check('live tutorial: sprint reaches barrier at top speed', () => {
    assert.ok(atBarrier.speed > 8.8, `speed=${atBarrier.speed}`);
    assert.ok(atBarrier.pos[2] < -0.4 && atBarrier.pos[2] > -1.5);
    assert.ok(atBarrier.hint.includes('VAULT'));
  }, () => `speed=${atBarrier.speed.toFixed(2)} m/s, z=${atBarrier.pos[2].toFixed(2)}`);
  check('live tutorial: E vaults the red barrier and preserves momentum', () => {
    assert.ok(beforeSlide.pos[2] < -5.2, `z=${beforeSlide.pos[2]}`);
    assert.ok(beforeSlide.speed > 8.8, `speed=${beforeSlide.speed}`);
    assert.ok(beforeSlide.hint.includes('SLIDE'));
  }, () => `z=${beforeSlide.pos[2].toFixed(2)}, speed=${beforeSlide.speed.toFixed(2)} m/s`);
  check('live tutorial: Ctrl slides, lowers camera and passes under the duct', () => {
    assert.equal(duringSlide.sliding, true);
    assert.ok(afterDuct.pos[2] < -10.3);
    assert.ok(afterDuct.pos[1] >= 29.99, `y=${afterDuct.pos[1]}`);
  }, () => `sliding at z=${duringSlide.pos[2].toFixed(2)}, cleared to z=${afterDuct.pos[2].toFixed(2)}`);
  check('live tutorial: Space jumps the short gap, lands on roof 2A and triggers checkpoint 1', () => {
    assert.ok(midJump.pos[1] > 30.25, `jump y=${midJump.pos[1]}`);
    assert.ok(Math.abs(landed.pos[1] - 29.6) < 0.03, `landing y=${landed.pos[1]}`);
    assert.ok(landed.pos[2] < -20.5);
    assert.equal(landed.cp, 1);
    assert.equal(landed.hudCp, 'CP 1 / 5');
    assert.equal(landed.toastShown, true);
    assert.ok(landed.toastTitle.includes('MOVEMENT TUTORIAL'));
  }, () => `jump y=${midJump.pos[1].toFixed(2)}, landed z=${landed.pos[2].toFixed(2)}, cp=${landed.cp}, toast="${landed.toastTitle}"`);
  await page.screenshot({ path: path.join(OUT, '32-landed-roof2a.png') });

  // =========================================================================
  // 3. Pause / resume / controls in pause
  // =========================================================================
  await page.keyboard.press('Escape');
  await waitState('paused');
  const paused1 = await getSnapshot();
  const pauseUi = await page.evaluate(() => ({
    active: document.querySelector('#screen-pause')?.classList.contains('is-active'),
    pauseTime: document.querySelector('#pause-time')?.textContent,
    pauseCp: document.querySelector('#pause-checkpoint')?.textContent,
    pauseBest: document.querySelector('#pause-best')?.textContent,
  }));
  await page.waitForTimeout(350);
  const paused2 = await getSnapshot();
  check('Escape pauses the run, releases pointer lock and freezes the timer', () => {
    assert.equal(paused1.state, 'paused');
    assert.equal(paused1.locked, null);
    assert.equal(pauseUi.active, true);
    assert.equal(pauseUi.pauseCp, 'CP 1 / 5');
    assert.ok(Math.abs(paused2.time - paused1.time) < 1e-6, 'timer advanced while paused');
    assert.ok(pauseUi.pauseTime.startsWith('00:0'));
  }, () => `time=${pauseUi.pauseTime}, ${pauseUi.pauseCp}`);
  await page.screenshot({ path: path.join(OUT, '33-pause.png') });

  await page.click('#btn-pause-controls');
  await page.waitForTimeout(160);
  const pauseControls = await page.evaluate(() => ({
    open: document.querySelector('#modal-controls')?.classList.contains('is-active'),
    soundActive: document.querySelector('#screen-pause .js-sound button.is-active')?.dataset.value,
    motionActive: document.querySelector('#screen-pause .js-motion button.is-active')?.dataset.value,
    output: document.querySelector('#screen-pause [data-sens-output]')?.textContent,
  }));
  check('pause settings and controls manual open correctly', () => {
    assert.equal(pauseControls.open, true);
    assert.equal(pauseControls.soundActive, 'on');
    assert.equal(pauseControls.motionActive, 'full');
    assert.equal(pauseControls.output, '1.00');
  });
  await page.screenshot({ path: path.join(OUT, '34-controls-in-pause.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  const closedControls = await page.evaluate(() => ({
    open: document.querySelector('#modal-controls')?.classList.contains('is-active'),
    state: window.__game.state,
  }));
  check('Escape closes controls modal without resuming a paused run', () => {
    assert.equal(closedControls.open, false);
    assert.equal(closedControls.state, 'paused');
  });
  await page.click('#btn-resume');
  await waitState('playing');
  await page.waitForTimeout(100);
  const resumed = await getSnapshot();
  check('Resume button relocks the pointer and resumes the timer', () => {
    assert.equal(resumed.state, 'playing');
    assert.equal(resumed.locked, 'game-canvas');
    assert.ok(resumed.time > paused1.time);
  });

  // =========================================================================
  // 4. Checkpoint progression across the whole route (teleport + walk through)
  // =========================================================================
  const cpWalks = [
    { index: 2, x: 0, y: 29.2, z: -71.6, expectSection: '02 · ROOFTOP JUMPS' },
    { index: 3, x: 0, y: 28.6, z: -111.8, expectSection: '03 · SLIDE DISTRICT' },
    { index: 4, x: 3.2, y: 27.9, z: -160.3, expectSection: '04 · WALL RUN' },
    { index: 5, x: 2.2, y: 26.9, z: -210.2, expectSection: '05 · PARKOUR COMBO' },
  ];
  for (const cp of cpWalks) {
    await page.evaluate(({ x, y, z }) => window.__game.debugTeleport(x, y, z, 0), cp);
    await page.waitForTimeout(50);
    await page.keyboard.down('KeyW');
    await page.waitForFunction((idx) => window.__game.checkpoints.currentIndex >= idx, cp.index, { timeout: 3000 });
    await page.keyboard.up('KeyW');
    await page.waitForTimeout(60);
    const snap = await getSnapshot();
    check(`checkpoint ${cp.index} triggers at its gate`, () => {
      assert.equal(snap.cp, cp.index);
      assert.equal(snap.hudCp, `CP ${cp.index} / 5`);
      assert.equal(snap.toastShown, true);
      assert.equal(snap.hudSection, cp.expectSection);
    }, () => `section="${snap.hudSection}", toast="${snap.toastTitle}"`);
    if (cp.index === 5) {
      await page.screenshot({ path: path.join(OUT, '35-checkpoint5.png') });
    }
  }

  // =========================================================================
  // 5. Falling off rooftop → fade → respawn at latest checkpoint
  // =========================================================================
  const timeBeforeFall = (await getSnapshot()).time;
  await page.evaluate(() => window.__game.debugTeleport(2.2, 20, -237.5, 0));
  await page.waitForTimeout(90);
  const falling = await getSnapshot();
  await page.waitForFunction(
    () => {
      const g = window.__game;
      return g.state === 'playing' && g.player.position.y > 26.5 && Math.abs(g.player.position.z + 211.75) < 0.15 && g.player.onGround;
    },
    null,
    { timeout: 5000 },
  );
  const respawned = await getSnapshot();
  check('falling below the rooftops respawns at checkpoint 5 with reset velocity', () => {
    assert.equal(falling.onGround, false);
    assert.ok(respawned.pos[1] > 26.85 && Math.abs(respawned.pos[1] - 26.9) < 0.05);
    assert.ok(Math.abs(respawned.pos[2] + 211.75) < 0.15);
    assert.equal(respawned.cp, 5);
    assert.ok(Math.abs(respawned.speed) < 0.01);
    assert.ok(respawned.time > timeBeforeFall, 'timer should keep running across a respawn');
    assert.equal(respawned.toastShown, true);
    assert.ok(respawned.toastTitle.includes('CHECKPOINT 05'));
  }, () => `respawn pos=${respawned.pos.map((v) => v.toFixed(2)).join(', ')}, toast="${respawned.toastTitle}"`);
  // Let the fade-in finish before taking the evidence screenshot (the toast
  // stays visible for 1.9 s, so it is still on screen here).
  await page.waitForTimeout(380);
  await page.screenshot({ path: path.join(OUT, '36-respawn-toast.png') });

  // Pause → Restart Checkpoint.
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  await waitState('paused');
  await page.waitForTimeout(80);
  await page.click('#btn-pause-checkpoint');
  await waitState('playing');
  await page.waitForTimeout(100);
  const restartedCp = await getSnapshot();
  check('pause menu Restart Checkpoint unpauses at the active checkpoint', () => {
    assert.equal(restartedCp.state, 'playing');
    assert.equal(restartedCp.locked, 'game-canvas');
    assert.ok(Math.abs(restartedCp.pos[2] + 211.75) < 0.1);
    assert.equal(restartedCp.cp, 5);
  });

  // =========================================================================
  // 6. Finish line, local best, restart, slower second run
  // =========================================================================
  await page.evaluate(() => { window.__game.elapsed = 62.4; window.__game.debugTeleport(0, 25.8, -282.9, 0); });
  await page.waitForTimeout(40);
  await page.keyboard.down('KeyW');
  await waitState('finished', 4000);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(160);
  const finish1 = await getSnapshot();
  const finishUi = await page.evaluate(() => ({
    active: document.querySelector('#screen-finish')?.classList.contains('is-active'),
    title: document.querySelector('.finish-title')?.innerText.replace(/\n/g, ' '),
    time: document.querySelector('#finish-time')?.textContent,
    best: document.querySelector('#finish-best')?.textContent,
    badge: document.querySelector('#finish-new-best')?.classList.contains('is-shown'),
    cps: document.querySelector('#finish-checkpoints')?.textContent,
    splits: [...document.querySelectorAll('#finish-splits .split-item')].map((el) => el.innerText.replace(/\n/g, ' ')),
    storedBest: parseFloat(localStorage.getItem('rooftop-flow-best-time-v1') || 'NaN'),
    locked: document.pointerLockElement ? document.pointerLockElement.id : null,
    viewModelVisible: window.__game.scene.getObjectByName('FirstPersonBody')?.visible,
  }));
  check('crossing the finish gantry completes the level and shows the finish screen', () => {
    assert.equal(finish1.state, 'finished');
    assert.equal(finishUi.active, true);
    assert.match(finishUi.title, /LEVEL\s+COMPLETE/i);
    assert.equal(finishUi.time, finishUi.best);
    assert.equal(finishUi.badge, true);
    assert.equal(finishUi.cps, '5 / 5');
    assert.equal(finishUi.splits.length, 6);
    assert.equal(finishUi.locked, null);
    assert.equal(finishUi.viewModelVisible, false);
    assert.ok(Math.abs(finish1.best - finishUi.storedBest) < 1e-6, 'best not saved locally');
    assert.ok(Math.abs(finish1.best - finish1.time) < 1e-6);
  }, () => `time=${finishUi.time}, best=${finishUi.best}, splits=${finishUi.splits.join(' | ')}`);
  await page.screenshot({ path: path.join(OUT, '37-finish.png') });

  // Run Again.
  await page.click('#btn-finish-restart');
  await waitState('playing');
  await page.waitForTimeout(180);
  const again = await getSnapshot();
  check('Run Again starts a fresh timed run and keeps the local best', () => {
    assert.equal(again.state, 'playing');
    assert.equal(again.cp, 0);
    assert.ok(again.time < 1.5, `time=${again.time}`);
    assert.ok(again.best !== null && Math.abs(again.best - finishUi.storedBest) < 1e-6);
    assert.equal(again.locked, 'game-canvas');
    assert.equal(again.hudVisible, true);
  }, () => `restarted at t=${again.time.toFixed(2)}s, best kept=${again.best.toFixed(2)}s`);

  // Second run, deliberately slower -> no new best.
  const bestBefore = again.best;
  await page.evaluate(() => { window.__game.elapsed = 74.5; window.__game.debugTeleport(0, 25.8, -282.9, 0); });
  await page.waitForTimeout(40);
  await page.keyboard.down('KeyW');
  await waitState('finished', 4000);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(160);
  const finish2Ui = await page.evaluate(() => ({
    time: document.querySelector('#finish-time')?.textContent,
    best: document.querySelector('#finish-best')?.textContent,
    badge: document.querySelector('#finish-new-best')?.classList.contains('is-shown'),
    gameBest: window.__game.bestTime,
    storedBest: parseFloat(localStorage.getItem('rooftop-flow-best-time-v1') || 'NaN'),
  }));
  check('a slower second run does not overwrite the local best', () => {
    assert.equal(finish2Ui.badge, false);
    assert.ok(Math.abs(finish2Ui.gameBest - bestBefore) < 1e-6);
    assert.ok(Math.abs(finish2Ui.storedBest - bestBefore) < 1e-6);
    assert.notEqual(finish2Ui.time, finish2Ui.best);
  }, () => `time=${finish2Ui.time}, best stayed ${finish2Ui.best}`);

  // =========================================================================
  // 7. Main-menu return paths & persistence across reload
  // =========================================================================
  await page.click('#btn-finish-menu');
  await waitState('menu');
  await page.waitForTimeout(160);
  const menuBack = await page.evaluate(() => ({
    state: window.__game.state,
    menuActive: document.querySelector('#screen-menu')?.classList.contains('is-active'),
    menuBest: document.querySelector('#menu-best')?.textContent,
    hudVisible: document.querySelector('#hud-root')?.classList.contains('is-visible'),
    locked: document.pointerLockElement ? document.pointerLockElement.id : null,
  }));
  check('finish screen Main Menu returns to the menu with the saved best shown', () => {
    assert.equal(menuBack.state, 'menu');
    assert.equal(menuBack.menuActive, true);
    assert.equal(menuBack.hudVisible, false);
    assert.equal(menuBack.locked, null);
    assert.equal(menuBack.menuBest, finish2Ui.best);
  }, () => `menu best=${menuBack.menuBest}`);

  // Start → pause → main menu.
  await page.click('#btn-start');
  await waitState('playing');
  await page.waitForTimeout(120);
  await page.keyboard.press('Escape');
  await waitState('paused');
  await page.waitForTimeout(80);
  await page.click('#btn-pause-menu');
  await waitState('menu');
  await page.waitForTimeout(160);
  const menuAgain = await page.evaluate(() => ({
    state: window.__game.state,
    cp: window.__game.checkpoints.currentIndex,
    hudVisible: document.querySelector('#hud-root')?.classList.contains('is-visible'),
  }));
  check('pause menu Main Menu abandons the run and resets it', () => {
    assert.equal(menuAgain.state, 'menu');
    assert.equal(menuAgain.cp, 0);
    assert.equal(menuAgain.hudVisible, false);
  });

  // Persist non-default settings, reload, verify.
  await page.evaluate(() => {
    const input = document.querySelector('#sens-menu');
    input.value = '1.35';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.click('#screen-menu .js-motion button[data-value="reduced"]');
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 20000 });
  await page.waitForTimeout(700);
  const reloaded = await page.evaluate(() => ({
    sensitivity: window.__game.settings.sensitivity,
    reducedMotion: window.__game.settings.reducedMotion,
    soundOn: window.__game.settings.soundOn,
    rigSens: window.__game.cameraRig.sensitivity,
    rigReduced: window.__game.cameraRig.reducedMotion,
    best: window.__game.bestTime,
    menuBest: document.querySelector('#menu-best')?.textContent,
    slider: document.querySelector('#sens-menu')?.value,
    motion: document.querySelector('#screen-menu .js-motion button.is-active')?.dataset.value,
  }));
  check('settings and local best survive a page reload', () => {
    assert.equal(reloaded.sensitivity, 1.35);
    assert.equal(reloaded.reducedMotion, true);
    assert.equal(reloaded.rigSens, 1.35);
    assert.equal(reloaded.rigReduced, true);
    assert.equal(reloaded.slider, '1.35');
    assert.equal(reloaded.motion, 'reduced');
    assert.ok(Math.abs(reloaded.best - finish2Ui.gameBest) < 1e-6);
    assert.equal(reloaded.menuBest, finish2Ui.best);
  }, () => `sensitivity=${reloaded.sensitivity}, reduced=${reloaded.reducedMotion}, best=${reloaded.best.toFixed(2)}s`);

  // =========================================================================
  // 8. Error log check
  // =========================================================================
  check('no uncaught page errors or console errors occurred', () => {
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);
  }, () => `warnings=${consoleWarnings.length}${consoleWarnings.length ? ' (' + consoleWarnings.join(' ; ') + ')' : ''}`);

  console.log(`\nALL ${results.length} CHECKS PASSED`);
  console.log(`warnings: ${JSON.stringify(consoleWarnings)}`);
  fs.writeFileSync(path.join(OUT, 'verify-results.json'), JSON.stringify({ results, consoleWarnings, consoleErrors, pageErrors, boot }, null, 2));
} catch (error) {
  console.error('\nVERIFICATION FAILED:', error);
  console.error('consoleErrors:', consoleErrors);
  console.error('pageErrors:', pageErrors);
  fs.writeFileSync(path.join(OUT, 'verify-results.json'), JSON.stringify({ results, consoleWarnings, consoleErrors, pageErrors }, null, 2));
  process.exitCode = 1;
} finally {
  await browser.close();
}
