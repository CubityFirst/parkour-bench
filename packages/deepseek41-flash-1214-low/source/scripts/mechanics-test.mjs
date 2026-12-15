// Deterministic movement tests driven directly against PlayerController inside a
// headless page. No desktop focus, real mouse or real keyboard input is used;
// pointer lock is mocked before navigation.
import assert from 'node:assert/strict';
import { GAME_URL, installPointerLockMock, launchHeadless } from './test-helpers.mjs';

const URL = GAME_URL;
const browser = await launchHeadless();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await installPointerLockMock(context);
const page = await context.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 15000 });

const results = await page.evaluate(async () => {
  const mod = await import('/src/player/PlayerController.ts');
  const { PlayerController, MOVE } = mod;
  const world = window.__game.level.world;
  const DT = 1 / 120;
  const out = {};
  let jumpStartTick = 0;

  function makeController() {
    const c = new PlayerController(world);
    return c;
  }
  function baseInput(over = {}) {
    return { moveX: 0, moveZ: 0, sprint: false, jumpHeld: false, jumpPressed: false, slidePressed: false, vaultPressed: false, ...over };
  }
  function step(c, n, inputFn) {
    for (let i = 0; i < n; i++) {
      const inp = typeof inputFn === 'function' ? inputFn(i) : inputFn;
      c.update(inp, DT);
    }
  }
  // Input helper that emits a one-shot press at a given step.
  function held(over = {}, press = {}, pressAt = 0) {
    return (i) => ({ ...baseInput(over), ...(i === pressAt ? press : {}) });
  }

  // --- 1. Ground speeds (on the long slide-district roof) -------------------
  {
    const c = makeController();
    c.reset(5.0, 28.6, -84.0, 0);
    step(c, 60, baseInput({ moveZ: 1 }));
    out.walkSpeed = c.getHorizontalSpeed();
    c.reset(5.0, 28.6, -84.0, 0);
    step(c, 60, baseInput({ moveZ: 1, sprint: true }));
    out.sprintSpeed = c.getHorizontalSpeed();
    out.sprintZAfterHalfSec = c.position.z;
    out.onGroundAfterSprint = c.onGround;
    c.reset(5.0, 28.6, -84.0, 0);
    step(c, 60, baseInput({ moveZ: 1, sprint: true }));
    step(c, 60, baseInput({}));
    out.speedAfterOneSecCoast = c.getHorizontalSpeed();
  }

  // --- 2. Jump heights (tap vs hold) ---------------------------------------
  {
    const c = makeController();
    c.reset(0, 30, -20, 0); // use P2c open roof instead, start is clutter
    c.reset(0, 29.8, -54.0, 0);
    let peak = -Infinity;
    step(c, 120, (i) => {
      const inp = baseInput({ moveZ: 1, sprint: true, jumpPressed: i === 0, jumpHeld: i < 120 });
      return inp;
    });
    out.holdJumpPeak = 0; // measured below separately
    const c2 = makeController();
    c2.reset(0, 29.8, -54.0, 0);
    let p2 = -Infinity;
    for (let i = 0; i < 120; i++) {
      c2.update(baseInput({ jumpPressed: i === 0, jumpHeld: i < 2 }), DT);
      p2 = Math.max(p2, c2.position.y - 29.8);
    }
    out.tapJumpPeak = p2;
    const c3 = makeController();
    c3.reset(0, 29.8, -54.0, 0);
    let p3 = -Infinity;
    for (let i = 0; i < 120; i++) {
      c3.update(baseInput({ jumpPressed: i === 0, jumpHeld: true }), DT);
      p3 = Math.max(p3, c3.position.y - 29.8);
    }
    out.holdJumpPeak = p3;
  }

  // --- 3. Vault tutorial barrier -------------------------------------------
  {
    const c = makeController();
    c.reset(0, 30, 2.0, 0);
    const events = [];
    let vaultAt = -1;
    let vaultStartPos = null;
    let vaultEndPos = null;
    let minZ = 0;
    for (let i = 0; i < 360; i++) {
      const speed = c.getHorizontalSpeed();
      const pressVault = i > 30 && !c.vault && c.position.z < -0.55 && c.position.z > -1.3 && vaultAt < 0;
      if (pressVault) { vaultAt = i; vaultStartPos = c.position.toArray(); }
      c.update(baseInput({ moveZ: 1, sprint: true, jumpHeld: false, vaultPressed: pressVault }), DT);
      for (const ev of c.drainEvents()) {
        events.push(ev.type + (ev.type === 'vaultStart' ? '@' + c.position.toArray().map((v) => v.toFixed(2)).join(',') : ''));
        if (ev.type === 'vaultEnd') vaultEndPos = c.position.toArray();
      }
      minZ = Math.min(minZ, c.position.z);
    }
    out.vault = { vaultAt, vaultStartPos, vaultEndPos, endPos: c.position.toArray(), speed: c.getHorizontalSpeed(), events, minZ };
  }

  // --- 4. Jump over the tutorial barrier (E not pressed) --------------------
  {
    const c = makeController();
    c.reset(0, 30, 2.0, 0);
    let jumped = false;
    let landed = false;
    for (let i = 0; i < 360; i++) {
      const pressJump = !jumped && c.position.z < -0.75;
      if (pressJump) jumped = true;
      c.update(baseInput({ moveZ: 1, sprint: true, jumpPressed: pressJump, jumpHeld: pressedHeld(i, jumped) }), DT);
      if (jumped && c.onGround && c.position.z < -3.0) landed = true;
    }
    out.jumpOverBarrier = { landed, pos: c.position.toArray(), z: c.position.z, onGround: c.onGround };
  }
  function pressedHeld(i, jumped) { return jumped; }

  // --- 5. Slide under the tutorial duct ------------------------------------
  {
    const c = makeController();
    c.reset(0, 30, -3.0, 0);
    let slideAt = -1;
    let wasSlidingAtDuct = false;
    let maxEyeLow = false;
    let minZ = 0;
    let endedBy = null;
    for (let i = 0; i < 300; i++) {
      const pressSlide = slideAt < 0 && c.position.z < -5.7;
      if (pressSlide) slideAt = i;
      c.update(baseInput({ moveZ: 1, sprint: true, slidePressed: pressSlide }), DT);
      c.drainEvents();
      if (c.position.z < -7.6 && c.position.z > -9.4) {
        if (c.sliding) wasSlidingAtDuct = true;
      }
      if (c.sliding && c.eyeTarget < 1.0) maxEyeLow = true;
      minZ = Math.min(minZ, c.position.z);
      if (slideAt >= 0 && !c.sliding && !endedBy) endedBy = { i, z: c.position.z, speed: c.getHorizontalSpeed() };
    }
    out.slide = { slideAt, wasSlidingAtDuct, maxEyeLow, minZ, endPos: c.position.toArray(), endedBy, finalSpeed: c.getHorizontalSpeed(), height: c.height };
  }

  // --- 6. Slide into low duct and stop holding input: must never get stuck --
  {
    const c = makeController();
    c.reset(0, 30, -6.0, 0);
    let slideAt = -1;
    let minZ = 0;
    let stuck = false;
    for (let i = 0; i < 420; i++) {
      const pressSlide = slideAt < 0 && c.position.z < -6.7;
      if (pressSlide) slideAt = i;
      c.update(baseInput({ moveZ: 1, sprint: true, slidePressed: pressSlide }), DT);
      c.drainEvents();
      minZ = Math.min(minZ, c.position.z);
      if (i === 200 && c.position.z > -9.6) stuck = true;
    }
    out.slideNoInput = { minZ, endZ: c.position.z, endX: c.position.x, y: c.position.y, stuck, sliding: c.sliding };
  }

  // --- 7. First gap jump S1 -> P2A -----------------------------------------
  {
    const c = makeController();
    c.reset(0, 30, -13.95, 0);
    let jumped = false;
    let landInfo = null;
    let mantleHappened = false;
    for (let i = 0; i < 300; i++) {
      const pressJump = !jumped && c.position.z < -16.55 && c.onGround;
      if (pressJump) {
        jumped = true;
        jumpStartTick = i;
      }
      // Hold jump for 22 ticks (~0.18 s) so the long jump is not cut short.
      const hold = jumped && i - jumpStartTick < 22;
      c.update(baseInput({ moveZ: 1, sprint: true, jumpPressed: pressJump, jumpHeld: hold }), DT);
      for (const ev of c.drainEvents()) {
        if (ev.type === 'land' && !landInfo) landInfo = { i, pos: c.position.toArray() };
        if (ev.type === 'mantleStart') mantleHappened = true;
      }
    }
    out.gap1 = { jumped, landInfo, mantleHappened, endPos: c.position.toArray(), onGround: c.onGround };
  }

  // --- 8. Wall run across the big gap (P4A -> P4B) ---------------------------
  {
    const c = makeController();
    // Start in the right lane with run-up, already at sprint speed.
    c.reset(4.95, 29.4, -131.5, 0);
    c.velocity.set(0, 0, -9.3);
    let jumped = false;
    let jumpTick = 0;
    let wallStarted = null;
    let wallEnded = null;
    let landInfo = null;
    let maxZBeforeLand = 0;
    const evLog = [];
    for (let i = 0; i < 360; i++) {
      const pressJump = !jumped && c.position.z < -136.2 && c.onGround;
      if (pressJump) { jumped = true; jumpTick = i; }
      const hold = jumped && i - jumpTick < 22;
      c.update(baseInput({ moveZ: 1, sprint: true, jumpPressed: pressJump, jumpHeld: hold }), DT);
      for (const ev of c.drainEvents()) {
        evLog.push(ev.type);
        if (ev.type === 'wallRunStart' && !wallStarted) wallStarted = { i, pos: c.position.toArray(), vy: c.velocity.y };
        if (ev.type === 'wallRunEnd' && !wallEnded) wallEnded = { i, reason: ev.reason, pos: c.position.toArray(), t: c.wallRunTime };
        if (ev.type === 'land' && !landInfo && i > jumpTick + 10) landInfo = { i, pos: c.position.toArray() };
        if (ev.type === 'mantleStart') evLog.push('mantleStart@' + c.position.toArray().map((v) => v.toFixed(2)).join(','));
      }
      if (!jumped) maxZBeforeLand = c.position.z;
    }
    out.wallRunRight = { jumped, jumpTick, wallStarted, wallEnded, landInfo, endPos: c.position.toArray(), onGround: c.onGround, evLog };
  }

  // --- 9. Wall run left side (P5A -> P5B) with vault before it --------------
  {
    const c = makeController();
    c.reset(-1.905, 27.3, -187.0, 0);
    c.velocity.set(0, 0, -9.3);
    let jumped = false;
    let jumpTick = 0;
    let wallStarted = null;
    let wallEnded = null;
    let landInfo = null;
    const evLog = [];
    for (let i = 0; i < 360; i++) {
      const pressJump = !jumped && c.position.z < -188.45 && c.onGround;
      if (pressJump) { jumped = true; jumpTick = i; }
      const hold = jumped && i - jumpTick < 22;
      c.update(baseInput({ moveZ: 1, sprint: true, jumpPressed: pressJump, jumpHeld: hold }), DT);
      for (const ev of c.drainEvents()) {
        evLog.push(ev.type);
        if (ev.type === 'wallRunStart' && !wallStarted) wallStarted = { i, pos: c.position.toArray(), side: c.wallRunSide, vy: c.velocity.y };
        if (ev.type === 'wallRunEnd' && !wallEnded) wallEnded = { i, reason: ev.reason, pos: c.position.toArray() };
        if (ev.type === 'land' && !landInfo && i > jumpTick + 10) landInfo = { i, pos: c.position.toArray() };
      }
    }
    out.wallRunLeft = { jumped, jumpTick, wallStarted, wallEnded, landInfo, endPos: c.position.toArray(), onGround: c.onGround, evLog };
  }

  // --- 10. Wall jump off the wall -------------------------------------------
  {
    const c = makeController();
    c.reset(4.95, 29.4, -135.0, 0);
    c.velocity.set(0, 0, -9.3);
    let jumpTick = 0;
    let wallJumpTick = -1;
    const evLog = [];
    let maxX = -Infinity;
    let landedAt = null;
    for (let i = 0; i < 360; i++) {
      const pressJump = i === 0 || (wallJumpTick < 0 && c.wallRunActive && c.position.z < -147.5);
      if (pressJump) jumpTick = i;
      c.update(baseInput({ moveZ: 1, sprint: true, jumpPressed: pressJump, jumpHeld: c.wallRunActive || (i - jumpTick < 24) }), DT);
      for (const ev of c.drainEvents()) {
        evLog.push(ev.type);
        if (ev.type === 'wallJump') wallJumpTick = i;
        if (ev.type === 'land' && wallJumpTick >= 0 && !landedAt) landedAt = c.position.toArray();
      }
      maxX = Math.max(maxX, c.position.x);
    }
    out.wallJump = { wallJumpTick, maxX, landedAt, endPos: c.position.toArray(), evLog };
  }

  // --- 11. Ledge recovery / mantle ------------------------------------------
  {
    const c = makeController();
    // Just short of P2A's back edge: feet 0.55 below roof top, drifting forward.
    c.reset(0.3, 29.05, -19.85, 0);
    c.velocity.set(0, -1.5, -3.0);
    c.onGround = false;
    let mantleStart = null;
    let mantleEnd = null;
    const evLog = [];
    for (let i = 0; i < 180; i++) {
      c.update(baseInput({ moveZ: 1 }), DT);
      for (const ev of c.drainEvents()) {
        evLog.push(ev.type);
        if (ev.type === 'mantleStart' && !mantleStart) mantleStart = { i, pos: c.position.toArray() };
        if (ev.type === 'mantleEnd' && !mantleEnd) mantleEnd = { i, pos: c.position.toArray() };
      }
    }
    out.mantle = { mantleStart, mantleEnd, endPos: c.position.toArray(), onGround: c.onGround, evLog };
  }

  // --- 12. Coyote time & jump buffering -------------------------------------
  {
    // Run off S1 edge without jumping, then jump 60ms later.
    const c = makeController();
    c.reset(0, 30, -15.5, 0);
    c.velocity.set(0, 0, -9.0);
    let leftGround = -1;
    let jumpedAt = -1;
    let apex = 0;
    for (let i = 0; i < 120; i++) {
      if (!c.onGround && leftGround < 0) leftGround = i;
      const pressJump = leftGround >= 0 && jumpedAt < 0 && i - leftGround >= 7; // ~58 ms after leaving
      if (pressJump) jumpedAt = i;
      c.update(baseInput({ moveZ: 1, sprint: true, jumpPressed: pressJump, jumpHeld: true }), DT);
      c.drainEvents();
      apex = Math.max(apex, c.position.y);
    }
    out.coyote = { leftGround, jumpedAt, deltaTicks: jumpedAt - leftGround, apexAbove30: apex - 30, endPos: c.position.toArray() };
  }
  {
    // Jump buffered before landing: press Space 40ms before touching down.
    const c = makeController();
    c.reset(0, 29.8, -54.0, 0);
    let pressed = false;
    let jumpCount = 0;
    let firstLandTick = -1;
    for (let i = 0; i < 180; i++) {
      const pressJump = i === 0 || (!pressed && i > 30 && c.position.y > 30.2 && c.velocity.y < -6.5);
      if (pressJump && i > 30) pressed = true;
      c.update(baseInput({ moveZ: 0, sprint: false, jumpPressed: pressJump, jumpHeld: true }), DT);
      for (const ev of c.drainEvents()) {
        if (ev.type === 'jump') jumpCount++;
        if (ev.type === 'land' && i > 10 && firstLandTick < 0) firstLandTick = i;
      }
    }
    out.jumpBuffer = { pressed, jumpCount, firstLandTick };
  }

  // --- 13. Jump metrics over gap (analytic sanity via simulation) -----------
  {
    const c = makeController();
    c.reset(0, 30, 0, 0);
    c.velocity.set(0, 0, -MOVE.SPRINT_SPEED);
    c.onGround = true;
    c.coyote = MOVE.COYOTE_TIME;
    step(c, 1, baseInput({ jumpPressed: true, jumpHeld: true, moveZ: 1, sprint: true }));
    const startZ = c.position.z;
    let peakY = 0;
    let landZ = null;
    for (let i = 0; i < 200; i++) {
      c.update(baseInput({ jumpHeld: true, moveZ: 1, sprint: true }), DT);
      peakY = Math.max(peakY, c.position.y - 30);
      c.drainEvents();
      if (c.onGround && i > 10 && landZ === null) { landZ = c.position.z; break; }
    }
    out.sprintJump = { startZ, landZ, airDistance: startZ - landZ, peakY };
  }

  return out;
});

console.log(JSON.stringify(results, null, 2));

const checks = [];
const ok = (name, condition, detail = '') => {
  checks.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};

ok('walk and sprint speeds match tuning', Math.abs(results.walkSpeed - 5.6) < 0.05 && Math.abs(results.sprintSpeed - 9.3) < 0.05, `${results.walkSpeed.toFixed(2)} / ${results.sprintSpeed.toFixed(2)} m/s`);
ok('ground friction brings the runner to a controlled stop', results.speedAfterOneSecCoast < 0.2);
ok('variable jump height: hold is much higher than tap', results.holdJumpPeak > 1.35 && results.tapJumpPeak < 0.65, `tap=${results.tapJumpPeak.toFixed(2)}m hold=${results.holdJumpPeak.toFixed(2)}m`);
ok('vault crosses the red barrier with a vaultStart/vaultEnd sequence', results.vault.events.some((e) => e.startsWith('vaultStart')) && results.vault.events.includes('vaultEnd') && results.vault.vaultEndPos[2] < -2.5, `z ${results.vault.vaultStartPos[2].toFixed(2)} → ${results.vault.vaultEndPos[2].toFixed(2)}`);
ok('barrier can also be cleared with a sprinting jump (E not required)', results.jumpOverBarrier.landed && results.jumpOverBarrier.z < -3);
ok('slide lowers the camera, clears the low duct and reaches the checkpoint strip', results.slide.wasSlidingAtDuct && results.slide.maxEyeLow && results.slide.minZ < -13.4);
ok('slide under a low ceiling never gets the player stuck', results.slideNoInput.stuck === false && results.slideNoInput.sliding === false && results.slideNoInput.endZ < -25, `ended at z=${results.slideNoInput.endZ.toFixed(2)}`);
ok('first sprint gap jump lands cleanly on roof 2A without needing a mantle', results.gap1.landInfo !== null && results.gap1.landInfo.pos[2] < -21.8 && Math.abs(results.gap1.landInfo.pos[1] - 29.6) < 0.03 && results.gap1.mantleHappened === false, `landed at z=${results.gap1.landInfo?.pos[2].toFixed(2)}`);
ok('right-side wall run carries the player across the 15.5 m gap and lands on checkpoint roof 4B', results.wallRunRight.wallStarted !== null && results.wallRunRight.landInfo !== null && Math.abs(results.wallRunRight.landInfo.pos[1] - 27.9) < 0.03 && results.wallRunRight.landInfo.pos[2] < -152.5 && results.wallRunRight.onGround, `landed z=${results.wallRunRight.landInfo?.pos[2].toFixed(2)}`);
ok('left-side wall run carries the player across the combo gap onto roof 5B', results.wallRunLeft.wallStarted !== null && results.wallRunLeft.wallStarted.side === -1 && results.wallRunLeft.landInfo !== null && Math.abs(results.wallRunLeft.landInfo.pos[1] - 26.9) < 0.03 && results.wallRunLeft.onGround, `landed z=${results.wallRunLeft.landInfo?.pos[2].toFixed(2)}`);
ok('Space during a wall run kicks away from the wall and lands safely', results.wallJump.wallJumpTick >= 0 && results.wallJump.landedAt !== null, `landed at ${results.wallJump.landedAt?.map((v) => v.toFixed(2)).join(', ')}`);
ok('falling just short of a roof triggers automatic ledge recovery / mantle', results.mantle.mantleStart !== null && results.mantle.mantleEnd !== null && Math.abs(results.mantle.mantleEnd.pos[1] - 29.6) < 0.03, `mantled to y=${results.mantle.mantleEnd?.pos[1].toFixed(2)}`);
ok('coyote time allows a jump shortly after running off a ledge', results.coyote.jumpedAt > results.coyote.leftGround && results.coyote.apexAbove30 > 1.0, `jumped ${results.coyote.deltaTicks} ticks after leaving the roof`);
ok('jump buffering re-jumps automatically on landing', results.jumpBuffer.jumpCount === 2);
ok('sprint jump air distance and apex support all level gaps', results.sprintJump.airDistance > 5.8 && results.sprintJump.peakY > 1.3, `distance=${results.sprintJump.airDistance.toFixed(2)}m apex=${results.sprintJump.peakY.toFixed(2)}m`);

const failed = checks.filter((c) => !c.ok);
console.log(failed.length === 0 ? `\nALL ${checks.length} MOVEMENT CHECKS PASSED` : `\n${failed.length} MOVEMENT CHECKS FAILED`);
await browser.close();
if (failed.length > 0) process.exit(1);
