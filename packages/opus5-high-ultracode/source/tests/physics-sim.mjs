/**
 * ROOFTOP FLOW - head-less movement probe.
 *
 * Runs the real `PlayerController` against a synthetic flat `CollisionWorld`
 * and a stand-in `Input`, then prints the numbers the level design depends on:
 * flat sprint jump distance, jump apex height, time to top speed and slide
 * distance.
 *
 * Node 24 strips TypeScript types on the fly, so this runs with a plain:
 *     node tests/physics-sim.mjs
 * (On Node 22.6 - 22.17 add --experimental-strip-types.)
 */

import { CollisionWorld, DEFAULT_FLAGS, F_SOLID } from '../src/world/CollisionWorld.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import { FIXED_DT, SPRINT_SPEED } from '../src/core/Constants.ts';

/* ------------------------------------------------------------ stand-ins */

/** Minimal Input stand-in: only the held-state API the controller uses. */
class FakeInput {
  constructor() {
    this.down = new Set();
  }
  hold(...actions) {
    for (const a of actions) this.down.add(a);
  }
  release(...actions) {
    for (const a of actions) this.down.delete(a);
  }
  clear() {
    this.down.clear();
  }
  isDown(a) {
    return this.down.has(a);
  }
  wasPressed() {
    return false;
  }
  wasReleased() {
    return false;
  }
  consumePress() {
    return false;
  }
  takeMouseDelta() {
    return { dx: 0, dy: 0 };
  }
  endFrame() {}
}

const settings = {
  sensitivity: 0.0022,
  reduceMotion: false,
  audioEnabled: false,
  highQuality: true,
};

/** A long flat roof at y = 0, plus an optional pair of test obstacles. */
function makeWorld() {
  const w = new CollisionWorld();
  w.addBox(-20, -4, -40, 420, 0, 40, DEFAULT_FLAGS, 'roof');
  w.build();
  return w;
}

function makeRig() {
  const world = makeWorld();
  const input = new FakeInput();
  const player = new PlayerController(world, input, settings);
  player.respawn(0, 0.2, 0, 0); // yaw 0 = looking down +X
  return { world, input, player };
}

const step = (player, n = 1) => {
  for (let i = 0; i < n; i++) player.fixedUpdate(FIXED_DT);
};

const fmt = (v, d = 3) => v.toFixed(d);

/* ------------------------------------------------- 1. time to top speed */

function measureTimeToTopSpeed() {
  const { input, player } = makeRig();
  step(player, 30); // settle onto the roof
  input.hold('forward', 'sprint');
  let t = 0;
  let steps = 0;
  const target = SPRINT_SPEED * 0.99;
  while (player.state.speed < target && steps < 2000) {
    step(player);
    t += FIXED_DT;
    steps++;
  }
  return { time: t, speed: player.state.speed };
}

/* --------------------------------------------- 2. flat sprint jump arc */

function measureSprintJump() {
  const { input, player } = makeRig();
  const s = player.state;
  step(player, 30);
  input.hold('forward', 'sprint');
  // Reach top speed first.
  step(player, 120);
  const takeoffSpeed = s.speed;

  // Jump and hold the key for the full (floaty) rise.
  input.hold('jump');
  let launchX = s.position.x;
  let launchY = s.position.y;
  let apex = s.position.y;
  let airSteps = 0;
  let airborneSeen = false;

  for (let i = 0; i < 1000; i++) {
    step(player);
    if (!airborneSeen) {
      if (!s.grounded) {
        airborneSeen = true;
        // Position at the start of the step we left the ground on.
        launchX = s.prevPosition.x;
        launchY = s.prevPosition.y;
      } else {
        continue;
      }
    }
    airSteps++;
    if (s.position.y > apex) apex = s.position.y;
    if (s.grounded) break;
  }

  return {
    takeoffSpeed,
    distance: s.position.x - launchX,
    height: apex - launchY,
    airTime: airSteps * FIXED_DT,
  };
}

/* ----------------------------------------------------- 3. slide length */

function measureSlide() {
  const { input, player } = makeRig();
  const s = player.state;
  step(player, 30);
  input.hold('forward', 'sprint');
  step(player, 120);
  const entrySpeed = s.speed;

  input.hold('slide');
  const startX = s.position.x;
  let peak = entrySpeed;
  let steps = 0;
  // Keep holding the slide key; the slide ends on its own timer / exit speed.
  while (steps < 2000) {
    step(player);
    steps++;
    if (s.speed > peak) peak = s.speed;
    if (s.stance !== 'slide') break;
  }
  return {
    entrySpeed,
    peakSpeed: peak,
    distance: s.position.x - startX,
    time: steps * FIXED_DT,
    exitSpeed: s.speed,
  };
}

/* ------------------------------------------ 4. slide-jump (momentum chain) */

function measureSlideJump() {
  const { input, player } = makeRig();
  const s = player.state;
  step(player, 30);
  input.hold('forward', 'sprint');
  step(player, 120);
  input.hold('slide');
  step(player, 12); // let the boost land
  const speedAtJump = s.speed;
  input.release('slide');
  input.hold('jump');

  let launchX = s.position.x;
  let airborneSeen = false;
  let airSteps = 0;
  for (let i = 0; i < 1000; i++) {
    step(player);
    if (!airborneSeen) {
      if (!s.grounded) {
        airborneSeen = true;
        launchX = s.prevPosition.x;
      } else continue;
    }
    airSteps++;
    if (s.grounded) break;
  }
  return { speedAtJump, distance: s.position.x - launchX, airTime: airSteps * FIXED_DT };
}

/* --------------------------------------------------- 5. vault + mantle */

function measureVault() {
  const world = new CollisionWorld();
  world.addBox(-20, -4, -40, 420, 0, 40, DEFAULT_FLAGS, 'roof');
  // A 0.9 m tall, 0.8 m deep crate across the run line.
  world.addBox(14, 0, -3, 14.8, 0.9, 3, DEFAULT_FLAGS, 'crate');
  world.build();
  const input = new FakeInput();
  const player = new PlayerController(world, input, settings);
  player.respawn(0, 0.2, 0, 0);
  const s = player.state;
  step(player, 30);
  input.hold('forward', 'sprint');
  let vaulted = false;
  let exitSpeed = 0;
  for (let i = 0; i < 1200; i++) {
    step(player);
    if (s.events.vaultStart) vaulted = true;
    if (vaulted && s.mode !== 'vault') {
      exitSpeed = s.speed;
      break;
    }
  }
  return { vaulted, exitSpeed, x: s.position.x, y: s.position.y };
}

function measureMantle() {
  const world = new CollisionWorld();
  world.addBox(-20, -4, -40, 420, 0, 40, DEFAULT_FLAGS, 'roof');
  // A 2.0 m high platform the player runs into and climbs.
  world.addBox(20, 0, -8, 40, 2.0, 8, DEFAULT_FLAGS, 'ledge');
  world.build();
  const input = new FakeInput();
  const player = new PlayerController(world, input, settings);
  player.respawn(0, 0.2, 0, 0);
  const s = player.state;
  step(player, 30);
  input.hold('forward', 'sprint');
  let mantled = false;
  for (let i = 0; i < 1600; i++) {
    step(player);
    if (s.events.mantleStart) mantled = true;
    if (mantled && s.mode !== 'mantle') break;
  }
  return { mantled, y: s.position.y, grounded: s.grounded };
}

/* ------------------------------------------------------- 6. wall run */

function measureWallRun() {
  const world = new CollisionWorld();
  world.addBox(-20, -4, -40, 30, 0, 40, DEFAULT_FLAGS, 'roof-a');
  world.addBox(50, -4, -40, 420, 0, 40, DEFAULT_FLAGS, 'roof-b');
  // Wall along +Z side of the gap (player's left when running down +X).
  world.addBox(28, 0, 2.0, 54, 5, 3.0, F_SOLID | 2, 'wall');
  world.build();
  const input = new FakeInput();
  const player = new PlayerController(world, input, settings);
  player.respawn(0, 0.2, 1.4, 0);
  const s = player.state;
  step(player, 30);
  input.hold('forward', 'sprint');
  step(player, 200);
  input.hold('jump');
  let latched = false;
  let maxTime = 0;
  let endX = s.position.x;
  for (let i = 0; i < 1200; i++) {
    step(player);
    if (s.events.wallRunStart) latched = true;
    if (s.mode === 'wallrun') {
      maxTime = s.wallRunTime;
      endX = s.position.x;
    }
    if (latched && s.grounded) break;
  }
  return { latched, maxTime, endX, landedX: s.position.x, grounded: s.grounded };
}

/* ------------------------------------------------------------- report */

const top = measureTimeToTopSpeed();
const jump = measureSprintJump();
const slide = measureSlide();
const slideJump = measureSlideJump();
const vault = measureVault();
const mantle = measureMantle();
const wall = measureWallRun();

console.log('ROOFTOP FLOW - movement probe (' + (1 / FIXED_DT).toFixed(0) + ' Hz fixed step)');
console.log('-----------------------------------------------------------');
console.log('time to top speed      : ' + fmt(top.time) + ' s  (' + fmt(top.speed, 2) + ' m/s)');
console.log(
  'flat sprint jump       : ' +
    fmt(jump.distance) +
    ' m   (takeoff ' +
    fmt(jump.takeoffSpeed, 2) +
    ' m/s, air ' +
    fmt(jump.airTime) +
    ' s)',
);
console.log('max jump height        : ' + fmt(jump.height) + ' m');
console.log(
  'slide distance         : ' +
    fmt(slide.distance) +
    ' m   (entry ' +
    fmt(slide.entrySpeed, 2) +
    ' -> peak ' +
    fmt(slide.peakSpeed, 2) +
    ' -> exit ' +
    fmt(slide.exitSpeed, 2) +
    ' m/s over ' +
    fmt(slide.time) +
    ' s)',
);
console.log(
  'slide-jump distance    : ' +
    fmt(slideJump.distance) +
    ' m   (at ' +
    fmt(slideJump.speedAtJump, 2) +
    ' m/s)',
);
console.log(
  'vault                  : ' +
    (vault.vaulted ? 'ok' : 'FAILED') +
    '   (exit ' +
    fmt(vault.exitSpeed, 2) +
    ' m/s at x=' +
    fmt(vault.x, 2) +
    ', y=' +
    fmt(vault.y, 2) +
    ')',
);
console.log(
  'mantle 2.0 m ledge     : ' +
    (mantle.mantled ? 'ok' : 'FAILED') +
    '   (feet y=' +
    fmt(mantle.y, 2) +
    ', grounded=' +
    mantle.grounded +
    ')',
);
console.log(
  'wall run over 20 m gap : ' +
    (wall.latched ? 'ok' : 'FAILED') +
    '   (held ' +
    fmt(wall.maxTime) +
    ' s, left wall at x=' +
    fmt(wall.endX, 2) +
    ', landed x=' +
    fmt(wall.landedX, 2) +
    ')',
);
