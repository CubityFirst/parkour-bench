// Full-course completion check with a deterministic input bot driving the real
// PlayerController + CheckpointSystem against the actual Level collision world.
// Runs inside a headless page; no desktop focus, mouse or keyboard are used.
import { GAME_URL, installPointerLockMock, launchHeadless } from './test-helpers.mjs';

const URL = GAME_URL;
const browser = await launchHeadless();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await installPointerLockMock(context);
const page = await context.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.__game && window.__game.state === 'menu', null, { timeout: 15000 });

const result = await page.evaluate(async () => {
  const { PlayerController } = await import('/src/player/PlayerController.ts');
  const { CheckpointSystem } = await import('/src/world/Checkpoints.ts');
  const { KILL_Y, FINISH_BOUNDS } = await import('/src/world/Level.ts');
  const game = window.__game;
  const world = game.level.world;
  const DT = 1 / 120;
  const c = new PlayerController(world);
  const cps = new CheckpointSystem(game.level.checkpoints);
  const start = cps.getRespawn();
  c.reset(start.x, start.y, start.z, start.yaw);
  cps.reset();

  const MAX_TICKS = 120 * 200;
  let jumpHold = 0;
  let lastSlideTick = -999;
  let lastVaultTick = -999;
  let lastCheckpointTick = -999;
  let falls = 0;
  const hits = [{ index: 0, t: 0, pos: c.position.toArray() }];
  const trace = [];
  let finished = false;
  let finishTick = -1;

  function steer(target, gain = 1.25) {
    return Math.max(-1, Math.min(1, (target - c.position.x) * gain));
  }

  for (let tick = 0; tick < MAX_TICKS; tick++) {
    const p = c.position;
    const x = p.x;
    const y = p.y;
    const z = p.z;
    const onG = c.onGround;
    let moveX = 0;
    let targetX = 0;
    let wantJumpEdge = null;

    // --- Route policy by position -----------------------------------------
    if (z > -1.0) {
      targetX = 0;
    } else if (z > -4.4) {
      targetX = 0;
    } else if (z > -17.0 && y > 29.9) {
      // S1 after barrier, heading to duct and first gap
      targetX = 0;
      if (z > -13.0) {
        if (tick - lastSlideTick > 50 && z < -5.55 && onG) { /* handled below */ }
      }
      wantJumpEdge = -17.0;
    } else if (z > -20.5) {
      targetX = 0; // gap 1
    } else if (z > -34.0) {
      targetX = 3.2;
      wantJumpEdge = -34.0;
    } else if (z > -38.6) {
      targetX = 3.2; // gap 2
    } else if (z > -48.0) {
      targetX = 2.7;
      wantJumpEdge = -48.0;
    } else if (z > -52.6) {
      targetX = 2.7; // gap 3
    } else if (z > -64.0) {
      targetX = 0.5;
      wantJumpEdge = -64.0;
    } else if (z > -68.6) {
      targetX = 0.5; // gap 4
    } else if (z > -74.0) {
      targetX = 0;
    } else if (z > -79.0) {
      targetX = -3.1;
    } else if (z > -83.2) {
      targetX = -3.1; // bridge
    } else if (z > -87.2) {
      targetX = -1.0;
    } else if (z > -92.5) {
      targetX = -1.0; // duct A
    } else if (z > -96.0) {
      targetX = 1.2;
    } else if (z > -101.6) {
      targetX = 1.2; // duct B
    } else if (z > -104.5) {
      targetX = -0.2;
    } else if (z > -110.8) {
      targetX = -0.2; // duct C
    } else if (z > -118.0) {
      targetX = 0.2;
      wantJumpEdge = -118.0;
    } else if (z > -122.2) {
      targetX = 0.2; // gap to wall-run roof
    } else if (z > -137.0) {
      targetX = 4.98;
      wantJumpEdge = -137.0;
    } else if (z > -152.5) {
      targetX = 4.98; // wall-run gap
    } else if (z > -163.0) {
      targetX = 4.9; // wall-run landing + gate
    } else if (z > -171.0) {
      targetX = 2.1;
      wantJumpEdge = -171.0;
    } else if (z > -174.4) {
      targetX = 2.1; // gap to combo roof
    } else if (z > -189.0) {
      if (z > -179.4) targetX = 0.15;
      else targetX = -1.905;
      wantJumpEdge = -189.0;
    } else if (z > -198.5) {
      targetX = -1.905; // wall-run gap (left wall)
    } else if (z > -216.0) {
      if (z > -206.9) targetX = 1.2;
      else targetX = 2.2;
      wantJumpEdge = -216.0;
    } else if (z > -220.6) {
      targetX = 2.2; // gap to 6A
    } else if (z > -235.0) {
      targetX = 2.5;
      wantJumpEdge = -235.0;
    } else if (z > -240.2) {
      targetX = 2.5;
    } else if (z > -251.0) {
      targetX = 2.5;
      wantJumpEdge = -251.0;
    } else if (z > -256.0) {
      targetX = 2.5;
    } else if (z > -269.0) {
      targetX = 0.5;
      wantJumpEdge = -269.0;
    } else if (z > -274.2) {
      targetX = 0.5;
    } else {
      targetX = 0;
    }

    moveX = c.wallRunActive || c.vault || c.mantle || c.sliding ? steer(targetX, 1.1) : steer(targetX, 1.25);
    // While sliding, don't fight steering; keep line.
    if (c.sliding) moveX *= 0.35;

    // --- Jump decision -----------------------------------------------------
    let jumpPressed = false;
    const lead = wantJumpEdge === -118.0 ? 0.52 : 0.62;
    if (wantJumpEdge !== null && onG && z < wantJumpEdge + lead && z > wantJumpEdge - 0.45) {
      // Only jump if roughly lined up where alignment matters
      if (wantJumpEdge === -137.0 && x < 4.45) {
        // keep running until aligned
      } else if (wantJumpEdge === -189.0 && x > -1.45) {
        // keep running left
      } else {
        jumpPressed = true;
        jumpHold = 25;
      }
    }

    // --- Slide decisions ---------------------------------------------------
    let slidePressed = false;
    const canSlidePress = tick - lastSlideTick > 55 && onG && !c.sliding && c.getHorizontalSpeed() > 6.0;
    if (canSlidePress) {
      const slideZones = [
        [-5.55, -13.0, 1], // tutorial
        [-88.7, -92.5, 1],
        [-97.95, -101.6, 1],
        [-107.15, -110.8, 1],
        [-206.45, -216.0, 1],
      ];
      for (const [sz, endZ, active] of slideZones) {
        if (active && z < sz && z > endZ) {
          slidePressed = true;
          lastSlideTick = tick;
          break;
        }
      }
    }

    // --- Vault decisions ---------------------------------------------------
    let vaultPressed = false;
    const canVault = tick - lastVaultTick > 40 && onG && !c.vault && x < 1.4 && Math.abs(x) < 1.2;
    if (canVault && z < -0.5 && z > -3.5) {
      vaultPressed = true;
      lastVaultTick = tick;
    }
    if (canVault && z < -178.85 && z > -181.0) {
      vaultPressed = true;
      lastVaultTick = tick;
    }

    const input = {
      moveX,
      moveZ: 1,
      sprint: true,
      jumpHeld: jumpHold > 0,
      jumpPressed,
      slidePressed,
      vaultPressed,
    };
    if (jumpHold > 0) jumpHold--;

    c.update(input, DT);
    for (const ev of c.drainEvents()) {
      if (ev.type === 'vaultStart') trace.push(`tick ${tick}: vaultStart z=${z.toFixed(2)}`);
      if (ev.type === 'wallRunStart') trace.push(`tick ${tick}: wallRunStart side=${c.wallRunSide} z=${z.toFixed(2)} x=${x.toFixed(2)}`);
      if (ev.type === 'slideStart') trace.push(`tick ${tick}: slideStart z=${z.toFixed(2)} speed=${c.getHorizontalSpeed().toFixed(2)}`);
      if (ev.type === 'mantleStart') trace.push(`tick ${tick}: mantleStart z=${z.toFixed(2)} x=${x.toFixed(2)} y=${y.toFixed(2)}`);
      if (ev.type === 'land' && ev.impact > 20) trace.push(`tick ${tick}: hardLand impact=${ev.impact.toFixed(1)} z=${c.position.z.toFixed(2)}`);
    }

    const hit = cps.update(c.position, tick * DT);
    if (hit) {
      hits.push({ index: hit.index, t: hit.splitTime, pos: c.position.toArray().map((v) => +v.toFixed(2)), tick });
      lastCheckpointTick = tick;
    }

    // Finish line
    if (
      c.position.z <= FINISH_BOUNDS.z &&
      c.position.x >= FINISH_BOUNDS.minX &&
      c.position.x <= FINISH_BOUNDS.maxX &&
      c.position.y >= FINISH_BOUNDS.minY &&
      c.position.y <= FINISH_BOUNDS.maxY
    ) {
      finished = true;
      finishTick = tick;
      break;
    }

    // Fall → respawn at latest checkpoint (as the real game does)
    if (c.position.y < KILL_Y) {
      falls++;
      const r = cps.getRespawn();
      trace.push(`tick ${tick}: FELL at x=${c.position.x.toFixed(2)} z=${c.position.z.toFixed(2)} → respawn CP${cps.currentIndex} (z=${r.z})`);
      c.reset(r.x, r.y, r.z, r.yaw);
      jumpHold = 0;
    }
  }

  return {
    finished,
    finishTime: finished ? finishTick * DT : null,
    falls,
    checkpointIndex: cps.currentIndex,
    splits: cps.splits,
    hits,
    finalPos: c.position.toArray(),
    trace,
  };
});

console.log(JSON.stringify(result, null, 2));

const expectedHits = [0, 1, 2, 3, 4, 5];
const checkpointOk = expectedHits.every((idx) => result.hits.some((h) => h.index === idx));
const passed = result.finished && result.falls === 0 && checkpointOk;
console.log(
  `\n${passed ? 'PASS' : 'FAIL'}  full course bot — finished=${result.finished} time=${result.finishTime?.toFixed(2) ?? 'n/a'}s falls=${result.falls} checkpoints=[${result.hits.map((h) => h.index).join(', ')}]`,
);
for (const line of result.trace) console.log(`  · ${line}`);
await browser.close();
if (!passed) process.exit(1);
