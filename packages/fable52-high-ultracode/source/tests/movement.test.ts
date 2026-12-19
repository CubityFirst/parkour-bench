/**
 * Movement tests: collision reliability, ground / air physics, jump timing
 * helpers, slide, wall run, vault, mantle, respawn and a long fuzz run.
 *
 * Every test builds a small box world by hand and drives the real
 * PlayerController through the `Sim` helper (a virtual keyboard).
 * The runner travels along +X unless a test says otherwise (yaw = -90
 * degrees: right is +Z, left is -Z), and floors have their top at y = 0.
 */
import type { LevelBox, PlayerEvent } from '../src/core/types';
import { TUNING } from '../src/player/Tuning';
import type { Tuning } from '../src/player/Tuning';
import { CollisionWorld } from '../src/world/CollisionWorld';
import {
  Sim,
  YAW_PLUS_X,
  box,
  measureGroundSpeed,
  measureJumpApex,
  measureLowestSlideClearance,
  measureSprintJump,
  measureWallRun,
} from './capabilities';
import { assert, assertBetween, assertEqual, assertGreater, assertLess, assertNear, test } from './harness';

const T = TUNING;
const W = 6; // half width of the test roofs

/** A flat roof, top at y = 0. */
function floor(minX = -40, maxX = 120): LevelBox {
  return box(minX, -20, -W, maxX, 0, W);
}

/** Steps and fails as soon as the player's box is inside a collider. */
function runChecked(sim: Sim, seconds: number, each?: (sim: Sim) => void): void {
  sim.run(seconds, (s) => {
    assert(!s.isInsideGeometry(), `player inside geometry at t=${s.time.toFixed(3)} state=${s.snap.state}`);
    if (each) each(s);
  });
}

function eventsOfType<K extends PlayerEvent['type']>(sim: Sim, type: K): Extract<PlayerEvent, { type: K }>[] {
  return sim.events.filter((event): event is Extract<PlayerEvent, { type: K }> => event.type === type);
}

/** Deterministic random numbers (mulberry32). */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ===========================================================================
// Collision world
// ===========================================================================

test('collision world: queries match a brute-force check over 1500 boxes', () => {
  const random = seededRandom(7);
  const boxes: LevelBox[] = [];
  for (let i = 0; i < 1500; i++) {
    const x = random() * 400 - 200;
    const y = random() * 40 - 20;
    const z = random() * 400 - 200;
    boxes.push(box(x, y, z, x + 0.2 + random() * 12, y + 0.2 + random() * 8, z + 0.2 + random() * 12));
  }
  boxes.push(box(0, 0, 0, 1, 1, 1, { collide: false }));
  const world = new CollisionWorld(boxes);
  assertEqual(world.colliders.length, 1500, 'boxes with collide === false are ignored');

  for (let i = 0; i < 400; i++) {
    const x = random() * 420 - 210;
    const y = random() * 50 - 25;
    const z = random() * 420 - 210;
    const sx = random() * 6;
    const sy = random() * 6;
    const sz = random() * 6;
    const expected = world.colliders
      .filter((c) => c.minX < x + sx && c.maxX > x && c.minY < y + sy && c.maxY > y && c.minZ < z + sz && c.maxZ > z)
      .map((c) => c.id)
      .sort((a, b) => a - b);
    const found = world
      .queryBox(x, y, z, x + sx, y + sy, z + sz)
      .map((c) => c.id)
      .sort((a, b) => a - b);
    assertEqual(found.join(','), expected.join(','), 'queryBox result');
    assertEqual(world.overlapsBox(x, y, z, x + sx, y + sy, z + sz), expected.length > 0, 'overlapsBox result');
  }
});

test('collision world: touching boxes do not overlap', () => {
  const world = new CollisionWorld([box(0, 0, 0, 1, 1, 1)]);
  assert(!world.overlapsBox(1, 0, 0, 2, 1, 1), 'sharing a face is not an overlap');
  assert(!world.overlapsBox(0, 1, 0, 1, 2, 1), 'standing on top is not an overlap');
  assert(world.overlapsBox(0.999, 0, 0, 2, 1, 1));
});

test('collision world: raycast returns the nearest face, its normal and the collider', () => {
  const world = new CollisionWorld([
    box(10, 0, -1, 12, 4, 1, { name: 'near' }),
    box(20, 0, -1, 22, 4, 1, { name: 'far' }),
    box(-50, -1, -50, 50, 0, 50, { name: 'ground' }),
  ]);
  const forward = world.raycast({ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, 100);
  assert(forward, 'the ray must hit');
  assertNear(forward.distance, 10, 1e-9);
  assertEqual(forward.collider.box.name, 'near');
  assertEqual(forward.normal.x, -1);
  assertNear(forward.point.x, 10, 1e-9);

  const down = world.raycast({ x: 5, y: 3, z: 0 }, { x: 0, y: -2, z: 0 }, 100);
  assert(down, 'the downward ray must hit');
  assertNear(down.distance, 3, 1e-9);
  assertEqual(down.normal.y, 1);
  assertEqual(down.collider.box.name, 'ground');

  assertEqual(world.raycast({ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, 9.9), null, 'out of range');
  assertEqual(world.raycast({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }, 100), null, 'nothing above');

  // Diagonal ray across many grid cells, compared with a brute-force slab test.
  const diagonal = world.raycast({ x: -40, y: 2, z: -30 }, { x: 60.5, y: 0, z: 30 }, 200);
  assert(diagonal, 'the diagonal ray must hit');
  assertEqual(diagonal.collider.box.name, 'far');
});

// ===========================================================================
// No tunnelling
// ===========================================================================

test('no fall-through at terminal speed onto a 0.15 m floor (60, 120 and 30 Hz)', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 30]) {
    const sim = new Sim([box(-5, -0.15, -5, 5, 0, 5)], { spawn: [0, 400, 0], dt });
    let impact = 0;
    const landed = sim.runUntil((s) => {
      for (const event of s.stepEvents) if (event.type === 'land') impact = event.impactSpeed;
      return s.snap.grounded || s.snap.position.y < -1;
    }, 30);
    assert(landed, 'the fall must end');
    assertEqual(sim.snap.position.y, 0, `must rest exactly on the floor (dt ${dt.toFixed(4)})`);
    assertNear(impact, T.terminalSpeed, 0.01, 'the impact happens at terminal speed');
    sim.run(0.5);
    assertEqual(sim.snap.position.y, 0);
    assertEqual(sim.snap.state, 'ground');
  }
});

test('no tunnelling through a 0.15 m wall at 20 m/s (running and jumping, 120 and 60 Hz)', () => {
  const fast: Tuning = { ...T, walkSpeed: 20, sprintSpeed: 20, airMaxSpeed: 20 };
  for (const dt of [1 / 120, 1 / 60]) {
    for (const jump of [false, true]) {
      // A thin, tall wall: too high to climb, hit head-on so no wall run either.
      const sim = new Sim([floor(), box(30, 0, -W, 30.15, 9, W)], { tuning: fast, dt });
      sim.holdSprint();
      let topSpeed = 0;
      sim.run(3, (s) => {
        topSpeed = Math.max(topSpeed, s.snap.speed);
        if (jump && s.snap.position.x > 26 && s.snap.grounded && s.snap.speed > 19) s.press('jump');
        assert(s.snap.position.x <= 30 - T.radius + 1e-9, `passed through the wall (x=${s.snap.position.x})`);
        assert(!s.isInsideGeometry(), 'inside geometry');
      });
      assertNear(topSpeed, 20, 0.01, 'the wall must be hit at 20 m/s');
      assertNear(sim.snap.position.x, 30 - T.radius, 1e-6, 'the player ends up against the wall');
    }
  }
});

// ===========================================================================
// Ground movement
// ===========================================================================

test('running across tiled-roof seams is perfectly smooth', () => {
  // A roof tiled from 2 x 2 m building blocks (deep boxes, so every seam has vertical faces below it).
  const tiles: LevelBox[] = [];
  for (let x = -10; x < 60; x += 2) for (let z = -10; z < 10; z += 2) tiles.push(box(x, -20, z, x + 2, 0, z + 2));
  // Run diagonally so both X and Z seams are crossed at every possible offset.
  const sim = new Sim(tiles, { spawn: [-8, 0, -7.3], yaw: YAW_PLUS_X - 0.22 });
  sim.holdSprint();
  sim.run(1);
  const eye = sim.snap.eyeHeight;
  sim.run(4, (s) => {
    assertEqual(s.snap.position.y, 0, 'y must stay exactly constant');
    assertEqual(s.snap.state, 'ground');
    assertNear(s.snap.speed, T.sprintSpeed, 1e-6, 'no speed may be lost on a seam');
    assertEqual(s.snap.eyeHeight, eye, 'the eye height must not move');
  });
  assert(!sim.has('land') && !sim.has('jump'), 'no landing / jump events on flat ground');
  assertGreater(sim.snap.position.x, 30);

  // The same while sliding.
  const slider = new Sim(tiles, { spawn: [-8, 0, -7.3], yaw: YAW_PLUS_X - 0.22 });
  slider.holdSprint();
  slider.run(1);
  slider.press('slide');
  slider.run(1, (s) => {
    assertEqual(s.snap.position.y, 0);
    assertEqual(s.snap.state, 'slide');
  });
  assertEqual(slider.player.depenetrationCount, 0);
});

test('step-up climbs small ledges, keeps speed and moves the eye smoothly', () => {
  const sim = new Sim([floor(), box(5, 0, -W, 40, 0.3, W)]);
  sim.holdSprint();
  let previousEye = sim.snap.position.y + sim.snap.eyeHeight;
  let largestEyeJump = 0;
  let largestFeetJump = 0;
  let previousY = 0;
  runChecked(sim, 1.5, (s) => {
    const eyeWorld = s.snap.position.y + s.snap.eyeHeight;
    largestEyeJump = Math.max(largestEyeJump, Math.abs(eyeWorld - previousEye));
    largestFeetJump = Math.max(largestFeetJump, Math.abs(s.snap.position.y - previousY));
    previousEye = eyeWorld;
    previousY = s.snap.position.y;
    assert(s.snap.grounded, 'stepping up must not make the player airborne');
    if (s.time > 0.5) assertNear(s.snap.speed, T.sprintSpeed, 1e-6, 'no speed lost on the step');
  });
  assertEqual(sim.snap.position.y, 0.3, 'the player is on the step');
  assertNear(largestFeetJump, 0.3, 1e-9, 'the feet go up in one go');
  assertLess(largestEyeJump, 0.05, 'the eye glides instead of popping');
  assertNear(sim.snap.eyeHeight, T.standEyeHeight, 0.005, 'the eye settles at standing height');
  assert(!sim.has('land') && !sim.has('jump'));
});

test('a ledge higher than stepHeight is not stepped onto', () => {
  const sim = new Sim([floor(), box(5, 0, -W, 40, T.stepHeight + 0.06, W, { noClimb: true })]);
  sim.holdSprint();
  runChecked(sim, 2);
  assertEqual(sim.snap.position.y, 0);
  assertNear(sim.snap.position.x, 5 - T.radius, 1e-6, 'the player stops at the ledge');
  assertLess(sim.snap.speed, 0.01);
});

test('step-down keeps the player grounded; a real drop becomes a fall', () => {
  const small = new Sim([floor(-40, 5), box(5, -20, -W, 60, -0.3, W)]);
  small.holdSprint();
  let largestEyeJump = 0;
  let previousEye = small.snap.eyeHeight;
  runChecked(small, 1.5, (s) => {
    assert(s.snap.grounded, 'walking down a small step stays grounded');
    const eyeWorld = s.snap.position.y + s.snap.eyeHeight;
    largestEyeJump = Math.max(largestEyeJump, Math.abs(eyeWorld - previousEye));
    previousEye = eyeWorld;
  });
  assertEqual(small.snap.position.y, -0.3);
  assertLess(largestEyeJump, 0.05, 'the eye glides down');
  assert(!small.has('land'), 'no landing event for a step-down');

  const drop = new Sim([floor(-40, 5), box(5, -20, -W, 60, -1.5, W)]);
  drop.holdSprint();
  let wasAirborne = false;
  runChecked(drop, 2, (s) => {
    if (s.snap.state === 'air') wasAirborne = true;
  });
  assert(wasAirborne, 'a 1.5 m drop is a fall');
  assertEqual(drop.count('land'), 1);
  assertEqual(drop.snap.position.y, -1.5);
});

test('sprint is faster than walking and both are reached quickly', () => {
  const walk = measureGroundSpeed(false);
  const sprint = measureGroundSpeed(true);
  assertNear(walk.topSpeed, T.walkSpeed, 1e-6);
  assertNear(sprint.topSpeed, T.sprintSpeed, 1e-6);
  assertGreater(sprint.topSpeed, walk.topSpeed * 1.4, 'sprint must be clearly faster');
  assertLess(walk.timeToTop, 0.2, 'walking speed is reached at once');
  assertLess(sprint.timeToTop, 0.45, 'sprint speed is reached quickly');
  assertGreater(sprint.timeToTop, walk.timeToTop, 'the sprint builds up (smooth acceleration)');
});

test('sprint needs forward movement; strafing and backpedalling use walk speed', () => {
  for (const [moveX, moveZ] of [
    [1, 0],
    [0, -1],
    [-1, -1],
  ] as const) {
    const sim = new Sim([floor()]);
    sim.input.moveX = moveX;
    sim.input.moveZ = moveZ;
    sim.input.sprint = true;
    sim.run(2);
    assertNear(sim.snap.speed, T.walkSpeed, 1e-6, `moveX=${moveX} moveZ=${moveZ}`);
    assert(!sim.snap.sprinting);
  }
  const diagonal = new Sim([floor()]);
  diagonal.input.moveX = 1;
  diagonal.input.moveZ = 1;
  diagonal.input.sprint = true;
  diagonal.run(2);
  assertNear(diagonal.snap.speed, T.sprintSpeed, 1e-6, 'forward + strafe still sprints, at the same top speed');
  assert(diagonal.snap.sprinting);
});

test('releasing the keys stops the player quickly (friction), turning keeps the speed', () => {
  const sim = new Sim([floor()]);
  sim.holdSprint();
  sim.run(1.5);
  sim.releaseAll();
  const startX = sim.snap.position.x;
  sim.runUntil((s) => s.snap.speed === 0, 2);
  assertLess(sim.time - 1.5, 0.3, 'stops within 0.3 s');
  assertLess(sim.snap.position.x - startX, 1.2, 'stops within 1.2 m');

  // A 90 degree turn at full sprint: the velocity swings round without losing speed.
  const turner = new Sim([box(-60, -20, -60, 60, 0, 60)]);
  turner.holdSprint();
  turner.run(1.5);
  turner.input.yaw = YAW_PLUS_X - Math.PI / 2;
  let slowest = Infinity;
  turner.run(0.6, (s) => {
    slowest = Math.min(slowest, s.snap.speed);
  });
  assertGreater(slowest, T.sprintSpeed - 0.01, 'no speed lost in the turn');
  assertNear(turner.snap.velocity.z, T.sprintSpeed, 0.01, 'now running along the new direction');
});

test('pushing into a wall slides along it at the speed the angle gives; no sticking', () => {
  // The wall is built from several boxes: its seams must not catch the player either.
  const boxes: LevelBox[] = [floor(-40, 300)];
  for (let x = -10; x < 280; x += 1.7) boxes.push(box(x, 0, 1, x + 1.7, 5, 2, { noWallRun: true }));
  let previousSpeed = Infinity;
  for (const degrees of [10, 30, 45, 60, 70, 80, 85]) {
    const angle = (degrees * Math.PI) / 180;
    const sim = new Sim(boxes, { spawn: [-6, 0, 0.6], yaw: YAW_PLUS_X - angle });
    sim.holdSprint();
    sim.run(3);
    let slowest = Infinity;
    let fastest = 0;
    sim.run(1, (s) => {
      slowest = Math.min(slowest, s.snap.speed);
      fastest = Math.max(fastest, s.snap.speed);
      assert(!s.isInsideGeometry());
    });
    assertNear(slowest, T.sprintSpeed * Math.cos(angle), 0.02, `speed along the wall at ${degrees} degrees`);
    assertNear(fastest, slowest, 1e-6, 'steady, no jitter');
    assertLess(slowest, previousSpeed, 'a steeper angle is slower, without sudden cliffs');
    previousSpeed = slowest;
    assertNear(sim.snap.position.z, 1 - T.radius, 0.001, 'against the wall');
  }
  // Brushing a wall for a moment costs almost nothing (the excess speed bleeds off gently).
  const brush = new Sim(boxes, { spawn: [-6, 0, 0.6], yaw: YAW_PLUS_X - 0.5 });
  brush.holdSprint();
  brush.run(0.7);
  brush.input.yaw = YAW_PLUS_X;
  brush.run(0.2);
  assertGreater(brush.snap.speed, T.sprintSpeed - 1, 'a short scrape keeps the momentum');
});

test('clipping the corner of an obstacle slips around it instead of stopping dead', () => {
  const clip = (overlap: number, airborne: boolean): Sim => {
    // A tall block whose corner sticks `overlap` metres into the runner's lane.
    const block = box(5, 0, T.radius - overlap, 7, 6, 4, { noClimb: true, noWallRun: true });
    const sim = new Sim([floor(), block], { spawn: [-6, 0, 0] });
    sim.holdSprint();
    if (airborne) {
      sim.runUntil((s) => s.snap.position.x > 3, 3);
      sim.press('jump');
    }
    runChecked(sim, 2.5);
    return sim;
  };
  for (const airborne of [false, true]) {
    const grazing = clip(0.1, airborne);
    assertGreater(grazing.snap.position.x, 10, 'a 10 cm clip does not stop the runner');
    assertNear(grazing.snap.speed, T.sprintSpeed, 0.01, 'and costs no speed');
    assertNear(grazing.snap.position.z, -0.1, 0.01, 'the body moved over just enough');

    const solid = clip(0.25, airborne);
    assertNear(solid.snap.position.x, 5 - T.radius, 1e-6, 'a real hit still stops the runner');
  }
  // A gap that is a little too narrow must not make the body jitter through or hover.
  const narrow = new Sim(
    [
      floor(),
      box(5, 0, 0.2, 7, 6, 4, { noClimb: true, noWallRun: true }),
      box(5, 0, -4, 7, 6, -0.2, { noClimb: true, noWallRun: true }),
    ],
    { spawn: [-6, 0, 0] },
  );
  narrow.holdSprint();
  runChecked(narrow, 2.5);
  assertNear(narrow.snap.position.x, 5 - T.radius, 1e-6, 'stopped in front of a gap that is too narrow');
  assertNear(narrow.snap.position.z, 0, 1e-6, 'without being shuffled sideways');
  assertLess(narrow.snap.speed, 1e-6);
  const stridesBefore = narrow.count('footstep');
  narrow.run(1);
  assertEqual(narrow.count('footstep'), stridesBefore, 'no footsteps while stuck against it');
});

test('momentum above the max speed decays gently instead of snapping', () => {
  const sim = new Sim([floor()]);
  sim.holdSprint();
  sim.run(1.5);
  // Slide (boost) and jump out of it at once: lands faster than sprint speed.
  sim.press('slide');
  sim.run(0.05);
  sim.release('slide');
  sim.press('jump');
  assert(
    sim.runUntil((s) => s.stepHad('land'), 3),
    'must land',
  );
  const landingSpeed = sim.snap.speed;
  assertGreater(landingSpeed, T.sprintSpeed + 1, 'the test needs a landing above sprint speed');
  let previous = landingSpeed;
  let largestDrop = 0;
  sim.run(0.1, (s) => {
    largestDrop = Math.max(largestDrop, previous - s.snap.speed);
    previous = s.snap.speed;
  });
  assertGreater(sim.snap.speed, T.sprintSpeed + 0.7, 'still clearly above sprint speed 0.1 s after landing');
  assertLess(largestDrop, T.overspeedDecay / 120 + 1e-9, 'never more than the gentle decay per step');
  sim.run(0.15);
  assertGreater(sim.snap.speed, T.sprintSpeed + 0.2, 'still above sprint speed a quarter of a second after landing');
  sim.run(1.5);
  assertNear(sim.snap.speed, T.sprintSpeed, 1e-6, 'eventually back at sprint speed');
});

// ===========================================================================
// Jumping
// ===========================================================================

test('coyote jump works shortly after leaving an edge and expires afterwards', () => {
  const attempt = (delay: number): Sim => {
    const sim = new Sim([floor(-40, 0)], { spawn: [-6, 0, 0] });
    sim.holdSprint();
    assert(
      sim.runUntil((s) => !s.snap.grounded, 3),
      'must run off the edge',
    );
    sim.run(delay);
    sim.press('jump');
    sim.run(0.05);
    return sim;
  };
  const inTime = attempt(T.coyoteTime - 0.03);
  assertEqual(inTime.count('jump'), 1, 'a jump just inside the coyote window fires');
  assertGreater(inTime.snap.velocity.y, 5, 'and really sends the player upwards');

  const late = attempt(T.coyoteTime + 0.03);
  assertEqual(late.count('jump'), 0, 'a jump after the coyote window does nothing');
  assertLess(late.snap.velocity.y, 0);
});

test('a jump cannot be repeated in mid-air', () => {
  const sim = new Sim([floor()]);
  sim.holdSprint();
  sim.run(1);
  sim.press('jump');
  sim.run(0.25);
  sim.release('jump');
  sim.press('jump');
  sim.run(0.15);
  assertEqual(sim.count('jump'), 1, 'no double jump');
});

test('a buffered jump fires on landing; an early press does not', () => {
  const attempt = (pressBeforeLanding: number): Sim => {
    const reference = measureSprintJump();
    const sim = new Sim([floor()]);
    sim.holdSprint();
    sim.run(2);
    sim.press('jump');
    sim.run(0.1);
    sim.release('jump');
    sim.input.jumpHeld = true; // keep the first jump at full height
    sim.run(reference.airTime - 0.1 - pressBeforeLanding);
    assertEqual(sim.snap.state, 'air', 'still airborne when the second press happens');
    sim.press('jump');
    sim.run(pressBeforeLanding + 0.1);
    return sim;
  };
  const buffered = attempt(T.jumpBufferTime - 0.04);
  assertEqual(buffered.count('land'), 1);
  assertEqual(buffered.count('jump'), 2, 'the buffered press jumps again on landing');
  assertEqual(buffered.snap.state, 'air');
  assertGreater(buffered.snap.speed, T.sprintSpeed - 0.05, 'the bounce keeps the speed');

  const early = attempt(T.jumpBufferTime + 0.06);
  assertEqual(early.count('jump'), 1, 'a press long before landing is forgotten');
  assertEqual(early.snap.state, 'ground');
});

test('a short tap jumps lower than a held jump', () => {
  const held = measureJumpApex(true);
  const tap = measureJumpApex(false);
  assertBetween(held, 1.2, 1.45, 'held jump apex');
  assertLess(tap, held * 0.5, 'a tap is a much lower hop');
  assertGreater(tap, 0.15, 'but still a hop');

  // Releasing half-way gives something in between.
  const sim = new Sim([floor()]);
  sim.press('jump');
  sim.run(0.15);
  sim.release('jump');
  let apex = 0;
  sim.runUntil((s) => {
    apex = Math.max(apex, s.snap.position.y);
    return s.stepHad('land');
  }, 3);
  assertBetween(apex, tap + 0.1, held - 0.1, 'medium press');
});

test('head bump on a ceiling zeroes the upward speed', () => {
  const sim = new Sim([floor(), box(-3, 2.3, -3, 3, 2.6, 3)]);
  sim.press('jump');
  let highest = 0;
  let bumped = false;
  runChecked(sim, 1, (s) => {
    highest = Math.max(highest, s.snap.position.y);
    if (s.snap.position.y > 0.49 && s.snap.velocity.y <= 0) bumped = true;
  });
  assertNear(highest, 2.3 - T.standHeight, 1e-6, 'the head stops exactly at the ceiling');
  assert(bumped);
  assertLess(sim.time, 1.01);
  assertEqual(sim.snap.state, 'ground', 'and the player comes straight back down');
});

test('air control cannot build speed beyond the limit', () => {
  // Standing jump, then hold forward: speed is capped at airMaxSpeed.
  const standing = new Sim([floor()]);
  standing.press('jump');
  standing.step();
  standing.input.moveZ = 1;
  standing.input.sprint = true;
  let fastest = 0;
  standing.runUntil((s) => {
    if (s.snap.state === 'air') fastest = Math.max(fastest, s.snap.speed);
    return s.stepHad('land');
  }, 3);
  assertGreater(fastest, T.airMaxSpeed * 0.9, 'air control does move a standing jump');
  assertLess(fastest, T.airMaxSpeed + 1e-6, 'but never beyond airMaxSpeed');

  // Sprint jump while swinging the view and strafing ("air strafing"): never faster than take-off.
  const strafer = new Sim([box(-80, -20, -80, 80, 0, 80)]);
  strafer.holdSprint();
  strafer.run(1.5);
  const takeoff = strafer.snap.speed;
  strafer.press('jump');
  let step = 0;
  strafer.runUntil((s) => {
    step++;
    s.input.yaw += 0.03;
    s.input.moveX = step % 40 < 20 ? 1 : -1;
    if (s.snap.state === 'air') assertLess(s.snap.speed, takeoff + 1e-6, 'air strafing must not gain speed');
    return s.stepHad('land');
  }, 3);

  // It can redirect: steering sideways changes the direction of travel.
  const steer = new Sim([box(-80, -20, -80, 80, 0, 80)]);
  steer.holdSprint();
  steer.run(1.5);
  steer.press('jump');
  steer.step();
  steer.input.moveZ = 0;
  steer.input.moveX = 1;
  steer.runUntil((s) => s.stepHad('land'), 3);
  assertGreater(steer.snap.position.z, 1.0, 'air steering moves the landing point sideways');
});

test('jump distance is the same at 60, 120 and 240 Hz (within 2 %)', () => {
  const at60 = measureSprintJump(T, 1 / 60);
  const at120 = measureSprintJump(T, 1 / 120);
  const at240 = measureSprintJump(T, 1 / 240);
  assertBetween(at120.distance, 4.6, 6.2, 'sprint jump length');
  for (const other of [at60, at240]) {
    assertLess(Math.abs(other.distance - at120.distance) / at120.distance, 0.02, 'jump length');
    assertLess(Math.abs(other.apex - at120.apex) / at120.apex, 0.02, 'jump apex');
  }

  // The whole scenario (accelerate, jump at t = 1 s, land, keep running) ends at the same place.
  const scenario = (dt: number): number => {
    const sim = new Sim([floor()], { dt });
    sim.holdSprint();
    sim.run(1);
    sim.press('jump');
    sim.run(1.5);
    assertEqual(sim.count('land'), 1);
    return sim.snap.position.x;
  };
  const x120 = scenario(1 / 120);
  assertLess(Math.abs(scenario(1 / 60) - x120) / x120, 0.02, 'position after 2.5 s at 60 Hz');
  assertLess(Math.abs(scenario(1 / 240) - x120) / x120, 0.02, 'position after 2.5 s at 240 Hz');

  // A gap that 120 Hz clears with a little margin is cleared at every rate.
  const gap = at120.distance - 0.15;
  for (const dt of [1 / 60, 1 / 120, 1 / 240]) {
    const sim = new Sim([floor(-40, 0), box(gap, -20, -W, gap + 40, 0, W)], { spawn: [-12, 0, 0], dt });
    sim.holdSprint();
    sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
    sim.press('jump');
    sim.runUntil((s) => s.stepHad('land') || s.snap.position.y < -3, 4);
    assert(sim.standsAt(0), `the gap must be cleared at dt=${dt.toFixed(4)}`);
  }
});

test('landing keeps horizontal momentum and reports the impact speed', () => {
  const sim = new Sim([floor()]);
  sim.holdSprint();
  sim.run(1.5);
  sim.press('jump');
  sim.runUntil((s) => s.stepHad('land'), 3);
  const land = eventsOfType(sim, 'land')[0];
  assert(land, 'a land event is pushed');
  assertBetween(land.impactSpeed, 8.5, 9.5, 'impact speed of a normal jump');
  assertNear(sim.snap.speed, T.sprintSpeed, 0.01, 'no speed lost on a normal landing');
  assertEqual(sim.snap.state, 'ground');

  // Landing with no keys held: the grace window keeps most of the speed for a moment.
  const coasting = new Sim([floor()]);
  coasting.holdSprint();
  coasting.run(1.5);
  coasting.press('jump');
  coasting.run(0.2);
  coasting.releaseAll();
  coasting.runUntil((s) => s.stepHad('land'), 3);
  coasting.run(0.05);
  assertGreater(coasting.snap.speed, T.sprintSpeed - 1, 'reduced friction right after landing');
  coasting.run(0.5);
  assertEqual(coasting.snap.speed, 0, 'then normal friction stops the player');
});

test('only a really heavy landing scrubs speed', () => {
  const landFrom = (height: number): { before: number; after: number; impact: number } => {
    const sim = new Sim([floor(-40, 0), box(0, -40, -W, 200, -height, W)], { spawn: [-8, 0, 0] });
    sim.holdSprint();
    let before = 0;
    sim.runUntil((s) => {
      if (s.stepHad('land')) return true;
      before = s.snap.speed;
      return false;
    }, 8);
    const land = eventsOfType(sim, 'land')[0];
    assert(land);
    return { before, after: sim.snap.speed, impact: land.impactSpeed };
  };
  const light = landFrom(2);
  assertNear(light.after, light.before, 0.01, 'a 2 m drop costs nothing');
  const heavy = landFrom(9);
  assertGreater(heavy.impact, T.hardLandingSpeed);
  assertLess(heavy.after, heavy.before * 0.85, 'a 9 m drop scrubs speed');
  assertGreater(heavy.after, heavy.before * (1 - T.hardLandingScrub) - 0.01, 'but only a bit');
});

// ===========================================================================
// Footsteps
// ===========================================================================

test('footsteps: alternating feet, faster cadence when sprinting, none in the air or while sliding', () => {
  const stepsIn = (sprint: boolean): number => {
    const sim = new Sim([floor()]);
    sim.input.moveZ = 1;
    sim.input.sprint = sprint;
    sim.run(1);
    sim.clearEvents();
    sim.run(3);
    const steps = eventsOfType(sim, 'footstep');
    for (let i = 1; i < steps.length; i++) {
      assert(steps[i]!.foot !== steps[i - 1]!.foot, 'feet alternate');
      assertEqual(steps[i]!.surface, 'ground');
    }
    return steps.length / 3;
  };
  const walkCadence = stepsIn(false);
  const sprintCadence = stepsIn(true);
  assertBetween(walkCadence, 2.2, 4.2, 'walking steps per second');
  assertBetween(sprintCadence, 3.2, 5.5, 'sprinting steps per second');
  assertGreater(sprintCadence, walkCadence, 'sprinting steps faster');
  assertLess(sprintCadence / walkCadence, T.sprintSpeed / T.walkSpeed, 'but with longer strides');

  const sim = new Sim([floor()]);
  sim.holdSprint();
  sim.run(1.5);
  const strideBefore = sim.snap.stride;
  assertNear(strideBefore, sim.snap.position.x, 1e-6, 'stride accumulates the distance run');
  sim.press('jump');
  sim.step();
  sim.clearEvents();
  sim.runUntil((s) => s.stepHad('land'), 3);
  assertEqual(sim.count('footstep'), 0, 'no footsteps in the air');
  assertNear(sim.snap.stride, strideBefore, 0.2, 'stride does not grow in the air');
  sim.run(0.3);
  sim.press('slide');
  sim.step();
  sim.clearEvents();
  sim.run(0.8);
  assertEqual(sim.snap.state, 'slide');
  assertEqual(sim.count('footstep'), 0, 'no footsteps while sliding');
});

// ===========================================================================
// Slide
// ===========================================================================

/** A roof with a duct across it: underside `clearance` above the roof, from x = 4 to x = 4 + length. */
function ductWorld(clearance: number, length: number): LevelBox[] {
  return [floor(), box(4, clearance, -W, 4 + length, clearance + 1.2, W)];
}

test('slide: lower box, entry boost, friction, events, ends by itself', () => {
  const sim = new Sim([floor()]);
  sim.holdSprint();
  sim.run(1.5);
  const startX = sim.snap.position.x;
  sim.press('slide');
  sim.step();
  assertEqual(sim.snap.state, 'slide');
  assertEqual(sim.snap.height, T.slideHeight, 'the collision box is low');
  assertNear(sim.snap.speed, T.sprintSpeed + T.slideBoost, 0.1, 'small entry boost');
  assertEqual(sim.count('slideStart'), 1);
  let previous = sim.snap.speed;
  sim.runUntil((s) => {
    if (s.snap.state !== 'slide') return true;
    assertLess(s.snap.speed, previous, 'friction slows the slide every step');
    previous = s.snap.speed;
    return false;
  }, 4);
  assertEqual(sim.count('slideEnd'), 1);
  assertBetween(sim.snap.position.x - startX, 6.5, 10.5, 'slide length from a full sprint');
  assertLess(sim.snap.eyeHeight, 0.8, 'the eye is low at the end of the slide');
  // Key still held: stays low (crouch). Releasing stands up.
  assertEqual(sim.snap.state, 'crouch');
  sim.release('slide');
  sim.run(0.5);
  assertEqual(sim.snap.state, 'ground');
  assertEqual(sim.snap.height, T.standHeight);
  assertNear(sim.snap.eyeHeight, T.standEyeHeight, 0.01, 'the eye eases back to standing height');
});

test('slide: the eye lowers smoothly, never in one jump', () => {
  const sim = new Sim([floor()]);
  sim.holdSprint();
  sim.run(1.5);
  sim.press('slide');
  let previous = sim.snap.eyeHeight;
  let largest = 0;
  sim.run(0.5, (s) => {
    largest = Math.max(largest, Math.abs(s.snap.eyeHeight - previous));
    previous = s.snap.eyeHeight;
  });
  assertLess(largest, 0.12, 'largest eye movement in one step');
  assertNear(sim.snap.eyeHeight, T.slideEyeHeight, 0.01);
});

test('slide needs speed; the key at low speed crouches instead', () => {
  const sim = new Sim([floor()]);
  sim.input.moveZ = 0.5; // half speed: 2.6 m/s, below slideMinStartSpeed
  sim.run(1);
  sim.press('slide');
  sim.run(0.3);
  assertEqual(sim.count('slideStart'), 0, 'no slide at low speed');
  assertEqual(sim.snap.state, 'crouch');
  assertEqual(sim.snap.height, T.slideHeight);
  sim.input.moveZ = 1;
  sim.run(1);
  assertNear(sim.snap.speed, T.crouchSpeed, 1e-6, 'crouch-walk is slow');
  sim.release('slide');
  sim.run(0.2);
  assertEqual(sim.snap.state, 'ground');
});

test('slide passes under a 1.0 m clearance duct; a standing player cannot walk through', () => {
  const slider = new Sim(ductWorld(1.0, 3), { spawn: [-8, 0, 0] });
  slider.holdSprint();
  slider.runUntil((s) => s.snap.position.x >= 1.5, 5);
  slider.press('slide');
  let underDuct = 0;
  runChecked(slider, 1.2, (s) => {
    if (s.snap.position.x > 4 && s.snap.position.x < 7) {
      underDuct++;
      assertEqual(s.snap.state, 'slide');
      assertLess(s.snap.eyeHeight, 1.0 - 0.1, 'the camera stays below the duct');
    }
  });
  assertGreater(underDuct, 20, 'the slide really went under the duct');
  assertGreater(slider.snap.position.x, 7.5, 'and came out on the far side');
  assertEqual(slider.player.depenetrationCount, 0);

  const walker = new Sim(ductWorld(1.0, 3), { spawn: [-8, 0, 0] });
  walker.holdSprint();
  runChecked(walker, 4);
  assertNear(walker.snap.position.x, 4 - T.radius, 1e-6, 'the standing player is stopped by the duct');

  const lowest = measureLowestSlideClearance();
  assertBetween(lowest, T.slideHeight, T.slideHeight + 0.02, 'lowest clearance that can be slid under');
});

test('a slide that ends under a duct stays crouched and stands up after leaving', () => {
  const sim = new Sim(ductWorld(1.0, 12), { spawn: [-8, 0, 0] });
  sim.holdSprint();
  sim.runUntil((s) => s.snap.position.x >= 2, 5);
  sim.press('slide');
  sim.run(0.4);
  sim.release('slide'); // key up while under the duct
  let crouchedUnderDuct = 0;
  let sawCrouch = false;
  const out = (() => {
    let done = false;
    runChecked(sim, 8, (s) => {
      if (done) return;
      const x = s.snap.position.x;
      if (x > 4 - T.radius && x < 16 + T.radius) {
        assertEqual(s.snap.height, T.slideHeight, 'must stay low while under the duct');
        assert(s.snap.state === 'slide' || s.snap.state === 'crouch', `state under the duct: ${s.snap.state}`);
        if (s.snap.state === 'crouch') {
          sawCrouch = true;
          crouchedUnderDuct++;
        }
      }
      if (x > 17) done = true;
    });
    return done;
  })();
  assert(sawCrouch, 'the slide must have ended under the duct');
  assertGreater(crouchedUnderDuct, 60, 'crouch-walked the rest of the duct');
  assert(out, 'the player gets out from under the duct (never stuck)');
  assertEqual(sim.snap.state, 'ground', 'stands up after leaving');
  assertEqual(sim.snap.height, T.standHeight);
  assertEqual(sim.count('slideStart'), 1);
  assertEqual(sim.count('slideEnd'), 1);
  assertEqual(sim.player.depenetrationCount, 0, 'never pushed into geometry');

  // Stopping dead under the duct and waiting does not get the player stuck either.
  const waiter = new Sim(ductWorld(1.0, 12), { spawn: [-8, 0, 0] });
  waiter.holdSprint();
  waiter.runUntil((s) => s.snap.position.x >= 2, 5);
  waiter.press('slide');
  waiter.run(0.4);
  waiter.releaseAll();
  runChecked(waiter, 3);
  assertEqual(waiter.snap.state, 'crouch');
  waiter.press('jump'); // no headroom: nothing happens
  runChecked(waiter, 0.3);
  assertEqual(waiter.count('jump'), 0);
  waiter.input.moveZ = -1; // walk back out
  runChecked(waiter, 6);
  assertEqual(waiter.snap.state, 'ground');
  assertLess(waiter.snap.position.x, 4 - T.radius);
});

test('slide jump keeps the speed of the slide', () => {
  const sim = new Sim([floor()]);
  sim.holdSprint();
  sim.run(1.5);
  sim.press('slide');
  sim.run(0.1);
  const slideSpeed = sim.snap.speed;
  assertGreater(slideSpeed, T.sprintSpeed + 0.8);
  sim.press('jump');
  sim.step();
  assertEqual(sim.snap.state, 'air');
  assertEqual(sim.snap.height, T.standHeight);
  const jump = eventsOfType(sim, 'jump')[0];
  assert(jump && jump.kind === 'slide', 'jump event of kind "slide"');
  assertEqual(sim.count('slideEnd'), 1);
  assertGreater(sim.snap.speed, slideSpeed - 0.1, 'the jump keeps the slide speed');
  sim.run(0.3);
  assertGreater(sim.snap.speed, slideSpeed - 0.1, 'and it is kept through the air');
});

test('slide boost cannot be chained beyond slideMaxSpeed', () => {
  // Slide-hopping: slide, jump, land holding slide (slides again), jump...
  const hopper = new Sim([floor(-40, 2000)]);
  hopper.holdSprint();
  hopper.run(1);
  hopper.press('slide');
  let fastest = 0;
  hopper.run(40, (s) => {
    fastest = Math.max(fastest, s.snap.speed);
    if (s.snap.state === 'slide' && s.snap.stateTime > 0.04) s.press('jump');
  });
  assertGreater(hopper.count('slideStart'), 20, 'the bot really chained slides');
  assertGreater(fastest, T.sprintSpeed + 1, 'chaining does carry extra momentum');
  assertLess(fastest, T.slideMaxSpeed + 1e-6, 'but never beyond slideMaxSpeed');

  // Mashing the slide key on the ground.
  const masher = new Sim([floor(-40, 2000)]);
  masher.holdSprint();
  masher.run(1);
  let step = 0;
  let fastestMash = 0;
  masher.run(30, (s) => {
    step++;
    if (step % 7 === 0) s.press('slide');
    if (step % 7 === 3) s.release('slide');
    fastestMash = Math.max(fastestMash, s.snap.speed);
  });
  assertLess(fastestMash, T.slideMaxSpeed + 1e-6);
});

test('sliding off an edge becomes a fall; landing with slide held slides again', () => {
  const sim = new Sim([floor(-40, 0), box(0, -40, -W, 80, -2, W)], { spawn: [-8, 0, 0] });
  sim.holdSprint();
  sim.runUntil((s) => s.snap.position.x >= -2.5, 5);
  sim.press('slide');
  let fell = false;
  runChecked(sim, 1.2, (s) => {
    if (s.snap.state === 'air') {
      fell = true;
      assertEqual(s.snap.height, T.standHeight, 'stands up in the air');
    }
  });
  assert(fell, 'sliding off the edge becomes air');
  assertEqual(sim.count('land'), 1);
  assertEqual(sim.count('slideStart'), 2, 'landing with the key held goes straight into a slide');
  assertEqual(sim.snap.position.y, -2);
});

// ===========================================================================
// Wall run
// ===========================================================================

/**
 * A roof that ends at x = 0, with a tall wall along the route.
 * `side` +1: wall on the runner's right (+Z, face at z = 1).
 * `side` -1: wall on the left (-Z, face at z = -1).
 */
function wallWorld(side: 1 | -1, landingAt = 300): LevelBox[] {
  const wall = side > 0 ? box(-10, -30, 1, 400, 14, 2) : box(-10, -30, -2, 400, 14, -1);
  return [box(-40, -20, -W, 0, 0, W), box(landingAt, -20, -W, landingAt + 60, 0, W), wall];
}

/** Sprints beside the wall and jumps at the roof edge. Returns once the wall run has started. */
function startWallRun(side: 1 | -1, landingAt = 300): Sim {
  const sim = new Sim(wallWorld(side, landingAt), { spawn: [-10, 0, side * 0.55] });
  sim.holdSprint();
  sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
  sim.press('jump');
  assert(
    sim.runUntil((s) => s.snap.state === 'wallrun', 1),
    'the wall run must start',
  );
  return sim;
}

test('wall run works on the right and on the left with the correct wallSide / wallNormal', () => {
  for (const side of [1, -1] as const) {
    const sim = startWallRun(side);
    assertEqual(sim.snap.wallSide, side, 'wallSide');
    assertEqual(sim.snap.wallNormal.x, 0);
    assertEqual(sim.snap.wallNormal.y, 0);
    assertEqual(sim.snap.wallNormal.z, -side, 'the normal points from the wall to the player');
    const start = eventsOfType(sim, 'wallrunStart')[0];
    assert(start && start.side === side, 'wallrunStart event carries the side');
    sim.clearEvents();
    runChecked(sim, 0.1); // the body closes the last centimetres to the wall
    runChecked(sim, 1.0, (s) => {
      assertEqual(s.snap.state, 'wallrun');
      assertEqual(s.snap.wallSide, side);
      assertGreater(s.snap.velocity.x, T.wallRunSpeed - 0.5, 'healthy speed along the wall');
      assertNear(s.snap.position.z, side * (1 - T.radius), 1e-6, 'the body stays against the wall');
    });
    const steps = eventsOfType(sim, 'footstep');
    assertGreater(steps.length, 2, 'footsteps on the wall');
    for (let i = 0; i < steps.length; i++) {
      assertEqual(steps[i]!.surface, 'wall');
      if (i > 0) assert(steps[i]!.foot !== steps[i - 1]!.foot, 'feet alternate');
    }
  }
});

test('wall run sides are correct in every direction of travel', () => {
  // The same L-shaped test in four orientations: run along `yaw` with a wall on the chosen side.
  const cases: { yaw: number; forward: [number, number]; right: [number, number] }[] = [
    { yaw: 0, forward: [0, -1], right: [1, 0] },
    { yaw: Math.PI / 2, forward: [-1, 0], right: [0, -1] },
    { yaw: Math.PI, forward: [0, 1], right: [-1, 0] },
    { yaw: -Math.PI / 2, forward: [1, 0], right: [0, 1] },
  ];
  for (const { yaw, forward, right } of cases) {
    for (const side of [1, -1] as const) {
      // Wall: a long slab whose face is 1 m to the chosen side of the route.
      const sideX = right[0] * side;
      const sideZ = right[1] * side;
      const along = (a: number, b: number, c: number, d: number): LevelBox => {
        // a..b along the route, c..d sideways (towards `side`), built for any orientation.
        const x1 = forward[0] * a + sideX * c;
        const x2 = forward[0] * b + sideX * d;
        const z1 = forward[1] * a + sideZ * c;
        const z2 = forward[1] * b + sideZ * d;
        return box(Math.min(x1, x2), -30, Math.min(z1, z2), Math.max(x1, x2), 14, Math.max(z1, z2));
      };
      const wall = along(-10, 300, 1, 2);
      const roof = along(-40, 0, -6, 6);
      roof.max = [roof.max[0], 0, roof.max[2]];
      const sim = new Sim([roof, wall], {
        spawn: [forward[0] * -10 + sideX * 0.55, 0, forward[1] * -10 + sideZ * 0.55],
        yaw,
      });
      sim.holdSprint();
      sim.runUntil((s) => {
        const p = s.snap.position;
        return p.x * forward[0] + p.z * forward[1] >= -0.1;
      }, 5);
      sim.press('jump');
      assert(
        sim.runUntil((s) => s.snap.state === 'wallrun', 1),
        `wall run must start (yaw ${yaw.toFixed(2)}, side ${side})`,
      );
      assertEqual(sim.snap.wallSide, side, `wallSide (yaw ${yaw.toFixed(2)})`);
      assertNear(sim.snap.wallNormal.x, -sideX, 1e-9, 'wallNormal.x');
      assertNear(sim.snap.wallNormal.z, -sideZ, 1e-9, 'wallNormal.z');
    }
  }
});

test('wall run: limited duration and small height loss', () => {
  const sim = startWallRun(1);
  const startY = sim.snap.position.y;
  const startX = sim.snap.position.x;
  const startTime = sim.time;
  let peak = startY;
  let endY = startY;
  let endX = startX;
  assert(
    sim.runUntil((s) => {
      if (s.snap.state !== 'wallrun') return true;
      peak = Math.max(peak, s.snap.position.y);
      endY = s.snap.position.y;
      endX = s.snap.position.x;
      return false;
    }, 5),
    'the wall run must end by itself',
  );
  const duration = sim.time - startTime;
  assertBetween(duration, T.wallRunMaxTime - 0.02, T.wallRunMaxTime + 0.02, 'duration of a full wall run');
  assertEqual(sim.snap.state, 'air');
  assertEqual(sim.snap.wallSide, 0, 'wallSide is cleared after the run');
  assertEqual(sim.snap.wallNormal.z, 0);
  assertEqual(sim.count('wallrunEnd'), 1);
  assertBetween(peak - startY, 0.05, 1.0, 'slight lift at the start');
  assertBetween(endY - startY, -1.0, 0, 'net height loss over the full run is under a metre');
  assertGreater(endX - startX, 10, 'covers real distance');
  assertGreater(sim.snap.velocity.x, T.wallRunSpeed - 0.1, 'momentum is kept when the run ends');

  const measured = measureWallRun();
  assertBetween(measured.heightChange, -1.0, 0);
});

test('wall run ends when the wall ends', () => {
  const boxes = [box(-40, -20, -W, 0, 0, W), box(-10, -30, 1, 6, 14, 2)];
  const sim = new Sim(boxes, { spawn: [-10, 0, 0.55] });
  sim.holdSprint();
  sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
  sim.press('jump');
  assert(sim.runUntil((s) => s.snap.state === 'wallrun', 1));
  assert(sim.runUntil((s) => s.snap.state !== 'wallrun', 3));
  assertBetween(sim.snap.position.x, 5.9, 6.4, 'the run ends where the wall ends');
  assertEqual(sim.snap.state, 'air');
});

test('wall jump leaves the wall with upward, outward and forward speed', () => {
  for (const side of [1, -1] as const) {
    const sim = startWallRun(side);
    sim.run(0.5);
    const along = sim.snap.velocity.x;
    sim.press('jump');
    sim.step();
    assertEqual(sim.snap.state, 'air');
    const jump = eventsOfType(sim, 'jump').at(-1);
    assert(jump && jump.kind === 'wall', 'jump event of kind "wall"');
    assertEqual(sim.count('wallrunEnd'), 1);
    assertGreater(sim.snap.velocity.y, T.wallJumpUp - 0.5, 'upward');
    assertGreater(-side * sim.snap.velocity.z, T.wallJumpPush - 0.2, 'outward, away from the wall');
    assertGreater(sim.snap.velocity.x, along - 0.05, 'the speed along the wall is kept');
    assertGreater(sim.snap.speed, along, 'total speed is not lost');
    assertEqual(sim.snap.wallSide, 0);
  }
});

test('the same wall cannot be re-attached before landing; after landing it can', () => {
  const sim = startWallRun(1, 60);
  sim.run(0.4);
  sim.press('jump');
  sim.step();
  // Steer straight back into the wall (air control is limited, so getting back takes
  // most of the fall: the wall reaches down to y = -30).
  sim.input.moveX = 1;
  let touchedWallAgain = false;
  sim.runUntil((s) => {
    if (s.snap.state === 'air' && s.snap.position.z > 1 - T.radius - 0.01) touchedWallAgain = true;
    assert(s.snap.state !== 'wallrun', 'must not re-attach to the same wall');
    return s.snap.position.y < -25;
  }, 6);
  assert(touchedWallAgain, 'the bot did get back to the wall');
  assertEqual(sim.count('wallrunStart'), 1);

  // Let the run time out, drift back to the wall: still no second run.
  const timeout = startWallRun(1, 60);
  timeout.input.moveX = 1;
  timeout.runUntil((s) => s.snap.position.y < -12, 8);
  assertEqual(timeout.count('wallrunStart'), 1, 'no second run after a timeout either');

  // After a landing the wall is available again.
  const again = startWallRun(1, 9);
  again.run(0.3);
  again.press('jump');
  again.step();
  again.input.moveX = 0.4;
  assert(
    again.runUntil((s) => s.standsAt(0) && s.snap.position.x > 9, 4),
    'lands on the far roof',
  );
  again.input.moveX = 1; // drift back next to the wall while running on
  again.run(0.5);
  again.input.moveX = 0;
  again.press('jump');
  assert(
    again.runUntil((s) => s.snap.state === 'wallrun', 1),
    'after landing the same wall can be run again',
  );
  assertEqual(again.count('wallrunStart'), 2);
});

test('a different wall in the same plane (behind a real gap) is a new wall', () => {
  // Two wall pieces in one plane with 6 m of nothing between them.
  const boxes = [box(-40, -20, -W, 0, 0, W), box(-10, -30, 1, 7, 14, 2), box(13, -30, 1, 60, 14, 2)];
  const sim = new Sim(boxes, { spawn: [-10, 0, 0.55] });
  sim.holdSprint();
  sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
  sim.press('jump');
  assert(sim.runUntil((s) => s.snap.state === 'wallrun', 1));
  sim.runUntil((s) => s.snap.position.x > 5.5, 2);
  sim.press('jump'); // wall jump near the end of the first piece
  sim.step();
  sim.input.moveX = 1; // steer back towards the plane of the walls
  assert(
    sim.runUntil((s) => s.snap.state === 'wallrun', 2),
    'the second wall piece can be run',
  );
  assertGreater(sim.snap.position.x, 12.7, 'attached to the second piece');
  assertEqual(sim.count('wallrunStart'), 2);
});

test('wall run chain limit between two landings', () => {
  // A zigzag over a deep drop: wall A on the right, wall B on the left, then
  // wall C on the right again (a separate wall that starts 4 m after A ends).
  const boxes = [
    box(-40, -20, -2, 0, 0, 2),
    box(-10, -200, 2, 10, 60, 3), // A
    box(-10, -200, -3, 400, 60, -2), // B
    box(14, -200, 2, 400, 60, 3), // C
  ];
  const zigzag = (tuning: Tuning): { sim: Sim; touchesAfterLast: number } => {
    const sim = new Sim(boxes, { spawn: [-10, 0, 1.45], tuning });
    sim.holdSprint();
    sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
    sim.press('jump');
    let touchesAfterLast = 0;
    let lastSide = 0;
    sim.runUntil((s) => {
      if (s.snap.state === 'wallrun') {
        lastSide = s.snap.wallSide;
        // Jump across to the other wall and steer towards it.
        if (s.snap.stateTime > 0.25) {
          s.input.moveX = s.snap.wallSide > 0 ? -1 : 1;
          s.press('jump');
        }
      } else if (lastSide !== 0) {
        // Airborne after a wall jump: count the steps spent touching the opposite wall.
        const z = s.snap.position.z;
        if (-lastSide * z > 2 - T.radius - 0.01) touchesAfterLast++;
      }
      if (s.stepHad('wallrunStart')) touchesAfterLast = 0;
      return s.snap.position.y < -150;
    }, 30);
    return { sim, touchesAfterLast };
  };

  const standard = zigzag(T);
  assertEqual(standard.sim.count('wallrunStart'), 3, 'three different walls can be chained');
  const sides = eventsOfType(standard.sim, 'wallrunStart').map((event) => event.side);
  assertEqual(sides.join(','), '1,-1,1', 'alternating walls');
  assertEqual(T.wallRunMaxChain, 3);

  // With a limit of two, the third wall (a fresh one) is refused although the runner reaches it.
  const limited = zigzag({ ...T, wallRunMaxChain: 2 });
  assertEqual(limited.sim.count('wallrunStart'), 2, 'never more wall runs than wallRunMaxChain');
  assertGreater(limited.touchesAfterLast, 10, 'the runner did reach the third wall');
  assertGreater(limited.sim.snap.position.x, 14, 'beyond the start of wall C');
});

test('wall run does not start from the ground, at low speed, or head-on', () => {
  // Sprinting along the wall on the ground, pressed against it.
  const ground = new Sim([floor(), box(-40, 0, 1, 120, 14, 2)], { spawn: [-10, 0, 0.7] });
  ground.holdSprint();
  ground.input.moveX = 0.3;
  ground.run(3, (s) => assert(s.snap.state !== 'wallrun', 'no wall run from the ground'));
  assertEqual(ground.count('wallrunStart'), 0);

  // A small hop that never gets the feet clear of the floor enough.
  const hop = new Sim([floor(), box(-40, 0, 1, 120, 14, 2)], { spawn: [-10, 0, 0.7] });
  hop.holdSprint();
  hop.run(1);
  hop.press('jump');
  hop.step();
  hop.release('jump'); // shortest tap: apex ~0.3 m, below wallRunMinGroundClearance
  hop.run(1);
  assertEqual(hop.count('wallrunStart'), 0, 'a low hop next to a wall does not attach');

  // Slow: jumping along the wall at 2.6 m/s over a drop.
  const slow = new Sim(wallWorld(1), { spawn: [-4, 0, 0.55] });
  slow.input.moveZ = 0.5;
  slow.runUntil((s) => s.snap.position.x >= -0.05, 5);
  slow.press('jump');
  slow.step();
  slow.input.moveZ = 0; // no air control, so the speed stays what it was
  slow.runUntil((s) => s.snap.position.y < -10, 5);
  assertLess(slow.snap.speed, T.wallRunMinSpeed);
  assertEqual(slow.count('wallrunStart'), 0, 'too slow to wall run');

  // Head-on into a tall wall across a gap.
  const headOn = new Sim([box(-40, -20, -W, 0, 0, W), box(3, -30, -W, 5, 14, W)], { spawn: [-10, 0, 0] });
  headOn.holdSprint();
  headOn.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
  headOn.press('jump');
  headOn.runUntil((s) => s.snap.position.y < -10, 5);
  assertEqual(headOn.count('wallrunStart'), 0, 'a wall in front is not a wall-run surface');
});

test('noWallRun surfaces are refused', () => {
  const boxes = wallWorld(1);
  boxes[2] = { ...boxes[2]!, noWallRun: true };
  const sim = new Sim(boxes, { spawn: [-10, 0, 0.55] });
  sim.holdSprint();
  sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
  sim.press('jump');
  sim.runUntil((s) => s.snap.position.y < -10, 5);
  assertEqual(sim.count('wallrunStart'), 0);
});

test('a wall run crosses a gap that a plain jump cannot', () => {
  const gap = 13;
  const plain = new Sim([box(-40, -20, -W, 0, 0, W), box(gap, -20, -W, gap + 40, 0, W)], { spawn: [-10, 0, 0] });
  plain.holdSprint();
  plain.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
  plain.press('jump');
  plain.runUntil((s) => s.snap.grounded || s.snap.position.y < -6, 6);
  assertLess(plain.snap.position.y, -5, 'a plain sprint jump falls into a 13 m gap');

  const runner = startWallRun(1, gap);
  let jumped = false;
  runChecked(runner, 4, (s) => {
    if (!jumped && s.snap.state === 'wallrun' && s.snap.position.x > gap - 5) {
      s.press('jump');
      jumped = true;
    }
  });
  assert(runner.standsAt(0), 'wall run + wall jump lands on the far roof');
  assertGreater(runner.snap.position.x, gap);
});

// ===========================================================================
// Vault
// ===========================================================================

/** Sprints at whatever is in the way and presses E the moment the prompt appears. */
function sprintAndInteract(sim: Sim, seconds: number, each?: (sim: Sim) => void): void {
  sim.holdSprint();
  let pressed = false;
  runChecked(sim, seconds, (s) => {
    if (!pressed && s.snap.canVault) {
      s.press('interact');
      pressed = true;
    }
    if (each) each(s);
  });
}

test('vault over a 1.0 m high, 1.0 m deep box keeps speed and ends on the far side', () => {
  const sim = new Sim([floor(), box(5, 0, -W, 6, 1, W)], { spawn: [-6, 0, 0] });
  let vaultSteps = 0;
  let lastProgress = -1;
  let highest = 0;
  let slowestDuringVault = Infinity;
  sprintAndInteract(sim, 2.2, (s) => {
    if (s.snap.state === 'vault') {
      vaultSteps++;
      assertGreater(s.snap.actionProgress, lastProgress - 1e-12, 'actionProgress only goes forward');
      assertBetween(s.snap.actionProgress, 0, 1);
      lastProgress = s.snap.actionProgress;
      assertNear(s.snap.actionHeight, 1.0, 1e-6, 'actionHeight is the obstacle height above the feet');
      highest = Math.max(highest, s.snap.position.y);
      slowestDuringVault = Math.min(slowestDuringVault, s.snap.velocity.x);
      assert(!s.snap.grounded);
    }
  });
  assertEqual(sim.count('vaultStart'), 1);
  assertEqual(sim.count('vaultEnd'), 1);
  assertGreater(vaultSteps, 20, 'the vault takes a moment');
  assertLess(vaultSteps / 120, 0.61, 'but not long');
  assertBetween(highest, 1.0, 1.3, 'the feet pass just over the top');
  assertGreater(slowestDuringVault, 5, 'the move keeps going forwards the whole time');
  assertEqual(sim.snap.state, 'ground');
  assertEqual(sim.snap.position.y, 0, 'back on the roof on the far side');
  assertGreater(sim.snap.position.x, 6 + T.radius);
  assertEqual(sim.count('land'), 0, 'the vault sets the player down itself');
  assertEqual(sim.snap.actionProgress, 0);

  // Speed: measured right at the end of the vault.
  const speed = new Sim([floor(), box(5, 0, -W, 6, 1, W)], { spawn: [-6, 0, 0] });
  speed.holdSprint();
  speed.runUntil((s) => s.snap.canVault, 3);
  const entry = speed.snap.speed;
  assertNear(entry, T.sprintSpeed, 0.01);
  speed.press('interact');
  speed.runUntil((s) => s.stepHad('vaultEnd'), 2);
  assertGreater(speed.snap.speed, entry - 1e-6, 'exit speed is at least the entry speed');
  assertGreater(speed.snap.position.x, 6 + T.radius, 'on the far side when the vault ends');
});

test('vault from a standstill works and gives at least vaultExitSpeed', () => {
  const sim = new Sim([floor(), box(1, 0, -W, 1.6, 0.9, W)], { spawn: [0.3, 0, 0] });
  sim.step();
  assert(sim.snap.canVault, 'the prompt shows when standing in front of a low obstacle');
  sim.press('interact');
  let done = false;
  runChecked(sim, 1.5, (s) => {
    if (!done && s.stepHad('vaultEnd')) {
      done = true;
      assertGreater(s.snap.speed, T.vaultExitSpeed - 1e-6);
    }
  });
  assert(done);
  assertGreater(sim.snap.position.x, 1.6 + T.radius);
  assertEqual(sim.snap.position.y, 0);
});

test('canVault is true exactly when E starts a vault', () => {
  const world = [floor(), box(5, 0, -W, 6, 1, W)];
  const probe = new Sim(world, { spawn: [-4, 0, 0] });
  probe.holdSprint();
  let promptSteps = 0;
  probe.run(1.2, (s) => {
    if (s.snap.canVault) promptSteps++;
    // Pressing E on a copy of this very situation must agree with the prompt.
  });
  assertGreater(promptSteps, 5, 'the prompt appears while approaching');

  // Far away: no prompt and E does nothing.
  const far = new Sim(world, { spawn: [-4, 0, 0] });
  far.step();
  assert(!far.snap.canVault);
  far.press('interact');
  far.run(0.5);
  assertEqual(far.count('vaultStart'), 0);

  // For a range of distances: the prompt and the result of pressing E agree.
  for (let distance = 0.05; distance < 2.2; distance += 0.1) {
    const sim = new Sim(world, { spawn: [5 - T.radius - distance, 0, 0] });
    sim.step();
    const prompt = sim.snap.canVault;
    sim.press('interact');
    sim.step();
    assertEqual(sim.snap.state === 'vault', prompt, `prompt and action agree at ${distance.toFixed(2)} m`);
    assertEqual(prompt, distance <= T.vaultReach, `within reach at ${distance.toFixed(2)} m`);
  }

  // Looking away from the obstacle: no vault.
  const away = new Sim(world, { spawn: [4.5, 0, 0], yaw: YAW_PLUS_X + Math.PI });
  away.step();
  assert(!away.snap.canVault, 'no prompt when looking the other way');
});

test('no vault through a 3 m wall', () => {
  const sim = new Sim([floor(), box(5, 0, -W, 5.4, 3, W)], { spawn: [-4, 0, 0] });
  sim.holdSprint();
  runChecked(sim, 2.5, (s) => {
    assert(!s.snap.canVault, 'no prompt at a tall wall');
    if (s.steps % 5 === 0) s.press('interact');
  });
  assertEqual(sim.count('vaultStart'), 0);
  assertEqual(sim.count('mantleStart'), 0);
  assertNear(sim.snap.position.x, 5 - T.radius, 1e-6, 'still in front of the wall');
});

test('vault is refused when the landing side is blocked', () => {
  // A low box with a tall wall right behind it: nowhere to land, no room to stand on it.
  const sim = new Sim([floor(), box(5, 0, -W, 5.5, 1, W), box(5.5, 0, -W, 6, 5, W)], { spawn: [-4, 0, 0] });
  sim.holdSprint();
  runChecked(sim, 2.5, (s) => {
    assert(!s.snap.canVault, 'no prompt');
    if (s.steps % 5 === 0) s.press('interact');
  });
  assertEqual(sim.count('vaultStart'), 0);
  assertEqual(sim.count('mantleStart'), 0);
  assertNear(sim.snap.position.x, 5 - T.radius, 1e-6);

  // A low duct over the obstacle leaves no room to pass: refused as well.
  const duct = new Sim([floor(), box(5, 0, -W, 6, 1, W), box(4, 1.5, -W, 8, 3, W)], { spawn: [-4, 0, 0] });
  duct.holdSprint();
  runChecked(duct, 2.5, (s) => {
    if (s.steps % 5 === 0) s.press('interact');
  });
  assertEqual(duct.count('vaultStart'), 0);
  assertEqual(duct.count('mantleStart'), 0);

  // noClimb obstacles are refused.
  const noClimb = new Sim([floor(), box(5, 0, -W, 6, 1, W, { noClimb: true })], { spawn: [-4, 0, 0] });
  noClimb.holdSprint();
  runChecked(noClimb, 2, (s) => {
    assert(!s.snap.canVault);
    if (s.steps % 5 === 0) s.press('interact');
  });
  assertEqual(noClimb.count('vaultStart'), 0);
  assertEqual(noClimb.count('mantleStart'), 0);
});

test('an obstacle too deep to clear is vaulted ONTO', () => {
  const sim = new Sim([floor(), box(5, 0, -W, 9, 1, W)], { spawn: [-4, 0, 0] });
  let ended = false;
  sprintAndInteract(sim, 1.6, (s) => {
    if (s.stepHad('vaultEnd')) {
      ended = true;
      assertEqual(s.snap.position.y, 1, 'standing on top of the obstacle');
      assertEqual(s.snap.state, 'ground');
      assertGreater(s.snap.speed, T.sprintSpeed - 1e-6, 'speed kept');
    }
  });
  assert(ended, 'the vault onto the obstacle happened');
  assertEqual(sim.count('vaultStart'), 1);
});

test('vault over a rail in front of a drop leaves the player in the air beyond it', () => {
  // A 1 m railing at the roof edge with nothing behind it.
  const sim = new Sim([floor(-40, 5), box(4.8, 0, -W, 5, 1, W), box(5, -40, -W, 60, -3, W)], { spawn: [-4, 0, 0] });
  sprintAndInteract(sim, 2.5);
  assertEqual(sim.count('vaultStart'), 1);
  assertEqual(sim.count('land'), 1, 'falls to the lower roof after the vault');
  assertEqual(sim.snap.position.y, -3);
  assertGreater(sim.snap.position.x, 5.3);
});

// ===========================================================================
// Mantle
// ===========================================================================

/** A roof with a wall / higher roof of the given height starting at x = 0. */
function ledgeWorld(height: number, extra: LevelBox[] = [], options: Partial<LevelBox> = {}): LevelBox[] {
  return [box(-40, -20, -W, 0, 0, W), box(0, -20, -W, 40, height, W, options), ...extra];
}

test('mantle onto a ledge 1.9 m above the feet after a jump', () => {
  const sim = new Sim(ledgeWorld(1.9), { spawn: [-3, 0, 0] });
  sim.holdSprint();
  sim.runUntil((s) => s.snap.position.x > -1.2, 3);
  sim.press('jump');
  let mantleSteps = 0;
  let lastProgress = -1;
  let largestMove = 0;
  let previous = { ...sim.snap.position };
  runChecked(sim, 1.5, (s) => {
    const p = s.snap.position;
    if (s.snap.state === 'mantle') {
      mantleSteps++;
      assertGreater(s.snap.actionProgress, lastProgress - 1e-12);
      lastProgress = s.snap.actionProgress;
      assertBetween(s.snap.actionHeight, 0.4, T.mantleMaxHeight, 'actionHeight');
      largestMove = Math.max(largestMove, Math.hypot(p.x - previous.x, p.y - previous.y, p.z - previous.z));
      assertEqual(s.snap.wallSide, 0);
    }
    previous = { ...p };
  });
  assertEqual(sim.count('mantleStart'), 1);
  assertEqual(sim.count('mantleEnd'), 1);
  const start = eventsOfType(sim, 'mantleStart')[0]!;
  assertBetween(start.height, 0.4, 1.9, 'the mantle event reports the ledge height above the feet');
  assertBetween(mantleSteps / 120, T.mantleMinTime - 0.01, T.mantleMaxTime + 0.01, 'mantle duration');
  assertLess(largestMove, 0.2, 'a smooth move, no teleporting');
  assert(sim.standsAt(1.9), 'standing on the ledge');
  assertGreater(sim.snap.position.x, T.radius - 0.01, 'fully on the ledge');
  assertEqual(sim.player.depenetrationCount, 0);
});

test('ledge recovery saves a slightly short jump', () => {
  // A gap a little wider than a clean sprint jump can land.
  const gap = 6.6;
  const sim = new Sim([box(-40, -20, -W, 0, 0, W), box(gap, -20, -W, gap + 40, 0, W)], { spawn: [-10, 0, 0] });
  sim.holdSprint();
  sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
  sim.press('jump');
  runChecked(sim, 2);
  assertEqual(sim.count('mantleStart'), 1, 'the ledge grab kicks in');
  assert(sim.standsAt(0), 'and the player ends up on the far roof');
  assertGreater(sim.snap.position.x, gap);
  assertGreater(sim.snap.speed, T.mantleExitSpeed - 0.01, 'moving on with some speed');
});

test('a roof edge with a parapet set back from it is still climbed', () => {
  // Ledge 1.6 m up, with a 0.4 m high parapet 0.3 m behind the edge.
  const parapet = box(0.3, 1.6, -W, 0.5, 2.0, W);
  const sim = new Sim(ledgeWorld(1.6, [parapet]), { spawn: [-3, 0, 0] });
  sim.holdSprint();
  sim.runUntil((s) => s.snap.position.x > -1.2, 3);
  sim.press('jump');
  runChecked(sim, 2);
  assertEqual(sim.count('mantleStart'), 1, 'the mantle goes over the parapet');
  assert(sim.standsAt(1.6), 'and the runner ends up on the roof behind it');
  assertGreater(sim.snap.position.x, 0.5 + T.radius);

  // A slightly short jump across a gap onto such a roof is saved as well.
  const gap = 6.4;
  const far = [box(-40, -20, -W, 0, 0, W), box(gap, -20, -W, gap + 40, 0, W), box(gap + 0.4, 0, -W, gap + 0.6, 0.35, W)];
  const jumper = new Sim(far, { spawn: [-10, 0, 0] });
  jumper.holdSprint();
  jumper.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
  jumper.press('jump');
  runChecked(jumper, 2.5);
  assertEqual(jumper.count('mantleStart'), 1);
  assert(jumper.standsAt(0) && jumper.snap.position.x > gap + 0.6, 'on the far roof, past the parapet');
});

test('canVault prompts for a ledge climb only from the ground', () => {
  // Jumping up beside a wall whose top is in reach: E would work, but no prompt in the air.
  const sim = new Sim(ledgeWorld(3.0), { spawn: [-0.6, 0, 0] });
  sim.step();
  assert(!sim.snap.canVault, '3 m is out of reach from the ground');
  sim.press('jump');
  let promptInAir = false;
  sim.runUntil((s) => {
    if (s.snap.state === 'air' && s.snap.canVault) promptInAir = true;
    return s.stepHad('land');
  }, 2);
  assert(!promptInAir, 'no vault prompt for a mid-air ledge grab');
});

test('E climbs a ledge in reach from the ground; canVault shows it', () => {
  const sim = new Sim(ledgeWorld(2.0), { spawn: [-0.6, 0, 0] });
  sim.step();
  assert(sim.snap.canVault, 'prompt in front of a climbable ledge');
  sim.press('interact');
  runChecked(sim, 1.2);
  assertEqual(sim.count('mantleStart'), 1);
  assert(sim.standsAt(2.0));

  const tooHigh = new Sim(ledgeWorld(T.mantleMaxHeight + 0.1), { spawn: [-0.6, 0, 0] });
  tooHigh.step();
  assert(!tooHigh.snap.canVault);
  tooHigh.press('interact');
  tooHigh.run(0.5);
  assertEqual(tooHigh.count('mantleStart'), 0);
});

test('no mantle without standing room, under an overhang, or on noClimb', () => {
  // Runs at the ledge, jumps into it (twice), hammers E all the while, then lets go.
  const jumpAt = (boxes: LevelBox[]): Sim => {
    const sim = new Sim(boxes, { spawn: [-3, 0, 0] });
    sim.holdSprint();
    sim.runUntil((s) => s.snap.position.x > -1.2, 3);
    sim.press('jump');
    runChecked(sim, 1.0, (s) => {
      if (s.steps % 4 === 0) s.press('interact');
    });
    sim.release('jump');
    sim.press('jump');
    runChecked(sim, 0.4, (s) => {
      if (s.steps % 4 === 0) s.press('interact');
    });
    sim.releaseAll();
    runChecked(sim, 1.2);
    return sim;
  };

  // Control: the plain ledge is climbed.
  assertEqual(jumpAt(ledgeWorld(1.9)).count('mantleStart'), 1);

  // A slab 1.0 m above the ledge: no room to stand on top.
  const lowCeiling = jumpAt(ledgeWorld(1.9, [box(0, 2.9, -W, 40, 4, W)]));
  assertEqual(lowCeiling.count('mantleStart'), 0, 'no standing room on top');
  assertEqual(lowCeiling.snap.position.y, 0);

  // An overhang sticking out over the player's head.
  const overhang = jumpAt(ledgeWorld(1.9, [box(-1.5, 2.6, -W, 0, 3.2, W)]));
  assertEqual(overhang.count('mantleStart'), 0, 'blocked by an overhang');

  // Something standing on the ledge right at its edge.
  const blocked = jumpAt(ledgeWorld(1.9, [box(0.2, 1.9, -W, 0.5, 6, W)]));
  assertEqual(blocked.count('mantleStart'), 0, 'the path onto the ledge is blocked');

  // noClimb.
  const noClimb = jumpAt(ledgeWorld(1.9, [], { noClimb: true }));
  assertEqual(noClimb.count('mantleStart'), 0, 'noClimb is respected');
  assertEqual(noClimb.snap.position.y, 0);

  // Too high to reach even from the top of a jump.
  const tooHigh = jumpAt(ledgeWorld(3.9));
  assertEqual(tooHigh.count('mantleStart'), 0, 'out of reach');
});

test('wall running along a wall never mantles it, even when its top is in reach', () => {
  // The wall is only 3 m tall: its top comes within mantle reach during the run.
  const boxes = [box(-40, -20, -W, 0, 0, W), box(-10, -30, 1, 400, 3, 8)];
  const sim = new Sim(boxes, { spawn: [-10, 0, 0.55] });
  sim.holdSprint();
  sim.input.moveX = 0.5; // pushing into the wall the whole time
  sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
  sim.press('jump');
  assert(sim.runUntil((s) => s.snap.state === 'wallrun', 1), 'the wall run starts');
  runChecked(sim, 1.0, (s) => {
    assertEqual(s.snap.state, 'wallrun', 'stays a wall run');
  });
  assertEqual(sim.count('mantleStart'), 0);
});

// ===========================================================================
// Respawn
// ===========================================================================

test('respawn resets everything', () => {
  // The wall stands out of wall-run reach of the line the runner takes.
  const sim = new Sim([floor(), box(-10, 0, 2.5, 200, 14, 3.5)]);
  sim.holdSprint();
  sim.run(1.5);
  sim.press('slide');
  sim.run(0.2);
  assertEqual(sim.snap.state, 'slide');
  sim.press('jump');
  sim.run(0.25);
  assertEqual(sim.snap.state, 'air');
  assertGreater(sim.snap.speed, T.sprintSpeed);
  // Presses buffered right before the respawn must not survive it.
  sim.release('jump');
  sim.press('jump');
  sim.press('interact');
  sim.press('slide');
  sim.step();
  sim.clearEvents();

  sim.player.respawn({ position: [3, 0, -2], yaw: 1.25 });
  const s = sim.snap;
  const events = sim.player.drainEvents();
  assertEqual(events.at(-1)?.type, 'respawn', 'a respawn event is pushed');
  assertEqual(s.position.x, 3);
  assertEqual(s.position.y, 0);
  assertEqual(s.position.z, -2);
  assertEqual(s.prevPosition.x, 3, 'prevPosition equals position (no interpolation streak)');
  assertEqual(s.prevPosition.y, 0);
  assertEqual(s.prevPosition.z, -2);
  assertEqual(s.velocity.x, 0);
  assertEqual(s.velocity.y, 0);
  assertEqual(s.velocity.z, 0);
  assertEqual(s.speed, 0);
  assertEqual(s.yaw, 1.25);
  assertEqual(s.pitch, 0);
  assertEqual(s.state, 'ground');
  assertEqual(s.stateTime, 0);
  assertEqual(s.grounded, true);
  assertEqual(s.height, T.standHeight);
  assertEqual(s.eyeHeight, T.standEyeHeight);
  assertEqual(s.prevEyeHeight, T.standEyeHeight);
  assertEqual(s.sprinting, false);
  assertEqual(s.wallSide, 0);
  assertEqual(s.actionProgress, 0);
  assertEqual(s.actionHeight, 0);
  assertEqual(s.stride, 0);
  assertEqual(s.canVault, false);

  // Nothing left over: standing still with no input, nothing happens.
  sim.releaseAll();
  sim.input.yaw = 1.25;
  sim.run(0.5);
  assertEqual(sim.count('jump'), 0, 'the buffered jump was dropped');
  assertEqual(sim.count('slideStart'), 0);
  assertEqual(sim.snap.position.x, 3);
  assertEqual(sim.snap.position.z, -2);
  assertEqual(sim.snap.state, 'ground');
});

test('respawn out of a slide / wall run closes it and clears the wall-run locks', () => {
  // Respawn in mid wall run: the wall is available again at once.
  const sim = startWallRun(1, 300);
  sim.run(0.3);
  sim.clearEvents();
  sim.player.respawn({ position: [-10, 0, 0.55], yaw: YAW_PLUS_X });
  const events = sim.player.drainEvents().map((event) => event.type);
  assertEqual(events.join(','), 'wallrunEnd,respawn', 'the wall run is closed before the respawn event');
  assertEqual(sim.snap.wallSide, 0);
  assertEqual(sim.snap.state, 'ground');
  sim.releaseAll();
  sim.holdSprint();
  sim.runUntil((s) => s.snap.position.x + s.snap.velocity.x * s.dt >= 0, 5);
  sim.press('jump');
  assert(
    sim.runUntil((s) => s.snap.state === 'wallrun', 1),
    'the same wall can be run again after a respawn',
  );

  // Respawn in mid air after the chain: velocity really is zero.
  const faller = new Sim([floor(-40, 0)], { spawn: [-5, 0, 0] });
  faller.holdSprint();
  faller.runUntil((s) => s.snap.position.y < -30, 10);
  assertLess(faller.snap.velocity.y, -20);
  faller.player.respawn({ position: [-5, 0, 0], yaw: YAW_PLUS_X });
  faller.releaseAll();
  faller.run(0.2);
  assertEqual(faller.snap.position.y, 0);
  assertEqual(faller.snap.speed, 0);
  assertEqual(faller.count('land'), 0, 'no phantom landing after the respawn');

  // A spawn point in mid air simply falls.
  const air = new Sim([floor()], { spawn: [0, 3, 0] });
  assertEqual(air.snap.state, 'air');
  air.run(1);
  assertEqual(air.snap.position.y, 0);
});

// ===========================================================================
// Fuzz
// ===========================================================================

/** A walled arena full of obstacles of every kind the level uses. */
function clutteredWorld(seed: number): LevelBox[] {
  const random = seededRandom(seed);
  const boxes: LevelBox[] = [];
  const size = 24;
  // Tiled floor.
  for (let x = -size; x < size; x += 4) for (let z = -size; z < size; z += 4) boxes.push(box(x, -6, z, x + 4, 0, z + 4));
  // Outer walls (thin) and a lid far above.
  boxes.push(box(-size - 0.15, -6, -size, -size, 40, size), box(size, -6, -size, size + 0.15, 40, size));
  boxes.push(box(-size, -6, -size - 0.15, size, 40, -size), box(-size, -6, size, size, 40, size + 0.15));
  const between = (min: number, max: number): number => min + random() * (max - min);
  for (let i = 0; i < 170; i++) {
    const x = between(-size + 1, size - 4);
    const z = between(-size + 1, size - 4);
    const kind = Math.floor(random() * 8);
    if (kind === 0) {
      // Low vaultable block.
      boxes.push(box(x, 0, z, x + between(0.2, 2.5), between(0.33, 1.4), z + between(0.2, 2.5)));
    } else if (kind === 1) {
      // Overhead duct at slide / crouch / head height.
      const bottom = between(0.85, 2.0);
      boxes.push(box(x, bottom, z, x + between(1, 4), bottom + between(0.3, 1), z + between(1, 4)));
    } else if (kind === 2) {
      // Thin wall.
      const alongX = random() < 0.5;
      boxes.push(
        box(x, 0, z, x + (alongX ? between(2, 8) : 0.15), between(1.5, 8), z + (alongX ? 0.15 : between(2, 8))),
      );
    } else if (kind === 3) {
      // Platform to climb (mantle height).
      boxes.push(box(x, 0, z, x + between(1.5, 4), between(1.4, 3.4), z + between(1.5, 4)));
    } else if (kind === 4) {
      // Small step.
      boxes.push(box(x, 0, z, x + between(0.5, 3), between(0.05, 0.4), z + between(0.5, 3)));
    } else if (kind === 5) {
      // Floating slab (walk under / land on).
      const bottom = between(1.0, 4);
      boxes.push(box(x, bottom, z, x + between(1, 3), bottom + 0.15, z + between(1, 3)));
    } else if (kind === 6) {
      // Tall pillar (wall-run surface).
      boxes.push(box(x, 0, z, x + between(0.6, 3), between(6, 14), z + between(0.6, 6)));
    } else {
      // Railing-like thin low wall, sometimes not climbable.
      boxes.push(box(x, 0, z, x + between(1, 4), 1.05, z + 0.1, { noClimb: random() < 0.3 }));
    }
  }
  return boxes;
}

/** Finds a free standing spot on the arena floor. */
function freeSpawn(world: CollisionWorld, random: () => number): [number, number, number] {
  for (let attempt = 0; attempt < 500; attempt++) {
    const x = (random() - 0.5) * 40;
    const z = (random() - 0.5) * 40;
    if (!world.overlapsBox(x - 0.4, 0.001, z - 0.4, x + 0.4, 2, z + 0.4)) return [x, 0, z];
  }
  throw new Error('no free spawn point found');
}

test('60 simulated seconds of random inputs in a cluttered world: never inside geometry, never NaN', () => {
  const totals: Record<string, number> = {};
  for (const seed of [11, 23, 37, 58]) {
    const boxes = clutteredWorld(seed);
    const random = seededRandom(seed * 1009 + 1);
    const probe = new CollisionWorld(boxes);
    const sim = new Sim(boxes, { spawn: freeSpawn(probe, random), yaw: random() * 6.28 });
    assert(!sim.isInsideGeometry(0), 'the spawn point is free');
    let nextChange = 0;
    let yawRate = 0;
    const steps = 60 * 120;
    for (let i = 0; i < steps; i++) {
      if (i >= nextChange) {
        // New random "intent": mostly running forward, like a player would.
        nextChange = i + 6 + Math.floor(random() * 70);
        sim.input.moveZ = random() < 0.75 ? 1 : random() < 0.5 ? 0 : -1;
        sim.input.moveX = random() < 0.6 ? 0 : random() < 0.5 ? -1 : 1;
        sim.input.sprint = random() < 0.8;
        yawRate = random() < 0.5 ? 0 : (random() - 0.5) * 8;
        if (random() < 0.15) sim.input.yaw += (random() - 0.5) * 3;
        sim.input.pitch = (random() - 0.5) * 2;
        if (random() < 0.45) sim.press('jump');
        else if (random() < 0.3) sim.release('jump');
        if (random() < 0.3) sim.press('slide');
        else if (random() < 0.5) sim.release('slide');
        if (random() < 0.35) sim.press('interact');
      }
      sim.input.yaw += yawRate * sim.dt;
      sim.step();
      const s = sim.snap;
      const numbers = [
        s.position.x,
        s.position.y,
        s.position.z,
        s.velocity.x,
        s.velocity.y,
        s.velocity.z,
        s.eyeHeight,
        s.speed,
        s.stride,
        s.actionProgress,
        s.actionHeight,
        s.stateTime,
        s.height,
        s.wallNormal.x,
        s.wallNormal.z,
      ];
      for (const value of numbers) assert(Number.isFinite(value), `non-finite value at step ${i} (seed ${seed})`);
      if (sim.isInsideGeometry()) {
        throw new Error(
          `player inside geometry at step ${i} (seed ${seed}) state=${s.state} ` +
            `pos=(${s.position.x.toFixed(4)}, ${s.position.y.toFixed(4)}, ${s.position.z.toFixed(4)}) height=${s.height}`,
        );
      }
      assert(Math.abs(s.position.x) < 24 && Math.abs(s.position.z) < 24, `escaped the arena at step ${i}`);
      assert(s.position.y > -0.01 && s.position.y < 39, `left the arena vertically at step ${i} (y=${s.position.y})`);
      assertBetween(s.eyeHeight, 0.2, T.standEyeHeight + 0.5, 'eye height stays sane');
      assert(s.speed < 30, `absurd speed ${s.speed} at step ${i}`);
    }
    assertEqual(sim.player.depenetrationCount, 0, `the depenetration safety net was never needed (seed ${seed})`);
    for (const event of sim.events) totals[event.type] = (totals[event.type] ?? 0) + 1;
  }
  // The random play must really have exercised the moves, or the test proves little.
  for (const type of ['jump', 'land', 'slideStart', 'slideEnd', 'vaultStart', 'vaultEnd', 'mantleStart', 'mantleEnd']) {
    assertGreater(totals[type] ?? 0, 5, `the fuzz run produced "${type}" events`);
  }
  assertGreater(totals['wallrunStart'] ?? 0, 0, 'the fuzz run produced wall runs');
  // Every started move was also ended.
  assert(Math.abs((totals['slideStart'] ?? 0) - (totals['slideEnd'] ?? 0)) <= 4, 'slides are closed');
  assert(Math.abs((totals['vaultStart'] ?? 0) - (totals['vaultEnd'] ?? 0)) <= 4, 'vaults are closed');
  assert(Math.abs((totals['mantleStart'] ?? 0) - (totals['mantleEnd'] ?? 0)) <= 4, 'mantles are closed');
  assert(Math.abs((totals['wallrunStart'] ?? 0) - (totals['wallrunEnd'] ?? 0)) <= 4, 'wall runs are closed');
});
