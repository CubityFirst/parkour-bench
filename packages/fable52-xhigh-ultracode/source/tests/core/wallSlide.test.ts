/**
 * Pressed against a wall, the player slides along it: the move input is projected onto the
 * wall, so the speed along it is the target speed times the sine of the angle off head-on.
 * Stopping dead is for a wall met squarely, and for a corner.
 */
import { describe, expect, it } from 'vitest';
import type { PlayerConfig } from '../../src/player/PlayerConfig';
import type { ColliderSpec } from '../../src/world/types';
import type { Keys } from '../support/TestWorld';
import { box, Sim, slab, YAW } from '../support/TestWorld';

const RUN_SPEED = 6;
const SPRINT_SPEED = 9;
const CROUCH_SPEED = 2.8;
const RADIUS = 0.3;
const DT = 1 / 120;

const degrees = (value: number): number => (value * Math.PI) / 180;

/** A 20 m courtyard: four walls whose inner faces are the planes x = +-10 and z = +-10. */
const COURTYARD = [
  slab(-40, -40, 40, 40),
  box(-11, 0, -11, -10, 3, 11),
  box(10, 0, -11, 11, 3, 11),
  box(-11, 0, -11, 11, 3, -10),
  box(-11, 0, 10, 11, 3, 11),
];
/** One long wall: its face is the plane x = -10, the body rests against it at x = -9.7. */
const LONG_WALL = [slab(-80, -400, 80, 400), box(-11, 0, -400, -10, 3, 400)];
const OPEN = [slab(-80, -400, 80, 400)];
const LONG_WALL_CONTACT = -10 + RADIUS;

/** The four walls of the courtyard: the yaw that looks straight into each. */
const SIDES = [
  { name: 'west', into: YAW.negX },
  { name: 'east', into: YAW.posX },
  { name: 'north', into: YAW.negZ },
  { name: 'south', into: YAW.posZ },
] as const;

/** Unit vector a yaw looks along. */
function lookOf(yaw: number): { x: number; z: number } {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

/** Speed along a wall that is looked into at `into`, and the distance of the body from the courtyard's centre toward it. */
function alongWall(sim: Sim, into: number): number {
  const look = lookOf(into);
  return Math.abs(sim.state.velocity.x * -look.z + sim.state.velocity.z * look.x);
}

function towardWall(sim: Sim, into: number): number {
  const look = lookOf(into);
  return sim.state.position.x * look.x + sim.state.position.z * look.z;
}

/** A player standing still against a wall of the courtyard, having walked straight into it. */
function atCourtyardWall(into: number, config?: Partial<PlayerConfig>): Sim {
  const look = lookOf(into);
  const sim = new Sim(COURTYARD, { config, spawn: { x: look.x * 9, z: look.z * 9, yaw: into } });
  sim.run(0.6, { moveZ: 1 });
  sim.run(0.4, {});
  expect(sim.speed).toBe(0);
  expect(towardWall(sim, into)).toBeCloseTo(10 - RADIUS, 9);
  // Walking into the wall to get here was a bump of its own.
  sim.clearEvents();
  return sim;
}

/** A player standing still against the long wall at z = 0. */
function atLongWall(world: readonly ColliderSpec[] = LONG_WALL): Sim {
  const sim = new Sim(world, { spawn: { x: -9, z: 0, yaw: YAW.negX } });
  sim.run(0.6, { moveZ: 1 });
  sim.run(0.4, {});
  expect(sim.speed).toBe(0);
  expect(sim.state.position.x).toBe(LONG_WALL_CONTACT);
  sim.clearEvents();
  return sim;
}

/** Yaw that looks `angle` degrees off straight into the long wall, turned toward -Z. */
function offHeadOn(angle: number): number {
  return YAW.negX - degrees(angle);
}

/** Sprints at the long wall from the middle of the floor and stops on the tick of first contact. */
function sprintInto(angle: number, keys: Keys): { sim: Sim; arrivingSpeed: number } {
  const yaw = offHeadOn(angle);
  const sim = new Sim(LONG_WALL, { spawn: { x: 0, z: 0, yaw } });
  let arrivingSpeed = 0;
  const reached = sim.runUntil(
    (s) => s.state.position.x === LONG_WALL_CONTACT,
    { ...keys, yaw },
    15,
    () => {
      if (sim.state.position.x !== LONG_WALL_CONTACT) arrivingSpeed = sim.speed;
    },
  );
  expect(reached).toBe(true);
  return { sim, arrivingSpeed };
}

describe('wall slide: from a standstill against a wall', () => {
  const gaits: [string, Keys, number][] = [
    ['walking', { moveZ: 1 }, RUN_SPEED],
    ['sprinting', { moveZ: 1, sprint: true }, SPRINT_SPEED],
  ];

  it.each(gaits)('%s at 20 and 30 degrees off head-on reaches the projected speed, on every wall and to either side', (_name, keys, target) => {
    for (const side of SIDES) {
      for (const angle of [20, 30]) {
        for (const turn of [-1, 1]) {
          const sim = atCourtyardWall(side.into);
          const projected = target * Math.sin(degrees(angle));
          sim.run(0.5, { ...keys, yaw: side.into + turn * degrees(angle) });
          const label = `${side.name} wall, ${turn * angle} degrees`;
          expect(alongWall(sim, side.into), label).toBeGreaterThanOrEqual(0.8 * projected);
          expect(alongWall(sim, side.into), label).toBeLessThanOrEqual(projected + 1e-9);
          // Still against the wall, and going the way the view was turned.
          expect(towardWall(sim, side.into), label).toBeCloseTo(10 - RADIUS, 9);
          const look = lookOf(side.into + turn * degrees(angle));
          expect(sim.state.velocity.x * look.x + sim.state.velocity.z * look.z, label).toBeGreaterThan(0);
        }
      }
    }
  });

  it('settles on run speed x sin(angle) at every angle from 5 to 85 degrees, and holds it without a ripple', () => {
    for (let angle = 5; angle <= 85; angle += 5) {
      const sim = atLongWall();
      const keys: Keys = { moveZ: 1, yaw: offHeadOn(angle) };
      const projected = RUN_SPEED * Math.sin(degrees(angle));
      // As quick off the mark as in the open: the speed is there within a quarter of a second.
      sim.run(0.25, keys);
      expect(sim.speed, `${angle} degrees`).toBeCloseTo(projected, 9);
      const start = sim.state.position.z;
      sim.run(1, keys, () => {
        expect(sim.speed).toBeCloseTo(projected, 9);
        expect(sim.state.position.x).toBe(LONG_WALL_CONTACT);
      });
      expect(start - sim.state.position.z, `${angle} degrees`).toBeCloseTo(projected, 6);
      expect(sim.count('bump')).toBe(0);
    }
  });

  it('gets faster with every degree the view turns away from the wall: no angle at which it lets go or grabs', () => {
    let previous = 0;
    for (let angle = 1; angle <= 89; angle++) {
      const sim = atLongWall();
      sim.run(1, { moveZ: 1, yaw: offHeadOn(angle) });
      expect(sim.speed, `${angle} degrees`).toBeGreaterThan(previous);
      // Neighbouring angles differ by a hair, never by a jump.
      expect(sim.speed - previous, `${angle} degrees`).toBeLessThan(RUN_SPEED * degrees(1) + 1e-6);
      previous = sim.speed;
    }
    expect(previous).toBeLessThanOrEqual(RUN_SPEED);
  });

  it('builds the sprint along the wall too, toward sprint speed x sin(angle)', () => {
    for (const angle of [10, 30, 50, 70]) {
      const sim = atLongWall();
      sim.run(1.5, { moveZ: 1, sprint: true, yaw: offHeadOn(angle) });
      const sine = Math.sin(degrees(angle));
      expect(sim.speed, `${angle} degrees`).toBeGreaterThanOrEqual(SPRINT_SPEED * sine - 1e-9);
      // The flow bonus is the only thing above sprint speed, here as in the open.
      expect(sim.speed, `${angle} degrees`).toBeLessThanOrEqual((SPRINT_SPEED + 1.5 * sim.state.flow) * sine + 1e-9);
    }
  });

  it('crawls along it at crouch speed x sin(angle) under a low ceiling', () => {
    // A slab 1 m above the floor reaches from the wall 10 m out: the player slides in and is kept low.
    const world = [slab(-80, -400, 80, 400), box(-11, 1, -400, 0, 3, 400), box(-11, 0, -400, -10, 1, 400)];
    for (const angle of [10, 20, 30, 60]) {
      const sim = new Sim(world, { spawn: { x: 8, z: 0, yaw: YAW.negX } });
      sim.runUntil((s) => s.state.position.x <= 1.2, { moveZ: 1, sprint: true }, 5);
      sim.runUntil((s) => s.state.mode !== 'slide' && s.state.position.x < -1, { moveZ: 1, sprint: true, slide: true }, 6);
      sim.runUntil((s) => s.state.position.x === LONG_WALL_CONTACT, { moveZ: 1 }, 8);
      sim.run(0.4, {});
      expect(sim.state.crouching).toBe(true);
      expect(sim.speed).toBe(0);

      sim.run(1, { moveZ: 1, yaw: offHeadOn(angle) });
      expect(sim.state.crouching).toBe(true);
      expect(sim.speed, `${angle} degrees`).toBeCloseTo(CROUCH_SPEED * Math.sin(degrees(angle)), 9);
    }
  });

  it('still stops dead when the wall is met squarely', () => {
    for (const side of SIDES) {
      const sim = atCourtyardWall(side.into);
      const before = sim.state.position.clone();
      sim.run(1, { moveZ: 1, sprint: true }, () => expect(sim.speed).toBeLessThan(1e-9));
      expect(sim.state.position.distanceTo(before)).toBeLessThan(1e-9);
      expect(sim.state.sprinting).toBe(false);
    }
  });
});

describe('wall slide: arriving at speed', () => {
  it('keeps the part of a sprint that lies along the wall', () => {
    for (const angle of [10, 20, 30, 45, 60, 75]) {
      const keys: Keys = { moveZ: 1, sprint: true };
      const { sim, arrivingSpeed } = sprintInto(angle, keys);
      const kept = arrivingSpeed * Math.sin(degrees(angle));
      expect(arrivingSpeed).toBeGreaterThan(9);
      // On the tick of the impact nothing but the part into the wall is gone...
      expect(sim.speed, `${angle} degrees, on impact`).toBeGreaterThan(0.97 * kept);
      // ...and it is not eaten afterwards either: it eases onto what the input asks for along the wall.
      const yaw = offHeadOn(angle);
      let slowest = Infinity;
      sim.run(1, { ...keys, yaw }, () => {
        slowest = Math.min(slowest, sim.speed);
        expect(sim.state.position.x).toBe(LONG_WALL_CONTACT);
      });
      expect(slowest, `${angle} degrees`).toBeGreaterThan(0.9 * kept);
      expect(sim.speed, `${angle} degrees`).toBeGreaterThanOrEqual(SPRINT_SPEED * Math.sin(degrees(angle)) - 1e-9);
    }
  });

  it('reports the impact as a bump when it cost real speed, and only once', () => {
    const steep = sprintInto(20, { moveZ: 1, sprint: true });
    steep.sim.run(1, { moveZ: 1, sprint: true, yaw: offHeadOn(20) });
    expect(steep.sim.count('bump')).toBe(1);
    expect(steep.sim.state.flow).toBe(0);

    // A glancing touch costs next to nothing: no bump, and the flow carries on.
    const glancing = sprintInto(80, { moveZ: 1, sprint: true });
    expect(glancing.sim.state.flow).toBe(1);
    glancing.sim.run(1, { moveZ: 1, sprint: true, yaw: offHeadOn(80) });
    expect(glancing.sim.count('bump')).toBe(0);
    expect(glancing.sim.state.flow).toBe(1);
  });

  it('brakes speed the input no longer asks for harder the more squarely the player leans in', () => {
    // Running along the wall at full sprint, then turning the view almost straight into it.
    const stopTime = (angle: number): number => {
      const sim = atLongWall();
      sim.run(1.5, { moveZ: 1, sprint: true, yaw: offHeadOn(85) });
      expect(sim.speed).toBeGreaterThan(8.5);
      const from = sim.time;
      const settled = SPRINT_SPEED * Math.sin(degrees(angle)) + 0.05;
      expect(sim.runUntil((s) => s.speed <= settled, { moveZ: 1, sprint: true, yaw: offHeadOn(angle) }, 5)).toBe(true);
      return sim.time - from;
    };
    // Nearly head-on is close to letting go of the keys (0.3 s from a sprint), never a long glide.
    expect(stopTime(5)).toBeLessThan(0.4);
    expect(stopTime(5)).toBeLessThan(stopTime(30));
  });
});

describe('wall slide: the wall gives nothing away', () => {
  it.each([
    ['walking', { moveZ: 1 } as Keys],
    ['sprinting', { moveZ: 1, sprint: true } as Keys],
  ])('%s along it is never faster than the same keys in the open, from rest or arriving', (_name, keys) => {
    for (let angle = 5; angle <= 85; angle += 10) {
      const yaw = offHeadOn(angle);
      const fromRest = atLongWall();
      const openFromRest = new Sim(OPEN, { spawn: { yaw } });
      for (let tick = 0; tick < 4 * 120; tick++) {
        fromRest.step({ ...keys, yaw });
        openFromRest.step({ ...keys, yaw });
        expect(fromRest.speed, `${angle} degrees from rest, tick ${tick}`).toBeLessThanOrEqual(openFromRest.speed + 1e-9);
      }

      // From 2.7 m out, so that even the shallowest approach gets there.
      const arriving = new Sim(LONG_WALL, { spawn: { x: -7, z: 0, yaw } });
      const openArriving = new Sim(OPEN, { spawn: { x: -7, z: 0, yaw } });
      let touched = false;
      for (let tick = 0; tick < 8 * 120; tick++) {
        arriving.step({ ...keys, yaw });
        openArriving.step({ ...keys, yaw });
        touched ||= arriving.state.position.x === LONG_WALL_CONTACT;
        expect(arriving.speed, `${angle} degrees arriving, tick ${tick}`).toBeLessThanOrEqual(openArriving.speed + 1e-9);
      }
      expect(touched).toBe(true);
    }
  });

  it('changes nothing for a player who runs beside a wall without pushing into it', () => {
    // Half a metre off the wall, parallel to it, and strafing away from it: the wall is not there.
    for (const keys of [{ moveZ: 1, sprint: true }, { moveZ: 1, moveX: 1 }] as Keys[]) {
      const beside = new Sim(LONG_WALL, { spawn: { x: LONG_WALL_CONTACT + 0.5, z: 0, yaw: YAW.negZ } });
      const open = new Sim(OPEN, { spawn: { x: LONG_WALL_CONTACT + 0.5, z: 0, yaw: YAW.negZ } });
      for (let tick = 0; tick < 3 * 120; tick++) {
        beside.step(keys);
        open.step(keys);
        expect(beside.state.position.equals(open.state.position)).toBe(true);
        expect(beside.state.velocity.equals(open.state.velocity)).toBe(true);
      }
    }
    // Touching it and running exactly along it costs nothing either.
    const touching = atLongWall();
    touching.run(1, { moveZ: 1, yaw: YAW.negZ });
    expect(touching.speed).toBeCloseTo(RUN_SPEED, 9);
  });
});

describe('wall slide: corners', () => {
  it('comes to rest in an inner corner and stands there without a tremble', () => {
    // Along the west wall toward the north wall, leaning 30 degrees into the west one.
    const sim = atCourtyardWall(YAW.negX);
    const keys: Keys = { moveZ: 1, sprint: true, yaw: YAW.negX - degrees(30) };
    const corner = -(10 - RADIUS);
    expect(sim.runUntil((s) => s.state.position.z === corner, keys, 4)).toBe(true);
    expect(sim.state.position.x).toBe(corner);
    sim.run(0.25, keys);
    expect(sim.speed).toBe(0);

    const bumps = sim.count('bump');
    const steps = sim.count('footstep');
    sim.run(2, keys, () => {
      expect(sim.state.position.x).toBe(corner);
      expect(sim.state.position.z).toBe(corner);
      expect(sim.state.velocity.x).toBe(0);
      expect(sim.state.velocity.z).toBe(0);
      expect(sim.state.sprinting).toBe(false);
    });
    expect(sim.count('bump')).toBe(bumps);
    expect(sim.count('footstep')).toBe(steps);

    // Pushing straight into the corner, or at any angle between the two walls, is the same.
    for (const angle of [5, 45, 85]) {
      sim.run(1, { moveZ: 1, yaw: YAW.negX - degrees(angle) }, () => {
        expect(sim.state.position.x).toBe(corner);
        expect(sim.state.position.z).toBe(corner);
        expect(sim.speed).toBe(0);
      });
    }
  });

  it('leaves the corner along either wall as soon as the view points out of it', () => {
    const corner = -(10 - RADIUS);
    const inCorner = (): Sim => {
      const sim = atCourtyardWall(YAW.negX);
      sim.runUntil((s) => s.state.position.z === corner, { moveZ: 1, yaw: YAW.negX - degrees(45) }, 6);
      sim.run(0.3, {});
      expect(sim.speed).toBe(0);
      return sim;
    };
    // Leaning into the north wall, turned 30 degrees toward the east: out along the north wall.
    const east = inCorner();
    east.run(0.5, { moveZ: 1, yaw: YAW.negZ - degrees(30) });
    expect(east.state.velocity.x).toBeCloseTo(RUN_SPEED * Math.sin(degrees(30)), 9);
    expect(east.state.position.z).toBe(corner);
    // Leaning into the west wall, turned 30 degrees toward the south: out along the west wall.
    const south = inCorner();
    south.run(0.5, { moveZ: 1, yaw: YAW.negX + degrees(30) });
    expect(south.state.velocity.z).toBeCloseTo(RUN_SPEED * Math.sin(degrees(30)), 9);
    expect(south.state.position.x).toBe(corner);
  });

  it('rounds the end of a wall and runs on where the view points', () => {
    // The wall ends at z = 0; the player leans into it at 30 degrees, sliding toward the end.
    const world = [slab(-80, -80, 80, 80), box(-11, 0, 0, -10, 3, 60)];
    const sim = new Sim(world, { spawn: { x: -9, z: 2, yaw: YAW.negX } });
    sim.run(0.6, { moveZ: 1 });
    sim.run(0.4, {});
    sim.clearEvents();
    const yaw = offHeadOn(30);
    const keys: Keys = { moveZ: 1, yaw };
    const alongSpeed = RUN_SPEED * Math.sin(degrees(30));

    let slowest = Infinity;
    let upToSpeed = false;
    let previous = sim.state.position.clone();
    const track = (): void => {
      const travelled = sim.state.position.distanceTo(previous) / DT;
      previous = sim.state.position.clone();
      upToSpeed ||= travelled >= alongSpeed - 1e-6;
      if (upToSpeed) slowest = Math.min(slowest, travelled);
    };
    const from = sim.time;
    // 2.3 m to the end of the wall at 3 m/s.
    expect(sim.runUntil((s) => s.state.position.z < -RADIUS, keys, 1.2, track)).toBe(true);
    expect(sim.time - from).toBeGreaterThan(0.7);
    sim.run(0.5, keys, track);

    // Never slower than it slid along the wall, and now running at full pace behind where the wall stood.
    expect(slowest).toBeGreaterThanOrEqual(alongSpeed - 1e-6);
    expect(sim.count('bump')).toBe(0);
    expect(sim.speed).toBeCloseTo(RUN_SPEED, 6);
    const look = lookOf(yaw);
    expect(sim.state.velocity.x * look.x + sim.state.velocity.z * look.z).toBeCloseTo(RUN_SPEED, 6);
    expect(sim.state.position.x).toBeLessThan(-10);
  });

  it('is never held on the corner of a wall it walks into across the diagonal', () => {
    // A block whose corner stands at the origin: its east face is x = 0, its north face z = 0.
    // The body crosses the corner on its way to the east face and clips it by a sliver of its
    // width. Mostly at the face, the corner lets it round; mostly along it, the face turns it
    // along itself. On the diagonal the two used to cancel: speed on the dial, feet nailed down.
    const world = [slab(-80, -80, 80, 80), box(-30, 0, 0, 0, 3, 30)];
    for (const sliver of [0.02, 0.1, 0.2, 0.28]) {
      for (let angle = 30; angle <= 60; angle += 1) {
        const yaw = YAW.negX + degrees(angle);
        const look = lookOf(yaw);
        const keys: Keys = { moveZ: 1, yaw };
        const sim = new Sim(world, {
          spawn: { x: RADIUS - look.x * 3, z: sliver - RADIUS - look.z * 3, yaw },
        });
        const label = `${angle} degrees, clipping ${sliver} m`;
        expect(sim.runUntil((s) => s.state.position.x <= RADIUS + 1e-9, keys, 1.5), label).toBe(true);
        const from = sim.state.position.clone();
        sim.run(0.5, keys);
        // Round the corner it goes at 6 cos(angle), along the face at 6 sin(angle): 2.1 m at the least.
        expect(sim.state.position.distanceTo(from), label).toBeGreaterThan(1.8);
        expect(sim.speed, label).toBeGreaterThan(RUN_SPEED * Math.SQRT1_2 - 0.05);
      }
    }
  });

  it('does not leave a slide hanging on the jamb of a low opening', () => {
    // A trunk across the way on two housings, a 1.2 m opening between x = 0 and x = 4. The
    // slide comes in across the west jamb, 40 to 50 degrees off straight through, and meets
    // the inside of the housing with its front already under the trunk: it cannot stand up
    // there, so wherever it stops, forward has to take the player on.
    const world = [
      slab(-80, -80, 80, 80),
      box(-30, 0, 0, 0, 1.2, 3),
      box(4, 0, 0, 30, 1.2, 3),
      box(-30, 1.2, 0, 30, 2.9, 3),
    ];
    let crouchedAtRest = 0;
    for (let angle = 40; angle <= 50; angle += 1) {
      const yaw = YAW.negX + degrees(angle);
      const look = lookOf(yaw);
      for (const sprint of [true, false]) {
        for (let arrive = 0.2; arrive <= 0.9 + 1e-9; arrive += 0.05) {
          // A sprint from 6 m out, or a run from 2.4 m: a long slide and a short one.
          const reach = (sprint ? 6 : 2.4) / look.z;
          const sim = new Sim(world, { spawn: { x: arrive - look.x * reach, z: -RADIUS - look.z * reach, yaw } });
          const label = `${angle} degrees, ${sprint ? 'sprinting' : 'running'}, arriving at x = ${arrive.toFixed(2)}`;
          sim.run(sprint ? 0.5 : 0.3, { moveZ: 1, sprint, yaw });
          let hung = 0;
          let previous = sim.state.position.clone();
          sim.run(1.5, { moveZ: 1, sprint, slide: true, yaw }, () => {
            if (sim.speed > 1 && sim.state.position.distanceTo(previous) < 1e-6) hung++;
            previous = sim.state.position.clone();
          });
          expect(hung, label).toBe(0);
          sim.run(0.8, { yaw });
          if (!sim.state.crouching) continue;
          crouchedAtRest++;
          const from = sim.state.position.clone();
          sim.run(1, { moveZ: 1, yaw });
          expect(sim.state.position.distanceTo(from), label).toBeGreaterThan(CROUCH_SPEED * Math.sin(degrees(40)) * 0.5);
        }
      }
    }
    // The case exists: some of these slides do stop under the trunk.
    expect(crouchedAtRest).toBeGreaterThan(10);
  });
});

describe('wall slide: a wall built from several boxes', () => {
  // One straight face (x = -10) from z = -30 to z = 30 made of boxes that differ in everything
  // else: thickness, height, a stacked pair, a pair that overlaps, a sliver 5 cm long.
  const PATCHWORK = [
    slab(-80, -80, 80, 80),
    box(-11, 0, -30, -10, 3, -20),
    box(-10.6, 0, -20, -10, 2.5, -19.5),
    box(-12, 0, -19.5, -10, 4, -12),
    box(-11, 0, -12, -10, 1, -3),
    box(-11, 1, -12, -10, 3, -3),
    box(-11, 0, -3.2, -10, 3, 6),
    box(-10.3, 0, 6, -10, 3, 6.05),
    box(-11, 0, 6.05, -10, 3, 30),
  ];

  it.each([10, 30, 80])('is one wall to slide along at %i degrees off head-on, walking and sprinting, both ways', (angle) => {
    for (const sprint of [false, true]) {
      for (const direction of [-1, 1]) {
        const sim = new Sim(PATCHWORK, { spawn: { x: -9, z: -25 * direction, yaw: YAW.negX } });
        sim.run(0.6, { moveZ: 1 });
        sim.run(0.4, {});
        expect(sim.state.position.x).toBe(LONG_WALL_CONTACT);
        sim.clearEvents();

        // Turned toward +Z for direction +1 (yaw grows to the left of -X), toward -Z otherwise.
        const keys: Keys = { moveZ: 1, sprint, yaw: YAW.negX + direction * degrees(angle) };
        const target = (sprint ? SPRINT_SPEED : RUN_SPEED) * Math.sin(degrees(angle));
        const label = `${sprint ? 'sprint' : 'walk'}, direction ${direction}`;
        let previous = 0;
        const arrived = sim.runUntil(
          (s) => s.state.position.z * direction >= 25,
          keys,
          50 / target + 1,
          () => {
            // Across every seam: never off the face, never a tick slower than the one before.
            expect(sim.state.position.x).toBe(LONG_WALL_CONTACT);
            expect(sim.speed, label).toBeGreaterThanOrEqual(previous - 1e-9);
            previous = sim.speed;
          },
        );
        expect(arrived, label).toBe(true);
        expect(sim.speed, label).toBeGreaterThanOrEqual(target - 1e-9);
        expect(sim.count('bump'), label).toBe(0);
        expect(sim.penetration(), label).toBeLessThan(1e-9);
      }
    }
  });
});

describe('wall slide: sliding and jumping into a wall', () => {
  it('lets a slide that meets a wall at an angle carry on along it', () => {
    const yaw = offHeadOn(45);
    const sim = new Sim(LONG_WALL, { spawn: { x: 0, z: 0, yaw } });
    const keys: Keys = { moveZ: 1, sprint: true, yaw };
    sim.runUntil((s) => s.state.position.x <= LONG_WALL_CONTACT + 1.8, keys, 6);
    let before = 0;
    const slideKeys: Keys = { ...keys, slide: true };
    expect(
      sim.runUntil((s) => s.state.position.x === LONG_WALL_CONTACT, slideKeys, 2, () => {
        if (sim.state.position.x !== LONG_WALL_CONTACT) before = sim.speed;
      }),
    ).toBe(true);
    expect(sim.state.mode).toBe('slide');
    const kept = before * Math.sin(degrees(45));
    expect(sim.speed).toBeGreaterThan(0.98 * kept);
    // It goes on as a slide, losing only what slide friction takes.
    sim.run(0.3, slideKeys);
    expect(sim.state.mode).toBe('slide');
    expect(sim.speed).toBeGreaterThan(kept - sim.config.slideFriction * 0.3 - 0.2);
  });

  it('gets a slide that meets a wall almost squarely moving along it again once it ends', () => {
    const yaw = offHeadOn(20);
    const sim = new Sim(LONG_WALL, { spawn: { x: 0, z: 0, yaw } });
    const keys: Keys = { moveZ: 1, sprint: true, yaw };
    sim.runUntil((s) => s.state.position.x <= LONG_WALL_CONTACT + 2.3, keys, 6);
    sim.runUntil((s) => s.state.position.x === LONG_WALL_CONTACT, { ...keys, slide: true }, 2);
    // Too slow along the wall to stay a slide: the player stands up and walks on along it.
    sim.run(0.8, { ...keys, slide: true });
    expect(sim.state.mode).toBe('ground');
    expect(sim.state.crouching).toBe(false);
    expect(sim.speed).toBeGreaterThanOrEqual(0.8 * SPRINT_SPEED * Math.sin(degrees(20)));
  });

  it('steers along the wall in the air, and slides on along it after the landing', () => {
    for (const angle of [15, 30]) {
      const sim = atLongWall();
      const keys: Keys = { moveZ: 1, yaw: offHeadOn(angle) };
      sim.step({ ...keys, jump: true });
      let airTime = 0;
      let atLanding = 0;
      sim.runUntil((s) => s.state.grounded, { ...keys, jump: true }, 2, () => {
        if (!sim.state.grounded) {
          airTime += DT;
          atLanding = sim.speed;
        }
      });
      // The air steering builds speed along the wall for the whole jump; none of it is taken back.
      const built = sim.config.airAccel * airTime * Math.sin(degrees(angle));
      expect(atLanding, `${angle} degrees`).toBeGreaterThan(0.9 * built);
      expect(atLanding, `${angle} degrees`).toBeLessThanOrEqual(sim.config.airMaxWishSpeed);
      sim.run(0.5, keys);
      expect(sim.speed, `${angle} degrees`).toBeCloseTo(RUN_SPEED * Math.sin(degrees(angle)), 9);
      expect(sim.state.position.x).toBe(LONG_WALL_CONTACT);
    }
  });
});

describe('wall slide: something that can be vaulted', () => {
  // A block 1 m high and 0.8 m deep across the floor, its near face the plane x = -10.
  const BLOCK = [slab(-80, -80, 80, 80), box(-10.8, 0, -30, -10, 1, 30)];

  it.each([10, 35, 60])('stays on offer while the player slides along it at %i degrees, and E takes them over it', (angle) => {
    const sim = new Sim(BLOCK, { spawn: { x: -9, z: 0, yaw: YAW.negX } });
    sim.run(0.6, { moveZ: 1 });
    sim.run(0.4, {});
    expect(sim.state.position.x).toBe(LONG_WALL_CONTACT);
    expect(sim.state.context).toBe('vault');

    const keys: Keys = { moveZ: 1, yaw: offHeadOn(angle) };
    sim.run(0.6, keys, () => expect(sim.state.context).toBe('vault'));
    expect(sim.speed).toBeCloseTo(RUN_SPEED * Math.sin(degrees(angle)), 9);

    sim.step({ ...keys, interact: true });
    expect(sim.state.mode).toBe('vault');
    expect(sim.runUntil((s) => s.state.mode !== 'vault', keys, 2)).toBe(true);
    sim.runUntil((s) => s.state.grounded, keys, 1);
    // Over it the way the view pointed, not along it the way the block deflected the run.
    expect(sim.state.position.x).toBeLessThan(-10.8 - RADIUS + 1e-6);
    expect(sim.state.position.y).toBe(0);
  });
});
