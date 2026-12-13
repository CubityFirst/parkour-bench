/**
 * Head-less route verification for ROOFTOP FLOW.
 *
 * Builds the REAL level (the same Level.ts the game ships) in node, with no
 * browser and no WebGL, then runs an autopilot through it using the REAL
 * PlayerController at the real 120 Hz fixed timestep.
 *
 * This is the test that answers "is the level actually completable", which
 * neither a type-check nor a rendering smoke test can answer. It also reports
 * a realistic completion time, which the brief wants in the 60-120 s range.
 *
 * Usage:
 *   node tests/route-sim.mjs            run every section plus a full run
 *   node tests/route-sim.mjs --verbose  print a trace every 0.5 s
 *
 * Node 24 strips TypeScript types natively. On Node 22.6-22.17 run it as
 *   node --experimental-strip-types tests/route-sim.mjs
 */

/* ------------------------------------------------------------- DOM shims --
 * MaterialLibrary paints its textures into a canvas. There is no canvas here,
 * and it already handles a null 2d context by falling back to a blank texture,
 * so a stub element is all that is needed. Nothing else in Level.ts or the
 * physics touches the DOM.
 */
globalThis.document = {
  createElement() {
    return { width: 0, height: 0, getContext: () => null };
  },
};
globalThis.window = globalThis.window ?? {};
globalThis.self = globalThis.self ?? globalThis;

const { Level } = await import('../src/world/Level.ts');
const { CheckpointSystem } = await import('../src/world/Checkpoints.ts');
const { MaterialLibrary } = await import('../src/world/Materials.ts');
const { PlayerController } = await import('../src/player/PlayerController.ts');
const { defaultSettings } = await import('../src/game/GameState.ts');
const C = await import('../src/core/Constants.ts');

const VERBOSE = process.argv.includes('--verbose');
const SEC_ARG = process.argv.indexOf('--section');
const ONLY_SECTION = SEC_ARG >= 0 ? Number(process.argv[SEC_ARG + 1]) : -1;

/* ------------------------------------------------------------ fake input --
 * Input is only ever read through isDown / wasPressed / consumePress /
 * takeMouseDelta, so a tiny stand-in with the same surface is enough.
 */
class BotInput {
  constructor() {
    this.held = new Set();
    this.pressedSet = new Set();
    this.releasedSet = new Set();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.pointerLocked = true;
  }
  set(action, down) {
    if (down) {
      if (!this.held.has(action)) this.pressedSet.add(action);
      this.held.add(action);
    } else {
      if (this.held.has(action)) this.releasedSet.add(action);
      this.held.delete(action);
    }
  }
  isDown(a) {
    return this.held.has(a);
  }
  wasPressed(a) {
    return this.pressedSet.has(a);
  }
  wasReleased(a) {
    return this.releasedSet.has(a);
  }
  consumePress(a) {
    return this.pressedSet.delete(a);
  }
  takeMouseDelta() {
    return { dx: 0, dy: 0 };
  }
  endFrame() {
    this.pressedSet.clear();
    this.releasedSet.clear();
  }
}

/* ----------------------------------------------------------- the autopilot */

const R = C.PLAYER_RADIUS;

/**
 * Greedy runner. It only uses information a player can see: where the floor is
 * a short distance ahead, whether something is about to hit its head, and
 * whether there is a low obstacle in front of it.
 */
class Autopilot {
  constructor(world, input) {
    this.world = world;
    this.input = input;
    this.vaultCooldown = 0;
    this.slideHold = 0;
  }

  /** Height of the floor at (x, z), searching downward from `fromY`. */
  floorAt(x, z, fromY, drop = 8) {
    return this.world.floorBelow(x, fromY, z, R, drop);
  }

  /** True when a solid box occupies head height at (x, z) on this deck. */
  lowCeiling(x, z, deckY) {
    const hits = this.world.overlapBox(
      x - R,
      deckY + C.PLAYER_HEIGHT_SLIDE + 0.12,
      z - R,
      x + R,
      deckY + C.PLAYER_HEIGHT_STAND - 0.05,
      z + R,
    );
    return hits.length > 0;
  }

  /** Top of a low obstacle directly ahead, or null. */
  obstacleAhead(state, dist) {
    const fx = Math.cos(state.yaw);
    const fz = Math.sin(state.yaw);
    const hit = this.world.raycast(
      state.position.x,
      state.position.y + 0.3,
      state.position.z,
      fx,
      0,
      fz,
      dist,
    );
    if (!hit) return null;
    const top = hit.collider.maxY - state.position.y;
    return { top, distance: hit.distance };
  }

  update(state, dt) {
    const input = this.input;
    this.vaultCooldown = Math.max(0, this.vaultCooldown - dt);
    this.slideHold = Math.max(0, this.slideHold - dt);

    input.set('forward', true);
    input.set('sprint', true);

    const p = state.position;
    const speed = Math.max(state.speed, 4);
    const look = Math.min(7.5, 1.4 + speed * 0.42);

    /* ---- lateral steering: follow whichever lane still has floor --------- */
    let bestZ = p.z;
    let bestScore = -Infinity;
    for (let i = -6; i <= 6; i++) {
      const z = p.z + i * 1.6;
      const f = this.floorAt(p.x + look, z, p.y + 2.6, 10);
      if (f === null) continue;
      // Prefer floor at our own height, near the route spine, and only mildly
      // penalise changing lane. The spine term has to beat the lane-change
      // term or the bot never corrects a lateral drift and slowly walks off
      // the side of a wide roof.
      // Reject lanes that run into something at body height: a runner looks
      // where they are going, and without this the bot can wedge itself into
      // the corner of a wall and jump on the spot forever.
      const blocked = this.world.overlapBox(
        p.x + 0.4,
        f + 0.45,
        z - R,
        p.x + look,
        f + 1.5,
        z + R,
      ).length > 0;
      const score =
        -Math.abs(f - p.y) * 3.0 -
        Math.abs(z - p.z) * 0.22 -
        Math.abs(z) * 0.5 -
        (blocked ? 8 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestZ = z;
      }
    }
    // Steer by yawing: forward is (cos yaw, sin yaw), so +yaw turns toward +z.
    // Drive yaw TOWARDS the heading that aims at the chosen lane rather than
    // accumulating onto it - otherwise, once the bot is aligned, a yaw it
    // picked up earlier never unwinds and it slowly walks off the roof.
    const targetYaw = Math.atan2(bestZ - p.z, Math.max(3.0, look));
    let dYaw = (targetYaw - state.yaw) % (Math.PI * 2);
    if (dYaw > Math.PI) dYaw -= Math.PI * 2;
    if (dYaw < -Math.PI) dYaw += Math.PI * 2;
    const maxTurn = 3.2 * dt;
    state.yaw += Math.max(-maxTurn, Math.min(maxTurn, dYaw * 7.0 * dt));

    /* ---- slide under low ceilings --------------------------------------- */
    const deck = this.floorAt(p.x, p.z, p.y + 0.2, 2.0);
    let wantSlide = false;
    if (deck !== null && state.grounded) {
      for (let d = 1.0; d <= 4.2; d += 0.7) {
        const fx = Math.cos(state.yaw) * d;
        const fz = Math.sin(state.yaw) * d;
        if (this.lowCeiling(p.x + fx, p.z + fz, deck)) {
          wantSlide = true;
          break;
        }
      }
    }
    if (wantSlide && state.speed > C.SLIDE_ENTRY_SPEED + 0.4) this.slideHold = 0.55;
    // Keep sliding while anything is still over our head.
    if (state.stance === 'slide' && deck !== null && this.lowCeiling(p.x, p.z, deck)) {
      this.slideHold = Math.max(this.slideHold, 0.25);
    }
    input.set('slide', this.slideHold > 0);

    /* ---- vault low obstacles -------------------------------------------- */
    const ob = this.obstacleAhead(state, 2.0);
    if (
      ob &&
      state.grounded &&
      this.slideHold <= 0 &&
      ob.top > C.VAULT_MIN_HEIGHT &&
      ob.top < C.VAULT_MAX_HEIGHT &&
      this.vaultCooldown <= 0
    ) {
      input.set('vault', true);
      this.vaultCooldown = 0.5;
    } else {
      input.set('vault', false);
    }

    /* ---- jump ------------------------------------------------------------ */
    let wantJump = false;
    if (state.grounded && this.slideHold <= 0) {
      const fx = Math.cos(state.yaw);
      const fz = Math.sin(state.yaw);
      // Find the distance to the NEAREST hazard, then jump only once we are
      // right on top of it. Jumping on the first lookahead sample that sees a
      // gap throws the player off the deck metres early and wastes the whole
      // 7.1 m of range.
      let hazard = Infinity;
      for (let d = 0.25; d <= look; d += 0.15) {
        const f = this.floorAt(p.x + fx * d, p.z + fz * d, p.y + 2.2, 14);
        if (f === null || f < p.y - 3.0) {
          hazard = d;
          break;
        }
        // A step up we cannot simply walk onto.
        if (f > p.y + C.STEP_HEIGHT + 0.05 && f < p.y + 1.55) {
          hazard = d;
          break;
        }
      }
      // Leave the ground on the last frame before the lip. PLAYER_RADIUS of
      // the probe distance is the player's own body.
      if (hazard <= R + 0.3) wantJump = true;
    }
    // Hold the jump through the whole rise for maximum range, and keep holding
    // it in the air so a wall jump fires when the wall run ends.
    if (wantJump) this.jumpHold = 0.42;
    this.jumpHold = Math.max(0, (this.jumpHold ?? 0) - dt);
    input.set('jump', this.jumpHold > 0);
  }
}

/* ---------------------------------------------------------------- harness */

function buildWorld() {
  const materials = new MaterialLibrary();
  const level = new Level(materials);
  const checkpoints = new CheckpointSystem(level);
  const input = new BotInput();
  const player = new PlayerController(level.collision, input, defaultSettings());
  const bot = new Autopilot(level.collision, input);
  return { level, checkpoints, input, player, bot };
}

/**
 * Runs the autopilot from `from` until it reaches `targetX`, dies, or times out.
 */
function runSegment(ctx, start, targetX, maxSeconds, maxDeaths = 3) {
  const { player, input, bot, level, checkpoints } = ctx;
  player.respawn(start.x, start.y, start.z, start.yaw ?? 0);
  bot.vaultCooldown = 0;
  bot.slideHold = 0;
  bot.jumpHold = 0;
  input.held.clear();

  const dt = C.FIXED_DT;
  const steps = Math.ceil(maxSeconds / dt);
  let t = 0;
  let deaths = 0;
  let maxX = start.x;
  let lastTrace = 0;
  let stuckFor = 0;
  let lastProgressX = start.x;
  const wallSides = new Set();

  for (let i = 0; i < steps; i++) {
    bot.update(player.state, dt);
    player.fixedUpdate(dt);
    input.endFrame();
    t += dt;

    const p = player.state.position;
    if (p.x > maxX) maxX = p.x;

    if (p.x > lastProgressX + 0.25) {
      lastProgressX = p.x;
      stuckFor = 0;
    } else {
      stuckFor += dt;
    }

    if (p.y < level.killY) {
      deaths++;
      if (deaths > maxDeaths) {
        return { ok: false, reason: `fell off (x=${maxX.toFixed(1)})`, t, maxX, deaths };
      }
      const cp = level.checkpoints[checkpoints.current] ?? level.checkpoints[0];
      player.respawn(cp.spawnX, cp.spawnY, cp.spawnZ, cp.spawnYaw);
      bot.jumpHold = 0;
      bot.slideHold = 0;
      input.held.clear();
      // A respawn legitimately moves the player backwards; the no-progress
      // watchdog has to be rearmed or it fires during the retry.
      lastProgressX = player.state.position.x;
      stuckFor = 0;
      continue;
    }

    checkpoints.test(p.x, p.y, p.z);

    if (player.state.mode === 'wallrun') {
      wallSides.add(player.state.wallSide);
    }

    if (stuckFor > 3.0) {
      return { ok: false, reason: `stuck at x=${p.x.toFixed(1)} z=${p.z.toFixed(1)} y=${p.y.toFixed(1)} mode=${player.state.mode}`, t, maxX, deaths };
    }

    if (VERBOSE && t - lastTrace >= 0.5) {
      lastTrace = t;
      console.log(
        `    t=${t.toFixed(1)} x=${p.x.toFixed(1)} y=${p.y.toFixed(1)} z=${p.z.toFixed(1)} ` +
          `v=${player.state.speed.toFixed(1)} ${player.state.mode}/${player.state.stance}`,
      );
    }

    if (p.x >= targetX) {
      return { ok: true, t, maxX, deaths, wallSides };
    }
  }
  return {
    ok: false,
    reason: `timed out at x=${maxX.toFixed(1)} (needed ${targetX})`,
    t,
    maxX,
    deaths,
    wallSides,
  };
}

/* ------------------------------------------------------------------- main */

console.log('ROOFTOP FLOW - route verification (real level, real physics, 120 Hz)\n');

const ctx = buildWorld();
const { level } = ctx;

console.log(`colliders      : ${level.collision.colliders.length}`);
console.log(`checkpoints    : ${level.checkpoints.length}`);
console.log(`start          : x=${level.start.x} y=${level.start.y} z=${level.start.z}`);
console.log(
  `finish volume  : x[${level.finish.minX}, ${level.finish.maxX}] y[${level.finish.minY}, ${level.finish.maxY}] z[${level.finish.minZ}, ${level.finish.maxZ}]`,
);
console.log(`killY          : ${level.killY}\n`);

// `--colliders x0 x1` dumps the geometry in a slice of the route. Invaluable
// when the autopilot gets stuck and you need to know what it is stuck on.
const ci = process.argv.indexOf('--colliders');
if (ci >= 0) {
  const x0 = Number(process.argv[ci + 1] ?? 0);
  const x1 = Number(process.argv[ci + 2] ?? x0 + 20);
  const rows = level.collision.colliders
    .filter((c) => c.maxX > x0 && c.minX < x1)
    .sort((a, b) => a.minX - b.minX || a.minY - b.minY);
  console.log(`colliders overlapping x in [${x0}, ${x1}]  (${rows.length})`);
  for (const c of rows) {
    console.log(
      `  ${c.tag.padEnd(22)} x[${c.minX.toFixed(2)}, ${c.maxX.toFixed(2)}]` +
        ` y[${c.minY.toFixed(2)}, ${c.maxY.toFixed(2)}]` +
        ` z[${c.minZ.toFixed(2)}, ${c.maxZ.toFixed(2)}] flags=${c.flags}`,
    );
  }
  process.exit(0);
}

let failures = 0;

/* --- clutter must not interpenetrate ------------------------------------- *
 * Two overlapping solid props produce a volume that `tryVault`'s boxFits()
 * check refuses, which stops a sprinting player dead in front of an obstacle
 * the level is inviting them to vault. Structural geometry is *meant* to
 * interlock (a parapet sits on a roof), so only scattered clutter is checked.
 */
const CLUTTER = /^(ac|vent|grate|skylight|mast-cabinet|duct-leg)$/;
{
  const props = level.collision.colliders.filter((c) => CLUTTER.test(c.tag));
  const bad = [];
  for (let i = 0; i < props.length; i++) {
    for (let j = i + 1; j < props.length; j++) {
      const a = props[i];
      const b = props[j];
      const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      const oy = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
      const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
      if (ox > 0.02 && oy > 0.02 && oz > 0.02) {
        bad.push(`${a.tag}@${a.minX.toFixed(1)},${a.minZ.toFixed(1)} x ${b.tag}@${b.minX.toFixed(1)},${b.minZ.toFixed(1)}`);
      }
    }
  }
  const ok = bad.length === 0;
  if (!ok) failures++;
  console.log(
    `[${ok ? 'PASS' : 'FAIL'}] roof clutter does not interpenetrate ` +
      `(${props.length} props${ok ? '' : `, ${bad.length} overlaps: ${bad.slice(0, 4).join('; ')}`})`,
  );
}

/* --- the finish must span the whole walkable finish deck ------------------ */
{
  const f = level.finish;
  // Widest collider the player can stand on inside the finish volume's X span.
  let deckMinZ = Infinity;
  let deckMaxZ = -Infinity;
  for (const c of level.collision.colliders) {
    if (c.maxX < f.minX || c.minX > f.maxX) continue;
    if (c.maxY < f.minY || c.maxY > f.maxY) continue;
    deckMinZ = Math.min(deckMinZ, c.minZ);
    deckMaxZ = Math.max(deckMaxZ, c.maxZ);
  }
  const covered = f.minZ <= deckMinZ + 0.5 && f.maxZ >= deckMaxZ - 0.5;
  if (!covered) failures++;
  console.log(
    `[${covered ? 'PASS' : 'FAIL'}] finish volume spans the finish deck ` +
      `(trigger z[${f.minZ}, ${f.maxZ}] vs deck z[${deckMinZ.toFixed(1)}, ${deckMaxZ.toFixed(1)}])`,
  );
}

console.log('');

/* --- per section, so a failure localises --------------------------------- */
console.log('per-section autopilot runs (each starts from that section\'s checkpoint):');
const cps = level.checkpoints;
for (let i = 0; i < cps.length; i++) {
  if (ONLY_SECTION >= 0 && i !== ONLY_SECTION) continue;
  const from = {
    x: cps[i].spawnX,
    y: cps[i].spawnY,
    z: cps[i].spawnZ,
    yaw: cps[i].spawnYaw,
  };
  const targetX = i + 1 < cps.length ? cps[i + 1].spawnX + 1 : level.finish.maxX;
  const r = runSegment(ctx, from, targetX, 60, 3);
  const mark = r.ok ? 'PASS' : 'FAIL';
  if (!r.ok) failures++;
  console.log(
    `  [${mark}] ${cps[i].name.padEnd(30)} x ${from.x.toFixed(0)} -> ${targetX.toFixed(0)}` +
      `  ${r.t.toFixed(1)}s${r.ok ? '' : `  (${r.reason})`}`,
  );
}

/* --- the whole thing, from the real start -------------------------------- */
if (ONLY_SECTION >= 0) process.exit(failures ? 1 : 0);

console.log('\nfull run from the start line:');
ctx.checkpoints.reset();
const full = runSegment(
  ctx,
  { x: level.start.x, y: level.start.y, z: level.start.z, yaw: level.start.yaw },
  level.finish.minX,
  300,
  8,
);
// Both wall-run surfaces in the level stand on the +Z side of the route, which
// is the player's RIGHT. If the right/left basis ever gets mirrored again the
// camera roll, HUD indicator and view-model arm all flip with it, and this is
// the cheapest place to notice.
if (full.wallSides && full.wallSides.size) {
  const sides = [...full.wallSides];
  const onlyRight = sides.every((v) => v === 1);
  console.log(
    `  [${onlyRight ? 'PASS' : 'FAIL'}] wall runs report the wall on the player's right ` +
      `(wallSide = ${sides.join(', ')}, expected 1)`,
  );
  if (!onlyRight) failures++;
}

if (full.ok) {
  console.log(
    `  [PASS] autopilot completed the level in ${full.t.toFixed(1)}s ` +
      `(${full.deaths} respawn${full.deaths === 1 ? '' : 's'})`,
  );
  if (full.t < 45 || full.t > 160) {
    console.log(
      `  [WARN] completion time ${full.t.toFixed(1)}s is outside the 60-120s design target ` +
        `(an autopilot is not an optimal player, so treat this as a sanity bound)`,
    );
  }
} else {
  failures++;
  console.log(`  [FAIL] ${full.reason} after ${full.t.toFixed(1)}s`);
}

console.log(failures ? `\n${failures} failure(s).` : '\nAll route checks passed.');
process.exit(failures ? 1 : 0);
