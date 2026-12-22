import { PlayerController } from '../src/player/PlayerController';
import type { PlayerIntent } from '../src/player/PlayerState';
import { TUNING } from '../src/player/tuning';
import { CollisionWorld } from '../src/world/CollisionWorld';
import { billboard, dishStand, waterTank } from '../src/world/props';
import { Section, Site } from '../src/world/Section';
import { searchClutter } from './clutter';
import { arena, check, level, STEP, test } from './harness';
import { depthInto, describeBody, isOnFoot, isScripted, RADIUS } from './measure';
import { simulate } from './play';

/** A millimetre of slack: the collision code itself works with a skin that thin. */
const SLACK = 0.002;

const run = (intent: PlayerIntent, yaw = 0): void => {
  intent.yaw = yaw;
  intent.forward = 1;
  intent.sprint = true;
};

// --- Floors -------------------------------------------------------------------

test('no fall is fast enough to go through a floor 10 cm thick', () => {
  const world = new CollisionWorld();
  world.addBox(0, 0, 6, 6, 9.9, 10);
  // The middle, and as far over the edge as a foot still finds hold.
  const spots = [0, 2.9, 3 + RADIUS * 0.9 - 0.01];
  let drops = 0;
  for (const speed of [0, 5, 13, 27, TUNING.jump.maxFallSpeed]) {
    for (const x of spots) {
      // Spread over more than one step's travel, so that every way of straddling the slab comes up.
      for (let offset = 0; offset < 0.36; offset += 0.01) {
        const player = new PlayerController(world, []);
        player.spawn(x, 11 + offset, 0);
        player.body.vy = -speed;
        simulate(player, 0.6, () => {});
        const { body } = player;
        check(body.y === 10 && body.mode === 'ground', `dropped at ${speed} m/s from ${(1 + offset).toFixed(2)} m up at x ${x}: ${describeBody(body)}`);
        drops++;
      }
    }
  }
  return `${drops} drops`;
});

test('seams between floor slabs neither catch a foot nor let it through', () => {
  // Flush, overlapping a little, and with a crack in between.
  for (const spacing of [2, 1.98, 2.04]) {
    const world = new CollisionWorld();
    for (let i = 0; i < 40; i++) world.addBox(0, -i * spacing, 8, 2, -0.1, 0);
    for (const slide of [false, true]) {
      for (const yaw of [0, 0.03]) {
        const player = new PlayerController(world, []);
        player.spawn(0, 0, 0);
        const { body } = player;
        body.vz = -8.8;
        simulate(player, 1.2, (intent, step) => {
          run(intent, yaw);
          intent.slideHeld = slide;
          intent.slidePressed = slide && step === 0;
        }, () => {
          check(Math.abs(body.y) < 1e-9 && isOnFoot(body), `slabs every ${spacing} m, slide ${slide}: ${describeBody(body)}`);
        });
        check(body.speed > 6.5, `lost speed over the seams: ${describeBody(body)}`);
      }
    }
  }
});

test('ramps are followed up and down, and across their joints, without sinking in or hopping off', () => {
  const length = 8;
  for (const slope of [0.15, 0.3, 0.46, 0.7, 1]) {
    const rise = slope * length;
    const world = new CollisionWorld();
    world.addBox(0, 10, 6, 40, -1, 0);
    const ramp = world.addRamp(0, -10 - length / 2, 6, length, -1, 0, rise);
    world.addBox(0, -10 - length - 20, 6, 40, -1, rise);
    const surface = (z: number): number => (z > -10 ? 0 : z < -10 - length ? rise : ramp.topAt(0, z));
    for (const speed of [3, 8.8, TUNING.slide.maxDownhillSpeed]) {
      for (const uphill of [true, false]) {
        const player = new PlayerController(world, []);
        player.spawn(0.4, uphill ? 0 : rise, uphill ? -8 : -12 - length);
        const { body } = player;
        body.vz = uphill ? -speed : speed;
        simulate(player, 1.6, (intent) => {
          run(intent, uphill ? 0 : Math.PI);
          intent.sprint = speed > 4;
        }, () => {
          const sunk = surface(body.z) - body.y;
          check(sunk < SLACK, `slope ${slope}, ${uphill ? 'up' : 'down'} at ${speed} m/s: feet ${sunk.toFixed(3)} m under the surface, ${describeBody(body)}`);
          check(isOnFoot(body), `slope ${slope}, ${uphill ? 'up' : 'down'} at ${speed} m/s: lost the ground, ${describeBody(body)}`);
        });
      }
    }
  }
});

test('anything abrupt underfoot is left to the camera to ease out', () => {
  const { start, vents, walls } = level.sections;
  // Across the joints between flat roofs and slopes: on to the glass and its rails, up both springs, up the stairs.
  const ways = [
    ...[0, 2, -3, 4.4, 4.85, -4.85].map((r) => ({ section: vents, r, from: 46, to: 72, y: 0 })),
    { section: start, r: 6.2, from: 157, to: 165.4, y: 0.8 },
    { section: walls, r: 5.7, from: 146.5, to: 156, y: -6.9 },
  ];
  let worst = 0;
  for (const { section, r, from, to, y } of ways) {
    for (const speed of [5, 9, 12]) {
      for (const slide of [false, true]) {
        const player = new PlayerController(level.collision, []);
        const { body } = player;
        const at = section.at(r, from);
        const ahead = section.at(r, to);
        player.spawn(at.x, y, at.z);
        const length = to - from;
        let before = body.y;
        simulate(player, 6, (intent) => {
          intent.yaw = section.yaw;
          intent.forward = 1;
          intent.sprint = true;
          intent.slideHeld = slide;
          intent.slidePressed = slide && body.mode === 'ground';
          body.vx = ((ahead.x - at.x) / length) * speed;
          body.vz = ((ahead.z - at.z) / length) * speed;
          before = body.y;
          body.stepOffset = 0;
        }, () => {
          if (!isOnFoot(body)) return true;
          const jolt = Math.abs(body.y - before + body.stepOffset);
          worst = Math.max(worst, jolt);
          check(jolt < 0.1, `the view jumps ${jolt.toFixed(2)} m at ${speed} m/s, ${slide ? 'sliding' : 'running'}, ${describeBody(body)}`);
          return Math.hypot(body.x - at.x, body.z - at.z) > length;
        });
      }
    }
  }
  return `${(worst * 100).toFixed(1)} cm in one step at the most`;
});

test('jumping into a slope lands on it instead of inside it', () => {
  let jumps = 0;
  for (const slope of [0.3, 0.46, 0.8, 1.2]) {
    const length = 6;
    const world = new CollisionWorld();
    world.addBox(0, 0, 60, 60, -10, 0);
    const ramp = world.addRamp(0, -10 - length / 2, 3.4, length, -1, 0, slope * length);
    world.addBox(0, -10 - length - 6, 3.4, 12, -1, slope * length);
    for (const speed of [5.6, 8.8, 11.4, TUNING.slide.maxDownhillSpeed]) {
      for (const x of [0, 1.6]) {
        for (let start = 0; start < length; start += 0.25) {
          const z = -10.1 - start;
          const player = new PlayerController(world, []);
          player.spawn(x, ramp.topAt(x, z), z);
          player.body.vz = -speed;
          checkStaysOnTop(player, `slope ${slope} at ${speed} m/s from ${start} m up`, (_, bodyZ) => (
            bodyZ < -10 && bodyZ > -10 - length ? ramp.topAt(0, bodyZ) : -Infinity
          ));
          jumps++;
        }
      }
    }
  }
  return `${jumps} jumps`;
});

test('jumping anywhere on the stairs of the course lands on them', () => {
  const stairs = level.collision.solids.find((solid) => solid.shape === 'ramp' && solid.top === -4.4);
  check(stairs !== undefined, 'the stairs up to the cable have moved');
  let jumps = 0;
  for (const speed of [7, 8.8, 10.2, 11.4]) {
    for (let r = -1.9; r <= 1.91; r += 0.38) {
      for (let f = -3.4; f <= 2.7; f += 0.1) {
        const x = stairs.x + r;
        const z = stairs.z - f;
        const player = new PlayerController(level.collision, []);
        const onStairs = depthInto(stairs, x, z) > RADIUS * 0.1;
        player.spawn(x, onStairs ? stairs.topAt(x, z) : -6.9, z);
        player.body.vz = -speed;
        checkStaysOnTop(player, `at ${speed} m/s from ${f.toFixed(1)} m along, ${r.toFixed(1)} m across`, (bodyX, bodyZ) => (
          depthInto(stairs, bodyX, bodyZ, 0) > 0 ? stairs.topAt(bodyX, bodyZ) : -Infinity
        ));
        jumps++;
      }
    }
  }
  return `${jumps} jumps`;
});

/** Jumps straight away and makes sure the feet stay on top of the slope and nothing shoves the body about. */
function checkStaysOnTop(player: PlayerController, label: string, surface: (x: number, z: number) => number): void {
  const { body } = player;
  let { x, z, speed } = body;
  simulate(player, 0.9, (intent, step) => {
    run(intent);
    intent.jumpPressed = step === 0;
    intent.jumpHeld = true;
  }, () => {
    const sunk = surface(body.x, body.z) - body.y;
    check(sunk < SLACK || isScripted(body), `${label}: feet ${sunk.toFixed(2)} m inside, ${describeBody(body)}`);
    const shoved = Math.hypot(body.x - x, body.z - z) - Math.max(speed, body.speed) * STEP;
    check(shoved < 0.055 || isScripted(body), `${label}: shoved ${shoved.toFixed(2)} m, ${describeBody(body)}`);
    ({ x, z, speed } = body);
  });
}

// --- Walls ---------------------------------------------------------------------

/** From a walk to the fastest the game ever goes (the cable), and beyond. */
const SPEEDS = [2, 5.6, 8.8, 11.4, TUNING.slide.maxDownhillSpeed, TUNING.zipline.maxSpeed, 30];

test('a wall 10 cm thick stops a body at any speed, from any angle', () => {
  let hits = 0;
  for (const wallYaw of [0, 0.4, 1.2]) {
    const { world } = arena((w) => { w.addBox(0, 0, 60, 0.1, 0, 6, { yaw: wallYaw }); });
    const [nx, nz] = [Math.sin(wallYaw), Math.cos(wallYaw)];
    for (const speed of SPEEDS) {
      for (const angle of [0, 0.3, 0.7, 1.1, 1.4, 1.52]) {
        for (const how of ['ground', 'slide', 'air'] as const) {
          const player = new PlayerController(world, []);
          player.spawn(nx * 1.5, how === 'air' ? 2 : 0, nz * 1.5);
          const { body } = player;
          const yaw = wallYaw + angle;
          body.vx = -Math.sin(yaw) * speed;
          body.vz = -Math.cos(yaw) * speed;
          simulate(player, 0.8, (intent, step) => {
            run(intent, yaw);
            intent.slideHeld = how === 'slide';
            intent.slidePressed = how === 'slide' && step === 0;
          }, () => {
            const distance = body.x * nx + body.z * nz - 0.05;
            check(distance > RADIUS - SLACK, `${how} at ${speed} m/s, ${angle} rad off square: ${distance.toFixed(3)} m from the wall`);
          });
          hits++;
        }
      }
    }
  }
  return `${hits} hits`;
});

test('corners hold from every direction', () => {
  // Square ones as on the course, wide ones and a rather sharp one.
  for (const [opening, allowed] of [[2.4, SLACK], [Math.PI / 2, SLACK], [1.25, 0.004]] as const) {
    // Two walls leaving the origin on either side of -Z, with the runner in the wedge between them.
    const half = opening / 2;
    const { world } = arena((w) => {
      for (const side of [-1, 1]) {
        const along = side * half;
        const middle = { x: Math.sin(along) * 10, z: Math.cos(along) * 10 };
        const out = { x: side * Math.cos(along) * 0.25, z: -side * Math.sin(along) * 0.25 };
        w.addBox(middle.x + out.x, middle.z + out.z, 0.5, 20, 0, 6, { yaw: along });
      }
    });
    const walls = world.solids.slice(1);
    for (const speed of SPEEDS) {
      for (let k = -4; k <= 4; k++) {
        const heading = (k / 5) * half;
        const player = new PlayerController(world, []);
        player.spawn(Math.sin(heading) * 3, 0, Math.cos(heading) * 3);
        const { body } = player;
        body.vx = -Math.sin(heading) * speed;
        body.vz = -Math.cos(heading) * speed;
        simulate(player, 0.8, (intent) => run(intent, heading), () => {
          for (const wall of walls) {
            const depth = depthInto(wall, body.x, body.z);
            check(depth < allowed, `corner of ${opening.toFixed(2)} rad at ${speed} m/s: ${depth.toFixed(4)} m into a wall, ${describeBody(body)}`);
          }
        });
      }
    }
  }
});

test('round columns stop a body and let it slip past the side', () => {
  for (const radius of [0.05, 0.3, 1.5]) {
    const { world } = arena((w) => { w.addCylinder(0, 0, radius, 0, 5); });
    const column = world.solids[1]!;
    for (const speed of SPEEDS) {
      for (const offset of [0, 0.02, 0.5, 0.95]) {
        const player = new PlayerController(world, []);
        player.spawn(offset * (radius + RADIUS), 0, radius + 1.5);
        const { body } = player;
        body.vz = -speed;
        simulate(player, 1.5, (intent) => run(intent), () => {
          const depth = depthInto(column, body.x, body.z);
          check(depth < SLACK, `column of ${radius} m at ${speed} m/s, ${offset} off centre: ${depth.toFixed(4)} m inside`);
        });
        if (offset >= 0.5) check(body.z < -radius, `caught on a column of ${radius} m: ${describeBody(body)}`);
      }
    }
  }
});

test('nobody can walk into a tank, a dish or a billboard far enough to look inside', () => {
  const eyes = TUNING.body.eyeStand;
  /** Distance from the eyes to what is drawn, for an object standing at the origin. */
  const things: Record<string, { build: (s: Section) => void; gap: (r: number, f: number) => number }> = {
    'water tank': { build: (s) => waterTank(s, 0, 0, 0), gap: (r, f) => Math.hypot(r, f) - 1.5 },
    'low water tank': { build: (s) => waterTank(s, 0, 0, 0, 1.3, 2.2), gap: (r, f) => Math.hypot(r, f) - 1.3 },
    // A drum that points straight ahead, from 0.1 to 1.2 times its radius in front of the pole.
    dish: {
      build: (s) => dishStand(s, 0, 0, 0, 0.75, 0),
      gap: (r, f) => {
        const half = Math.sqrt(Math.max(0, 0.75 ** 2 - (eyes - 1.5) ** 2));
        return Math.max(Math.abs(r) - half, f - 0.9, 0.075 - f);
      },
    },
    billboard: { build: (s) => billboard(s, 0, 0, 0, 7, 3, 'orbital', 0, 1.4), gap: (r, f) => Math.max(Math.abs(r) - 3.5, Math.abs(f)) },
  };
  for (const [name, { build, gap }] of Object.entries(things)) {
    // Set down askew, as they are on the course.
    const site = new Site();
    const section = new Section(site, 0, 0, 0.7);
    site.collision.addBox(0, 0, 60, 60, -1, 0);
    build(section);
    let closest = Infinity;
    for (let i = 0; i < 48; i++) {
      const from = (i / 48) * 2 * Math.PI;
      for (const aside of [-0.6, 0, 0.6]) {
        const player = new PlayerController(site.collision, []);
        const { body } = player;
        const start = section.at(Math.sin(from) * 6 + Math.cos(from) * aside, Math.cos(from) * 6 - Math.sin(from) * aside);
        player.spawn(start.x, 0, start.z);
        simulate(player, 2, (intent) => {
          intent.yaw = section.yaw - from + Math.PI;
          intent.forward = 1;
        }, () => {
          const r = body.x * section.at(1, 0).x + body.z * section.at(1, 0).z;
          const f = body.x * section.at(0, 1).x + body.z * section.at(0, 1).z;
          closest = Math.min(closest, gap(r, f));
        });
      }
    }
    check(closest > 0.2, `${name}: the eyes come within ${closest.toFixed(2)} m`);
    check(closest < 1, `${name}: nobody gets nearer than ${closest.toFixed(2)} m, so it was never reached`);
  }
});

test('running along a wall built from several pieces does not catch on the joints', () => {
  const { player } = arena((w) => {
    for (let i = 0; i < 30; i++) w.addBox(1.5, -i * 2, 1, 2, 0, 0.9);
  });
  player.spawn(0.5, 0, 0);
  const { body } = player;
  body.vz = -8.8;
  // Leaning into the wall all the way along.
  simulate(player, 4, (intent) => run(intent, -0.25), () => {
    check(body.speed > 5, `slowed to ${body.speed.toFixed(1)} m/s, ${describeBody(body)}`);
  });
  check(body.x < 1 - RADIUS + SLACK, `inside the wall: ${describeBody(body)}`);
});

// --- Everything at once ---------------------------------------------------------

test('rooms full of junk neither swallow, trap nor shove anyone, whatever they press', () => {
  // Over 36,000 rooms the same search found 19 odd moments, nearly all of them nudges of 6 to 26 cm between a slope and an overhang.
  const notes: string[] = [];
  for (const kind of ['square', 'turned', 'mixed'] as const) {
    const { rooms, steps, exits, problems } = searchClutter(kind, 1, 300, 6);
    check(problems.length === 0, `${problems.length} problems:\n${problems.slice(0, 5).join('\n')}`);
    check(rooms > 290 && exits > 300, `only ${rooms} rooms and ${exits} exits tried`);
    notes.push(`${kind} ${(steps * STEP / 60).toFixed(0)} min`);
  }
  return `${notes.join(', ')} of play`;
});
