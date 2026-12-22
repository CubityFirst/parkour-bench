/** Regression tests for the forgiving side of movement: what a slightly wrong input must still survive. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PlayerEvent } from '../src/game/events.ts';
import { RunSession } from '../src/game/RunSession.ts';
import { emptyInput, type InputFrame } from '../src/input/InputFrame.ts';
import { findMantle } from '../src/player/ParkourSystem.ts';
import { PlayerPhysics } from '../src/player/PlayerPhysics.ts';
import { TUNING } from '../src/player/tuning.ts';
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import { createLevel } from '../src/world/Level.ts';
import type { Solid } from '../src/world/types.ts';
import { DT, NORTH, floor, hold, player, run, solid } from './helpers.ts';

const EAST = -Math.PI / 2;
const WEST = Math.PI / 2;
const R = TUNING.halfWidth;
const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** A session with the courier placed somewhere on the real course, optionally already moving. */
function courier(x: number, y: number, z: number, vx = 0, vz = 0, flow = 0): RunSession {
  const session = new RunSession(createLevel());
  session.controller.respawn({ x, y, z });
  session.controller.velocity.x = vx;
  session.controller.velocity.z = vz;
  session.controller.flow = flow;
  return session;
}

/** One step with the given keys held; `...Pressed` flags are passed through as they are. */
const step = (session: RunSession, keys: Partial<InputFrame>, yaw: number): PlayerEvent[] =>
  session.step({ ...emptyInput(), ...keys }, yaw, DT);

// ---------------------------------------------------------------------------------------------------
// Ledge grab on parapeted roof edges
// ---------------------------------------------------------------------------------------------------

/** A tower with a parapet on its south edge (z = -18), built like the course's roofs. */
const parapeted = (top: number): Solid[] => [
  solid(0, [-6, 6, -30, top, -30, -18]),
  solid(1, [-6, 6, top, top + 0.24, -18.3, -18], {}, 'parapet'),
];

test('a parapeted roof edge is grabbed from just under the lip to 2 m below the roof', () => {
  for (const depth of [0.2, 0.5, 1.0, 1.5, 1.9, 2.0]) {
    const p = player(parapeted(0), { x: 0, y: -depth, z: -18 + R + 0.02 });
    const events = hold(p, 1, run);
    assert.ok(events.some((e) => e.type === 'mantle'), `no grab ${depth} m below the roof`);
    assert.ok(p.physics.grounded && p.position.y >= 0 && p.position.z < -18.3, `ended at ${JSON.stringify(p.position)}`);
  }
  const deep = player(parapeted(0), { x: 0, y: -2.6, z: -18 + R + 0.02 });
  assert.ok(!hold(deep, 1, run).some((e) => e.type === 'mantle'), 'an edge out of reach is not grabbed');
});

test('every parapeted roof edge of the course can be grabbed', () => {
  const level = createLevel();
  const physics = new PlayerPhysics(new CollisionWorld(level.solids));
  let edges = 0;
  let samples = 0;
  for (const rim of level.solids.filter((s) => s.kind === 'parapet')) {
    const tower = level.solids.find(
      (s) => s.kind === 'building' && s.max.y === rim.min.y && s.min.x <= rim.min.x && s.max.x >= rim.max.x && s.min.z <= rim.min.z && s.max.z >= rim.max.z,
    )!;
    // The thin horizontal side of a parapet crosses the face it guards.
    const eastWest = rim.max.x - rim.min.x < 0.31;
    const axis = eastWest ? 'x' : 'z';
    const along = eastWest ? 'z' : 'x';
    const outward = rim.max[axis] === tower.max[axis] ? 1 : -1;
    const face = outward === 1 ? tower.max[axis] : tower.min[axis];
    const fx = eastWest ? -outward : 0;
    const fz = eastWest ? 0 : -outward;
    let open = 0;
    for (let s = rim.min[along] + 0.6; s <= rim.max[along] - 0.6; s += 1) {
      for (const depth of [0.2, 0.6, 1.0, 1.4, 1.8, 2.0]) {
        const at = { x: s, y: tower.max.y - depth, z: s };
        at[axis] = face + outward * (R + 0.02);
        // Skip spots where something else is genuinely in the way, outside the face or on top.
        if (!physics.isFree(at.x, at.y, at.z, rim.max.y - at.y + TUNING.crouchHeight)) continue;
        if (!physics.isFree(at.x + fx * 0.78, rim.max.y, at.z + fz * 0.78, TUNING.crouchHeight)) continue;
        physics.position = at;
        const plan = findMantle(physics, fx, fz);
        assert.ok(plan && Math.abs(plan.to.y - rim.max.y) < 1e-6, `no grab ${depth} m down at ${JSON.stringify(at)}`);
        open += 1;
      }
    }
    assert.ok(open > 0, `parapet ${rim.id} was never tried`);
    samples += open;
    edges += 1;
  }
  assert.ok(edges > 40 && samples > 2000, `${edges} edges, ${samples} grabs`);
});

test('a jump that falls short of a parapeted roof by up to 2 m is recovered', () => {
  // Take-off edge and far face along the direction of travel (both gaps run toward -z or -x).
  const gaps = [
    { name: 'A to B', axis: 'z', edge: -60, face: -63.5, lane: 0, y: 24, landY: 24 },
    { name: 'B to C', axis: 'z', edge: -88, face: -93, lane: 1.5, y: 24, landY: 22.5 },
    { name: 'C to D', axis: 'z', edge: -113, face: -118, lane: 4.5, y: 22.5, landY: 23.2 },
    { name: 'D to E', axis: 'z', edge: -137, face: -143, lane: 0, y: 23.2, landY: 21.5 },
    { name: 'G to H', axis: 'z', edge: -172, face: -176.5, lane: 111, y: 20, landY: 19 },
    { name: 'J to K', axis: 'x', edge: 100, face: 95, lane: -271, y: 15.5, landY: 15 },
    { name: 'K to L', axis: 'x', edge: 73, face: 68.5, lane: -271, y: 15, landY: 15.6 },
  ] as const;
  let short = 0;
  for (const gap of gaps) {
    const yaw = gap.axis === 'z' ? NORTH : WEST;
    for (let k = 0; k <= 36; k++) {
      const early = k * 0.1;
      const runUp = gap.name === 'K to L' ? 1.4 : 4;
      const start = gap.edge + early + runUp;
      const [x, z] = gap.axis === 'z' ? [gap.lane, start] : [start, gap.lane];
      const [vx, vz] = gap.axis === 'z' ? [0, -TUNING.sprintSpeed] : [-TUNING.sprintSpeed, 0];
      // The same jump with no far roof tells how far below it the feet arrive.
      const takeOff =
        gap.axis === 'z' ? [x - 5, x + 5, -20, gap.y, gap.edge, z + 5] : [gap.edge, x + 5, -20, gap.y, z - 5, z + 5];
      const open = player([solid(0, takeOff)], { x, y: gap.y, z });
      open.velocity.x = vx;
      open.velocity.z = vz;
      const real = courier(x, gap.y, z, vx, vz);
      let pressed = false;
      let depth: number | null = null;
      let made = false;
      for (let i = 0; i < 600 && !made && real.falls === 0; i++) {
        const c = real.controller;
        const press: boolean = !pressed && c.position[gap.axis] <= gap.edge + early;
        pressed ||= press;
        const keys = { ...run, jumpPressed: press, jumpHeld: pressed };
        step(real, keys, yaw);
        if (depth === null) {
          open.step({ ...emptyInput(), ...keys }, yaw, DT);
          if (open.position[gap.axis] - R <= gap.face) depth = gap.landY - open.position.y;
        }
        made = c.physics.grounded && c.position[gap.axis] < gap.face && Math.abs(c.position.y - gap.landY) < 0.3;
      }
      if (depth !== null && depth <= 2) {
        assert.ok(made, `${gap.name}: pressed ${early.toFixed(1)} m early, ${depth.toFixed(2)} m short, and died`);
        if (depth > 0.2) short += 1;
      }
    }
  }
  assert.ok(short > 30, `only ${short} jumps fell short`);
});

// ---------------------------------------------------------------------------------------------------
// Arriving at a face off square
// ---------------------------------------------------------------------------------------------------

test('the red ledge is climbed however squarely the runner arrives', () => {
  for (const degrees of [-20, -5, 0, 5, 10, 20, 30, 45, 55]) {
    for (const sprint of [true, false]) {
      for (const delay of [0, 0.15, 0.4]) {
        // Run north up roof I1 at the 2.2 m ledge, press Space `delay` after touching its face.
        const session = courier(degrees > 0 ? 116 : 108, 18.5, -229);
        const c = session.controller;
        let touched = 0;
        for (let i = 0; i < 600 && c.state !== 'mantle'; i++) {
          if (touched > 0 || c.position.z - R <= -236 + 0.01) touched += DT;
          const press = touched >= delay + DT && touched < delay + 2 * DT;
          step(session, { moveForward: 1, sprint, jumpPressed: press, jumpHeld: touched > delay }, radians(degrees));
        }
        assert.equal(c.state, 'mantle', `${degrees} degrees, sprint ${sprint}, press ${delay} s after contact`);
      }
    }
  }
});

test('running into a wall nearly head on does not turn into a sideways sprint', () => {
  const wall = solid(1, [-60, 60, 0, 4, -21, -20]);
  for (const degrees of [4, 10, 20]) {
    const p = player([floor(), wall]);
    while (p.position.z - R > -20 + 1e-3) hold(p, DT, run, radians(degrees));
    hold(p, 0.5, run, radians(degrees));
    const along = TUNING.sprintSpeed * Math.sin(radians(degrees));
    assert.ok(p.speed < along + 0.1, `${degrees} degrees: ${p.speed.toFixed(2)} m/s along the wall`);
  }
  // A glancing line along the same wall keeps its pace.
  const p = player([floor(), wall], { x: 40, y: 0, z: -19 });
  hold(p, 1.5, run, WEST - radians(8));
  assert.ok(p.position.z - R < -20 + 0.01, 'reached the wall');
  assert.ok(p.speed > TUNING.sprintSpeed, `speed ${p.speed}`);
});

test('leaning on a red running wall on the way in costs no speed', () => {
  // Runners hug these before the jump that starts the wall run, so they keep their pace against them.
  const along = (runnable: boolean): number => {
    const p = player([floor(), solid(1, [-60, 60, 0, 4, -21, -20], { runnable })]);
    hold(p, 4, { ...run, moveStrafe: 1 });
    assert.ok(p.position.z - R < -20 + 0.01, 'reached the wall');
    return p.speed;
  };
  assert.ok(along(true) > TUNING.sprintSpeed - 0.1, `red: ${along(true)}`);
  assert.ok(along(false) < TUNING.sprintSpeed * 0.85, `plain: ${along(false)}`);
});

// ---------------------------------------------------------------------------------------------------
// Wall runs
// ---------------------------------------------------------------------------------------------------

test('a late or second Space just after a wall run latches does not kick off', () => {
  const walls = [
    { name: 'span', x: 70, y: 20.5, z: -146.75, dx: 1, dz: 0, yaw: EAST, land: (p: { x: number; y: number }) => p.x > 97.5 && p.y > 19.7 },
    { name: 'gauntlet', x: 102.6, y: 19, z: -197.3, dx: 0, dz: -1, yaw: NORTH, land: (p: { z: number; y: number }) => p.z < -219.5 && p.y > 18.2 },
  ];
  for (const wall of walls) {
    for (const [speed, flow] of [[TUNING.sprintSpeed, 0], [TUNING.sprintSpeed + TUNING.flowBonus, 1]]) {
      /** Press Space `late` s after leaving the roof and, optionally, again `again` s after latching. */
      const attempt = (late: number, again: number | null): boolean => {
        const session = courier(wall.x, wall.y, wall.z, wall.dx * speed, wall.dz * speed, flow);
        const c = session.controller;
        let off = 0;
        let latched: number | null = null;
        for (let i = 0; i < 720 && session.falls === 0; i++) {
          if (off > 0 || !c.physics.grounded) off += DT;
          if (latched !== null) latched += DT;
          const first = off >= late + DT && off < late + 2 * DT;
          const second = again !== null && latched !== null && latched >= again && latched < again + DT;
          const held = (off > late && off < late + 0.1) || (again !== null && latched !== null && latched >= again);
          const events = step(session, { ...run, jumpPressed: first || second, jumpHeld: held }, wall.yaw);
          if (latched === null && events.some((e) => e.type === 'wallRunStart')) latched = 0;
          if (c.physics.grounded && wall.land(c.position)) return true;
        }
        return false;
      };
      for (let late = 0; late <= 0.6; late += 1 / 60) {
        assert.ok(attempt(late, null), `${wall.name} at ${speed} m/s: Space ${late.toFixed(2)} s after the edge`);
      }
      for (const again of [0.02, 0.08, 0.14, 0.2, 0.26]) {
        assert.ok(attempt(0, again), `${wall.name} at ${speed} m/s: second Space ${again} s after latching`);
      }
    }
  }
});

// ---------------------------------------------------------------------------------------------------
// Springboard
// ---------------------------------------------------------------------------------------------------

interface Approach {
  speed?: number;
  jumpAt?: number;
  holdJump?: number;
  slideAt?: number;
}

/** Sprint west over roof L toward the springboard; true when the runner ends up standing on roof M. */
function springboard({ speed = TUNING.sprintSpeed, jumpAt, holdJump = 0.4, slideAt }: Approach): boolean {
  const session = courier(64, 15.6, -271, -speed, 0, speed > TUNING.sprintSpeed ? 1 : 0);
  const c = session.controller;
  let jumped = 0;
  let sliding = false;
  for (let i = 0; i < 720 && session.falls === 0; i++) {
    const jumpNow: boolean = jumpAt !== undefined && jumped === 0 && c.position.x <= jumpAt;
    const slideNow: boolean = slideAt !== undefined && !sliding && c.position.x <= slideAt;
    if (jumpNow || jumped > 0) jumped += DT;
    sliding ||= slideNow;
    step(session, { ...run, jumpPressed: jumpNow, jumpHeld: jumped > 0 && jumped < holdJump, slidePressed: slideNow, slideHeld: sliding }, WEST);
    if (c.physics.grounded && c.position.x < 37.5 && c.position.y > 16.5) return true;
  }
  return false;
}

test('Space anywhere before the springboard still reaches the far roof', () => {
  for (const speed of [TUNING.sprintSpeed, TUNING.sprintSpeed + TUNING.flowBonus]) {
    for (const holdJump of [0.08, 0.4]) {
      for (let jumpAt = 57; jumpAt >= 45.1; jumpAt -= 0.25) {
        assert.ok(springboard({ speed, jumpAt, holdJump }), `${speed} m/s: Space at x=${jumpAt} held ${holdJump} s`);
      }
    }
  }
});

test('sliding off the springboard launches, with or without Space', () => {
  for (const slideAt of [53, 50, 47, 45.6]) assert.ok(springboard({ slideAt }), `slide from x=${slideAt}`);
  for (const jumpAt of [52, 49, 47, 45.5]) assert.ok(springboard({ slideAt: 53, jumpAt }), `slide, then Space at x=${jumpAt}`);
});

test('only a running jump toward the drop is left to the springboard', () => {
  const jumps = (events: PlayerEvent[]): string[] => events.flatMap((e) => (e.type === 'jump' ? [e.kind] : []));
  const walking = courier(50, 15.6, -271);
  assert.deepEqual(jumps(step(walking, { moveForward: 1, jumpPressed: true, jumpHeld: true }, WEST)), ['ground']);
  // Crossing the roof just beside the ramp is not a run-up.
  const across = courier(47, 15.6, -266, 0, -TUNING.sprintSpeed);
  assert.deepEqual(jumps(step(across, { ...run, jumpPressed: true, jumpHeld: true }, NORTH)), ['ground']);
});

// ---------------------------------------------------------------------------------------------------
// Landing impact and the zipline
// ---------------------------------------------------------------------------------------------------

test('every landing reports its fall speed', () => {
  for (let height = 0.5; height < 6; height += 0.03) {
    const p = player([floor()], { x: 0, y: height, z: 0 });
    const land = hold(p, 1.5).find((e) => e.type === 'land');
    assert.ok(land && land.impact > Math.sqrt(2 * TUNING.gravityFall * height) - 0.5, `drop of ${height.toFixed(2)} m`);
  }
  // Clipping the lip of a roof on the way down is a landing too.
  const clip = player([solid(0, [-5, 5, -10, 0, -20, -5])], { x: 0, y: 3, z: -3 });
  clip.velocity.z = -3.57;
  const land = hold(clip, 0.6).find((e) => e.type === 'land');
  assert.ok(clip.physics.grounded && land && land.impact > 12, `impact ${land?.impact}`);
});

test('the zipline offers a drop only where letting go is survived', () => {
  /** Grab the cable from roof M and ride it for `steps` fixed steps. */
  const ride = (steps: number): RunSession => {
    const session = courier(16.4, 16.8, -271);
    step(session, { usePressed: true }, WEST);
    for (let i = 0; i < steps; i++) step(session, {}, WEST);
    return session;
  };
  assert.equal(courier(16.4, 16.8, -271).controller.dropSafe, false, 'not on a cable');
  let offered = 0;
  let refused = 0;
  for (let steps = 0; ; steps += 6) {
    const { controller } = ride(steps);
    if (controller.state !== 'zipline') break;
    const { x } = controller.position;
    const safe = controller.dropSafe;
    if (x < 13 && x > -10) assert.equal(safe, false, `over the gap at x=${x}`);
    if (x < -14) assert.equal(safe, true, `over the finish roof at x=${x}`);
    if (!safe) {
      refused += 1;
      continue;
    }
    offered += 1;
    for (const keys of [{}, run, { moveForward: -1 }, { moveStrafe: 1 }, { moveStrafe: -1 }]) {
      const fork = ride(steps);
      step(fork, { ...keys, slidePressed: true }, WEST);
      // Keep holding until touchdown, then let go: what the runner does afterwards is their own.
      for (let i = 0; i < 240 && !fork.controller.physics.grounded && fork.falls === 0; i++) step(fork, keys, WEST);
      for (let i = 0; i < 120; i++) step(fork, {}, WEST);
      assert.ok(fork.falls === 0 && fork.controller.position.y > 9, `dropped at x=${x} holding ${JSON.stringify(keys)}`);
    }
  }
  assert.ok(offered > 3 && refused > 3, `offered ${offered}, refused ${refused}`);
});
