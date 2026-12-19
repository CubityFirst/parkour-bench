/**
 * Route verification: proves with the REAL PlayerController, CollisionWorld
 * and CheckpointSystem that the level can be completed, that it stays
 * completable under imperfect play, and that its obstacles do what they are
 * meant to do (the wall-run gaps need the wall, the ducts need a slide, the
 * ledge needs a jump).
 *
 *   npx tsx tests/route.test.ts        this file only
 *   npm test                           everything
 */
import type { LevelBox, LevelLayout, TriggerBox } from '../src/core/types';
import { TUNING } from '../src/player/Tuning';
import { PlayerController } from '../src/player/PlayerController';
import { CheckpointSystem } from '../src/world/Checkpoints';
import { CollisionWorld } from '../src/world/CollisionWorld';
import {
  BRIDGE,
  COMBO_VAULT,
  LANES,
  LEDGE_HEIGHT,
  PLANK_4,
  PLANK_5,
  ROOFS,
  ROUTE_JUMPS,
  SLIDE_OBSTACLES,
  TUTORIAL_CURB,
  TUTORIAL_VAULT,
  WALL_RUN_TOWER_PREFIX,
  YAW_EAST,
  YAW_NORTH,
  YAW_SOUTH,
  buildLevelLayout,
} from '../src/world/LevelLayout';
import type { RouteLevelLayout, SlideObstacle } from '../src/world/LevelLayout';
import { buildRoute, runRoute, sectionTimes, triggerCentre } from './bot';
import type { RunOptions, RunResult } from './bot';
import { Sim, box, measureCapabilities, measureMaxGap } from './capabilities';
import { assert, assertBetween, assertEqual, assertGreater, assertLess, test } from './harness';

const layout: RouteLevelLayout = buildLevelLayout();
const world = new CollisionWorld(layout.boxes);
const R = TUNING.radius;

/** Target for the scripted (near-perfect) runner, from the level brief. */
const BOT_TIME_RANGE: readonly [number, number] = [45, 80];
const ROUTE_LENGTH_RANGE: readonly [number, number] = [400, 550];

function describeFalls(result: RunResult): string {
  if (result.falls.length === 0) return 'no falls';
  return result.falls
    .map((fall) => `t=${fall.time.toFixed(1)} s after checkpoint ${fall.checkpoint}${fall.note ? ` (${fall.note})` : ''}, last ground (${fall.lastGround.x.toFixed(1)}, ${fall.lastGround.z.toFixed(1)})`)
    .join('; ');
}

function assertFinished(result: RunResult, what: string): void {
  assertEqual(result.outcome, 'finished', `${what}: the run did not reach the finish - ${result.finalNote}; ${describeFalls(result)}`);
}

function assertNoFalls(result: RunResult, what: string): void {
  assertEqual(result.falls.length, 0, `${what}: ${describeFalls(result)}`);
}

/** Is a standing player box at (x, y, z) free of geometry? */
function standingBoxFree(x: number, y: number, z: number): boolean {
  return !world.overlapsBox(x - R, y + 0.01, z - R, x + R, y + TUNING.standHeight, z + R);
}

/** Is there solid ground right under the feet at (x, y, z)? */
function groundUnder(x: number, y: number, z: number): boolean {
  return world.overlapsBox(x - R, y - 0.05, z - R, x + R, y - 0.005, z + R);
}

let referenceRun: RunResult | null = null;
/** The clean run of the scripted runner from the level start (computed once). */
function reference(): RunResult {
  if (!referenceRun) referenceRun = runRoute(layout, { checkGeometry: true });
  return referenceRun;
}

// ---------------------------------------------------------------------------
// Layout sanity
// ---------------------------------------------------------------------------

test('layout: deterministic, well-formed boxes, everything inside the bounds', () => {
  assertEqual(JSON.stringify(buildLevelLayout()), JSON.stringify(layout), 'two builds must give identical data');
  assertBetween(layout.boxes.length, 150, 500, 'box count');
  const names = new Set<string>();
  const { min, max } = layout.bounds;
  for (const b of layout.boxes) {
    const label = b.name ?? '(unnamed)';
    assert(b.name && !names.has(b.name), `box names must be present and unique: ${label}`);
    names.add(b.name);
    for (let axis = 0; axis < 3; axis++) {
      assert(Number.isFinite(b.min[axis]!) && Number.isFinite(b.max[axis]!), `${label}: finite coordinates`);
      assertGreater(b.max[axis]! - b.min[axis]!, 0, `${label}: positive size on axis ${axis}`);
      assert(b.min[axis]! >= min[axis]! - 1e-6 && b.max[axis]! <= max[axis]! + 1e-6, `${label}: inside the level bounds on axis ${axis}`);
    }
    if (b.style === 'building') assertEqual(b.min[1], layout.streetY, `${label}: building bodies go down to the street`);
  }
  assertGreater(ROOFS.L5.top - layout.streetY, 90, 'the roofs are high above the street');
});

test('layout: every rooftop of the route sits on a building body that reaches the street', () => {
  const buildings = layout.boxes.filter((b) => b.style === 'building');
  for (const [name, roof] of Object.entries(ROOFS)) {
    const body = buildings.find(
      (b) =>
        b.min[0] <= roof.x0 + 0.5 &&
        b.max[0] >= roof.x1 - 0.5 &&
        b.min[2] <= roof.z0 + 0.5 &&
        b.max[2] >= roof.z1 - 0.5 &&
        b.max[1] <= roof.top &&
        b.max[1] >= roof.top - 1 &&
        b.min[1] === layout.streetY,
    );
    assert(body, `roof ${name} has no building body under it`);
    const slab = layout.boxes.find((b) => b.style === 'roof' && b.min[0] === roof.x0 && b.max[0] === roof.x1 && b.min[2] === roof.z0 && b.max[2] === roof.z1 && b.max[1] === roof.top);
    assert(slab, `roof ${name} has no roof slab`);
  }
});

test('layout: six sections, checkpoints in route order, sensible kill heights', () => {
  assertEqual(layout.checkpoints.length, 6, 'start + one checkpoint after each of sections 1-5');
  layout.checkpoints.forEach((checkpoint, i) => {
    assertEqual(checkpoint.index, i, 'checkpoint indices follow the route order');
    assertGreater(checkpoint.label.length, 0, 'checkpoint label');
  });
  assertEqual(layout.sectionKillY.length, layout.checkpoints.length);
  const lowestRoof = Math.min(...Object.values(ROOFS).map((roof) => roof.top));
  assertLess(layout.killY, lowestRoof - 5, 'the global kill height is below every roof');
  for (let i = 0; i < layout.sectionKillY.length; i++) {
    const kill = layout.sectionKillY[i]!;
    assert(kill >= layout.killY, 'section kill heights are never below the global one');
    if (i > 0) assert(kill <= layout.sectionKillY[i - 1]!, 'section kill heights never rise along the route (running back stays safe)');
    // The mantle reaches 2.25 m: nothing is recoverable 5 m below a roof.
    assertLess(kill, layout.checkpoints[i]!.spawn.position[1] - 5, `kill height of section ${i} is well below its spawn`);
  }
});

test('layout: checkpoint triggers cannot be bypassed and off-route roofs cannot be reached', () => {
  // Every checkpoint trigger spans its roof from edge to edge across the route,
  // so nobody can enter the next section without activating it (the per-section
  // kill heights rely on that).
  const roofs = Object.values(ROOFS);
  for (const checkpoint of layout.checkpoints) {
    const [x, y, z] = checkpoint.spawn.position;
    const roof = roofs.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && Math.abs(r.top - y) < 0.01);
    assert(roof, `checkpoint ${checkpoint.index}: the spawn is not on a route roof`);
    const t = checkpoint.trigger;
    const spansX = t.min[0] <= roof.x0 && t.max[0] >= roof.x1;
    const spansZ = t.min[2] <= roof.z0 && t.max[2] >= roof.z1;
    assert(spansX || spansZ, `checkpoint ${checkpoint.index}: the trigger does not span its roof`);
    assert(t.min[1] < roof.top && t.max[1] > roof.top + TUNING.standHeight, `checkpoint ${checkpoint.index}: the trigger covers a standing player`);
  }

  // Off-route roofs: too high, too far, or below the kill height. The reach
  // used here is a generous upper bound: the slide speed cap for the whole
  // flight, coyote time, a full jump and a ledge grab at the last moment.
  const fallGravity = TUNING.gravity * TUNING.fallGravityScale;
  const apex = (TUNING.jumpSpeed * TUNING.jumpSpeed) / (2 * TUNING.gravity);
  const maxClimb = apex + TUNING.mantleMaxHeight;
  const minKill = Math.min(...layout.sectionKillY);
  for (const b of layout.boxes) {
    if (b.style !== 'roof' || !b.name || !/^(tower-|wallrun-tower-)/.test(b.name)) continue;
    const top = b.max[1];
    if (top < minKill) continue;
    for (const [name, roof] of Object.entries(ROOFS)) {
      const rise = top - roof.top;
      if (rise > maxClimb + 0.3) continue;
      const gapX = Math.max(b.min[0] - roof.x1, roof.x0 - b.max[0], 0);
      const gapZ = Math.max(b.min[2] - roof.z1, roof.z0 - b.max[2], 0);
      const gap = Math.hypot(gapX, gapZ);
      const airTime = TUNING.coyoteTime + TUNING.jumpSpeed / TUNING.gravity + Math.sqrt((2 * Math.max(0, apex - rise + TUNING.mantleMaxHeight)) / fallGravity);
      const reach = TUNING.slideMaxSpeed * airTime + 1;
      assertGreater(gap, reach, `${b.name} (top ${top}) could be reached from roof ${name}: gap ${gap.toFixed(1)} m, rise ${rise.toFixed(1)} m`);
    }
  }
});

test('layout: no shortcut skips part of the route', () => {
  // Roofs in route order with the checkpoint that is active while standing on them.
  const order: [string, number][] = [
    ['A', 0], ['B', 1], ['C', 1], ['D', 1], ['E', 1], ['F', 1], ['G', 3], ['H', 4], ['I', 4], ['J', 4], ['K', 5],
    ['L1', 5], ['L2', 5], ['L3', 5], ['L4', 5], ['L5', 5],
  ];
  assertEqual(order.length, Object.keys(ROOFS).length, 'every route roof is listed');
  const fallGravity = TUNING.gravity * TUNING.fallGravityScale;
  const apex = (TUNING.jumpSpeed * TUNING.jumpSpeed) / (2 * TUNING.gravity);
  for (let i = 0; i < order.length; i++) {
    for (let j = i + 2; j < order.length; j++) {
      const [fromName, section] = order[i]!;
      const [toName] = order[j]!;
      const from = ROOFS[fromName as keyof typeof ROOFS];
      const to = ROOFS[toName as keyof typeof ROOFS];
      const rise = to.top - from.top;
      if (rise > apex + TUNING.mantleMaxHeight + 0.3) continue;
      // Killed on the way down: the landing roof is below the kill height of the section the runner is in.
      if (to.top < layout.sectionKillY[section]!) continue;
      const gap = Math.hypot(Math.max(to.x0 - from.x1, from.x0 - to.x1, 0), Math.max(to.z0 - from.z1, from.z0 - to.z1, 0));
      // Generous upper bound of a plain jump: slide speed cap, coyote time, ledge grab at the last moment.
      const airTime = TUNING.coyoteTime + TUNING.jumpSpeed / TUNING.gravity + Math.sqrt((2 * Math.max(0, apex - rise + TUNING.mantleMaxHeight)) / fallGravity);
      const reach = TUNING.slideMaxSpeed * airTime + 1;
      assertGreater(gap, reach, `roof ${toName} could be reached straight from roof ${fromName}: gap ${gap.toFixed(1)} m, rise ${rise.toFixed(1)} m`);
    }
  }
});

test('layout: hint texts use [KEY] notation and cover every control', () => {
  const all = layout.hints.map((hint) => hint.text).join(' | ');
  for (const key of ['[W]', '[A]', '[S]', '[D]', '[MOUSE]', '[SHIFT]', '[SPACE]', '[CTRL]', '[C]', '[E]', '[R]']) {
    assert(all.includes(key), `no hint mentions ${key}`);
  }
  assert(/wall-run/i.test(all), 'a hint explains the wall run');
  for (const hint of layout.hints) assertLess(hint.text.length, 80, `hint too long: ${hint.text}`);
});

// ---------------------------------------------------------------------------
// Spawns
// ---------------------------------------------------------------------------

test('spawns: every checkpoint spawn is free of geometry, on the ground, with clear space ahead', () => {
  for (const checkpoint of layout.checkpoints) {
    const [x, y, z] = checkpoint.spawn.position;
    const what = `checkpoint ${checkpoint.index} (${checkpoint.label})`;
    assert(standingBoxFree(x, y, z), `${what}: the spawn is inside geometry`);
    assert(groundUnder(x, y, z), `${what}: no ground under the spawn`);
    assertGreater(y, layout.sectionKillY[checkpoint.index]! + 5, `${what}: spawn far above the kill height`);
    // A couple of metres of free, walkable floor in the facing direction.
    const forwardX = -Math.sin(checkpoint.spawn.yaw);
    const forwardZ = -Math.cos(checkpoint.spawn.yaw);
    for (let d = 0.25; d <= 3; d += 0.25) {
      assert(standingBoxFree(x + forwardX * d, y, z + forwardZ * d), `${what}: blocked ${d} m ahead of the spawn`);
      assert(groundUnder(x + forwardX * d, y, z + forwardZ * d), `${what}: no floor ${d} m ahead of the spawn`);
    }
    // And a little room around it (the wall-run spawn stands on the lane beside the wall).
    for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]] as const) {
      assert(standingBoxFree(x + dx, y, z + dz), `${what}: no elbow room around the spawn`);
    }
    // The real controller agrees: it starts standing on the ground, and stays put.
    const player = new PlayerController(world);
    player.respawn(checkpoint.spawn);
    assertEqual(player.snapshot.state, 'ground', `${what}: respawn does not start grounded`);
    const idle = { moveX: 0, moveZ: 0, sprint: false, jumpHeld: false, jumpPressed: false, slideHeld: false, slidePressed: false, interactPressed: false, yaw: checkpoint.spawn.yaw, pitch: 0 };
    for (let i = 0; i < 60; i++) player.step(1 / 120, idle);
    assertLess(Math.hypot(player.snapshot.position.x - x, player.snapshot.position.z - z), 0.01, `${what}: the player drifts after spawning`);
    assertEqual(player.snapshot.state, 'ground', `${what}: not standing after half a second`);
    // The spawn is inside its own trigger (respawning never loses the checkpoint).
    const t = checkpoint.trigger;
    assert(x >= t.min[0] && x <= t.max[0] && z >= t.min[2] && z <= t.max[2] && y >= t.min[1] && y <= t.max[1], `${what}: the spawn is outside its trigger`);
  }
  // Spawns face along the route: towards the first waypoint of their section.
  const route = buildRoute();
  for (const checkpoint of layout.checkpoints) {
    const first = route.waypoints[route.sectionStart[checkpoint.index]!]!;
    const [x, , z] = checkpoint.spawn.position;
    const length = Math.hypot(first.x - x, first.z - z);
    const facing = ((first.x - x) * -Math.sin(checkpoint.spawn.yaw) + (first.z - z) * -Math.cos(checkpoint.spawn.yaw)) / length;
    assertGreater(facing, 0.7, `checkpoint ${checkpoint.index}: the spawn does not face along the route`);
  }
});

// ---------------------------------------------------------------------------
// The reference run
// ---------------------------------------------------------------------------

test('route: the scripted runner completes the level with zero falls inside the target time', () => {
  const run = reference();
  assertFinished(run, 'reference run');
  assertNoFalls(run, 'reference run');
  assertEqual(run.checkpointOrder.join(','), '0,1,2,3,4,5', 'every checkpoint is passed, in order');
  assertBetween(run.time, BOT_TIME_RANGE[0], BOT_TIME_RANGE[1], 'time of the scripted runner (s)');
  assertBetween(run.distance, ROUTE_LENGTH_RANGE[0], ROUTE_LENGTH_RANGE[1], 'route length (m)');
  assertEqual(run.insideGeometrySteps, 0, 'the runner was never inside geometry');
  assertEqual(run.depenetrations, 0, 'the physics safety net never fired');

  // The moves the level is built around all happened, and nothing else did:
  // no accidental wall run, mantle or vault anywhere on the intended line.
  assertEqual(run.eventCounts.vaultStart ?? 0, 2, 'vaults (tutorial wall, combination barrier)');
  assertEqual(run.eventCounts.mantleStart ?? 0, 1, 'mantles (the climbable ledge)');
  assertEqual(run.eventCounts.wallrunStart ?? 0, 2, 'wall runs (section 4 and section 5)');
  assertGreater(run.eventCounts.slideStart ?? 0, 4, 'slides (tutorial duct, three duct sets, combination duct)');
  assertGreater(run.eventCounts.jump ?? 0, 13, 'jumps');
  assertEqual(run.eventCounts.respawn ?? 0, 0, 'respawns');

  const split = sectionTimes(run);
  const labels = layout.checkpoints.map((checkpoint) => checkpoint.label);
  console.log(`        reference run: ${run.time.toFixed(2)} s over ${run.distance.toFixed(0)} m (top speed ${run.maxSpeed.toFixed(1)} m/s)`);
  split.forEach((seconds, i) => {
    console.log(`          section ${i + 1} ${labels[i]!.padEnd(20)} ${seconds.toFixed(2)} s`);
  });
  for (const seconds of split) assertGreater(seconds, 2, 'every section takes a while');
});

test('route: every hint zone, every checkpoint trigger and the finish are entered by the route', () => {
  const run = reference();
  run.hintZonesEntered.forEach((entered, i) => {
    assert(entered, `hint zone ${i} ("${layout.hints[i]!.text}") is never entered`);
  });
  // Where zones are entered the checkpoint system reports their text (zones do not hide each other).
  for (const hint of layout.hints) assert(run.hintTexts.has(hint.text), `hint "${hint.text}" is never shown`);
  run.checkpointTimes.forEach((time, i) => {
    assert(Number.isFinite(time), `checkpoint ${i} is never triggered`);
  });
  // Checkpoints come in order and a good while apart.
  for (let i = 1; i < run.checkpointTimes.length; i++) assertGreater(run.checkpointTimes[i]!, run.checkpointTimes[i - 1]! + 2);
});

test('route: completes from every checkpoint spawn (respawn and continue)', () => {
  for (const checkpoint of layout.checkpoints) {
    const run = runRoute(layout, { startCheckpoint: checkpoint.index, checkGeometry: true });
    const what = `run from checkpoint ${checkpoint.index} (${checkpoint.label})`;
    assertFinished(run, what);
    assertNoFalls(run, what);
    const expected = layout.checkpoints.filter((c) => c.index >= checkpoint.index).map((c) => c.index).join(',');
    assertEqual(run.checkpointOrder.join(','), expected, `${what}: checkpoints passed`);
    assertEqual(run.insideGeometrySteps, 0, `${what}: inside geometry`);
  }
});

// ---------------------------------------------------------------------------
// Robustness: imperfect play
// ---------------------------------------------------------------------------

interface Variant {
  name: string;
  options: RunOptions;
  /** Plain variants must not fall at all; the rougher ones only have to finish. */
  mayFall: boolean;
}

const VARIANTS: Variant[] = [
  { name: 'jumps 0.4 m early', options: { jumpEarly: 0.5 }, mayFall: false },
  { name: 'jumps 0.8 m early', options: { jumpEarly: 0.9 }, mayFall: false },
  { name: 'jumps at the very edge', options: { jumpEarly: 0 }, mayFall: false },
  { name: 'line 0.6 m to the left', options: { lateralOffset: 0.6 }, mayFall: false },
  { name: 'line 0.6 m to the right', options: { lateralOffset: -0.6 }, mayFall: false },
  { name: 'never jumps off a wall', options: { wallJump: 'never' }, mayFall: false },
  { name: 'jumps off walls 3 m early', options: { wallJump: 'early' }, mayFall: false },
  // The reference runner looks straight along the wall (wallSteer 0). Headings, lateral
  // positions and take-off timings at the two wall runs are covered by tests/human.test.ts.
  { name: 'turns into the wall once airborne (0.3 rad)', options: { wallSteer: 0.3 }, mayFall: false },
  { name: 'slow runner (0.25 s reactions)', options: { reactionDelay: 0.25 }, mayFall: true },
  { name: 'sloppy: early jumps, off line, 0.15 s reactions', options: { jumpEarly: 0.5, lateralOffset: 0.6, reactionDelay: 0.15 }, mayFall: true },
  { name: 'sloppy the other way', options: { jumpEarly: 0.4, lateralOffset: -0.5, reactionDelay: 0.15, wallJump: 'never' }, mayFall: true },
];

test('robustness: the route still completes under imperfect play', () => {
  for (const variant of VARIANTS) {
    const run = runRoute(layout, { ...variant.options, checkGeometry: true });
    assertFinished(run, variant.name);
    assertEqual(run.checkpointOrder.join(','), '0,1,2,3,4,5', `${variant.name}: checkpoints passed`);
    assertEqual(run.insideGeometrySteps, 0, `${variant.name}: inside geometry`);
    if (!variant.mayFall) assertNoFalls(run, variant.name);
    assertLess(run.falls.length, 4, `${variant.name}: too many falls - ${describeFalls(run)}`);
    assertLess(run.time, 120, `${variant.name}: time`);
    console.log(`        ${variant.name.padEnd(48)} ${run.time.toFixed(2)} s, ${run.falls.length === 0 ? 'no falls' : `${run.falls.length} fall(s): ${describeFalls(run)}`}`);
  }
});

/** Small deterministic random source for the fuzz test. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test('robustness: random button mashing all over the level never breaks the simulation', () => {
  // A player who runs anywhere, turns at random and presses everything. They
  // fall a lot; the point is that they are always put back, never end up
  // inside geometry, and never leave the world.
  let steps = 0;
  let falls = 0;
  for (const checkpoint of layout.checkpoints) {
    for (let seed = 1; seed <= 3; seed++) {
      const random = seededRandom(checkpoint.index * 97 + seed);
      const player = new PlayerController(world);
      const system = new CheckpointSystem(layout);
      for (const earlier of layout.checkpoints) {
        if (earlier.index > 0 && earlier.index <= checkpoint.index) system.update(triggerCentre(earlier.trigger), TUNING.standHeight);
      }
      player.respawn(system.respawnPoint);
      const snap = player.snapshot;
      const input = { moveX: 0, moveZ: 1, sprint: true, jumpHeld: false, jumpPressed: false, slideHeld: false, slidePressed: false, interactPressed: false, yaw: system.respawnPoint.yaw, pitch: 0 };
      let turn = 0;
      for (let i = 0; i < 120 * 30; i++) {
        if (i % 30 === 0) {
          turn = (random() - 0.5) * 3;
          input.moveX = random() < 0.3 ? Math.round(random() * 2 - 1) : 0;
          input.moveZ = random() < 0.9 ? 1 : -1;
          input.sprint = random() < 0.85;
        }
        input.yaw += turn / 120;
        input.jumpPressed = random() < 0.012;
        input.jumpHeld = input.jumpPressed || (input.jumpHeld && random() < 0.97);
        input.slidePressed = random() < 0.008;
        input.slideHeld = input.slidePressed || (input.slideHeld && random() < 0.98);
        input.interactPressed = random() < 0.02;
        player.step(1 / 120, input);
        steps++;
        const p = snap.position;
        assert(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z), 'position is finite');
        if (snap.state !== 'vault' && snap.state !== 'mantle') {
          const r = R - 0.005;
          assert(
            !world.overlapsBox(p.x - r, p.y + 0.005, p.z - r, p.x + r, p.y + snap.height - 0.005, p.z + r),
            `inside geometry at (${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}) in state ${snap.state}`,
          );
        }
        const update = system.update(p, snap.height);
        if (update.fell) {
          falls++;
          player.respawn(system.respawnPoint);
          assertEqual(snap.state, 'ground', 'respawn puts the player on the ground');
        }
        assertGreater(p.y, layout.killY - 1, 'the player never gets far below the kill height');
      }
      assertEqual(player.depenetrationCount, 0, 'the physics safety net never fired');
    }
  }
  console.log(`        ${steps} random steps, ${falls} falls, all recovered`);
});

// ---------------------------------------------------------------------------
// Jumps: designed against the measured capabilities
// ---------------------------------------------------------------------------

test('jumps: every plain jump leaves a real margin against the measured sprint jump', () => {
  for (const jump of ROUTE_JUMPS) {
    if (jump.kind !== 'plain') continue;
    const reach = measureMaxGap(jump.rise, false);
    const share = jump.gap / reach;
    const limit = jump.name.includes('tutorial') ? 0.55 : 0.8;
    assertLess(share, limit, `${jump.name}: gap ${jump.gap.toFixed(1)} m is ${(share * 100).toFixed(0)} % of the clean sprint-jump limit ${reach.toFixed(2)} m`);
    assertGreater(jump.gap, 2.5, `${jump.name}: a gap that needs a jump`);
    assertGreater(jump.landingRoom, 11, `${jump.name}: landing room`);
  }
});

test('jumps: the climbable ledge needs jump + mantle (E from the ground does not reach it)', () => {
  const capabilities = measureCapabilities();
  assertGreater(LEDGE_HEIGHT, capabilities.highestLedgeInteract + 0.2, 'the ledge is above what E reaches from the ground');
  assertLess(LEDGE_HEIGHT, capabilities.highestLedgeJumpMantle * 0.8, 'the ledge is comfortably inside jump + mantle reach');

  const spawn = [ROOFS.F.x0 - 0.6, ROOFS.E.top, LANES.east] as const;
  // E alone: nothing happens.
  const withInteract = new Sim(layout.boxes, { spawn, yaw: YAW_EAST });
  withInteract.input.moveZ = 1;
  withInteract.run(0.3);
  withInteract.press('interact');
  withInteract.run(1.5);
  assert(!withInteract.has('mantleStart') && withInteract.standsAt(ROOFS.E.top), 'E alone must not climb the ledge');
  // A standing jump against the wall: pulled up onto F.
  const withJump = new Sim(layout.boxes, { spawn, yaw: YAW_EAST });
  withJump.input.moveZ = 1;
  withJump.run(0.3);
  withJump.press('jump');
  assert(withJump.runUntil((sim) => sim.standsAt(ROOFS.F.top), 3), 'jump + mantle must reach the top of the ledge');
  assert(withJump.has('mantleStart'), 'the ledge is climbed with a mantle');
});

// ---------------------------------------------------------------------------
// Wall-run gaps
// ---------------------------------------------------------------------------

/**
 * Tries every plain (no wall run) technique the tests know against a gap:
 * sprint jumps with overhang and coyote time, and slide-hop chains from many
 * starting points (they reach the slide speed cap), ending in a slide off the
 * edge + coyote jump, with the ledge grab allowed to save the landing.
 * Returns the name of the first technique that gets across, or null.
 */
function plainTechniqueThatCrosses(gap: number, rise: number): string | null {
  const runway = 62;
  const boxes = [box(-runway, -20, -3, 0, 0, 3), box(gap, -20, -3, gap + 40, rise, 3)];
  const crosses = (play: (sim: Sim) => void): boolean => {
    const sim = new Sim(boxes, { spawn: [-runway + 1, 0, 0] });
    play(sim);
    sim.runUntil((s) => (s.snap.grounded && s.snap.position.x > 1) || s.snap.position.y < rise - 4, 8);
    return sim.snap.grounded && sim.snap.position.x > gap - 0.31;
  };
  for (const late of [0, 0.15, 0.29]) {
    for (const coyote of [0, 0.05, 0.11]) {
      const works = crosses((sim) => {
        sim.holdSprint();
        sim.runUntil((s) => s.snap.position.x >= late || !s.snap.grounded, 20);
        if (coyote > 0) {
          sim.runUntil((s) => !s.snap.grounded, 1);
          sim.run(coyote);
        }
        sim.press('jump');
      });
      if (works) return `sprint jump (${late} m of overhang, ${coyote} s of coyote time)`;
    }
  }
  for (let start = -56; start <= -0.3; start += 0.5) {
    for (const coyote of [0.06, 0.11]) {
      for (const finalSlideFrom of [1.5, 3, 5]) {
        for (const tap of [false, true]) {
          const works = crosses((sim) => {
            sim.holdSprint();
            sim.runUntil((s) => s.snap.position.x >= start, 20);
            sim.press('slide');
            // Hop out of every slide until the last few metres, then slide off the edge.
            sim.runUntil((s) => {
              const x = s.snap.position.x;
              if (s.snap.state === 'slide' && x < -finalSlideFrom) {
                s.press('jump');
                if (tap) {
                  s.step();
                  s.release('jump');
                }
              }
              return x > 0.3 || (!s.snap.grounded && x > -0.31 && s.snap.position.y <= 0.001);
            }, 20);
            sim.run(coyote);
            sim.press('jump');
            sim.release('slide');
          });
          if (works) return `slide-hop chain from ${start} m (${coyote} s coyote, last slide ${finalSlideFrom} m, ${tap ? 'short' : 'full'} hops)`;
        }
      }
    }
  }
  return null;
}

test('wall run: the gaps cannot be crossed by any plain jump, but are comfortable with a wall run', () => {
  const capabilities = measureCapabilities();
  const wallJumps = ROUTE_JUMPS.filter((jump) => jump.kind === 'wallrun');
  assertEqual(wallJumps.length, 2, 'two wall-run gaps (sections 4 and 5)');
  const checked = new Map<string, string | null>();
  for (const jump of wallJumps) {
    // Far beyond the measured plain jumps...
    assertGreater(jump.gap, capabilities.gapFlatMantle * 1.5, `${jump.name}: clearly wider than a sprint jump with ledge grab`);
    assertGreater(jump.gap, capabilities.gapExpert + 2.5, `${jump.name}: clearly wider than the best measured plain trick`);
    // ...and no trick crosses a gap even 1 m narrower, landing height included.
    const key = `${jump.gap}/${jump.rise}`;
    if (!checked.has(key)) checked.set(key, plainTechniqueThatCrosses(jump.gap - 1, jump.rise));
    assertEqual(checked.get(key) ?? null, null, `${jump.name}: a gap 1 m narrower can be crossed without the wall`);
    // Well inside what one wall run (no wall jump) crosses.
    assertLess(jump.gap, capabilities.wallRunGapNoJump * 0.85, `${jump.name}: gap against the measured wall-run-only gap ${capabilities.wallRunGapNoJump.toFixed(2)} m`);
    assertGreater(jump.landingRoom, 15, `${jump.name}: landing room`);
  }
});

test('wall run: without the walls the scripted runner falls into both gaps', () => {
  const withoutWalls = layout.boxes.filter((b) => !(b.name ?? '').startsWith(WALL_RUN_TOWER_PREFIX));
  assertLess(withoutWalls.length, layout.boxes.length, 'the wall towers were removed');
  for (const startCheckpoint of [3, 4]) {
    for (const jumpEarly of [0, 0.1, 0.3]) {
      const run = runRoute(layout, { boxes: withoutWalls, startCheckpoint, untilCheckpoint: startCheckpoint + 1, maxFalls: 1, maxTime: 40, jumpEarly });
      assertEqual(run.outcome, 'gaveUp', `from checkpoint ${startCheckpoint} without the wall: ${run.finalNote}`);
      assertEqual(run.eventCounts.wallrunStart ?? 0, 0, 'no wall run without a wall');
    }
    // With the wall, the same run gets across.
    const withWall = runRoute(layout, { startCheckpoint, untilCheckpoint: startCheckpoint + 1, maxFalls: 1, maxTime: 40 });
    assertEqual(withWall.outcome, 'reached', `from checkpoint ${startCheckpoint} with the wall`);
    assertEqual(withWall.eventCounts.wallrunStart ?? 0, 1, 'one wall run');
  }
});

test('wall run: forgiving take-off and wall-jump timing; walls on opposite sides', () => {
  // Section 4 has the wall on the left, section 5 on the right.
  const sides: number[] = [];
  runRoute(layout, {
    startCheckpoint: 3,
    untilCheckpoint: 5,
    onStep: (_snap, events) => {
      for (const event of events) if (event.type === 'wallrunStart') sides.push(event.side);
    },
  });
  assertEqual(sides.join(','), '-1,1', 'wall sides of the two wall runs');

  for (const [startCheckpoint, wallIndex] of [[3, 0], [4, 1]] as const) {
    // Taking off up to 2 m early (even before the end of the plank) still works without a wall jump.
    for (const jumpEarly of [0.5, 1, 2]) {
      const run = runRoute(layout, { startCheckpoint, untilCheckpoint: startCheckpoint + 1, maxFalls: 1, maxTime: 40, jumpEarly, wallJump: 'never' });
      assertEqual(run.outcome, 'reached', `checkpoint ${startCheckpoint}: take-off ${jumpEarly} m early - ${run.finalNote}`);
    }
    // Jumping off the wall anywhere in the last 6 m before the landing roof works.
    for (const lead of [0, 3, 6, 9.5]) {
      const route = buildRoute();
      route.waypoints.filter((waypoint) => waypoint.wall)[wallIndex]!.wallJumpAt = lead;
      const run = runRoute(layout, { startCheckpoint, untilCheckpoint: startCheckpoint + 1, maxFalls: 1, maxTime: 40, route });
      assertEqual(run.outcome, 'reached', `checkpoint ${startCheckpoint}: wall jump ${lead} m before the landing waypoint - ${run.finalNote}`);
    }
  }
});

// ---------------------------------------------------------------------------
// Slide obstacles
// ---------------------------------------------------------------------------

interface Heading {
  yaw: number;
  /** Unit travel direction. */
  dx: number;
  dz: number;
}

function headingOf(obstacle: SlideObstacle): Heading {
  if (obstacle.travel === 'x') return { yaw: YAW_EAST, dx: 1, dz: 0 };
  if (obstacle.travel === 'z') return { yaw: YAW_SOUTH, dx: 0, dz: 1 };
  return { yaw: YAW_NORTH, dx: 0, dz: -1 };
}

/** Distance travelled past the near face of a duct (negative: still in front of it). */
function progressPast(obstacle: SlideObstacle, x: number, z: number): number {
  if (obstacle.travel === 'x') return x - obstacle.from;
  if (obstacle.travel === 'z') return z - obstacle.from;
  return obstacle.to - z;
}

test('slide: every duct blocks a standing runner on every lane, whatever they try', () => {
  const capabilities = measureCapabilities();
  for (const obstacle of SLIDE_OBSTACLES) {
    assertGreater(obstacle.clearance, capabilities.lowestSlideClearance + 0.1, `${obstacle.name}: comfortable for a slide`);
    assertLess(obstacle.clearance, capabilities.lowestWalkClearance - 0.4, `${obstacle.name}: clearly too low to walk under`);
    const heading = headingOf(obstacle);
    const roof = obstacle.roof;
    const depth = obstacle.to - obstacle.from;
    const acrossFrom = obstacle.travel === 'x' ? roof.z0 : roof.x0;
    const acrossTo = obstacle.travel === 'x' ? roof.z1 : roof.x1;
    let lanesTested = 0;
    for (let across = acrossFrom + 0.35; across <= acrossTo - 0.35; across += 0.45) {
      // Start a little in front of the duct, wherever a standing body fits.
      let spawn: [number, number, number] | null = null;
      for (const back of [2.5, 1.4, 0.75]) {
        const along = obstacle.travel === '-z' ? obstacle.to + back : obstacle.from - back;
        const x = obstacle.travel === 'x' ? along : across;
        const z = obstacle.travel === 'x' ? across : along;
        if (standingBoxFree(x, roof.top, z) && groundUnder(x, roof.top, z)) {
          spawn = [x, roof.top, z];
          break;
        }
      }
      if (!spawn) continue;
      lanesTested++;
      const attempts: [string, (sim: Sim) => void][] = [
        ['sprinting into it', () => undefined],
        ['jumping at it', (sim) => {
          if (sim.steps % 40 === 0) sim.press('jump');
          if (sim.steps % 40 === 30) sim.release('jump');
        }],
        ['pressing E at it', (sim) => {
          if (sim.steps % 12 === 0) sim.press('interact');
        }],
        ['jumping and pressing E', (sim) => {
          if (sim.steps % 50 === 0) sim.press('jump');
          if (sim.steps % 7 === 0) sim.press('interact');
        }],
      ];
      for (const [what, act] of attempts) {
        const sim = new Sim(layout.boxes, { spawn, yaw: heading.yaw });
        sim.holdSprint();
        let furthest = -Infinity;
        sim.run(2.5, (s) => {
          act(s);
          furthest = Math.max(furthest, progressPast(obstacle, s.snap.position.x, s.snap.position.z));
        });
        assertLess(furthest, R + 0.01, `${obstacle.name}, lane ${across.toFixed(2)}: a standing runner got ${furthest.toFixed(2)} m into the duct by ${what}`);
        assert(!sim.has('slideStart'), 'the standing runner never slid');
      }
    }
    assertGreater(lanesTested, 10, `${obstacle.name}: lanes tested`);

    // On the route's lane a slide goes straight through (a crouch-walk does too, slowly).
    const laneSpawnBack = 0.75;
    const along = obstacle.travel === '-z' ? obstacle.to + laneSpawnBack : obstacle.from - laneSpawnBack;
    const laneSpawn: [number, number, number] = obstacle.travel === 'x' ? [along, roof.top, obstacle.lane] : [obstacle.lane, roof.top, along];
    assert(standingBoxFree(...laneSpawn), `${obstacle.name}: the route lane in front of the duct is blocked`);
    const crouch = new Sim(layout.boxes, { spawn: laneSpawn, yaw: heading.yaw });
    crouch.input.moveZ = 1;
    crouch.press('slide');
    const through = crouch.runUntil((s) => progressPast(obstacle, s.snap.position.x, s.snap.position.z) > depth + R + 0.05, 6);
    assert(through, `${obstacle.name}: holding the slide key must get a runner through even without a run-up`);
    crouch.release('slide');
    crouch.run(1.2);
    assertEqual(crouch.snap.state, 'ground', `${obstacle.name}: the runner stands up again behind the duct`);
  }
});

test('slide: the ducts cannot be bypassed and nothing on a duct can be climbed or wall-run', () => {
  for (const obstacle of SLIDE_OBSTACLES) {
    const parts = layout.boxes.filter((b) => (b.name ?? '').startsWith(`${obstacle.name}:`));
    assertGreater(parts.length, 1, `${obstacle.name}: duct pieces and posts`);
    for (const part of parts) assert(part.noClimb === true && part.noWallRun === true, `${part.name}: must be noClimb and noWallRun`);
    // The duct pieces together span the roof from edge to edge.
    const roof = obstacle.roof;
    const alongX = obstacle.travel === 'x';
    const ducts = parts.filter((b) => b.style === 'vent');
    const spanFrom = Math.min(...ducts.map((b) => (alongX ? b.min[2] : b.min[0])));
    const spanTo = Math.max(...ducts.map((b) => (alongX ? b.max[2] : b.max[0])));
    assertEqual(spanFrom, alongX ? roof.z0 : roof.x0, `${obstacle.name}: reaches one roof edge`);
    assertEqual(spanTo, alongX ? roof.z1 : roof.x1, `${obstacle.name}: reaches the other roof edge`);
    // Too tall to jump over.
    const top = Math.max(...ducts.map((b) => b.max[1])) - roof.top;
    assertGreater(top, measureCapabilities().jumpApexHeld + 0.4, `${obstacle.name}: top above the jump apex`);
  }
});

// ---------------------------------------------------------------------------
// Low obstacles and the bridge
// ---------------------------------------------------------------------------

test('obstacles: the low obstacles are inside the vault band and the bridge is a narrow beam', () => {
  const capabilities = measureCapabilities();
  for (const [name, obstacle] of [['tutorial curb', TUTORIAL_CURB], ['tutorial vault', TUTORIAL_VAULT], ['combination vault', COMBO_VAULT]] as const) {
    assertGreater(obstacle.height, capabilities.vaultMinHeight + 0.05, `${name}: needs a vault or a hop (not a step)`);
    assertLess(obstacle.height, capabilities.vaultMaxHeight - 0.2, `${name}: low enough to vault`);
    assertLess(obstacle.height, capabilities.jumpApexHeld - 0.2, `${name}: can also be jumped`);
    assertLess(obstacle.to - obstacle.from, capabilities.vaultMaxDepth - 0.5, `${name}: shallow enough to vault over`);
  }
  assertBetween(BRIDGE.x1 - BRIDGE.x0, 1.2, 2, 'bridge width');
  assertGreater(BRIDGE.z1 - BRIDGE.z0, 8, 'bridge length');
  assertBetween(PLANK_4.z1 - PLANK_4.z0, 1, 1.6, 'take-off plank width (section 4)');
  assertBetween(PLANK_5.x1 - PLANK_5.x0, 1, 1.6, 'take-off plank width (section 5)');
});

// ---------------------------------------------------------------------------
// CheckpointSystem
// ---------------------------------------------------------------------------

function centreFeet(trigger: TriggerBox): { x: number; y: number; z: number } {
  return triggerCentre(trigger);
}

test('checkpoints: activation only moves forward, finish fires once, reset starts over', () => {
  const system = new CheckpointSystem(layout);
  const height = TUNING.standHeight;
  assertEqual(system.activeIndex, 0);
  assertEqual(system.respawnPoint, layout.checkpoints[0]!.spawn);

  // Standing at the start: nothing new, the first hint shows.
  const start = layout.checkpoints[0]!.spawn.position;
  let update = system.update({ x: start[0], y: start[1], z: start[2] }, height);
  assertEqual(update.reached, null);
  assert(!update.finished && !update.fell);
  assert(update.hint !== null && update.hint.includes('[W]'), 'the movement hint shows at the start');

  // Entering checkpoint 2 directly activates it (and reports it exactly once).
  update = system.update(centreFeet(layout.checkpoints[2]!.trigger), height);
  assertEqual(update.reached, layout.checkpoints[2]!);
  assertEqual(system.activeIndex, 2);
  assertEqual(system.respawnPoint, layout.checkpoints[2]!.spawn);
  update = system.update(centreFeet(layout.checkpoints[2]!.trigger), height);
  assertEqual(update.reached, null, 'a checkpoint is reported only on the step it is entered');

  // Running back into earlier triggers changes nothing.
  for (const earlier of [0, 1]) {
    update = system.update(centreFeet(layout.checkpoints[earlier]!.trigger), height);
    assertEqual(update.reached, null);
    assertEqual(system.activeIndex, 2, 'old checkpoints never re-activate');
  }

  // The finish fires on the step it is entered, once.
  update = system.update(centreFeet(layout.checkpoints[5]!.trigger), height);
  assertEqual(update.reached, layout.checkpoints[5]!, 'checkpoints may be skipped forwards');
  update = system.update(centreFeet(layout.finish), height);
  assert(update.finished, 'finish on entering the trigger');
  assert(system.finished);
  update = system.update(centreFeet(layout.finish), height);
  assert(!update.finished, 'finish is reported once');

  system.reset();
  assertEqual(system.activeIndex, 0);
  assert(!system.finished);
  assertEqual(system.respawnPoint, layout.checkpoints[0]!.spawn);
  system.update(centreFeet(layout.checkpoints[5]!.trigger), height);
  update = system.update(centreFeet(layout.finish), height);
  assert(update.finished, 'after a reset the finish can fire again');
});

test('checkpoints: falling is reported below the kill height of the active section', () => {
  const system = new CheckpointSystem(layout);
  const height = TUNING.standHeight;
  const spawn = layout.checkpoints[0]!.spawn.position;
  const killAtStart = layout.sectionKillY[0]!;
  assertEqual(system.killHeight, killAtStart);
  assert(!system.update({ x: spawn[0], y: killAtStart + 0.01, z: spawn[2] }, height).fell, 'just above the kill height');
  const fallen = system.update({ x: spawn[0], y: killAtStart - 0.01, z: spawn[2] }, height);
  assert(fallen.fell, 'just below the kill height');
  assertEqual(fallen.reached, null);
  assertEqual(fallen.hint, null, 'a falling runner gets no hint');

  // A fall respawns quickly: from any roof of a section the kill height is under a 1.2 s drop.
  for (const checkpoint of layout.checkpoints) {
    const drop = checkpoint.spawn.position[1] - layout.sectionKillY[checkpoint.index]!;
    const seconds = Math.sqrt((2 * drop) / (TUNING.gravity * TUNING.fallGravityScale));
    assertLess(seconds, 1.2, `checkpoint ${checkpoint.index}: fall time from the spawn height to the kill height`);
  }

  // Later sections use their own (lower) kill height; the global floor always applies.
  system.update(centreFeet(layout.checkpoints[5]!.trigger), height);
  assertEqual(system.killHeight, layout.sectionKillY[5]!);
  assert(system.update({ x: 0, y: layout.killY - 1, z: 0 }, height).fell, 'below the global kill height');

  // A plain LevelLayout (no per-section data) falls back to killY.
  const plain: LevelLayout = { ...layout };
  delete (plain as { sectionKillY?: unknown }).sectionKillY;
  const basic = new CheckpointSystem(plain);
  assertEqual(basic.killHeight, layout.killY);
  assert(!basic.update({ x: spawn[0], y: layout.killY + 0.5, z: spawn[2] }, height).fell);
  assert(basic.update({ x: spawn[0], y: layout.killY - 0.5, z: spawn[2] }, height).fell);
});

test('checkpoints: triggers use the whole player box and overlapping checkpoints pick the furthest', () => {
  const trigger = (x0: number, x1: number): TriggerBox => ({ min: [x0, 0, -2], max: [x1, 3, 2] });
  const floor: LevelBox = { min: [-50, -1, -5], max: [50, 0, 5], mat: 'white', style: 'roof' };
  const small: LevelLayout = {
    name: 'test',
    boxes: [floor],
    decor: [],
    checkpoints: [
      // Deliberately listed out of order: the system sorts by index.
      { index: 2, label: 'C', trigger: trigger(11, 20), spawn: { position: [15, 0, 0], yaw: 0 } },
      { index: 0, label: 'A', trigger: trigger(-5, 5), spawn: { position: [0, 0, 0], yaw: 0 } },
      { index: 1, label: 'B', trigger: trigger(10, 20), spawn: { position: [12, 0, 0], yaw: 0 } },
    ],
    finish: trigger(30, 32),
    hints: [
      { trigger: trigger(-5, 5), text: 'first' },
      { trigger: trigger(4, 8), text: 'second' },
    ],
    killY: -10,
    bounds: { min: [-50, -20, -5], max: [50, 20, 5] },
    streetY: -20,
  };
  const system = new CheckpointSystem(small);
  assertEqual(system.activeIndex, 0);
  assertEqual(system.respawnPoint.position[0], 0);
  // Feet centre 0.25 m outside trigger B: the box (half width 0.3) already touches it.
  let update = system.update({ x: 9.75, y: 0, z: 0 }, 1.8);
  assertEqual(update.reached?.index, 1, 'the box edge is enough to trigger');
  // Where hints overlap, the first in the list wins; outside all of them there is none.
  assertEqual(system.update({ x: 4.5, y: 0, z: 0 }, 1.8).hint, 'first');
  assertEqual(system.update({ x: 7, y: 0, z: 0 }, 1.8).hint, 'second');
  assertEqual(system.update({ x: 25, y: 0, z: 0 }, 1.8).hint, null);
  // A sliding (low) box under a raised trigger does not touch it; a standing one does.
  const raised = new CheckpointSystem({ ...small, finish: { min: [30, 1.2, -2], max: [32, 3, 2] } });
  assert(!raised.update({ x: 31, y: 0, z: 0 }, 0.9).finished, 'low box under a raised trigger');
  assert(raised.update({ x: 31, y: 0, z: 0 }, 1.8).finished, 'standing box reaches it');
  // Entering B and C at once activates C (the furthest), and B is never reported afterwards.
  const both = new CheckpointSystem(small);
  update = both.update({ x: 15, y: 0, z: 0 }, 1.8);
  assertEqual(update.reached?.index, 2);
  assertEqual(both.activeIndex, 2);
  assertEqual(both.update({ x: 10.2, y: 0, z: 0 }, 1.8).reached, null);
  assertEqual(both.respawnPoint.position[0], 15);
});
