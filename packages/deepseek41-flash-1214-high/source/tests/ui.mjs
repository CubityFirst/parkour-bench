import { launchGame, startGame, state, screenshot, assert } from './harness.mjs';

const results = [];
function report(name, ok, detail = '') {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}
const vis = (page, sel) => page.evaluate((s) => {
  const el = document.querySelector(s);
  if (!el) return false;
  const cs = getComputedStyle(el);
  return !el.classList.contains('is-hidden') && cs.display !== 'none' && cs.visibility !== 'hidden';
}, sel);
async function waitForState(page, pred, timeout = 6000) {
  const start = Date.now();
  let s = await state(page);
  while (!pred(s) && Date.now() - start < timeout) {
    await page.waitForTimeout(100);
    s = await state(page);
  }
  return s;
}

const { browser, context, page, logs } = await launchGame();

// 1. Menu + controls
report('menu visible on load', (await vis(page, '#screen-menu')) && !(await vis(page, '#hud')));
report('menu title & best placeholder', (await page.textContent('.hero-title')).replace(/\s+/g, ' ').includes('ROOFTOP') && (await page.textContent('#menu-best-time')) === '--:--.--');
await page.click('#btn-controls');
await page.waitForTimeout(350);
report('controls sheet opens', (await vis(page, '#screen-controls')) && (await page.textContent('#controls-title')) === 'CONTROLS');
await page.keyboard.press('Escape');
await page.waitForTimeout(250);
report('Escape closes controls', !(await vis(page, '#screen-controls')) && (await vis(page, '#screen-menu')));

// 2. Settings
await page.evaluate(() => {
  const el = document.getElementById('setting-sensitivity');
  el.value = '1.6';
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
await page.click('.menu-rail .js-motion-btn[data-motion="reduced"]');
await page.waitForTimeout(150);
const settingsState = await page.evaluate(() => {
  const g = window.__rooftopFlow.game;
  return {
    sens: g.cameraFP.sensitivity,
    reduced: g.cameraFP.reducedMotion,
    stored: JSON.parse(localStorage.getItem('rooftop-flow.settings.v1') || '{}'),
    valueText: document.querySelector('#screen-menu .js-sensitivity-value').textContent,
    activeMotion: document.querySelector('#screen-menu .js-motion-btn.is-active')?.dataset.motion,
  };
});
report(
  'settings apply + persist',
  settingsState.sens === 1.6 && settingsState.reduced === true && settingsState.stored.sensitivity === 1.6 && settingsState.stored.reducedMotion === true && settingsState.activeMotion === 'reduced',
  JSON.stringify(settingsState),
);

// 3. Start + pointer lock
await startGame(page);
let s = await state(page);
report('Start enters playing + pointer lock', s.phase === 'playing' && s.pointerLocked === true && (await vis(page, '#hud')) && !(await vis(page, '#screen-menu')), JSON.stringify({ phase: s.phase, locked: s.pointerLocked }));

// 4. Manual sim, checkpoint, pause freezes timer, resume
await page.evaluate(() => window.__rooftopFlow.setManual(true));
await page.evaluate(() => {
  const a = window.__rooftopFlow;
  a.teleport(0, 44, 20, 0);
  a.simulate(0.5, ['KeyW', 'ShiftLeft']);
});
s = await state(page);
const tPausedBefore = s.time;
await page.keyboard.press('Escape');
await page.waitForTimeout(500);
const paused = await state(page);
const pauseInfo = await page.evaluate(() => ({
  pauseVisible: !document.getElementById('screen-pause').classList.contains('is-hidden'),
  timeText: document.getElementById('pause-time').textContent,
  chapter: document.getElementById('pause-chapter').textContent,
  fill: document.getElementById('pause-progress-fill').style.width,
  sensVal: document.querySelector('#screen-pause .js-sensitivity-value').textContent,
  motionActive: document.querySelector('#screen-pause .js-motion-btn.is-active')?.dataset.motion,
}));
report(
  'Esc pauses run and releases mouse',
  paused.phase === 'paused' && paused.pointerLocked === false && pauseInfo.pauseVisible && pauseInfo.timeText.length === 8 && pauseInfo.sensVal === '1.60×' && pauseInfo.motionActive === 'reduced',
  JSON.stringify({ phase: paused.phase, locked: paused.pointerLocked, ...pauseInfo }),
);
// Pause freezes the clock even as time passes.
await page.waitForTimeout(600);
s = await state(page);
report('timer frozen while paused', Math.abs(s.time - tPausedBefore) < 1e-9, `${tPausedBefore.toFixed(3)} vs ${s.time.toFixed(3)}`);

// Controls from pause: Esc closes controls only, stays paused; Resume returns to game.
await page.click('#btn-pause-controls');
await page.waitForTimeout(250);
report('controls accessible from pause', (await vis(page, '#screen-controls')) && (await vis(page, '#screen-pause')));
await page.keyboard.press('Escape');
await page.waitForTimeout(250);
report('closing pause controls keeps pause open', !(await vis(page, '#screen-controls')) && (await vis(page, '#screen-pause')) && (await state(page)).phase === 'paused');
await page.click('#btn-resume');
await page.waitForTimeout(350);
s = await state(page);
report('Resume returns to playing + locks pointer', s.phase === 'playing' && s.pointerLocked === true && !(await vis(page, '#screen-pause')));

// 5. Pause -> restart run resets timer/checkpoint; test pause menu buttons
await page.evaluate(() => {
  const a = window.__rooftopFlow;
  a.simulate(0.5, ['KeyW']);
});
await page.keyboard.press('Escape');
await page.waitForTimeout(350);
await page.click('#btn-pause-restart');
await page.waitForTimeout(500);
s = await state(page);
report(
  'pause → Restart Run resets everything',
  s.phase === 'playing' && s.pointerLocked && s.time === 0 && s.checkpoint === 0 && s.z === 14 && s.x === 0 && s.started === false && (await vis(page, '#hud')),
  JSON.stringify({ phase: s.phase, locked: s.pointerLocked, time: s.time, z: s.z, started: s.started }),
);

// 6. Checkpoint trigger + fall respawn returns to checkpoint (not start)
await page.evaluate(() => {
  const a = window.__rooftopFlow;
  a.teleport(0, 43.2, -41.5, 0);
  a.simulate(0.5, ['KeyW', 'ShiftLeft']);
});
s = await state(page);
const cpState = await page.evaluate(() => ({
  cpCount: document.getElementById('hud-cp-count').textContent,
  bannerShown: document.getElementById('hud-checkpoint-banner').classList.contains('is-visible'),
  bannerText: document.getElementById('cp-banner-name').textContent,
  chapter: document.getElementById('hud-chapter-name').textContent,
  gateActive: window.__rooftopFlow.game.level.checkpointVisuals[0].active,
}));
report(
  'checkpoint 1 triggers HUD + world gate',
  s.checkpoint === 1 && s.section === 2 && cpState.cpCount === '1' && cpState.bannerShown && cpState.bannerText === 'ROOFTOP JUMPS' && cpState.chapter === 'ROOFTOP JUMPS' && cpState.gateActive,
  JSON.stringify(cpState),
);
// Jump off into the gap and let fall respawn place us at CP1.
await page.evaluate(() => {
  const a = window.__rooftopFlow;
  a.teleport(7.4, 43.2, -44.5, 0);
  a.simulate(0.6, []); // walk off the side edge (no floor under x=7.5 outside roof B) — teleport in air instead below
});
// Force a fall by placing over the void and simulating until respawn starts.
await page.evaluate(() => {
  const a = window.__rooftopFlow;
  a.teleport(0, 40, -58, 0);
  a.simulate(2.0, []);
});
s = await waitForState(page, (st) => st.phase === 'playing' && st.respawning === false);
await page.waitForTimeout(150);
s = await state(page);
report(
  'fall respawn returns to latest checkpoint',
  s.phase === 'playing' && s.respawning === false && s.checkpoint === 1 && Math.abs(s.x - 0) < 0.01 && Math.abs(s.z - -46.6) < 0.05 && Math.abs(s.y - 43.2) < 0.02 && s.respawns === 1,
  JSON.stringify({ x: s.x, y: s.y, z: s.z, cp: s.checkpoint, respawns: s.respawns, respawning: s.respawning }),
);
const hudAfterRespawn = await page.evaluate(() => ({ toast: document.getElementById('hud-toast').textContent, visible: document.getElementById('hud-toast').classList.contains('is-visible'), cp: document.getElementById('hud-cp-count').textContent }));
report('respawn toast + checkpoint HUD intact', hudAfterRespawn.visible && hudAfterRespawn.toast.includes('CHECKPOINT 01') && hudAfterRespawn.cp === '1', JSON.stringify(hudAfterRespawn));

// 7. Pause → Restart checkpoint
await page.evaluate(() => { window.__rooftopFlow.simulate(0.6, ['KeyW']); });
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
await page.click('#btn-pause-checkpoint');
s = await waitForState(page, (st) => st.phase === 'playing' && st.respawning === false);
await page.waitForTimeout(150);
s = await state(page);
report(
  'pause → Restart checkpoint respawns at gate',
  s.phase === 'playing' && s.pointerLocked && s.respawning === false && Math.abs(s.z - -46.6) < 0.05 && s.checkpoint === 1 && s.speed === 0,
  JSON.stringify({ z: s.z, cp: s.checkpoint, phase: s.phase, speed: s.speed, respawning: s.respawning }),
);

// 8. Quit to menu + settings persist after reload
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
await page.click('#btn-pause-quit');
await page.waitForTimeout(400);
s = await state(page);
report('pause → Main menu returns to menu & releases mouse', s.phase === 'menu' && s.pointerLocked === false && (await vis(page, '#screen-menu')) && !(await vis(page, '#hud')));
await page.reload({ waitUntil: 'networkidle' });
await page.waitForFunction(() => !!window.__rooftopFlow, null, { timeout: 20000 });
await page.waitForTimeout(500);
const persisted = await page.evaluate(() => {
  const g = window.__rooftopFlow.game;
  return {
    sens: g.cameraFP.sensitivity,
    reduced: g.cameraFP.reducedMotion,
    slider: document.getElementById('setting-sensitivity').value,
    out: document.querySelector('#screen-menu .js-sensitivity-value').textContent,
    motion: document.querySelector('#screen-menu .js-motion-btn.is-active')?.dataset.motion,
  };
});
report('settings persist across reload', persisted.sens === 1.6 && persisted.reduced === true && persisted.slider === '1.6' && persisted.out === '1.60×' && persisted.motion === 'reduced', JSON.stringify(persisted));

// 9. Finish flow, best time local storage, slower second run, restart button
await startGame(page);
await page.evaluate(() => window.__rooftopFlow.setManual(true));
async function finishFromNearArch(idleSeconds) {
  await page.evaluate((idle) => {
    const a = window.__rooftopFlow;
    a.setCheckpoint(5);
    a.teleport(0.2, 43.9, -425.5, 0, 0);
    if (idle > 0) {
      // Start the clock with a slow shuffle, then line up for the finish.
      a.simulate(idle, ['KeyS']);
      a.teleport(5.0, 43.9, -425.5, 0, 0);
    }
    a.simulate(0.7, ['KeyW', 'ShiftLeft']);
  }, idleSeconds);
  await page.waitForTimeout(900);
  return page.evaluate(() => ({
    phase: window.__rooftopFlow.state().phase,
    finishVisible: !document.getElementById('screen-finish').classList.contains('is-hidden'),
    title: document.getElementById('finish-title').textContent.replace(/\s+/g, ' ').trim(),
    time: document.getElementById('finish-time').textContent,
    best: document.getElementById('finish-best').textContent,
    newBestVisible: !document.getElementById('finish-new-best').classList.contains('is-hidden'),
    splits: document.getElementById('finish-splits').children.length,
    startHidden: document.getElementById('hud').classList.contains('is-hidden'),
    stored: localStorage.getItem('rooftop-flow.best-time.v1'),
    state: window.__rooftopFlow.state(),
  }));
}
await page.evaluate(() => window.__rooftopFlow.setManual(true)); // re-apply after reload
await page.evaluate(() => { window.__rooftopFlow.setManual(true); });
const first = await finishFromNearArch(0.8);
report(
  'first finish shows LEVEL COMPLETE + new best',
  first.phase === 'finished' && first.finishVisible && first.title === 'LEVEL COMPLETE' && first.newBestVisible && first.splits === 6 && first.startHidden && first.stored !== null && first.state.pointerLocked === false,
  JSON.stringify({ title: first.title, time: first.time, best: first.best, stored: first.stored, splits: first.splits }),
);
const firstTime = first.time;
await page.click('#btn-finish-restart');
await page.waitForTimeout(500);
s = await state(page);
report('finish → Restart Run starts fresh + locks pointer', s.phase === 'playing' && s.pointerLocked === true && s.time === 0 && s.checkpoint === 0 && s.z === 14 && !(await vis(page, '#screen-finish')), JSON.stringify({ phase: s.phase, locked: s.pointerLocked, z: s.z, checkpoint: s.checkpoint }));
const second = await finishFromNearArch(1.8);
report(
  'slower second run keeps old best',
  second.phase === 'finished' && second.finishVisible && !second.newBestVisible && second.best === firstTime && second.time !== firstTime && second.stored === first.stored,
  JSON.stringify({ first: firstTime, second: second.time, best: second.best, newBest: second.newBestVisible }),
);
await page.click('#btn-finish-menu');
await page.waitForTimeout(400);
const afterFinishMenu = await page.evaluate(() => ({
  phase: window.__rooftopFlow.state().phase,
  menuBest: document.getElementById('menu-best-time').textContent,
  finishHidden: document.getElementById('screen-finish').classList.contains('is-hidden'),
}));
report('finish → Main menu shows saved best', afterFinishMenu.phase === 'menu' && afterFinishMenu.finishHidden && afterFinishMenu.menuBest === firstTime, JSON.stringify(afterFinishMenu));

const errors = logs.filter((l) => l.includes('[pageerror]') || l.includes('[error]'));
report('no console/page errors', errors.length === 0, errors.join(' | '));

console.log(`\nSUMMARY ${results.filter((r) => r.ok).length}/${results.length} passed`);
await browser.close();
if (results.some((r) => !r.ok)) process.exit(1);
