/**
 * Headless simulation tests (no browser, no rendering, no input devices).
 *
 * Run with: npm test
 */

import { buildLevel } from '../../src/world/Level.ts';
import { RunSimulation } from '../../src/game/RunSimulation.ts';
import { RouteBot } from '../../src/dev/RouteBot.ts';
import { MOVE } from '../../src/player/PlayerController.ts';
import { STAND_HEIGHT, CROUCH_HEIGHT } from '../../src/player/PlayerPhysics.ts';
import type { InputState } from '../../src/game/Input.ts';
import type { LevelData } from '../../src/world/Level.ts';

type TestFn = () => void;
const tests: { name: string; fn: TestFn }[] = [];
function test(name: string, fn: TestFn): void {
  tests.push({ name, fn });
}
function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg);
}
function near(a: number, b: number, eps: number, msg: string): void {
  if (Math.abs(a - b) > eps) throw new Error(`${msg}: ${a.toFixed(3)} vs ${b.toFixed(3)} (eps ${eps})`);
}

const DT = 1 / 120;

function idleInput(yaw = 0): InputState {
  return { forward: false, back: false, left: false, right: false, sprint: false, jumpHeld: false, jumpPressed: false, slideHeld: false, slidePressed: false, vaultPressed: false, yaw };
}

function runBot(level: LevelData, dt = DT, maxTime = 240, onStep?: (sim: RunSimulation, t: number) => void) {
  const sim = new RunSimulation(level);
  const bot = new RouteBot(level.route);
  const log: string[] = [];
  let t = 0;
  let lastState = '';
  while (t < maxTime && !sim.finished) {
    const input = bot.update(sim.player, dt);
    sim.step(input, dt);
    t += dt;
    for (const e of sim.events) {
      if (e.type === 'checkpoint') log.push(`t=${sim.time.toFixed(2)} checkpoint ${e.checkpoint.id} (${e.checkpoint.label}) wp=${bot.waypointIndex} pos=${fmt(sim.player.pos)}`);
      if (e.type === 'respawn') {
        log.push(`t=${sim.time.toFixed(2)} RESPAWN (cp ${e.checkpoint?.id ?? 'none'}) wp=${bot.waypointIndex} pos=${fmt(sim.player.pos)} state=${sim.player.state}`);
        bot.resetTo(sim.player.pos.x, sim.player.pos.z);
      }
      if (e.type === 'finish') log.push(`t=${sim.time.toFixed(2)} FINISH`);
    }
    const st = `${sim.player.state}@wp${bot.waypointIndex}`;
    if (st !== lastState) {
      lastState = st;
      log.push(`t=${sim.time.toFixed(2)} ${st} pos=${fmt(sim.player.pos)} v=${sim.player.speed.toFixed(1)}`);
    }
    onStep?.(sim, t);
  }
  return { sim, log, bot };
}

function fmt(p: { x: number; y: number; z: number }): string {
  return `(${p.x.toFixed(1)}, ${p.y.toFixed(2)}, ${p.z.toFixed(1)})`;
}

// ---------------------------------------------------------------------------
// Full playthrough with the real movement values
// ---------------------------------------------------------------------------
test('the level can be completed from start to finish by the route bot', () => {
  const level = buildLevel();
  const { sim, log } = runBot(level);
  if (!sim.finished || sim.respawnCount > 0) {
    console.log(log.join('\n'));
  }
  assert(sim.finished, 'bot did not reach the finish');
  console.log(`  bot time: ${sim.time.toFixed(2)} s, respawns: ${sim.respawnCount}`);
});

// ---------------------------------------------------------------------------
// Movement feel / physics
// ---------------------------------------------------------------------------
test('sprint reaches top speed and walk stays slower', () => {
  const level = buildLevel();
  const sim = new RunSimulation(level);
  const input = { ...idleInput(), forward: true, sprint: true };
  for (let i = 0; i < 120; i++) sim.step(input, DT);
  near(sim.player.speed, MOVE.SPRINT_SPEED, 0.05, 'sprint speed');
  const walk = new RunSimulation(level);
  const wi = { ...idleInput(), forward: true };
  for (let i = 0; i < 120; i++) walk.step(wi, DT);
  near(walk.player.speed, MOVE.WALK_SPEED, 0.05, 'walk speed');
});

test('variable jump height: holding jump is higher than tapping', () => {
  const level = buildLevel();
  const measure = (hold: boolean): number => {
    const sim = new RunSimulation(level);
    let peak = 0;
    for (let i = 0; i < 120; i++) {
      const input = { ...idleInput(), jumpPressed: i === 0, jumpHeld: hold || i === 0 };
      sim.step(input, DT);
      peak = Math.max(peak, sim.player.pos.y);
    }
    return peak;
  };
  const full = measure(true);
  const tap = measure(false);
  near(full, 8.2 * 8.2 / (2 * MOVE.GRAVITY), 0.08, 'full jump height');
  assert(tap < full * 0.7, `tap jump should be much lower (${tap.toFixed(2)} vs ${full.toFixed(2)})`);
  console.log(`  jump heights: held ${full.toFixed(2)} m, tapped ${tap.toFixed(2)} m`);
});

test('jump buffering and coyote time allow late/early jump presses', () => {
  const level = buildLevel();
  // Coyote: run off the T1 edge (z=-30) and press jump 60 ms after leaving the ground.
  const sim = new RunSimulation(level);
  sim.player.respawn({ x: 0, y: 0, z: -27, yaw: 0 });
  let airborneAt = -1;
  let jumped = false;
  for (let i = 0; i < 240; i++) {
    const input = { ...idleInput(), forward: true, sprint: true };
    if (airborneAt >= 0 && i === airborneAt + 7) {
      input.jumpPressed = true;
      input.jumpHeld = true;
    }
    sim.step(input, DT);
    if (airborneAt < 0 && sim.player.state === 'air') airborneAt = i;
    if (sim.player.events.jumped) jumped = true;
  }
  assert(jumped, 'coyote jump did not trigger');
  assert(sim.player.pos.y > -1.5, 'player should have landed on T2 after the coyote jump');

  // Buffer: press jump 80 ms before landing, it must fire on touchdown.
  const sim2 = new RunSimulation(level);
  sim2.player.respawn({ x: 0, y: 3, z: 0, yaw: 0 });
  let pressed = false;
  let jumpedAfterLanding = false;
  for (let i = 0; i < 200; i++) {
    const input = idleInput();
    const aboutToLand = sim2.player.pos.y < 0.6 && sim2.player.state === 'air';
    if (aboutToLand && !pressed) {
      input.jumpPressed = true;
      input.jumpHeld = true;
      pressed = true;
    }
    sim2.step(input, DT);
    if (pressed && sim.player && sim2.player.events.jumped) jumpedAfterLanding = true;
  }
  assert(pressed, 'never pressed');
  assert(jumpedAfterLanding, 'buffered jump did not fire on landing');
});

test('player cannot walk through walls and does not fall through floors', () => {
  const level = buildLevel();
  const sim = new RunSimulation(level);
  // Walk into the penthouse on T1 (it sits toward +Z) for 3 seconds.
  sim.player.respawn({ x: -9, y: 0, z: 2, yaw: Math.PI });
  const input = { ...idleInput(Math.PI), forward: true, sprint: true };
  let minY = 0;
  for (let i = 0; i < 360; i++) {
    sim.step(input, DT);
    minY = Math.min(minY, sim.player.pos.y);
  }
  assert(sim.player.pos.z < 4.6 + 0.36, `walked into the penthouse: z=${sim.player.pos.z}`);
  assert(sim.player.pos.z > 4.2, `did not reach the penthouse wall: z=${sim.player.pos.z}`);
  near(minY, 0, 0.01, 'feet height');
  // Falling from very high onto the roof must not tunnel.
  const sim2 = new RunSimulation(level);
  sim2.player.respawn({ x: 3, y: 60, z: 3, yaw: 0 });
  let maxFall = 0;
  for (let i = 0; i < 600; i++) {
    sim2.step(idleInput(), DT);
    maxFall = Math.max(maxFall, -sim2.player.vel.y);
  }
  assert(sim2.player.physics.grounded, 'should be grounded after the fall');
  near(sim2.player.pos.y, 0, 0.01, 'landed on roof');
  console.log(`  max fall speed ${maxFall.toFixed(1)} m/s, rest y=${sim2.player.pos.y.toFixed(3)}`);
});

test('slide: height shrinks, speed boosts then decays, can slide under the duct and jump out', () => {
  const level = buildLevel();
  const sim = new RunSimulation(level);
  sim.player.respawn({ x: 0, y: -0.4, z: -33.4, yaw: 0 });
  const input = { ...idleInput(), forward: true, sprint: true };
  for (let i = 0; i < 24; i++) sim.step(input, DT);
  const pre = sim.player.speed;
  input.slidePressed = true;
  input.slideHeld = true;
  sim.step(input, DT);
  assert(sim.player.state === 'slide', 'should be sliding');
  near(sim.player.physics.height, CROUCH_HEIGHT, 1e-6, 'slide height');
  assert(sim.player.speed > pre + 1, 'slide should boost speed');
  const boosted = sim.player.speed;
  input.slidePressed = false;
  let underDuct = false;
  for (let i = 0; i < 120; i++) {
    sim.step(input, DT);
    if (sim.player.pos.z < -38.8 && sim.player.pos.z > -41.2) {
      underDuct = true;
      assert(sim.player.physics.height === CROUCH_HEIGHT, 'must stay crouched under the duct');
    }
  }
  assert(underDuct, 'did not pass under the duct');
  assert(sim.player.speed < boosted, 'slide speed should decay');
  // Jump out of a slide.
  input.jumpPressed = true;
  input.jumpHeld = true;
  sim.step(input, DT);
  assert(sim.player.events.jumped === 'slide', 'jump out of slide');
  assert(sim.player.physics.height === STAND_HEIGHT, 'should stand up when jumping out of a slide');
});

test('slide does not get stuck: cannot stand under a low duct, stands when clear', () => {
  const level = buildLevel();
  // Sprint, then slide into the duct on T2.
  const sim2 = new RunSimulation(level);
  sim2.player.respawn({ x: 0, y: -0.4, z: -33.4, yaw: 0 });
  const input = { ...idleInput(), forward: true, sprint: true };
  for (let i = 0; i < 30; i++) sim2.step(input, DT);
  input.slidePressed = true;
  input.slideHeld = true;
  sim2.step(input, DT);
  assert(sim2.player.state === 'slide', `should be sliding, got ${sim2.player.state}`);
  input.slidePressed = false;
  for (let i = 0; i < 44; i++) sim2.step(input, DT); // now under the duct
  assert(sim2.player.pos.z < -38.8, 'should be under the duct');
  input.slideHeld = false; // release while still under it
  sim2.step(input, DT);
  assert(sim2.player.state === 'crouch', `should remain crouched, got ${sim2.player.state}`);
  assert(sim2.player.physics.height === CROUCH_HEIGHT, 'crouched height');
  for (let i = 0; i < 200; i++) sim2.step(input, DT);
  assert(sim2.player.state === 'ground', `should stand up after leaving the duct, got ${sim2.player.state}`);
  assert(sim2.player.physics.height === STAND_HEIGHT, 'standing height');
});

test('wall run crosses the 12 m gap that a normal jump cannot', () => {
  const level = buildLevel();
  // A plain jump cannot make it: run off T7's edge at x=7.5 and fall.
  const plain = new RunSimulation(level);
  plain.player.respawn({ x: 5.5, y: -0.8, z: -160, yaw: 0 });
  let fellThroughGap = false;
  for (let i = 0; i < 300 && plain.player.pos.y > -10; i++) {
    plain.step({ ...idleInput(), forward: true, sprint: true }, DT);
    if (plain.player.pos.z < -166.5 && plain.player.pos.z > -177.5 && plain.player.pos.y < -2.4) fellThroughGap = true;
  }
  assert(fellThroughGap, 'a plain jump from x=5.5 should not clear the wall-run gap');
  assert(plain.player.pos.y <= -10, 'plain jump should fall');

  const sim = new RunSimulation(level);
  sim.player.respawn({ x: 7.5, y: -0.8, z: -160, yaw: 0 });
  const input = { ...idleInput(), forward: true, sprint: true };
  let wallran = false;
  for (let i = 0; i < 400; i++) {
    sim.step(input, DT);
    if (sim.player.state === 'wallrun') wallran = true;
  }
  assert(wallran, 'wall run should start along the red wall');
  assert(sim.player.physics.grounded && sim.player.pos.z < -178, `should land on T8, got ${fmt(sim.player.pos)} state ${sim.player.state}`);
  console.log(`  landed at ${fmt(sim.player.pos)} speed ${sim.player.speed.toFixed(1)}`);
});

test('wall run duration is limited (no infinite wall running)', () => {
  const level = buildLevel();
  const sim = new RunSimulation(level);
  sim.player.respawn({ x: 7.5, y: -2.4, z: -190, yaw: 0 });
  // Jump next to the long wall on T8 and hold forward without jumping again.
  const input = { ...idleInput(), forward: true, sprint: true };
  for (let i = 0; i < 10; i++) sim.step(input, DT);
  let wallSteps = 0;
  let consecutive = 0;
  let maxConsecutive = 0;
  input.jumpPressed = true;
  input.jumpHeld = true;
  for (let i = 0; i < 600; i++) {
    input.jumpPressed = i === 0;
    input.jumpHeld = i < 30;
    sim.step(input, DT);
    if (sim.player.state === 'wallrun') {
      consecutive++;
      wallSteps++;
    } else consecutive = 0;
    maxConsecutive = Math.max(maxConsecutive, consecutive);
  }
  assert(wallSteps > 0, 'expected some wall running');
  assert(maxConsecutive * DT <= MOVE.WALLRUN_DURATION + 0.02, `wall run lasted too long: ${(maxConsecutive * DT).toFixed(2)} s`);
});

test('vault over the red crate preserves momentum and cannot pass through a tall wall', () => {
  const level = buildLevel();
  const sim = new RunSimulation(level);
  sim.player.respawn({ x: 0, y: -0.4, z: -44.5, yaw: 0 });
  const input = { ...idleInput(), forward: true, sprint: true };
  for (let i = 0; i < 60; i++) sim.step(input, DT);
  input.vaultPressed = true;
  sim.step(input, DT);
  assert(sim.player.state === 'vault', `expected vault, got ${sim.player.state}`);
  assert(sim.player.events.vaultStart, 'vault event');
  input.vaultPressed = false;
  let maxY = 0;
  for (let i = 0; i < 60; i++) {
    sim.step(input, DT);
    maxY = Math.max(maxY, sim.player.pos.y);
  }
  assert(maxY >= 0.7, 'feet should rise above the crate top (0.7)');
  assert(sim.player.pos.z < -47.8, `should be past the crate, got z=${sim.player.pos.z.toFixed(2)}`);
  assert(sim.player.speed > 5, 'momentum preserved');
  assert(sim.player.physics.grounded, 'should be grounded after the vault');

  // Tall wall: face the penthouse (3.2 m) and press E.
  const sim2 = new RunSimulation(level);
  sim2.player.respawn({ x: -9, y: 0, z: 3.2, yaw: 0 });
  const i2 = { ...idleInput(), forward: true, vaultPressed: true };
  sim2.step(i2, DT);
  assert(sim2.player.state !== 'vault', 'must not vault a tall wall');
  for (let i = 0; i < 60; i++) sim2.step(i2, DT);
  assert(sim2.player.pos.z < 4.6 - 0.34, 'must not pass through the penthouse');
});

test('ledge recovery: mantles onto a roof when jumping just below its edge', () => {
  const level = buildLevel();
  const sim = new RunSimulation(level);
  // Hanging in the air just below the edge of T3 (top y=0.2), feet 0.5 m under the lip, moving into the wall.
  sim.player.respawn({ x: 0, y: -0.3, z: -55.0, yaw: 0 });
  sim.player.vel.x = 0;
  sim.player.vel.z = -6;
  const input = { ...idleInput(), forward: true };
  let mantled = false;
  for (let i = 0; i < 200; i++) {
    sim.step(input, DT);
    if (sim.player.events.mantleStart) mantled = true;
  }
  assert(mantled, 'mantle should trigger');
  assert(sim.player.physics.grounded && Math.abs(sim.player.pos.y - 0.2) < 0.02, `should stand on T3, got ${fmt(sim.player.pos)}`);
  console.log(`  mantled to ${fmt(sim.player.pos)}`);
});

test('the climb after the second wall run is too high to jump but works with ledge recovery', () => {
  const level = buildLevel();
  // Sprint straight into the taller roof (T11, 2.4 m above T10) while holding jump: a plain jump
  // cannot land on it, so the mantle is what gets the player up.
  const sim = new RunSimulation(level);
  sim.player.respawn({ x: -42, y: -3.2, z: -192, yaw: 0 });
  const input = { ...idleInput(), forward: true, sprint: true };
  let mantled = false;
  let jumpPressed = false;
  for (let i = 0; i < 400; i++) {
    if (!jumpPressed && sim.player.pos.z < -195.6) {
      input.jumpPressed = true;
      jumpPressed = true;
    }
    input.jumpHeld = jumpPressed && sim.player.state === 'air';
    sim.step(input, DT);
    input.jumpPressed = false;
    if (sim.player.events.mantleStart) mantled = true;
    if (sim.player.physics.grounded && sim.player.pos.z < -200.5) break;
  }
  assert(mantled, 'ledge recovery should trigger on the climb');
  assert(sim.player.physics.grounded && Math.abs(sim.player.pos.y + 0.8) < 0.02, `should stand on the higher roof, got ${fmt(sim.player.pos)}`);
  console.log(`  climbed to ${fmt(sim.player.pos)}`);
});

test('respawn resets velocity and movement state', () => {
  const level = buildLevel();
  const sim = new RunSimulation(level);
  sim.player.respawn({ x: 7.5, y: -0.8, z: -160, yaw: 0 });
  const input = { ...idleInput(), forward: true, sprint: true };
  for (let i = 0; i < 40; i++) sim.step(input, DT);
  input.slidePressed = true;
  input.slideHeld = true;
  sim.step(input, DT);
  assert(sim.player.state === 'slide', 'should be sliding');
  assert(sim.player.speed > 5, 'should be moving');
  sim.respawn(true);
  near(sim.player.vel.x, 0, 1e-9, 'vel.x');
  near(sim.player.vel.y, 0, 1e-9, 'vel.y');
  near(sim.player.vel.z, 0, 1e-9, 'vel.z');
  assert(sim.player.state === 'ground', 'state reset');
  assert(sim.player.physics.height === STAND_HEIGHT, 'height reset');
  assert(sim.events.some((e) => e.type === 'respawn'), 'respawn event');
});

test('falling off the rooftops respawns at the latest checkpoint and the run continues', () => {
  const level = buildLevel();
  const sim = new RunSimulation(level);
  sim.checkpoints.current = 2;
  sim.player.respawn({ x: 0, y: -0.8, z: -160, yaw: 0 });
  // Run straight off the south edge of T7 (x=0 is far from the wall-run wall).
  const input = { ...idleInput(0), forward: true, sprint: true };
  let respawned = false;
  for (let i = 0; i < 1200 && !respawned; i++) {
    sim.step(input, DT);
    respawned = sim.events.some((e) => e.type === 'respawn');
  }
  assert(respawned, 'should have respawned after falling');
  const spawn = level.checkpoints[2].spawn;
  near(sim.player.pos.x, spawn.x, 0.01, 'respawn x');
  near(sim.player.pos.y, spawn.y + 0.02, 0.01, 'respawn y');
  near(sim.player.pos.z, spawn.z, 0.01, 'respawn z');
  assert(sim.respawnCount === 1, 'respawn counted');
});

test('checkpoints must be reached in order', () => {
  const level = buildLevel();
  const sim = new RunSimulation(level);
  const cp3 = level.checkpoints[3];
  sim.player.respawn({ x: cp3.spawn.x, y: cp3.spawn.y, z: cp3.spawn.z, yaw: 0 });
  sim.step(idleInput(), DT);
  assert(sim.checkpoints.current === -1, 'skipping ahead must not register');
});

test('frame-rate independence: fixed-step results do not depend on the render frame rate', () => {
  const level = buildLevel();
  const results: number[] = [];
  for (const fps of [30, 60, 144]) {
    const sim = new RunSimulation(level);
    const bot = new RouteBot(level.route);
    const frame = 1 / fps;
    let acc = 0;
    let frames = 0;
    while (frames < fps * 12 && !sim.finished) {
      acc += frame;
      let steps = 0;
      while (acc >= DT && steps < 8) {
        sim.step(bot.update(sim.player, DT), DT);
        acc -= DT;
        steps++;
      }
      frames++;
    }
    results.push(sim.player.pos.z);
  }
  const spread = Math.max(...results) - Math.min(...results);
  assert(spread < 0.5, `positions diverge across frame rates: ${results.map((r) => r.toFixed(2)).join(', ')}`);
  console.log(`  z after 12 s at 30/60/144 fps: ${results.map((r) => r.toFixed(2)).join(', ')}`);
});

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------
let failed = 0;
for (const t of tests) {
  try {
    t.fn();
    console.log(`PASS  ${t.name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${t.name}`);
    console.log(`      ${(e as Error).message}`);
  }
}
console.log(`\n${tests.length - failed}/${tests.length} tests passed`);
process.exit(failed ? 1 : 0);
