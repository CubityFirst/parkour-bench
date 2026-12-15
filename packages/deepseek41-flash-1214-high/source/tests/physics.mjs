import { launchGame, startGame, state, assert } from './harness.mjs';

const { browser, page, logs } = await launchGame();
await startGame(page);
await page.evaluate(() => window.__rooftopFlow.setManual(true));

const results = [];
function report(name, passed, detail) {
  results.push({ name, passed, detail });
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}

async function evalSim(code) {
  return page.evaluate(code);
}

// 1. Sprint acceleration & timer
{
  await page.evaluate(() => window.__rooftopFlow.teleport(0, 44, 20, 0));
  const s = await page.evaluate(() => window.__rooftopFlow.simulate(0.6, ['KeyW', 'ShiftLeft']));
  report(
    'sprint speed & timer',
    s.speed > 9.5 && s.started && s.time > 0.55 && s.z < 15.2 && s.grounded,
    JSON.stringify({ speed: +s.speed.toFixed(2), z: +s.z.toFixed(2), time: +s.time.toFixed(2) }),
  );
}

// 2. Walk speed vs sprint speed
{
  await page.evaluate(() => window.__rooftopFlow.teleport(0, 44, 20, 0));
  const s = await page.evaluate(() => window.__rooftopFlow.simulate(0.5, ['KeyW']));
  report('walk speed cap', s.speed > 5.5 && s.speed < 6.1, `speed=${s.speed.toFixed(2)}`);
}

// 3. Vault over first barrier
{
  await page.evaluate(() => window.__rooftopFlow.teleport(0, 44, 1.5, 0));
  const run = await page.evaluate(() => window.__rooftopFlow.simulate(0.4, ['KeyW', 'ShiftLeft']));
  const before = await page.evaluate(() => window.__rooftopFlow.simulate(0.09, ['KeyW', 'ShiftLeft']));
  const started = await page.evaluate(() => window.__rooftopFlow.simulate(0.05, ['KeyW', 'ShiftLeft'], ['KeyE']));
  const mid = await page.evaluate(() => window.__rooftopFlow.simulate(0.15, ['KeyW', 'ShiftLeft']));
  const end = await page.evaluate(() => window.__rooftopFlow.simulate(0.4, ['KeyW', 'ShiftLeft']));
  report(
    'vault barrier 1',
    started.mode === 'vault' && mid.mode === 'vault' && end.mode === 'normal' && end.z < -5.8 && end.y === 44 && end.speed > 7 && end.grounded,
    JSON.stringify({
      runZ: +run.z.toFixed(2),
      before: { z: +before.z.toFixed(2), vaultReady: before.vaultReady },
      startMode: started.mode,
      mid: { x: +mid.x.toFixed(2), y: +mid.y.toFixed(2), z: +mid.z.toFixed(2) },
      end: { x: +end.x.toFixed(2), y: +end.y.toFixed(2), z: +end.z.toFixed(2), speed: +end.speed.toFixed(2) },
    }),
  );
}

// 4. Vault rejects a tall bulkhead
{
  await page.evaluate(() => window.__rooftopFlow.teleport(-4.2, 44, 17.1, Math.PI / 2));
  const before = await page.evaluate(() => window.__rooftopFlow.simulate(0.03, []));
  const after = await page.evaluate(() => window.__rooftopFlow.simulate(0.14, ['KeyW'], ['KeyE']));
  report(
    'vault rejects tall wall',
    after.mode === 'normal' && !after.vaultReady && after.x < -4.6 && after.x > -5.45,
    JSON.stringify({ ready: before.vaultReady, x: +after.x.toFixed(2), mode: after.mode }),
  );
}

// 5. Slide under first duct, including no standing path through the duct
{
  await page.evaluate(() => window.__rooftopFlow.teleport(0, 44, -11.5, 0));
  const run = await page.evaluate(() => window.__rooftopFlow.simulate(0.55, ['KeyW', 'ShiftLeft']));
  const slide = await page.evaluate(() => window.__rooftopFlow.simulate(0.05, ['KeyW', 'ShiftLeft', 'ControlLeft'], ['ControlLeft']));
  const under = await page.evaluate(() => window.__rooftopFlow.simulate(0.2, ['KeyW', 'ShiftLeft', 'ControlLeft']));
  const out = await page.evaluate(() => window.__rooftopFlow.simulate(0.6, ['KeyW', 'ShiftLeft', 'ControlLeft']));
  const stand = await page.evaluate(() => window.__rooftopFlow.simulate(0.4, ['KeyW', 'ShiftLeft']));
  report(
    'slide under duct 1',
    slide.sliding && under.sliding && under.z < -17.5 && under.y === 44 && out.z < -20.2 && out.y === 44 && stand.mode === 'normal',
    JSON.stringify({
      runZ: +run.z.toFixed(2),
      slide: { z: +slide.z.toFixed(2), speed: +slide.speed.toFixed(2), sliding: slide.sliding },
      under: { z: +under.z.toFixed(2), sliding: under.sliding, crouchLocked: under.crouchLocked },
      out: { z: +out.z.toFixed(2), mode: out.mode, sliding: out.sliding, speed: +out.speed.toFixed(2) },
      stand: { z: +stand.z.toFixed(2), mode: stand.mode, speed: +stand.speed.toFixed(2) },
    }),
  );

  // Standing runner should be stopped by the duct (clearance 1.0m).
  await page.evaluate(() => window.__rooftopFlow.teleport(0, 44, -14.5, 0));
  const blocked = await page.evaluate(() => window.__rooftopFlow.simulate(1.0, ['KeyW', 'ShiftLeft']));
  report('standing blocked by duct', blocked.z > -17.6 && blocked.z < -17.2 && blocked.y === 44, `z=${blocked.z.toFixed(2)}`);
}

// 6. Variable jump height and sprint jump distance
{
  await page.evaluate(() => window.__rooftopFlow.teleport(0, 44, 18, 0));
  const shortHop = await page.evaluate(() => {
    const a = window.__rooftopFlow;
    let maxY = 44;
    a.simulate(0.02, ['Space'], ['Space']);
    for (let i = 0; i < 40; i++) {
      const s = a.simulate(1 / 120, []);
      maxY = Math.max(maxY, s.y);
    }
    return { maxY, end: a.state() };
  });
  await page.evaluate(() => window.__rooftopFlow.teleport(0, 44, 18, 0));
  const fullJump = await page.evaluate(() => {
    const a = window.__rooftopFlow;
    let maxY = 44;
    a.simulate(0.02, ['Space'], ['Space']);
    for (let i = 0; i < 60; i++) {
      const s = a.simulate(1 / 120, ['Space']);
      maxY = Math.max(maxY, s.y);
    }
    return { maxY, end: a.state() };
  });
  report('variable jump height', fullJump.maxY > shortHop.maxY + 0.35 && fullJump.maxY > 45.25, JSON.stringify({ short: +(shortHop.maxY - 44).toFixed(2), full: +(fullJump.maxY - 44).toFixed(2) }));

  // Sprint jump clears a 4.6m gap (roof B -> C, elevated +0.6m).
  await page.evaluate(() => window.__rooftopFlow.teleport(-3.0, 43.2, -51.0, 0));
  const gapJump = await page.evaluate(() => {
    const a = window.__rooftopFlow;
    let s = a.simulate(0.53, ['KeyW', 'ShiftLeft']); // near the B edge (-55.4), at sprint speed
    const takeoff = { z: +s.z.toFixed(2), speed: +s.speed.toFixed(2) };
    s = a.simulate(0.03, ['KeyW', 'ShiftLeft', 'Space'], ['Space']);
    for (let i = 0; i < 100; i++) {
      s = a.simulate(1 / 120, ['KeyW', 'ShiftLeft', 'Space']);
      if (s.grounded) break;
    }
    return { takeoff, landed: s };
  });
  report(
    'sprint jump gap B->C',
    gapJump.landed.grounded && gapJump.landed.y > 43.7 && gapJump.landed.z < -60.6 && gapJump.landed.mode === 'normal',
    JSON.stringify({ takeoff: gapJump.takeoff, y: +gapJump.landed.y.toFixed(2), z: +gapJump.landed.z.toFixed(2), mode: gapJump.landed.mode }),
  );
}

// 7. Wall run 1 — no jump: should cross the gap and mantle onto H
{
  await page.evaluate(() => window.__rooftopFlow.teleport(3.2, 42.2, -199.5, 0));
  const res = await page.evaluate(() => {
    const a = window.__rooftopFlow;
    let s = a.simulate(1.5, ['KeyW', 'ShiftLeft']);
    const preJump = { ...s };
    // nudge toward edge then jump
    s = a.simulate(0.05, ['KeyW', 'ShiftLeft', 'Space'], ['Space']);
    const afterJump = { ...s };
    let sawWall = afterJump.wallRunning;
    let peakY = s.y;
    let mantleSeen = false;
    for (let i = 0; i < 420; i++) {
      s = a.simulate(1 / 120, ['KeyW', 'ShiftLeft', 'Space']);
      sawWall = sawWall || s.wallRunning;
      peakY = Math.max(peakY, s.y);
      if (s.mode === 'mantle') mantleSeen = true;
      if (s.grounded || s.respawning) break;
    }
    return {
      preJump: { z: +preJump.z.toFixed(2), speed: +preJump.speed.toFixed(2) },
      afterJump: { z: +afterJump.z.toFixed(2), wall: afterJump.wallRunning, side: afterJump.wallSide, x: +afterJump.x.toFixed(2), y: +afterJump.y.toFixed(2) },
      sawWall,
      mantleSeen,
      peakY: +peakY.toFixed(2),
      end: { z: +s.z.toFixed(2), y: +s.y.toFixed(2), x: +s.x.toFixed(2), grounded: s.grounded, mode: s.mode, cp: s.checkpoint, wall: s.wallRunning, respawning: s.respawning },
    };
  });
  report(
    'wall run 1 + auto mantle',
    res.afterJump.wall && res.sawWall && res.end.grounded && res.end.y >= 42.5 && res.end.z < -230 && res.end.mode === 'normal',
    JSON.stringify(res),
  );
  await page.evaluate(() => window.__rooftopFlow.teleport(3.2, 42.2, -199.5, 0));
  const resJump = await page.evaluate(() => {
    const a = window.__rooftopFlow;
    let s = a.simulate(1.5, ['KeyW', 'ShiftLeft']);
    s = a.simulate(0.05, ['KeyW', 'ShiftLeft', 'Space'], ['Space']);
    let wallTicks = 0;
    let jumped = false;
    for (let i = 0; i < 132; i++) {
      s = a.simulate(1 / 120, ['KeyW', 'ShiftLeft', 'Space']);
      if (s.wallRunning) wallTicks++;
    }
    // press Space again to kick off near the far side of the gap
    s = a.simulate(0.02, ['KeyW', 'ShiftLeft', 'Space'], ['Space']);
    const afterKick = { ...s };
    if (!afterKick.wallRunning && afterKick.vy > 5) jumped = true;
    for (let i = 0; i < 180; i++) {
      s = a.simulate(1 / 120, ['KeyW', 'ShiftLeft', 'Space']);
      if (s.grounded || s.respawning) break;
    }
    return { wallTicks, afterKick: { wall: afterKick.wallRunning, vx: +afterKick.vx.toFixed(2), vy: +afterKick.vy.toFixed(2), vz: +afterKick.vz.toFixed(2) }, end: { z: +s.z.toFixed(2), x: +s.x.toFixed(2), y: +s.y.toFixed(2), grounded: s.grounded, cp: s.checkpoint, mode: s.mode, respawning: s.respawning } };
  });
  report(
    'wall run 1 + wall jump',
    resJump.wallTicks > 10 && resJump.afterKick.vy > 5 && resJump.end.grounded && resJump.end.y >= 42.5 && resJump.end.z < -230,
    JSON.stringify(resJump),
  );
}

// 8. Wall run 2 — left wall H -> I
{
  await page.evaluate(() => window.__rooftopFlow.teleport(-0.3, 42.6, -260.5, 0));
  const res = await page.evaluate(() => {
    const a = window.__rooftopFlow;
    let s = a.simulate(1.13, ['KeyW', 'ShiftLeft']);
    const pre = { ...s };
    s = a.simulate(0.05, ['KeyW', 'ShiftLeft', 'Space'], ['Space']);
    const afterJump = { ...s };
    let sawWall = afterJump.wallRunning;
    let side = afterJump.wallSide;
    for (let i = 0; i < 152; i++) {
      s = a.simulate(1 / 120, ['KeyW', 'ShiftLeft', 'Space']);
      if (s.wallRunning) side = s.wallSide;
    }
    s = a.simulate(0.02, ['KeyW', 'ShiftLeft', 'Space'], ['Space']);
    const afterKick = { ...s };
    for (let i = 0; i < 180; i++) {
      s = a.simulate(1 / 120, ['KeyW', 'ShiftLeft', 'Space']);
      if (s.grounded || s.respawning) break;
    }
    return { pre: { z: +pre.z.toFixed(2), speed: +pre.speed.toFixed(2) }, afterJump: { z: +afterJump.z.toFixed(2), wall: afterJump.wallRunning, side: afterJump.wallSide }, sawWall, side, afterKick: { wall: afterKick.wallRunning, vx: +afterKick.vx.toFixed(2), vy: +afterKick.vy.toFixed(2), vz: +afterKick.vz.toFixed(2) }, end: { z: +s.z.toFixed(2), x: +s.x.toFixed(2), y: +s.y.toFixed(2), grounded: s.grounded, mode: s.mode, cp: s.checkpoint, respawning: s.respawning } };
  });
  report(
    'wall run 2 (left wall) + jump',
    res.sawWall && res.side === -1 && res.afterKick.vy > 5 && res.end.grounded && res.end.y >= 43.1 && res.end.z < -288.6,
    JSON.stringify(res),
  );
}

// 9. Ledge mantle when falling just short
{
  await page.evaluate(() => window.__rooftopFlow.teleport(-2.5, 42.7, -59.9, 0));
  const res = await page.evaluate(() => {
    const a = window.__rooftopFlow;
    let s;
    let sawMantle = false;
    for (let i = 0; i < 100; i++) {
      s = a.simulate(1 / 120, ['KeyW']);
      if (s.mode === 'mantle') sawMantle = true;
      if (s.grounded) break;
    }
    return { sawMantle, end: { z: +s.z.toFixed(2), y: +s.y.toFixed(2), grounded: s.grounded, mode: s.mode, respawning: s.respawning } };
  });
  report('ledge recovery mantle', res.sawMantle && res.end.grounded && Math.abs(res.end.y - 43.8) < 0.05 && res.end.z < -60.6, JSON.stringify(res));
}

// 9b. Slide-jump keeps momentum and exits the crouched state
{
  await page.evaluate(() => window.__rooftopFlow.teleport(0, 44, 14, 0));
  const res = await page.evaluate(() => {
    const a = window.__rooftopFlow;
    a.simulate(0.55, ['KeyW', 'ShiftLeft']);
    a.simulate(0.05, ['KeyW', 'ShiftLeft'], ['ControlLeft']);
    a.simulate(0.12, ['KeyW', 'ShiftLeft']);
    const before = a.state();
    const jumped = a.simulate(0.04, ['KeyW', 'ShiftLeft', 'Space'], ['Space']);
    let s = jumped;
    for (let i = 0; i < 100; i++) {
      s = a.simulate(1 / 120, ['KeyW', 'ShiftLeft', 'Space']);
      if (s.grounded) break;
    }
    return { before: { sliding: before.sliding, speed: +before.speed.toFixed(2), z: +before.z.toFixed(2) }, jumped: { sliding: jumped.sliding, grounded: jumped.grounded, vy: +jumped.vy.toFixed(2), y: +jumped.y.toFixed(2), speed: +jumped.speed.toFixed(2) }, landed: { grounded: s.grounded, y: +s.y.toFixed(2), z: +s.z.toFixed(2), mode: s.mode } };
  });
  report(
    'slide-jump exits slide with momentum',
    res.before.sliding && !res.jumped.sliding && !res.jumped.grounded && res.jumped.vy > 3 && res.jumped.y > 44.05 && res.jumped.speed > 10.5 && res.landed.grounded && res.landed.y === 44,
    JSON.stringify(res),
  );
}

// 9c. Coyote time: jump shortly after running off a ledge
{
  await page.evaluate(() => window.__rooftopFlow.teleport(5, 44, -30.25, 0));
  const res = await page.evaluate(() => {
    const a = window.__rooftopFlow;
    let s = a.state();
    let steps = 0;
    for (let i = 0; i < 80; i++) {
      s = a.simulate(1 / 120, ['KeyW']);
      steps++;
      if (!s.grounded) break;
    }
    const offEdge = { z: +s.z.toFixed(2), y: +s.y.toFixed(2), grounded: s.grounded };
    s = a.simulate(0.03, ['KeyW', 'Space'], ['Space']);
    const after = a.simulate(0.1, ['KeyW', 'Space']);
    return { offEdge, steps, after: { grounded: after.grounded, y: +after.y.toFixed(2), vy: +after.vy.toFixed(2), respawning: after.respawning } };
  });
  report('coyote jump after leaving ledge', !res.offEdge.grounded && res.after.y > 44.2 && !res.after.respawning, JSON.stringify(res));
}

// 9d. Jump buffering: press just before landing and jump on touchdown
{
  await page.evaluate(() => window.__rooftopFlow.teleport(0, 45.0, 15, 0));
  const res = await page.evaluate(() => {
    const a = window.__rooftopFlow;
    let s = a.simulate(0.24, []);
    const beforePress = { y: +s.y.toFixed(2), grounded: s.grounded };
    s = a.simulate(0.02, ['Space'], ['Space']);
    s = a.simulate(0.2, ['Space']);
    return { beforePress, end: { grounded: s.grounded, y: +s.y.toFixed(2), vy: +s.vy.toFixed(2) } };
  });
  report('jump buffer triggers on landing', !res.beforePress.grounded && !res.end.grounded && res.end.y > 44.5 && res.end.vy > 0, JSON.stringify(res));
}

// 10. Fall respawn resets to checkpoint / start
{
  await page.evaluate(() => window.__rooftopFlow.teleport(12, 43, -20, 0));
  const falling = await page.evaluate(() => {
    const a = window.__rooftopFlow;
    let s = a.simulate(0.8, []);
    s = a.simulate(1.5, []);
    return s;
  });
  await page.waitForTimeout(650);
  const after = await state(page);
  report(
    'fall respawn back to start',
    after.respawning === false && after.x === 0 && Math.abs(after.z - 14) < 0.01 && Math.abs(after.y - 44) < 0.02 && after.respawns === 1 && after.phase === 'playing',
    JSON.stringify({ fallingRespawn: falling.respawning, respawns: falling.respawns, after: { x: after.x, y: after.y, z: after.z, respawning: after.respawning, respawns: after.respawns } }),
  );
}

console.log('\nSUMMARY', results.filter((r) => r.passed).length + '/' + results.length, 'passed');
console.log('LOGS', logs.filter((l) => !l.includes('[vite]')).join('\n'));
await browser.close();
if (results.some((r) => !r.passed)) process.exit(1);
