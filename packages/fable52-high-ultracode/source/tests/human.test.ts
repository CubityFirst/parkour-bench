/**
 * How the level plays for a HUMAN: not the scripted runner with its exact
 * lines and frame-perfect presses, but somebody who runs roughly along the
 * lane, looks straight ahead and presses the keys early, late, twice or not
 * at all.
 *
 * Everything here runs on the real layout with the real player controller:
 *   - both wall runs: a grid of lateral position x heading x take-off timing,
 *     with and without a second press of SPACE,
 *   - wall runs happen on the two red stretches and nowhere else,
 *   - vault prompt timing, the vault window, the roof edges,
 *   - the slide ducts cannot be passed over the top,
 *   - the camera path of a vault, a slide and a ledge catch.
 *
 *   npx tsx tests/human.test.ts
 */
import { FIXED_DT } from '../src/core/constants';
import type { LevelBox } from '../src/core/types';
import { TUNING } from '../src/player/Tuning';
import { CollisionWorld } from '../src/world/CollisionWorld';
import {
  COMBO_VAULT,
  LANES,
  PLANK_4,
  PLANK_5,
  ROOFS,
  SLIDE_OBSTACLES,
  TUTORIAL_VAULT,
  WALL_RUN_4,
  WALL_RUN_5,
  WALL_RUN_TOWER_PREFIX,
  YAW_EAST,
  YAW_NORTH,
  YAW_SOUTH,
  YAW_WEST,
  buildLevelLayout,
  type RoofRect,
} from '../src/world/LevelLayout';
import { Sim, box } from './capabilities';
import { assert, assertBetween, assertEqual, assertGreater, assertLess, test } from './harness';

const layout = buildLevelLayout();
/** One collision world for every run in this file (it is never modified). */
const world = new CollisionWorld(layout.boxes);
const R = TUNING.radius;
const DEG = Math.PI / 180;

function standingBoxFree(x: number, y: number, z: number): boolean {
  return !world.overlapsBox(x - R, y + 0.01, z - R, x + R, y + TUNING.standHeight, z + R);
}

function groundUnder(x: number, y: number, z: number): boolean {
  return world.overlapsBox(x - R, y - 0.05, z - R, x + R, y - 0.005, z + R);
}

/** Names of the events of a run, footsteps left out (for failure messages). */
function story(sim: Sim): string {
  return sim.events
    .filter((event) => event.type !== 'footstep')
    .map((event) => (event.type === 'jump' ? `jump:${event.kind}` : event.type))
    .join(',');
}

function onRoof(sim: Sim, roof: RoofRect): boolean {
  const p = sim.snap.position;
  return (
    sim.snap.grounded &&
    Math.abs(p.y - roof.top) < 0.05 &&
    p.x >= roof.x0 - R - 0.01 &&
    p.x <= roof.x1 + R + 0.01 &&
    p.z >= roof.z0 - R - 0.01 &&
    p.z <= roof.z1 + R + 0.01
  );
}

// ---------------------------------------------------------------------------
// Wall runs: a human at the two take-offs
// ---------------------------------------------------------------------------

/** One attempt at a wall-run gap by a runner who never steers. */
interface Crossing {
  wall: 4 | 5;
  /** Distance of the body's centre from the wall where the (straight) run-up crosses the end of the plank. */
  lateral: number;
  /** Heading relative to the wall, in degrees. Positive = turned towards the wall. */
  yawDeg: number;
  /** Where SPACE goes down, in metres past the end of the plank (negative = before it). null = never. */
  jumpAt: number | null;
  /** Instead of `jumpAt`: SPACE this long after the feet left the plank (a late press). */
  lateMs?: number;
  /** How long SPACE stays down. Default 0.25 s. */
  hold?: number;
  /** A second press of SPACE this long after the wall run began. */
  second?: number;
  /** Default true. */
  sprint?: boolean;
}

interface CrossingResult {
  /** Standing on the landing roof. */
  ok: boolean;
  wallRuns: number;
  /** Position along the travel axis (relative to the end of the plank) where the wall run began. */
  attachedAt: number;
  wallJumped: boolean;
  /** Needed a ledge grab to get onto the landing roof. */
  grabbed: boolean;
  /** How far past the edge of the landing roof the runner touched down. */
  landedPast: number;
  note: string;
}

const WALL_GEOMETRY = {
  4: { alongX: true, end: PLANK_4.x1, wallAt: ROOFS.G.z0, from: ROOFS.G, to: ROOFS.H, yaw: YAW_EAST, turnToWall: 1, earliest: -13.5 },
  5: { alongX: false, end: PLANK_5.z1, wallAt: ROOFS.I.x0, from: ROOFS.I, to: ROOFS.J, yaw: YAW_SOUTH, turnToWall: -1, earliest: -11.9 },
} as const;

/** The player's box fits between the wall and the parapet next to the plank's opening up to here. */
const LATERAL_MIN = R + 0.01;
const LATERAL_MAX = 1.38;

function describeCrossing(c: Crossing): string {
  const when = c.lateMs !== undefined ? `SPACE ${c.lateMs} ms after leaving the plank` : c.jumpAt === null ? 'no SPACE' : `SPACE at ${c.jumpAt} m`;
  return `wall ${c.wall}, ${c.lateral} m from the wall, ${c.yawDeg} deg, ${when}${c.hold !== undefined ? `, held ${c.hold} s` : ''}${c.second !== undefined ? `, again ${c.second} s into the run` : ''}${c.sprint === false ? ', walking' : ''}`;
}

function cross(c: Crossing): CrossingResult {
  const g = WALL_GEOMETRY[c.wall];
  const yaw = g.yaw + g.turnToWall * c.yawDeg * DEG;
  // The run-up is a straight line that crosses the end of the plank at `lateral`;
  // it starts 5 m before the take-off (far enough to be at full speed).
  const a0 = Math.max(Math.min(c.jumpAt ?? 0, 0) - 5, g.earliest);
  const lateral0 = Math.min(LATERAL_MAX, Math.max(LATERAL_MIN, c.lateral + Math.tan(c.yawDeg * DEG) * -a0));
  const spawn: [number, number, number] = g.alongX
    ? [g.end + a0, g.from.top, g.wallAt + lateral0]
    : [g.wallAt + lateral0, g.from.top, g.end + a0];
  const sim = new Sim(world, { spawn, yaw });
  sim.input.moveZ = 1;
  sim.input.sprint = c.sprint !== false;
  const hold = c.hold ?? 0.25;
  const result: CrossingResult = { ok: false, wallRuns: 0, attachedAt: NaN, wallJumped: false, grabbed: false, landedPast: NaN, note: '' };
  let jumped = false;
  let leftAt = -1;
  let attachTime = -1;
  let secondDone = false;
  let releaseAt = Infinity;
  const along = (): number => (g.alongX ? sim.snap.position.x : sim.snap.position.z) - g.end;
  for (let i = 0; i < 8 / FIXED_DT; i++) {
    const a = along();
    const speedAlong = g.alongX ? sim.snap.velocity.x : sim.snap.velocity.z;
    let press = false;
    if (!jumped && c.lateMs === undefined && c.jumpAt !== null && a + speedAlong * FIXED_DT >= c.jumpAt) press = jumped = true;
    if (!jumped && c.lateMs !== undefined && leftAt >= 0 && sim.time - leftAt >= c.lateMs / 1000) press = jumped = true;
    if (c.second !== undefined && attachTime >= 0 && !secondDone && sim.time - attachTime >= c.second) press = secondDone = true;
    if (press) {
      sim.press('jump');
      releaseAt = sim.time + hold;
    }
    if (sim.input.jumpHeld && !press && sim.time >= releaseAt) sim.release('jump');
    sim.step();
    for (const event of sim.stepEvents) {
      if (event.type === 'wallrunStart') {
        result.wallRuns++;
        if (attachTime < 0) {
          attachTime = sim.time;
          result.attachedAt = along();
        }
      } else if (event.type === 'jump' && event.kind === 'wall') result.wallJumped = true;
      else if (event.type === 'mantleStart') result.grabbed = true;
    }
    if (leftAt < 0 && !sim.snap.grounded && along() > -0.5) leftAt = sim.time;
    if (onRoof(sim, g.to)) {
      result.ok = true;
      result.landedPast = (g.alongX ? sim.snap.position.x - g.to.x0 : sim.snap.position.z - g.to.z0);
      result.note = story(sim);
      return result;
    }
    if (sim.snap.position.y < g.to.top - 6) {
      result.note = `fell at ${along().toFixed(1)} m past the plank [${story(sim)}]`;
      return result;
    }
  }
  result.note = `stuck at (${sim.snap.position.x.toFixed(1)}, ${sim.snap.position.y.toFixed(1)}, ${sim.snap.position.z.toFixed(1)}) ${sim.snap.state} [${story(sim)}]`;
  return result;
}

const GRID_LATERALS = [0.35, 0.5, 0.65, 0.8, 0.95, 1.1, 1.25, 1.35];
const GRID_YAWS = [-6, -4, -2, 0, 2, 4, 6];
/** From an early hop 8 m before the end of the plank (4 m before the plank even starts) to the last centimetres of coyote time. */
const GRID_JUMPS: (number | null)[] = [-8, -7, -6, -5.5, -5, -4.5, -4, -3.5, -3, -2.5, -2, -1.5, -1, -0.6, -0.3, -0.1, 0, 0.15, null];
/** SPACE pressed only after running off the end of the plank. */
const GRID_LATE_MS = [30, 80, 150, 250];

test('wall run: sprint along the wall and jump - any lateral position, heading and take-off timing reaches the far roof', () => {
  for (const wall of [4, 5] as const) {
    let total = 0;
    let passed = 0;
    const failures: string[] = [];
    const straightFailures: string[] = [];
    let earliestAttach = Infinity;
    let grabs = 0;
    for (const lateral of GRID_LATERALS) {
      for (const yawDeg of GRID_YAWS) {
        const cases: Crossing[] = [
          ...GRID_JUMPS.map((jumpAt) => ({ wall, lateral, yawDeg, jumpAt })),
          ...GRID_LATE_MS.map((lateMs) => ({ wall, lateral, yawDeg, jumpAt: null, lateMs })),
        ];
        for (const c of cases) {
          const r = cross(c);
          total++;
          const good = r.ok && r.wallRuns >= 1;
          if (good) passed++;
          else {
            failures.push(`${describeCrossing(c)}: ${r.note}`);
            if (Math.abs(yawDeg) <= 4) straightFailures.push(`${describeCrossing(c)}: ${r.note}`);
          }
          if (r.grabbed) grabs++;
          if (r.wallRuns > 0) earliestAttach = Math.min(earliestAttach, r.attachedAt);
        }
      }
    }
    console.log(`        wall ${wall}: ${passed}/${total} crossings${failures.length > 0 ? ` (the ${failures.length} failures: 6 degrees away from the wall, leaving the lane before the plank)` : ''}`);
    // Up to 4 degrees off the wall's direction (0.3 m of drift over the plank) everything works...
    assertEqual(straightFailures.length, 0, `wall ${wall}: looking (almost) straight ahead must always work:\n${straightFailures.slice(0, 8).join('\n')}`);
    // ...and at 6 degrees only a runner who leaves the lane sideways before the plank is lost.
    assertGreater(passed / total, 0.99, `wall ${wall}: ${passed}/${total} crossings succeed:\n${failures.slice(0, 12).join('\n')}`);
    assertEqual(grabs, 0, `wall ${wall}: every crossing lands on its feet`);
    // The run never begins on the approach: only where the wall is red.
    assertGreater(earliestAttach, 0, `wall ${wall}: a wall run began before the end of the plank`);
  }
});

test('wall run: tapping, holding or never pressing SPACE, sprinting or walking - every style crosses', () => {
  const failures: string[] = [];
  let total = 0;
  for (const wall of [4, 5] as const) {
    for (const lateral of [0.4, 0.8, 1.2]) {
      for (const yawDeg of [-3, 0, 3]) {
        const cases: Crossing[] = [];
        for (const jumpAt of [-5, -2.5, -1, -0.3, 0]) {
          cases.push({ wall, lateral, yawDeg, jumpAt, hold: FIXED_DT }); // the shortest tap
          cases.push({ wall, lateral, yawDeg, jumpAt, hold: 30 }); // SPACE never released
        }
        // Walking (no SHIFT): slower, shorter jumps.
        for (const jumpAt of [-2, -1, -0.3, 0, null]) cases.push({ wall, lateral, yawDeg, jumpAt, sprint: false });
        for (const lateMs of [50, 150]) cases.push({ wall, lateral, yawDeg, jumpAt: null, lateMs, sprint: false });
        for (const c of cases) {
          const r = cross(c);
          total++;
          if (!r.ok || r.wallRuns < 1) failures.push(`${describeCrossing(c)}: ${r.note}`);
        }
      }
    }
  }
  assertEqual(failures.length, 0, `${failures.length} of ${total} crossings failed:\n${failures.slice(0, 12).join('\n')}`);
});

test('wall run: a second press of SPACE at any moment of the run still reaches the far roof', () => {
  const failures: string[] = [];
  let total = 0;
  let wallJumps = 0;
  let lateWallJumps = 0;
  let lateTotal = 0;
  for (const wall of [4, 5] as const) {
    for (const lateral of [0.4, 0.8, 1.2]) {
      for (const jumpAt of [-3, -0.3, null]) {
        for (let second = 0.02; second <= 1.75; second += 0.07) {
          for (const hold of [FIXED_DT, 0.25]) {
            const c: Crossing = { wall, lateral, yawDeg: 0, jumpAt, second: Math.round(second * 100) / 100, hold };
            const r = cross(c);
            total++;
            if (!r.ok) failures.push(`${describeCrossing(c)}: ${r.note}`);
            if (r.wallJumped) wallJumps++;
            // Near the far roof the press is a real wall jump (it lands there).
            if (jumpAt === -0.3 && second >= 1.15 && second <= 1.4) {
              lateTotal++;
              if (r.wallJumped) lateWallJumps++;
            }
          }
        }
      }
    }
  }
  assertEqual(failures.length, 0, `${failures.length} of ${total} second presses were fatal:\n${failures.slice(0, 12).join('\n')}`);
  assertGreater(wallJumps, total * 0.2, 'the wall jump still exists where it leads somewhere');
  assertEqual(lateWallJumps, lateTotal, 'a press over the last metres before the far roof jumps off the wall');
});

test('wall run: the far roof is reached with room to spare, not on the last centimetre', () => {
  let shortest = Infinity;
  let what = '';
  for (const wall of [4, 5] as const) {
    for (const lateral of [0.35, 0.8, 1.35]) {
      for (const jumpAt of [-1, -0.3, 0, null]) {
        for (const sprint of [true, false]) {
          const c: Crossing = { wall, lateral, yawDeg: 0, jumpAt, sprint };
          const r = cross(c);
          assert(r.ok && !r.grabbed, `${describeCrossing(c)}: ${r.note}`);
          if (r.landedPast < shortest) {
            shortest = r.landedPast;
            what = describeCrossing(c);
          }
        }
      }
    }
  }
  assertGreater(shortest, 1, `the shortest crossing (${what}) touches down ${shortest.toFixed(2)} m past the edge of the landing roof`);
});

test('wall jump: a press that would only waste the crossing is ignored, every other press jumps', () => {
  // Roof up to x = 0, wall on the right (face at z = 1), landing roof from `landingAt`.
  const worldWith = (landingAt: number | null, extra: LevelBox[] = []): LevelBox[] => {
    const boxes = [box(-40, -20, -6, 0, 0, 6), box(-10, -30, 1, 80, 14, 2), ...extra];
    if (landingAt !== null) boxes.push(box(landingAt, -20, -6, landingAt + 40, 0, 6));
    return boxes;
  };
  const pressDuringRun = (boxes: LevelBox[], after: number): Sim => {
    const sim = new Sim(boxes, { spawn: [-10, 0, 0.55] });
    sim.holdSprint();
    sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
    sim.press('jump');
    assert(sim.runUntil((s) => s.snap.state === 'wallrun', 1), 'the wall run must start');
    sim.release('jump');
    sim.run(after);
    sim.press('jump');
    sim.step();
    sim.release('jump');
    return sim;
  };
  const wallJumped = (sim: Sim): boolean => sim.events.some((event) => event.type === 'jump' && event.kind === 'wall');

  // 13 m gap, press 0.4 s into the run: the jump would end in the gap, the run reaches the roof.
  const wasted = pressDuringRun(worldWith(13), 0.4);
  assert(!wallJumped(wasted), 'the press must not become a wall jump');
  assertEqual(wasted.snap.state, 'wallrun', 'the run goes on');
  assert(wasted.runUntil((s) => s.standsAt(0) && s.snap.position.x > 13, 4), 'the run carries the player to the far roof');
  assert(!wallJumped(wasted), 'the ignored press is not kept for later');

  // The same gap, pressed 3 m before the far roof: a real wall jump that lands on it.
  const useful = pressDuringRun(worldWith(13), 1.1);
  assert(wallJumped(useful), 'close to the far roof the press jumps off the wall');
  assert(useful.runUntil((s) => s.standsAt(0) && s.snap.position.x > 13, 4), 'and the jump lands on the far roof');

  // A platform beside the wall that only the jump reaches: the early press jumps.
  const platform = box(3, -20, -9, 30, 0, -1.5);
  const sideways = pressDuringRun(worldWith(13, [platform]), 0.4);
  assert(wallJumped(sideways), 'a jump that lands somewhere is never refused');

  // Nothing to reach either way (the run ends over a void): the player keeps full control.
  const voidRun = pressDuringRun(worldWith(null), 0.4);
  assert(wallJumped(voidRun), 'a press is only ignored when staying on the wall is the way across');

  // The first quarter second of a run never jumps (a late take-off press must not throw the runner off).
  const early = pressDuringRun(worldWith(null), 0.1);
  assert(!wallJumped(early), 'no wall jump in the first moments of a run');
  assertEqual(early.snap.state, 'wallrun');
});

// ---------------------------------------------------------------------------
// Wall runs happen on the two red stretches and nowhere else
// ---------------------------------------------------------------------------

test('wall run: only the two red stretches of the towers can be run', () => {
  // Three body-height probes in one plane plus the ground clearance need about 1.85 m of wall.
  const runnable = layout.boxes.filter((b) => b.collide !== false && !b.noWallRun && b.max[1] - b.min[1] >= 1.85);
  assertEqual(runnable.map((b) => b.name).sort().join(', '), `${WALL_RUN_TOWER_PREFIX}W2:body, ${WALL_RUN_TOWER_PREFIX}W:body`, 'tall colliders that are not flagged noWallRun');
  const [first, second] = [runnable.find((b) => b.name === `${WALL_RUN_TOWER_PREFIX}W:body`)!, runnable.find((b) => b.name === `${WALL_RUN_TOWER_PREFIX}W2:body`)!];
  // Each starts exactly where its take-off plank ends and reaches a little over the landing roof.
  assertEqual(first.min[0], PLANK_4.x1, 'wall 4 begins at the end of the plank');
  assertEqual(first.min[0], WALL_RUN_4[0]);
  assertEqual(first.max[0], WALL_RUN_4[1]);
  assertBetween(first.max[0] - ROOFS.H.x0, 2, 5, 'wall 4 ends a few metres over roof H');
  assertEqual(second.min[2], PLANK_5.z1, 'wall 5 begins at the end of the plank');
  assertEqual(second.min[2], WALL_RUN_5[0]);
  assertEqual(second.max[2], WALL_RUN_5[1]);
  assertBetween(second.max[2] - ROOFS.J.z0, 2, 5, 'wall 5 ends a few metres over roof J');
});

test('wall run: jumping beside any other wall is just a jump', () => {
  const tries: { name: string; spawn: [number, number, number]; yaw: number; stop?: (sim: Sim) => boolean }[] = [
    // The white part of tower W, beside the lane that leads to the first plank (up to the end of the plank).
    { name: 'tower W before the plank', spawn: [102, ROOFS.G.top, ROOFS.G.z0 + 0.6], yaw: YAW_EAST, stop: (sim) => sim.snap.position.x >= PLANK_4.x1 - 0.05 },
    // Tower W2 beside roof I, before the second plank.
    { name: 'tower W2 before the plank', spawn: [ROOFS.I.x0 + 0.6, ROOFS.I.top, -65.5], yaw: YAW_SOUTH, stop: (sim) => sim.snap.position.z >= PLANK_5.z1 - 0.05 },
    // Tower W2 beside roof J, after the red stretch has ended.
    { name: 'tower W2 beside the landing roof', spawn: [ROOFS.J.x0 + 0.6, ROOFS.J.top, WALL_RUN_5[1] + 0.3], yaw: YAW_SOUTH },
    // The stair hut on roof A.
    { name: 'stair hut on roof A', spawn: [-6, ROOFS.A.top, 21.2], yaw: YAW_EAST },
    // The stair hut on roof F, beside the route.
    { name: 'stair hut on roof F', spawn: [40.5, ROOFS.F.top, -94.8], yaw: YAW_EAST },
  ];
  for (const attempt of tries) {
    assert(standingBoxFree(...attempt.spawn) && groundUnder(...attempt.spawn), `${attempt.name}: bad spawn`);
    for (const jumpAfter of [0.45, 0.6, 0.75, 0.9]) {
      for (const steerIn of [0, 0.5]) {
        for (const side of [1, -1]) {
          const sim = new Sim(world, { spawn: attempt.spawn, yaw: attempt.yaw });
          sim.holdSprint();
          sim.input.moveX = steerIn * side;
          sim.run(jumpAfter);
          sim.press('jump');
          sim.runUntil((s) => attempt.stop?.(s) ?? false, 1.2);
          assert(!sim.has('wallrunStart'), `${attempt.name}: a wall run started [${story(sim)}]`);
        }
      }
    }
  }
});

test('wall run: a diagonal run at the red climb ledge climbs it (or bounces off), it never becomes a wall run', () => {
  const E = ROOFS.E;
  const F = ROOFS.F;
  let approaches = 0;
  for (const deg of [0, 20, 35, 45, 55, 65, 75, -35, -45, -55, -65, -75]) {
    for (const aimZ of [-94, -92, -90]) {
      for (const jumpBefore of [0.3, 0.6, 1, 1.5, 2, 3]) {
        for (const sprint of [true, false]) {
          const yaw = YAW_EAST + deg * DEG;
          const fx = -Math.sin(yaw);
          const fz = -Math.cos(yaw);
          let back = 7;
          while (back > 1.5 && (aimZ - back * fz < E.z0 + 0.8 || aimZ - back * fz > E.z1 - 0.8)) back -= 0.25;
          const spawn: [number, number, number] = [F.x0 - R - back * fx, E.top, aimZ - back * fz];
          if (!standingBoxFree(...spawn)) continue;
          const sim = new Sim(world, { spawn, yaw });
          sim.input.moveZ = 1;
          sim.input.sprint = sprint;
          let jumped = false;
          let lowest = Infinity;
          const climbed = sim.runUntil((s) => {
            if (!jumped && F.x0 - R - s.snap.position.x <= jumpBefore) {
              jumped = true;
              s.press('jump');
            }
            lowest = Math.min(lowest, s.snap.position.y);
            return s.standsAt(F.top);
          }, 3.5);
          approaches++;
          const label = `${deg} deg at z=${aimZ}, SPACE ${jumpBefore} m before the wall, ${sprint ? 'sprinting' : 'walking'}`;
          assert(!sim.has('wallrunStart'), `${label}: wall run along the ledge wall [${story(sim)}]`);
          assertGreater(lowest, E.top - 0.01, `${label}: fell off roof E [${story(sim)}]`);
          // Up to 45 degrees off, any jump that arrives at the wall in the air is pulled up.
          if (Math.abs(deg) <= 45 && jumpBefore <= 2) assert(climbed, `${label}: not climbed [${story(sim)}]`);
        }
      }
    }
  }
  assertGreater(approaches, 300, 'approaches tested');
});

// ---------------------------------------------------------------------------
// Vaults
// ---------------------------------------------------------------------------

interface VaultSpot {
  name: string;
  spawn: [number, number, number];
  yaw: number;
  /** Signed distance still to go to the near face of the barrier (positive = in front of it). */
  distance: (sim: Sim) => number;
  /** Depth of the barrier along the run. */
  depth: number;
}

const VAULT_SPOTS: VaultSpot[] = [
  {
    name: 'tutorial barrier',
    spawn: [LANES.north, ROOFS.A.top, TUTORIAL_VAULT.to + 7],
    yaw: YAW_NORTH,
    distance: (sim) => sim.snap.position.z - R - TUTORIAL_VAULT.to,
    depth: TUTORIAL_VAULT.to - TUTORIAL_VAULT.from,
  },
  {
    name: 'combination barrier',
    spawn: [LANES.south, ROOFS.I.top, ROOFS.I.z0 + 0.6],
    yaw: YAW_SOUTH,
    distance: (sim) => COMBO_VAULT.from - R - sim.snap.position.z,
    depth: COMBO_VAULT.to - COMBO_VAULT.from,
  },
];

test('vault: the prompt shows a third of a second before a sprinting runner reaches the barrier, and E then keeps the speed', () => {
  for (const spot of VAULT_SPOTS) {
    // Nobody presses anything: when does the prompt appear, when does the body hit the barrier?
    const watch = new Sim(world, { spawn: spot.spawn, yaw: spot.yaw });
    watch.holdSprint();
    let promptAt = -1;
    let promptDistance = NaN;
    let hitAt = -1;
    watch.run(2.5, (s) => {
      if (promptAt < 0 && s.snap.canVault) {
        promptAt = s.time;
        promptDistance = spot.distance(s);
      }
      if (hitAt < 0 && spot.distance(s) < 0.02) hitAt = s.time;
    });
    assert(promptAt >= 0 && hitAt >= 0, `${spot.name}: prompt ${promptAt}, contact ${hitAt}`);
    assertGreater(hitAt - promptAt, 0.3, `${spot.name}: time between the prompt and running into the barrier`);
    assertBetween(promptDistance, 2.5, 4.5, `${spot.name}: distance at which the prompt appears at a sprint`);
    assert(!watch.has('vaultStart'), `${spot.name}: the prompt alone never starts a vault`);

    // E at the first frame of the prompt, and after typical reaction times.
    for (const reaction of [0, 0.1, 0.15, 0.25]) {
      const sim = new Sim(world, { spawn: spot.spawn, yaw: spot.yaw });
      sim.holdSprint();
      let seen = -1;
      let pressed = false;
      let vaultDistance = NaN;
      let slowest = Infinity;
      sim.run(2.5, (s) => {
        if (seen < 0 && s.snap.canVault) seen = s.time;
        if (seen >= 0 && !pressed && s.time - seen >= reaction) {
          pressed = true;
          s.press('interact');
        }
        if (s.stepHad('vaultStart')) vaultDistance = spot.distance(s);
        const d = spot.distance(s);
        if (d < 3 && d > -spot.depth - 2 - 2 * R) slowest = Math.min(slowest, s.snap.speed);
      });
      const label = `${spot.name}, E ${reaction * 1000} ms after the prompt`;
      assertEqual(sim.count('vaultStart'), 1, `${label}: one vault [${story(sim)}]`);
      // The vault itself starts within arm's reach, not from where the prompt appeared.
      assertLess(vaultDistance, TUNING.vaultReach + 0.1, `${label}: the move starts at the barrier`);
      assertGreater(slowest, TUNING.sprintSpeed - 0.3, `${label}: the sprint is kept through the vault`);
      assertLess(spot.distance(sim), -spot.depth - 2 * R, `${label}: ends behind the barrier`);
    }
  }
});

test('vault: at walking speed and from a standstill the prompt means "E works right now"', () => {
  for (const spot of VAULT_SPOTS) {
    // Walk up, stop a step in front of the barrier.
    const sim = new Sim(world, { spawn: spot.spawn, yaw: spot.yaw });
    sim.input.moveZ = 1;
    sim.runUntil((s) => spot.distance(s) < 0.6, 4);
    sim.input.moveZ = 0;
    sim.run(0.5);
    assert(sim.snap.canVault, `${spot.name}: prompt while standing in front of the barrier`);
    sim.press('interact');
    sim.step();
    assert(sim.stepHad('vaultStart'), `${spot.name}: E starts the vault at once`);
    // Standing 3 m away there is no prompt (nothing is coming up).
    const far = new Sim(world, { spawn: spot.spawn, yaw: spot.yaw });
    far.input.moveZ = 1;
    far.runUntil((s) => spot.distance(s) < 3, 4);
    far.input.moveZ = 0;
    far.run(0.5);
    assert(!far.snap.canVault, `${spot.name}: no prompt while standing ${spot.distance(far).toFixed(1)} m away`);
  }
});

test('vault: the barrier on roof I needs E - a jump hits the duct above it', () => {
  const spot = VAULT_SPOTS[1]!;
  // Lanes across the roof (the barrier's posts stand in the outermost 0.4 m on either side).
  const lanes = [ROOFS.I.x0 + 1.1, LANES.south, LANES.south + 2, LANES.south + 5, ROOFS.I.x1 - 1.1];
  // ...and a run along the top of the west parapet, 0.6 m higher.
  const parapetTop: [number, number, number] = [ROOFS.I.x0 + 0.175, ROOFS.I.top + 0.6, spot.spawn[2] + 1];
  assert(groundUnder(...parapetTop) && standingBoxFree(...parapetTop), 'the west parapet of roof I is where the test expects it');
  for (const lane of [...lanes, null]) {
    for (const before of [0.4, 0.8, 1.2, 1.6, 2.2, 3.0, 3.6]) {
      for (const hold of [FIXED_DT, 0.2, 0.6]) {
        const sim = new Sim(world, { spawn: lane === null ? parapetTop : [lane, spot.spawn[1], spot.spawn[2]], yaw: spot.yaw });
        sim.holdSprint();
        let jumpedAt = -1;
        sim.run(2.5, (s) => {
          if (jumpedAt < 0 && spot.distance(s) <= before) {
            jumpedAt = s.time;
            s.press('jump');
          }
          if (jumpedAt >= 0 && s.input.jumpHeld && s.time - jumpedAt >= hold) s.release('jump');
          // Whenever the runner is back on the ground: jump again (mashing SPACE).
          if (jumpedAt >= 0 && s.snap.grounded && !s.input.jumpHeld && s.steps % 24 === 0) s.press('jump');
        });
        assert(!sim.has('vaultStart'), 'nobody pressed E');
        assertGreater(spot.distance(sim), -spot.depth, `lane x=${lane ?? 'parapet top'}, SPACE ${before} m before the barrier (held ${hold.toFixed(2)} s): got past without E [${story(sim)}]`);
      }
    }
    if (lane === null) continue;
    // E gets through on the same lane.
    const sim = new Sim(world, { spawn: [lane, spot.spawn[1], spot.spawn[2]], yaw: spot.yaw });
    sim.holdSprint();
    let pressed = false;
    sim.run(2.5, (s) => {
      if (s.snap.canVault && !pressed) {
        pressed = true;
        s.press('interact');
      }
    });
    assert(sim.has('vaultStart') && spot.distance(sim) < -spot.depth - 2 * R, `lane x=${lane}: E vaults through the window [${story(sim)}]`);
  }
});

// ---------------------------------------------------------------------------
// Roof edges: parapets and railings
// ---------------------------------------------------------------------------

/** Every spot where a runner can walk up to the barrier at the edge of a route roof and stop. */
function* edgeSpots(step: number): Generator<{ roof: string; top: number; x: number; z: number; yaw: number }> {
  const directions: [number, number, number][] = [[1, 0, YAW_EAST], [-1, 0, YAW_WEST], [0, 1, YAW_SOUTH], [0, -1, YAW_NORTH]];
  for (const [name, roof] of Object.entries(ROOFS)) {
    for (const [dx, dz, yaw] of directions) {
      const lo = dx !== 0 ? roof.z0 + 0.5 : roof.x0 + 0.5;
      const hi = dx !== 0 ? roof.z1 - 0.5 : roof.x1 - 0.5;
      for (let c = lo; c <= hi; c += step) {
        const x = dx !== 0 ? (dx > 0 ? roof.x1 - 1.6 : roof.x0 + 1.6) : c;
        const z = dz !== 0 ? (dz > 0 ? roof.z1 - 1.6 : roof.z0 + 1.6) : c;
        if (!standingBoxFree(x, roof.top, z) || !groundUnder(x, roof.top, z)) continue;
        const sim = new Sim(world, { spawn: [x, roof.top, z], yaw });
        sim.input.moveZ = 1;
        sim.run(0.8);
        // Not stopped by anything (an opening in the parapet, a take-off plank): not a barrier spot.
        if (sim.snap.speed > 0.5) continue;
        sim.input.moveZ = 0;
        sim.run(0.3);
        // Stepped onto a low machine on the way.
        if (!sim.standsAt(roof.top)) continue;
        yield { roof: name, top: roof.top, x: sim.snap.position.x, z: sim.snap.position.z, yaw };
      }
    }
  }
}

/** Deep enough that no landing on a lower route roof is mistaken for a fall off the building (largest route drop: 3 m). */
const FALL_DEPTH = 4.5;

test('roof edges: E never throws the runner off a building, and a hop onto the parapet with the keys released stays up there', () => {
  let spots = 0;
  let prompts = 0;
  let hopsThatClimbed = 0;
  for (const spot of edgeSpots(1.3)) {
    spots++;
    const where = `roof ${spot.roof} at (${spot.x.toFixed(1)}, ${spot.z.toFixed(1)})`;
    // E, whatever the prompt says.
    const interact = new Sim(world, { spawn: [spot.x, spot.top, spot.z], yaw: spot.yaw });
    interact.step();
    if (interact.snap.canVault) prompts++;
    interact.press('interact');
    interact.runUntil((s) => s.snap.position.y < spot.top - FALL_DEPTH || (s.time > 0.3 && s.snap.grounded && s.snap.speed < 0.05), 3);
    assertGreater(interact.snap.position.y, spot.top - FALL_DEPTH, `${where}: E led off the building [${story(interact)}]`);
    // The same while still walking at the barrier.
    const walking = new Sim(world, { spawn: [spot.x, spot.top, spot.z], yaw: spot.yaw });
    walking.input.moveZ = 1;
    walking.run(0.15);
    walking.press('interact');
    walking.run(0.2);
    walking.input.moveZ = 0;
    walking.runUntil((s) => s.snap.position.y < spot.top - FALL_DEPTH || (s.snap.grounded && s.snap.speed < 0.05), 3);
    assertGreater(walking.snap.position.y, spot.top - FALL_DEPTH, `${where}: E while walking into the barrier led off the building [${story(walking)}]`);
    // Hop: hold W, tap SPACE, let go of W when the climb starts.
    const hop = new Sim(world, { spawn: [spot.x, spot.top, spot.z], yaw: spot.yaw });
    hop.input.moveZ = 1;
    hop.run(0.3);
    hop.press('jump');
    hop.step();
    hop.release('jump');
    let climbed = false;
    hop.runUntil((s) => {
      if (s.stepHad('mantleStart')) {
        climbed = true;
        s.input.moveZ = 0;
      }
      return s.snap.position.y < spot.top - FALL_DEPTH || (s.time > 1.2 && s.snap.grounded && s.snap.speed < 0.05);
    }, 3.5);
    if (climbed) {
      hopsThatClimbed++;
      assertGreater(hop.snap.position.y, spot.top - FALL_DEPTH, `${where}: the hop onto the barrier ended in a fall [${story(hop)}]`);
    }
  }
  assertGreater(spots, 400, 'edge spots tested');
  assertGreater(hopsThatClimbed, 0, 'some hops climb onto a barrier');
  // The prompt is the exception at an edge (only where E leads onto something solid).
  assertLess(prompts / spots, 0.1, `${prompts} of ${spots} edge spots show the vault prompt`);
});

test('mantle: SPACE at a wall climbs it without W when the runner faces it, not when they stand beside it', () => {
  const E = ROOFS.E;
  const F = ROOFS.F;
  // Run into the 2.6 m ledge, let go of everything, then SPACE only.
  const facing = new Sim(world, { spawn: [F.x0 - 3, E.top, LANES.east], yaw: YAW_EAST });
  facing.input.moveZ = 1;
  facing.run(1.2);
  facing.input.moveZ = 0;
  facing.run(0.4);
  facing.press('jump');
  facing.run(0.2);
  facing.release('jump');
  assert(facing.runUntil((s) => s.standsAt(F.top), 2.5), `facing the ledge, SPACE alone climbs it [${story(facing)}]`);
  /** Walks into the ledge wall, lets go of the keys, turns the view, then presses SPACE alone. */
  const restingAtLedge = (lookYaw: number): Sim => {
    const sim = new Sim(world, { spawn: [F.x0 - 2, E.top, LANES.east], yaw: YAW_EAST });
    sim.input.moveZ = 1;
    sim.run(0.8);
    sim.input.moveZ = 0;
    sim.run(0.4);
    sim.input.yaw = lookYaw;
    sim.run(0.1);
    sim.press('jump');
    sim.run(0.2);
    sim.release('jump');
    return sim;
  };
  // Looking 30 degrees to the side still counts as facing it.
  for (const off of [30, -30]) {
    const oblique = restingAtLedge(YAW_EAST + off * DEG);
    assert(oblique.runUntil((s) => s.standsAt(F.top), 2.5), `${off} degrees off, SPACE alone climbs it [${story(oblique)}]`);
  }
  // With the shoulder or the back to the wall, a hop is just a hop.
  for (const yaw of [YAW_NORTH, YAW_SOUTH, YAW_WEST, YAW_EAST + 50 * DEG]) {
    const beside = restingAtLedge(yaw);
    beside.run(1.5);
    assert(!beside.has('mantleStart') && beside.standsAt(E.top), `looking away from the ledge (yaw ${yaw.toFixed(2)}): no climb [${story(beside)}]`);
  }
  // Hopping on the spot in front of a parapet does not put the runner on the rim of the roof;
  // walking into it while hopping does (and that is safe, see the roof-edge test).
  const A = ROOFS.A;
  for (const keepWalking of [false, true]) {
    const rim = new Sim(world, { spawn: [A.x1 - 2, A.top, 0], yaw: YAW_EAST });
    rim.input.moveZ = 1;
    rim.run(0.8);
    if (!keepWalking) {
      rim.input.moveZ = 0;
      rim.run(0.4);
    }
    rim.press('jump');
    rim.step();
    rim.release('jump');
    rim.runUntil((s) => s.has('mantleStart'), 1.5);
    rim.input.moveZ = 0;
    rim.run(1.5);
    assertEqual(rim.has('mantleStart'), keepWalking, `hop at the parapet, ${keepWalking ? 'walking into it' : 'standing still'} [${story(rim)}]`);
    assert(rim.snap.grounded && rim.snap.position.y > A.top - 0.01, 'still on the roof');
  }
});

// ---------------------------------------------------------------------------
// Slide ducts: the only way past is underneath
// ---------------------------------------------------------------------------

test('ducts: the airborne step-up never puts a jumper on top of a noClimb box', () => {
  // The top of the box is 0.18 m above the apex of a jump from the floor: inside the
  // step-up band (0.32 m), so a plain box of that height is landed on.
  for (const noClimb of [false, true]) {
    let onTop = 0;
    for (let before = 1.5; before <= 3.6; before += 0.15) {
      const sim = new Sim([box(-20, -20, -6, 30, 0, 6), box(3, 0, -6, 6, 1.5, 6, { noClimb })], { spawn: [-8, 0, 0] });
      sim.holdSprint();
      sim.runUntil((s) => 3 - R - s.snap.position.x <= before, 3);
      sim.press('jump');
      sim.run(1.5, (s) => {
        if (s.snap.grounded && s.snap.position.y > 1.4) onTop++;
      });
      if (noClimb) assert(sim.snap.position.x < 3 - R + 0.01 && sim.standsAt(0), `noClimb box, jump ${before.toFixed(2)} m before: ended at x=${sim.snap.position.x.toFixed(2)}, y=${sim.snap.position.y.toFixed(2)}`);
    }
    if (noClimb) assertEqual(onTop, 0, 'steps spent standing on the noClimb box');
    else assertGreater(onTop, 0, 'a plain box of the same height can be jumped onto');
  }
});

test('ducts: no parapet, machine or other prop is a launch pad over a slide duct', () => {
  let launches = 0;
  const pads = new Set<string>();
  for (const obstacle of SLIDE_OBSTACLES) {
    const roof = obstacle.roof;
    const alongX = obstacle.travel === 'x';
    const sign = obstacle.travel === '-z' ? -1 : 1;
    const yaw = obstacle.travel === 'x' ? YAW_EAST : obstacle.travel === 'z' ? YAW_SOUTH : YAW_NORTH;
    // Signed coordinate along the direction of travel.
    const nearS = sign > 0 ? obstacle.from : -obstacle.to;
    const farS = nearS + (obstacle.to - obstacle.from);
    const underside = roof.top + obstacle.clearance;
    const sOf = (sim: Sim): number => sign * (alongX ? sim.snap.position.x : sim.snap.position.z);
    // Everything on this roof that someone could stand on in front of the duct: the roof itself and every prop up to 2.2 m tall.
    const launchPads = layout.boxes.filter((b) => {
      if (b.collide === false || b.noClimb) return false;
      const top = b.max[1] - roof.top;
      if (top < -0.01 || top > 2.2) return false;
      return b.max[0] > roof.x0 && b.min[0] < roof.x1 && b.max[2] > roof.z0 && b.min[2] < roof.z1;
    });
    for (const pad of launchPads) {
      const top = pad.max[1];
      const padS0 = sign > 0 ? pad.min[alongX ? 0 : 2] : -pad.max[alongX ? 0 : 2];
      const padS1 = sign > 0 ? pad.max[alongX ? 0 : 2] : -pad.min[alongX ? 0 : 2];
      const across0 = pad.min[alongX ? 2 : 0];
      const across1 = pad.max[alongX ? 2 : 0];
      // Narrow things (parapets, railings) are run along their middle, wide ones on lanes 1.3 m apart.
      const acrossSpots: number[] = [];
      if (across1 - across0 <= 1.4) acrossSpots.push((across0 + across1) / 2);
      else for (let across = across0 + R; across <= across1 - R + 0.001; across += Math.min(1.9, across1 - across0 - 2 * R)) acrossSpots.push(across);
      // Start points on the pad, from right in front of the duct to as far back as the pad goes (9 m at most).
      const starts = new Set<number>();
      for (const runUp of [1.0, 2.2, 3.5, 5.5, 8.5]) {
        const startS = Math.min(Math.max(nearS - R - runUp, padS0 + 0.31), padS1 - 0.31);
        if (startS >= padS0 && startS < nearS - R - 0.3 && nearS - startS <= 9.2) starts.add(Math.round(startS * 100) / 100);
      }
      for (const startS of starts) {
        const runUp = nearS - R - startS;
        for (const across of acrossSpots) {
          const spawn: [number, number, number] = alongX ? [sign * startS, top, across] : [across, top, sign * startS];
          if (!standingBoxFree(...spawn) || !groundUnder(...spawn)) continue;
          // SPACE at once (Infinity), or this far before the duct.
          for (const jumpBefore of [Infinity, 8, 7, 6, 5, 4, 3, 2.2, 1.6, 1.1, 0.7, 0.35]) {
            if (jumpBefore !== Infinity && jumpBefore > runUp) continue;
            const sim = new Sim(world, { spawn, yaw });
            sim.holdSprint();
            let jumps = 0;
            let offender = '';
            sim.run(2.2, (s) => {
              const ahead = nearS - R - sOf(s);
              // The first jump at the chosen distance, then again whenever the feet are down.
              if ((jumps === 0 && ahead <= jumpBefore) || (jumps > 0 && s.snap.grounded && s.steps % 30 === 0)) {
                jumps++;
                s.press('jump');
              }
              const position = sOf(s);
              if (offender) return;
              if (position > farS + R) offender = 'got past the duct';
              else if (position > nearS - R && position < farS + R && s.snap.position.y > underside - 0.05) offender = 'is on top of the duct';
            });
            launches++;
            pads.add(pad.name ?? '?');
            assertEqual(offender, '', `${obstacle.name}: a runner starting on ${pad.name} (${runUp.toFixed(1)} m before the duct, SPACE ${jumpBefore === Infinity ? 'at once' : `${jumpBefore} m before it`}) ${offender} without sliding [${story(sim)}]`);
            assert(!sim.has('slideStart'), 'nobody slid');
          }
        }
      }
    }
  }
  console.log(`        ${launches} launches from ${pads.size} surfaces`);
  assertGreater(launches, 1000, 'launches tried');
  assertGreater(pads.size, 15, `distinct launch pads tried (${[...pads].join(', ')})`);
});

// ---------------------------------------------------------------------------
// Take-offs and landings on the route
// ---------------------------------------------------------------------------

test('route: every straight jump through the opening of roof H lands on roof I', () => {
  const H = ROOFS.H;
  const I = ROOFS.I;
  let tested = 0;
  for (let x = H.x0 + 0.4; x <= H.x1 - 0.4; x += 0.1) {
    if (!standingBoxFree(x, H.top, H.z1 - 6) || !groundUnder(x, H.top, H.z1 - 6)) continue;
    const sim = new Sim(world, { spawn: [x, H.top, H.z1 - 6], yaw: YAW_SOUTH });
    sim.holdSprint();
    let jumped = false;
    sim.run(3, (s) => {
      if (!jumped && s.snap.grounded && s.snap.position.z + s.snap.velocity.z * s.dt >= H.z1 - 0.1) {
        jumped = true;
        s.press('jump');
      }
    });
    // Runners outside the opening are stopped by the parapet and never jump.
    if (!jumped) continue;
    tested++;
    assert(sim.snap.position.y > I.top - 0.01 && sim.snap.position.z > I.z0 - R, `x=${x.toFixed(1)}: jumped through the opening and missed roof I [${story(sim)}]`);
  }
  assertGreater(tested, 40, 'positions inside the opening');
});

test('route: after the second wall run a runner who never steers slides under the duct and jumps on to roof K', () => {
  const duct = SLIDE_OBSTACLES.find((o) => o.name === 'combo-duct')!;
  const J = ROOFS.J;
  for (const lateral of [0.35, 0.6, 0.9, 1.2]) {
    for (const jumpAt of [-0.3, null]) {
      const sim = new Sim(world, { spawn: [ROOFS.I.x0 + lateral, ROOFS.I.top, PLANK_5.z0 - 4], yaw: YAW_SOUTH });
      sim.holdSprint();
      let jumped = jumpAt === null;
      let slid = false;
      let leapt = false;
      let slowest = Infinity;
      const label = `${lateral} m from the wall, ${jumpAt === null ? 'running off the plank' : 'jumping off the plank'}`;
      const reached = sim.runUntil((s) => {
        const z = s.snap.position.z;
        if (!jumped && z + s.snap.velocity.z * s.dt >= PLANK_5.z1 + jumpAt!) {
          jumped = true;
          s.press('jump');
        }
        if (s.input.jumpHeld && !leapt && z > PLANK_5.z1 + 3) s.release('jump');
        if (!slid && s.snap.grounded && z > duct.from - 3.5) {
          slid = true;
          s.press('slide');
        }
        if (slid && z > duct.to + 1) s.release('slide');
        if (s.snap.grounded && z > J.z0 + 1 && z < J.z1 - 0.5) slowest = Math.min(slowest, s.snap.speed);
        if (!leapt && s.snap.grounded && z + s.snap.velocity.z * s.dt >= J.z1 - 0.1) {
          leapt = true;
          s.press('jump');
        }
        return onRoof(s, ROOFS.K) || s.snap.position.y < ROOFS.K.top - 6;
      }, 12);
      assert(reached && onRoof(sim, ROOFS.K), `${label}: did not reach roof K, ended at (${sim.snap.position.x.toFixed(1)}, ${sim.snap.position.y.toFixed(1)}, ${sim.snap.position.z.toFixed(1)}) [${story(sim)}]`);
      assertEqual(sim.count('slideStart'), 1, `${label}: one slide`);
      assertGreater(slowest, 5, `${label}: never slowed down on roof J`);
    }
  }
});

// ---------------------------------------------------------------------------
// Hints
// ---------------------------------------------------------------------------

test('hints: the slide key is taught as C, and no hint asks for anything the controls do not need', () => {
  const texts = layout.hints.map((hint) => hint.text);
  const slideHints = texts.filter((text) => /slide/i.test(text));
  assertGreater(slideHints.length, 2, 'slide hints (tutorial, sliding challenge, combination)');
  for (const text of slideHints) {
    // CTRL + W closes a browser tab, so C is the key to teach; CTRL may only be mentioned after it.
    assert(text.includes('[C]'), `"${text}" must name [C]`);
    const ctrl = text.indexOf('[CTRL]');
    assert(ctrl < 0 || ctrl > text.indexOf('[C]'), `"${text}" must name [C] before [CTRL]`);
  }
  const wallHints = texts.filter((text) => /wall/i.test(text));
  assertEqual(wallHints.length, 2, 'one hint per wall run');
  for (const text of wallHints) {
    // A wall run needs exactly one action: leave the plank. No second press, no steering into the wall.
    assert(text.startsWith('[SPACE] Jump off the'), `"${text}" should say: jump off the plank`);
    assert(!/again|steer|hold|into the wall|\[A\]|\[D\]/i.test(text), `"${text}" asks for something a wall run does not need`);
    assert(/red wall/i.test(text), `"${text}" should point at the red wall`);
  }
  // Somebody who walks is told that the gaps need a sprint right after the tutorial.
  const B = ROOFS.B;
  const onB = layout.hints.filter((hint) => hint.trigger.min[2] < B.z1 && hint.trigger.max[2] > B.z0 && hint.trigger.min[0] < B.x1 && hint.trigger.max[0] > B.x0);
  assert(onB.some((hint) => hint.text.includes('[SHIFT]')), 'roof B has a sprint hint');
});

// ---------------------------------------------------------------------------
// Camera path (what the eye does during the moves)
// ---------------------------------------------------------------------------

/** Records the height of the eye in the world, step by step. */
class EyeTrace {
  /** Change of eye height per step, as a speed (m/s). */
  readonly speeds: number[] = [];
  lowest = Infinity;
  highest = -Infinity;
  private previous = NaN;

  add(sim: Sim): void {
    const eye = sim.snap.position.y + sim.snap.eyeHeight;
    if (!Number.isNaN(this.previous)) this.speeds.push((eye - this.previous) / sim.dt);
    this.previous = eye;
    this.lowest = Math.min(this.lowest, eye);
    this.highest = Math.max(this.highest, eye);
  }

  /** Largest change of the eye's vertical speed between two consecutive steps, from step `from` on. */
  largestKick(from = 1): number {
    let largest = 0;
    for (let i = Math.max(1, from); i < this.speeds.length; i++) largest = Math.max(largest, Math.abs(this.speeds[i]! - this.speeds[i - 1]!));
    return largest;
  }

  fastest(): number {
    return this.speeds.reduce((most, speed) => Math.max(most, Math.abs(speed)), 0);
  }
}

test('camera: over a vault the head travels on a low arc - no rise over the obstacle, no plunge behind it', () => {
  for (const spot of VAULT_SPOTS) {
    const roofTop = spot.spawn[1];
    for (const sprint of [true, false]) {
      const sim = new Sim(world, { spawn: spot.spawn, yaw: spot.yaw });
      sim.input.moveZ = 1;
      sim.input.sprint = sprint;
      const trace = new EyeTrace();
      let pressed = false;
      sim.run(sprint ? 2.2 : 3.2, (s) => {
        if (s.snap.canVault && !pressed) {
          pressed = true;
          s.press('interact');
        }
        const d = spot.distance(s);
        if (d < 3 && d > -spot.depth - 4) trace.add(s);
      });
      const label = `${spot.name}, ${sprint ? 'sprinting' : 'walking'}`;
      assertEqual(sim.count('vaultEnd'), 1, `${label}: vaulted`);
      // Standing eye height is 1.62 m: the head rises about a hand's width and never drops below it.
      assertBetween(trace.highest - roofTop, TUNING.standEyeHeight, TUNING.standEyeHeight + 0.16, `${label}: highest point of the eye`);
      assertGreater(trace.lowest - roofTop, TUNING.standEyeHeight - 0.02, `${label}: lowest point of the eye`);
      assertLess(trace.fastest(), 1.5, `${label}: fastest vertical eye speed (m/s)`);
      assertLess(trace.largestKick(), 0.25, `${label}: largest change of the eye speed in one step (m/s)`);
      assertNear0(sim.snap.eyeHeight - TUNING.standEyeHeight, 0.01, `${label}: back at standing height`);
    }
  }
});

function assertNear0(value: number, tolerance: number, message: string): void {
  assertBetween(value, -tolerance, tolerance, message);
}

test('camera: stance changes ease in and out (slide start, slide end)', () => {
  const sim = new Sim([box(-60, -20, -30, 200, 0, 30)], { spawn: [-20, 0, 0] });
  sim.holdSprint();
  sim.run(1);
  for (const [what, act, target] of [
    ['slide start', () => sim.press('slide'), TUNING.slideEyeHeight],
    ['slide end', () => sim.release('slide'), TUNING.standEyeHeight],
  ] as const) {
    act();
    const trace = new EyeTrace();
    trace.add(sim);
    sim.run(0.5, (s) => trace.add(s));
    // The eye starts slowly, is fastest in the middle of the move and arrives without overshoot.
    assertLess(Math.abs(trace.speeds[0]!), 2, `${what}: eye speed in the first step (m/s)`);
    assertBetween(trace.fastest(), 4, 8, `${what}: peak eye speed (m/s)`);
    assertLess(trace.largestKick(), 2.5, `${what}: largest change of the eye speed in one step (m/s)`);
    assertNear0(sim.snap.eyeHeight - target, 0.01, `${what}: settled after half a second`);
    assertBetween(trace.lowest, TUNING.slideEyeHeight - 0.005, TUNING.standEyeHeight + 0.005, `${what}: no overshoot (low)`);
    assertBetween(trace.highest, TUNING.slideEyeHeight - 0.005, TUNING.standEyeHeight + 0.005, `${what}: no overshoot (high)`);
  }
});

test('camera: catching a ledge out of a fall decelerates the eye into the climb instead of reversing it in one step', () => {
  for (const [gap, rise] of [[6.6, 0], [7.0, 0], [7.6, -1], [8.1, -2], [6.0, 1]] as const) {
    const sim = new Sim([box(-40, -20, -3, 0, 0, 3), box(gap, -20, -3, gap + 40, rise, 3)], { spawn: [-10, 0, 0] });
    sim.holdSprint();
    sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
    sim.press('jump');
    const trace = new EyeTrace();
    let catchStep = -1;
    let promptInAir = 0;
    const up = sim.runUntil((s) => {
      trace.add(s);
      if (catchStep < 0 && s.stepHad('mantleStart')) catchStep = trace.speeds.length;
      if (!s.snap.grounded && s.snap.canVault) promptInAir++;
      return s.standsAt(rise) && s.snap.state === 'ground' && s.snap.eyeHeight > TUNING.standEyeHeight - 0.005;
    }, 5);
    const label = `${gap} m gap, landing ${rise} m`;
    assert(up && catchStep > 0, `${label}: the jump must end in a ledge catch [${story(sim)}]`);
    const fallSpeed = trace.speeds[catchStep - 1]!;
    assertLess(fallSpeed, -8, `${label}: the catch happens in a real fall`);
    // First step of the climb: the eye is still moving down (or has just stopped), not shooting up.
    assertBetween(trace.speeds[catchStep]!, -6, 0.5, `${label}: eye speed right after the catch (m/s)`);
    // From there it turns upwards smoothly.
    assertLess(trace.largestKick(catchStep + 1), 3.5, `${label}: largest change of the eye speed in one step after the catch (m/s)`);
    assertEqual(promptInAir, 0, `${label}: no vault prompt flickers in mid-air`);
  }
});

test('vault: the parapet and the railing beside the barrier on roof I are not a way around it', () => {
  const spot = VAULT_SPOTS[1]!;
  const I = ROOFS.I;
  // Balancing along the top of the west parapet or the east railing: walking, crouching, hopping.
  const rims: { name: string; x: number; height: number }[] = [
    { name: 'west parapet', x: I.x0 + 0.175, height: 0.6 },
    { name: 'east railing', x: I.x1 - 0.17, height: 1.1 },
  ];
  for (const rim of rims) {
    const spawn: [number, number, number] = [rim.x, I.top + rim.height, COMBO_VAULT.from - 2.5];
    assert(groundUnder(...spawn) && standingBoxFree(...spawn), `${rim.name}: nothing to stand on at the expected place`);
    for (const style of ['walk', 'crouch', 'hop', 'crouch and hop'] as const) {
      const sim = new Sim(world, { spawn, yaw: spot.yaw });
      sim.input.moveZ = 1;
      if (style.startsWith('crouch')) sim.press('slide');
      let furthest = Infinity;
      sim.run(4, (s) => {
        if (style.endsWith('hop') && s.snap.grounded && s.steps % 30 === 0) {
          s.press('jump');
          s.step();
          s.release('jump');
        }
        furthest = Math.min(furthest, spot.distance(s));
      });
      assertGreater(furthest, -spot.depth, `${rim.name}, ${style}: got past the barrier [${story(sim)}]`);
    }
  }
});

test('wall run: letting go of the keys, strafing or looking around during the run does not end it', () => {
  const keys: [string, number, number, boolean][] = [
    ['no keys', 0, 0, false],
    ['W without SHIFT', 0, 1, false],
    ['A', -1, 0, true],
    ['D', 1, 0, true],
    ['S', 0, -1, true],
    ['W + A', -1, 1, true],
    ['W + D', 1, 1, true],
  ];
  for (const wall of [4, 5] as const) {
    const g = WALL_GEOMETRY[wall];
    for (const [name, moveX, moveZ, sprint] of keys) {
      for (const turn of [0, 0.5, -0.5]) {
        const spawn: [number, number, number] = g.alongX ? [g.end - 6, g.from.top, g.wallAt + 0.8] : [g.wallAt + 0.8, g.from.top, g.end - 6];
        const sim = new Sim(world, { spawn, yaw: g.yaw });
        sim.holdSprint();
        let jumped = false;
        let changed = false;
        sim.runUntil((s) => {
          const along = (g.alongX ? s.snap.position.x : s.snap.position.z) - g.end;
          if (!jumped && along >= -0.3) {
            jumped = true;
            s.press('jump');
          }
          if (!changed && s.snap.state === 'wallrun') {
            changed = true;
            s.release('jump');
            s.input.moveX = moveX;
            s.input.moveZ = moveZ;
            s.input.sprint = sprint;
            s.input.yaw += turn;
          }
          return onRoof(s, g.to) || s.snap.position.y < g.to.top - 6;
        }, 6);
        assert(onRoof(sim, g.to), `wall ${wall}, ${name} held during the run, view turned ${turn} rad: fell [${story(sim)}]`);
      }
    }
  }
});

// ---------------------------------------------------------------------------
// Air control
// ---------------------------------------------------------------------------

test('air control is limited: a jump can be corrected, not turned around or stopped', () => {
  /** One flat sprint jump; `act` changes the keys right after take-off. */
  const jump = (act: (sim: Sim) => void): { forward: number; sideways: number; speed: number; turned: number } => {
    const sim = new Sim([box(-60, -20, -30, 200, 0, 30)], { spawn: [-20, 0, 0] });
    sim.holdSprint();
    sim.runUntil((s) => s.snap.position.x >= 0, 5);
    const x0 = sim.snap.position.x;
    const z0 = sim.snap.position.z;
    sim.press('jump');
    sim.step();
    act(sim);
    assert(sim.runUntil((s) => s.snap.grounded, 3), 'the jump lands');
    const v = sim.snap.velocity;
    return {
      forward: sim.snap.position.x - x0,
      sideways: Math.abs(sim.snap.position.z - z0),
      speed: Math.hypot(v.x, v.z),
      turned: (Math.atan2(Math.abs(v.z), v.x) * 180) / Math.PI,
    };
  };
  const straight = jump(() => undefined);
  assertBetween(straight.forward, 5.1, 5.5, 'a straight sprint jump');
  assertNear0(straight.sideways, 0.001, 'no drift without steering');

  // Full sideways input for the whole jump: a correction of a metre and a half, not a right-angle turn.
  for (const [name, act] of [
    ['D instead of W', (s: Sim) => { s.input.moveZ = 0; s.input.moveX = 1; }],
    ['W with the view snapped 90 degrees', (s: Sim) => { s.input.yaw += Math.PI / 2; }],
  ] as const) {
    const steered = jump(act);
    assertBetween(steered.sideways, 1.0, 1.9, `${name}: sideways shift of the landing (m)`);
    assertBetween(steered.turned, 20, 40, `${name}: change of direction (degrees)`);
    assertGreater(steered.forward, 4.6, `${name}: the jump still carries forward`);
    assertNear0(steered.speed - straight.speed, 0.05, `${name}: steering does not cost or add speed`);
  }

  // Holding back shortens the jump; it does not stop the runner in mid-air.
  const braked = jump((s) => { s.input.moveZ = -1; });
  assertBetween(braked.forward, 4.0, straight.forward - 0.5, 'S held: a shorter jump');
  assertGreater(braked.speed, 5, 'S held: most of the speed is still there on landing');
  assertNear0(braked.sideways, 0.001, 'S held: no drift');

  // Letting go of everything changes nothing (momentum is kept).
  const released = jump((s) => { s.input.moveZ = 0; });
  assertNear0(released.forward - straight.forward, 0.01, 'no keys: same jump');
});
