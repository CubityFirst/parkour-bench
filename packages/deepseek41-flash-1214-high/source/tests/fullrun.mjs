import { launchGame, startGame, screenshot, state, assert } from './harness.mjs';

const { browser, page, logs } = await launchGame();
await startGame(page);
await page.evaluate(() => window.__rooftopFlow.setManual(true));

const result = await page.evaluate(() => {
  const api = window.__rooftopFlow;
  const DT = 1 / 120;

  const ducts = [
    { z: -16.1, done: false },
    { z: -163.1, done: false },
    { z: -174.7, done: false },
    { z: -187.3, done: false },
    { z: -320.4, done: false },
  ];
  const jumps = [
    { z: -30.15, name: 'A-B', done: false },
    { z: -55.3, name: 'B-C', done: false },
    { z: -68.8, name: 'C-D', done: false },
    { z: -81.7, name: 'D-E', done: false },
    { z: -95.75, name: 'E-F', done: false },
    { z: -149.25, name: 'F-G', done: false },
    { z: -214.15, name: 'G-H', done: false },
    { z: -274.15, name: 'H-I', done: false },
    { z: -335.15, name: 'I-J', done: false },
    { z: -373.65, name: 'J-K', done: false },
    { z: -389.15, name: 'K-L', done: false },
    { z: -404.65, name: 'L-M', done: false },
  ];

  const targetFor = (z) => {
    if (z > -36) return 0;
    if (z > -60.6) return -3.0;
    if (z > -74.3) return -1.5;
    if (z > -87.3) return 3.6;
    if (z > -101.4) return 4.8;
    if (z > -152.5) return 2.0;
    if (z > -204.8) return 2.0;
    if (z > -229.5) return 3.2;
    if (z > -275.0) return -0.3;
    if (z > -288.6) return -0.3;
    if (z > -341.0) return -0.5;
    if (z > -374.5) return -3.2;
    if (z > -379.2) return -3.2;
    if (z > -394.6) return 0.2;
    if (z > -405.5) return 1.0;
    if (z > -410.1) return 1.0;
    return 0.2;
  };

  let s = api.state();
  let lastCp = 0;
  let lastMode = 'normal';
  let lastSliding = false;
  let lastWall = false;
  const events = [];
  const cpTimes = {};
  const jumpsTaken = [];
  const slidesStarted = [];
  const vaultsStarted = [];
  let loops = 0;

  for (let i = 0; i < 120 * 100; i++) {
    loops = i;
    s = api.state();
    if (s.phase !== 'playing') break;
    if (s.respawning) {
      events.push({ ev: 'respawn', z: +s.z.toFixed(2), t: +s.time.toFixed(2) });
      break;
    }
    if (s.checkpoint !== lastCp) {
      lastCp = s.checkpoint;
      cpTimes[s.checkpoint] = +s.time.toFixed(2);
      events.push({ ev: 'cp', n: s.checkpoint, z: +s.z.toFixed(2), t: +s.time.toFixed(2) });
    }

    const target = targetFor(s.z);
    const keys = ['KeyW', 'ShiftLeft', 'Space'];
    if (s.x > target + 0.35) keys.push('KeyA');
    else if (s.x < target - 0.35) keys.push('KeyD');
    const presses = [];

    // Vault whenever the prompt is up.
    if (s.vaultReady && s.grounded && s.mode === 'normal' && !s.sliding) {
      presses.push('KeyE');
    }

    // Slide before each low duct.
    if (!s.sliding && s.grounded && s.mode === 'normal' && s.speed > 4.6) {
      for (const d of ducts) {
        if (!d.done && s.z <= d.z) {
          presses.push('ControlLeft');
          break;
        }
      }
    }

    // Jump at roof edges (skip while doing a scripted move or sliding).
    if (s.grounded && s.mode === 'normal' && !s.sliding) {
      for (const j of jumps) {
        if (!j.done && s.z <= j.z) {
          if (!presses.includes('KeyE')) presses.push('Space');
          break;
        }
      }
    }

    const before = s;
    s = api.simulate(DT, keys, presses);

    // Record what just started.
    if (presses.includes('KeyE') && s.mode === 'vault') {
      vaultsStarted.push({ z: +before.z.toFixed(2), x: +before.x.toFixed(2), t: +s.time.toFixed(2) });
    }
    if (presses.includes('ControlLeft') && s.sliding && !before.sliding) {
      const d = ducts.find((dd) => !dd.done && before.z <= dd.z);
      if (d) d.done = true;
      slidesStarted.push({ z: +before.z.toFixed(2), t: +s.time.toFixed(2) });
    }
    if (presses.includes('Space') && !s.grounded && before.grounded) {
      let matched = null;
      for (const j of jumps) {
        if (!j.done && before.z <= j.z) {
          j.done = true;
          matched = j;
          jumpsTaken.push({ name: j.name, z: +before.z.toFixed(2), x: +before.x.toFixed(2), speed: +before.speed.toFixed(2), target });
          break;
        }
      }
      if (!matched) events.push({ ev: 'unplanned-jump', z: +before.z.toFixed(2), t: +s.time.toFixed(2) });
    }

    if (s.mode !== lastMode) {
      events.push({ ev: 'mode', from: lastMode, to: s.mode, z: +s.z.toFixed(2), x: +s.x.toFixed(2), y: +s.y.toFixed(2), t: +s.time.toFixed(2) });
      lastMode = s.mode;
    }
    if (s.sliding !== lastSliding) {
      events.push({ ev: s.sliding ? 'slide-on' : 'slide-off', z: +s.z.toFixed(2), t: +s.time.toFixed(2) });
      lastSliding = s.sliding;
    }
    if (s.wallRunning !== lastWall) {
      events.push({ ev: s.wallRunning ? 'wall-on' : 'wall-off', z: +s.z.toFixed(2), x: +s.x.toFixed(2), y: +s.y.toFixed(2), cp: s.checkpoint, t: +s.time.toFixed(2) });
      lastWall = s.wallRunning;
    }
  }

  const end = api.state();
  return {
    end,
    cpTimes,
    events,
    jumpsTaken,
    slidesStarted,
    vaultsStarted,
    simTime: +end.time.toFixed(2),
    loops,
    ductsDone: ducts.filter((d) => d.done).length,
    jumpsDone: jumps.filter((j) => j.done).map((j) => j.name),
  };
});

console.log('RESULT', JSON.stringify(result, null, 1));
await page.waitForTimeout(900);
await screenshot(page, 'fullrun-end.png');
const phase = (await state(page)).phase;
console.log('PHASE AFTER WAIT', phase);
const errors = logs.filter((l) => l.includes('[error]') || l.includes('[pageerror]'));
console.log('CONSOLE ERRORS', errors.join('\n') || 'none');

const cpOrder = [1, 2, 3, 4, 5].every((n) => typeof result.cpTimes[n] === 'number');
const cpMonotonic = [1, 2, 3, 4, 5].every((n) => n === 1 || result.cpTimes[n] > result.cpTimes[n - 1]);
const allGood =
  result.end.phase === 'finished' &&
  phase === 'finished' &&
  result.end.checkpoint === 5 &&
  result.jumpsDone.length === 12 &&
  result.ductsDone === 5 &&
  result.vaultsStarted.length === 3 &&
  cpOrder &&
  cpMonotonic &&
  result.simTime >= 40 &&
  result.simTime <= 120 &&
  errors.length === 0;
console.log(allGood ? 'PASS  full level run completed start → finish' : 'FAIL  full level run incomplete');
await browser.close();
if (!allGood) process.exit(1);
