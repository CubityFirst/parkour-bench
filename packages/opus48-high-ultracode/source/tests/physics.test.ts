/**
 * Headless physics / collision / completability harness.
 *
 * Runs entirely in Node (no DOM, no WebGL) against the pure gameplay modules.
 * Bundled with esbuild and executed by `node`. Satisfies the testing
 * constraint: no real input, no desktop focus, no browser required.
 */
import * as THREE from 'three';
import { CONFIG } from '../src/config';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { Level } from '../src/world/Level';
import { FirstPersonCamera } from '../src/player/FirstPersonCamera';
import { PlayerController } from '../src/player/PlayerController';
import type { InputState } from '../src/types';

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name} ${detail}`);
  }
}

function emptyInput(over: Partial<InputState> = {}): InputState {
  return {
    forward: false, back: false, left: false, right: false,
    jump: false, jumpPressed: false, sprint: false,
    slide: false, slidePressed: false, interact: false, interactPressed: false,
    ...over,
  };
}

function makeWorld() {
  const collision = new CollisionWorld();
  const level = new Level(collision);
  const cam = new FirstPersonCamera(1.6);
  const player = new PlayerController(cam, collision);
  return { collision, level, cam, player };
}

/** Put a freshly-placed player into a clean grounded state (public fields). */
function ground(player: PlayerController): void {
  player.onGround = true;
  player.state = 'ground';
  player.wallSide = null;
  player.currentHeight = CONFIG.STAND_HEIGHT;
}

// Face +X (forward = +X) → yaw = -PI/2. Used throughout.
const YAW_X = -Math.PI / 2;

function step(player: PlayerController, input: InputState, ticks: number, clearEdgesAfterFirst = true): void {
  for (let i = 0; i < ticks; i++) {
    const inp = i === 0 || !clearEdgesAfterFirst
      ? input
      : { ...input, jumpPressed: false, slidePressed: false, interactPressed: false };
    player.fixedUpdate(inp, CONFIG.FIXED_DT);
  }
}

// --------------------------------------------------------------- tests

function testSpawnStable() {
  console.log('Spawn stability:');
  const { level, player } = makeWorld();
  player.respawn(level.spawn.position, level.spawn.yaw);
  const y0 = player.position.y;
  step(player, emptyInput(), 240);
  check('stays grounded after 2s idle', player.onGround, `onGround=${player.onGround}`);
  check('does not fall through floor', Math.abs(player.position.y - y0) < 0.2, `dy=${(player.position.y - y0).toFixed(3)}`);
  check('does not drift horizontally when idle', Math.abs(player.position.x - level.spawn.position.x) < 0.1);
}

function testNoFallThroughHighSpeed() {
  console.log('No tunnel (vertical, high speed):');
  const { player, cam } = makeWorld();
  cam.setInitialYaw(YAW_X);
  player.position.set(10, 60, 0); // above P1 (top 40)
  player.prevPosition.copy(player.position);
  player.velocity.set(0, -200, 0);
  player.onGround = false;
  player.state = 'air';
  // One big-ish tick plus settle.
  player.fixedUpdate(emptyInput(), 0.05);
  step(player, emptyInput(), 20);
  check('lands on P1 roof, no tunnel', player.position.y > 39.5 && player.position.y < 41, `y=${player.position.y.toFixed(2)}`);
}

function testWallNoTunnel() {
  console.log('No tunnel (horizontal into wall-run wall):');
  const { player, cam } = makeWorld();
  cam.setInitialYaw(0);
  // Wall-run wall at S4 occupies z∈[3.5,5.5], x∈[168,184], y∈[2,46].
  player.position.set(176, 40, 0);
  player.prevPosition.copy(player.position);
  player.velocity.set(0, 0, 300); // slam +z toward wall face at z=3.5
  player.onGround = false;
  player.state = 'air';
  player.fixedUpdate(emptyInput(), 0.1); // disp ~30m in one frame
  check('blocked by wall, no tunnel', player.position.z < 3.6, `z=${player.position.z.toFixed(2)}`);
}

function testWalkIntoWallBlocked() {
  console.log('Walls are solid:');
  const { player, cam } = makeWorld();
  cam.setInitialYaw(0); // forward = -Z
  player.position.set(176, 37.05, 0);
  player.prevPosition.copy(player.position);
  ground(player);
  // Walk +z into the wall at z=3.5 by holding "back" (forward=-Z so back=+Z).
  step(player, emptyInput({ back: true }), 120);
  check('cannot pass through wall', player.position.z < 3.3, `z=${player.position.z.toFixed(2)}`);
}

interface GapSpec { name: string; x: number; z: number; topY: number; expectX: number; expectY: number; }

function testGap(spec: GapSpec) {
  const { player, cam } = makeWorld();
  cam.setInitialYaw(YAW_X);
  player.position.set(spec.x, spec.topY + 0.05, spec.z);
  player.prevPosition.copy(player.position);
  ground(player);
  // Pre-load sprint momentum so the jump has range.
  player.velocity.set(CONFIG.SPRINT_SPEED, 0, 0);
  // Hold forward+sprint; jump on tick 0, hold jump for height for 10 ticks.
  let landedX = -Infinity;
  let landedY = 0;
  let grounded = false;
  for (let i = 0; i < 160; i++) {
    const input = emptyInput({
      forward: true,
      sprint: true,
      jump: i < 10,
      jumpPressed: i === 0,
    });
    player.fixedUpdate(input, CONFIG.FIXED_DT);
    if (i > 14 && player.onGround && player.velocity.y === 0) {
      landedX = player.position.x;
      landedY = player.position.y;
      grounded = true;
      break;
    }
  }
  check(
    `${spec.name}: crosses gap and lands`,
    grounded && landedX > spec.expectX && Math.abs(landedY - spec.expectY) < 0.6,
    `landedX=${landedX.toFixed(2)} landedY=${landedY.toFixed(2)} (need x>${spec.expectX}, y≈${spec.expectY})`,
  );
}

function testGaps() {
  console.log('Gap jump reachability:');
  const gaps: GapSpec[] = [
    { name: 'P1→P2 (4m)', x: 39.5, z: 0, topY: 40, expectX: 44, expectY: 40 },
    { name: 'P2→P3 (5m,-2)', x: 59.5, z: 0, topY: 40, expectX: 65, expectY: 38 },
    { name: 'P3→P4 (5m,-1)', x: 79.5, z: 0, topY: 38, expectX: 85, expectY: 37 },
    { name: 'P4→P5 (4m)', x: 101.5, z: 0, topY: 37, expectX: 106, expectY: 37 },
    { name: 'P5→P6 (4m)', x: 149.5, z: 2, topY: 37, expectX: 154, expectY: 37 },
    { name: 'P10→P11 (4m,-1)', x: 269.5, z: 1, topY: 37, expectX: 274, expectY: 36 },
    { name: 'P11→P12 (4m,-1)', x: 285.5, z: 0, topY: 36, expectX: 290, expectY: 35 },
    { name: 'P12→P13 (4m,-1)', x: 301.5, z: 0, topY: 35, expectX: 306, expectY: 34 },
  ];
  for (const g of gaps) testGap(g);
}

function testWallRun() {
  console.log('Wall-run attach + cross:');
  const { player, cam } = makeWorld();
  cam.setInitialYaw(YAW_X); // forward +X
  // Just off P6's edge, hugging the wall (face z=3.5).
  player.position.set(167.5, 39, 2.7);
  player.prevPosition.copy(player.position);
  player.velocity.set(CONFIG.SPRINT_SPEED, 1, 0);
  player.onGround = false;
  player.state = 'air';

  let attached = false;
  let maxX = player.position.x;
  for (let i = 0; i < 260; i++) {
    const input = emptyInput({ forward: true, sprint: true });
    player.fixedUpdate(input, CONFIG.FIXED_DT);
    if (player.state === 'wallrun') attached = true;
    maxX = Math.max(maxX, player.position.x);
    if (player.onGround && player.position.x > 184) break;
  }
  check('attaches to wall', attached);
  check('wall-run carries player across the 16m gap', maxX > 184, `maxX=${maxX.toFixed(2)}`);
}

function testSlide() {
  console.log('Slide clearance:');
  // Standing into the slide bar at x≈118 (underside 38.2) is blocked.
  {
    const { player, cam } = makeWorld();
    cam.setInitialYaw(YAW_X);
    player.position.set(114, 37.05, 0);
    player.prevPosition.copy(player.position);
    ground(player);
    player.velocity.set(CONFIG.WALK_SPEED, 0, 0);
    step(player, emptyInput({ forward: true }), 120);
    check('standing is blocked by the beam', player.position.x < 117.6, `x=${player.position.x.toFixed(2)}`);
  }
  // Sliding passes under.
  {
    const { player, cam } = makeWorld();
    cam.setInitialYaw(YAW_X);
    player.position.set(114, 37.05, 0);
    player.prevPosition.copy(player.position);
    ground(player);
    player.velocity.set(13, 0, 0);
    let maxX = 114;
    for (let i = 0; i < 90; i++) {
      const input = emptyInput({ forward: true, slide: true, slidePressed: i === 0 });
      player.fixedUpdate(input, CONFIG.FIXED_DT);
      maxX = Math.max(maxX, player.position.x);
    }
    check('sliding clears the beam', maxX > 119, `maxX=${maxX.toFixed(2)}`);
  }
}

function testVault() {
  console.log('Vault:');
  const { player, cam } = makeWorld();
  cam.setInitialYaw(YAW_X);
  // Red duct on P1 at x∈[21,23], top 41.
  player.position.set(19, 40.05, 0);
  player.prevPosition.copy(player.position);
  ground(player);
  player.velocity.set(CONFIG.WALK_SPEED, 0, 0);
  let crossed = false;
  for (let i = 0; i < 120; i++) {
    // Press E whenever the duct is within reach (simulates a player tapping E).
    const near = player.position.x > 19.2 && player.position.x < 22;
    const input = emptyInput({ forward: true, interact: near, interactPressed: near });
    player.fixedUpdate(input, CONFIG.FIXED_DT);
    if (player.position.x > 23.5 && player.onGround) {
      crossed = true;
      break;
    }
  }
  check('vaults over the red duct', crossed, `x=${player.position.x.toFixed(2)}`);
}

function testSlideStandup() {
  console.log('Slide stand-up (no permanent crouch):');
  const { player, cam } = makeWorld();
  cam.setInitialYaw(YAW_X);
  // Simulate the "ended a slide while under a beam" state: crouched, grounded,
  // positioned just before a beam (x118) with no headroom yet.
  player.position.set(116.5, 37.0, 0);
  player.prevPosition.copy(player.position);
  ground(player);
  player.currentHeight = CONFIG.SLIDE_HEIGHT; // stuck crouched
  player.velocity.set(CONFIG.WALK_SPEED, 0, 0);
  // Walk forward out from under the beam (no slide input).
  step(player, emptyInput({ forward: true }), 90);
  check(
    'stands back up once clear of the beam',
    Math.abs(player.currentHeight - CONFIG.STAND_HEIGHT) < 1e-6,
    `height=${player.currentHeight.toFixed(2)} x=${player.position.x.toFixed(2)}`,
  );
}

function testCenterlineWallApproach() {
  console.log('Centerline wall-run approach (no pre-challenge trap):');
  // A player on the CP2 centerline (z=0) jumping straight off P5 must land on
  // the widened P6 ledge, not fall into the gap.
  testGap({ name: 'P5→P6 centerline (z=0)', x: 149.5, z: 0, topY: 37, expectX: 154, expectY: 37 });
}

function testRespawnResets() {
  console.log('Respawn resets state:');
  const { level, player } = makeWorld();
  player.position.set(5, 80, 0);
  player.velocity.set(20, -40, 10);
  player.state = 'wallrun';
  player.respawn(level.spawn.position, level.spawn.yaw);
  check('velocity zeroed', player.velocity.lengthSq() === 0);
  check('state reset to ground', player.state === 'ground');
  check('position at checkpoint', player.position.distanceTo(level.spawn.position) < 0.01);
}

// Run all.
console.log('\n=== ROOFTOP FLOW physics harness ===\n');
testSpawnStable();
testNoFallThroughHighSpeed();
testWallNoTunnel();
testWalkIntoWallBlocked();
testGaps();
testWallRun();
testSlide();
testSlideStandup();
testVault();
testCenterlineWallApproach();
testRespawnResets();

console.log(`\n=== ${passed} passed, ${failed} failed ===\n`);
void THREE;
if (failed > 0) process.exit(1);
