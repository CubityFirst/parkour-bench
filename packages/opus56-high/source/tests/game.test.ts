import { PlayerController } from '../src/player/PlayerController';
import type { Cable, MoveIntent, PlayerState } from '../src/player/PlayerState';
import { FIXED_DT, TUNING } from '../src/player/Tuning';
import { inside } from '../src/world/Checkpoints';
import { generateCity } from '../src/world/CityGenerator';
import { CollisionWorld, type Solid } from '../src/world/CollisionWorld';
import { createCourse } from '../src/world/Course';
import { Autopilot } from './autopilot';

const IDLE: MoveIntent = {
  forward: 0, strafe: 0, sprint: false, jumpHeld: false, jumpPressed: false,
  slideHeld: false, slidePressed: false, usePressed: false, yaw: 0,
};
const SPRINT: MoveIntent = { ...IDLE, forward: 1, sprint: true };

const box = (minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number): Solid => ({ minX, maxX, minY, maxY, minZ, maxZ });
const FLOOR = box(-50, 50, -5, 0, -200, 50);

function arena(solids: Solid[], x = 0, y = 0, z = 0, cables: Cable[] = []) {
  const world = new CollisionWorld();
  solids.forEach((s) => world.add(s));
  const player = new PlayerController(world, cables);
  player.state.reset(x, y, z);
  const run = (seconds: number, intent: MoveIntent | ((t: number, p: PlayerState) => MoveIntent), watch?: (p: PlayerState) => void) => {
    for (let i = 0; i < Math.round(seconds / FIXED_DT); i++) {
      player.step(typeof intent === 'function' ? intent(i * FIXED_DT, player.state) : intent, FIXED_DT);
      watch?.(player.state);
    }
    return player.state;
  };
  return { world, player, p: player.state, run };
}

/** Holds jump from time `at` for `hold` seconds. */
const jumpAt = (at: number, hold: number, base: MoveIntent = IDLE) => (t: number): MoveIntent => ({
  ...base,
  jumpPressed: Math.abs(t - at) < FIXED_DT / 2,
  jumpHeld: t >= at - FIXED_DT / 2 && t < at + hold,
});

const tests: [string, () => void][] = [
  ['sprint is faster than walking, and both settle', () => {
    const walk = arena([FLOOR]).run(3, { ...SPRINT, sprint: false }).speed;
    const sprint = arena([FLOOR]).run(3, SPRINT).speed;
    near(walk, TUNING.walkSpeed, 0.1);
    check(sprint >= TUNING.sprintSpeed - 0.1 && sprint < TUNING.sprintSpeed + 2, `sprint ${sprint}`);
    check(arena([FLOOR]).run(1, (t) => (t < 0.6 ? SPRINT : IDLE)).speed === 0, 'stops quickly');
  }],
  ['holding jump goes higher than tapping it', () => {
    const apex = (hold: number) => {
      let top = 0;
      arena([FLOOR]).run(1.2, jumpAt(0.1, hold), (p) => (top = Math.max(top, p.y)));
      return top;
    };
    check(apex(0.5) > 1.35 && apex(0.03) < 0.85, `${apex(0.5)} / ${apex(0.03)}`);
  }],
  ['coyote time and jump buffering forgive mistimed presses', () => {
    const ledge = [box(-5, 5, -5, 0, -10, 5)];
    let rose = false;
    let leftAt = -1;
    let t = 0;
    const late = arena(ledge);
    late.run(2.5, () => {
      const press = leftAt >= 0 && t - leftAt > 0.08 && !rose;
      return { ...SPRINT, jumpPressed: press, jumpHeld: true };
    }, (p) => {
      t += FIXED_DT;
      if (leftAt < 0 && p.mode === 'air') leftAt = t;
      if (p.vy > 5) rose = true;
    });
    check(rose, 'late jump ignored');
    let jumps = 0;
    const early = arena([FLOOR]);
    early.run(2, (time) => ({ ...jumpAt(0.1, 0.4)(time), ...(Math.abs(time - 0.72) < 0.004 ? { jumpPressed: true, jumpHeld: true } : {}) }));
    jumps = early.p.events.filter((e) => e.type === 'jump').length;
    check(jumps === 2, `buffered jump, got ${jumps}`);
  }],
  ['nothing tunnels through a thin wall or floor', () => {
    const wall = arena([FLOOR, box(-50, 50, 0, 6, -20.05, -20)]);
    wall.p.vz = -60;
    wall.run(0.6, SPRINT);
    check(wall.p.z > -20, `passed wall ${wall.p.z}`);
    const floor = arena([box(-50, 50, -0.05, 0, -50, 50)], 0, 60, 0);
    floor.run(6, IDLE);
    near(floor.p.y, 0, 0.001);
  }],
  ['sliding fits under a duct, standing does not', () => {
    const duct = box(-50, 50, 1.15, 2.6, -14, -12);
    const upright = arena([FLOOR, duct]);
    upright.run(2.5, SPRINT);
    check(upright.p.z > -12, 'walked through');
    const low = arena([FLOOR, duct]);
    low.run(2.5, (t) => ({ ...SPRINT, slidePressed: Math.abs(t - 0.95) < 0.004, slideHeld: t > 0.95 && t < 1.5 }));
    check(low.p.z < -15 && !low.p.crouched, `z ${low.p.z}`);
  }],
  ['a slide never strands the player under a long low ceiling', () => {
    const tunnel = box(-50, 50, 1.15, 2.6, -80, -8);
    const { p, run } = arena([FLOOR, tunnel]);
    run(20, (t) => ({ ...SPRINT, slidePressed: Math.abs(t - 0.6) < 0.004, slideHeld: t > 0.6 && t < 1.2, jumpPressed: t > 3 && t < 3.1 }));
    check(p.z < -80 && p.height === TUNING.standHeight, `z ${p.z}`);
  }],
  ['a wall run crosses a gap that a jump cannot, and ends', () => {
    const near_ = box(-10, 10, -30, 0, -10, 5);
    const far = box(-10, 10, -30, -1, -50, -27);
    const wall = box(-6, -1.2, -30, 12, -29, -8);
    const go = (solids: Solid[]) => {
      const a = arena(solids);
      a.p.x = -0.6;
      a.run(3.2, (t) => ({ ...jumpAt(1.06, 0.4, SPRINT)(t) }));
      return a.p;
    };
    check(go([near_, far]).y < -3, 'gap was jumpable');
    const p = go([near_, far, wall]);
    check(p.y === -1 && p.z < -27, `y ${p.y} z ${p.z}`);
    const endless = arena([box(-10, 10, -80, 0, -8, 5), box(-6, -0.6, -80, 60, -500, 5)]);
    let onWall = 0;
    endless.run(6, jumpAt(0.7, 0.4, SPRINT), (s) => (onWall += s.mode === 'wallrun' ? FIXED_DT : 0));
    check(onWall > 0.4 && onWall <= TUNING.wallMaxTime + 0.05, `on wall ${onWall}`);
    check(endless.p.y < -20, 'climbed forever');
  }],
  ['vaults clear low obstacles at speed and refuse walls', () => {
    const vault = (solids: Solid[]) => arena([FLOOR, ...solids]).run(2, (_, p) => ({ ...SPRINT, usePressed: p.z < -10.5 && p.z > -10.7 }));
    const over = vault([box(-5, 5, 0, 1.1, -13, -12)]);
    check(over.z < -14 && over.speed > 8, `z ${over.z} v ${over.speed}`);
    check(vault([box(-5, 5, 0, 3, -13, -12)]).z > -12, 'vaulted a tall wall');
    check(vault([box(-5, 5, 0, 1.1, -13, -12), box(-5, 5, 0, 5, -13.6, -13)]).z > -13, 'vaulted into a wall');
  }],
  ['ledges are climbed only when there is room on top', () => {
    const ledge = box(-10, 10, 0, 2.4, -30, -10);
    const climb = (solids: Solid[]) => arena([FLOOR, ...solids]).run(2.4, jumpAt(0.95, 0.4, SPRINT));
    near(climb([ledge]).y, 2.4, 0.01);
    check(climb([ledge, box(-10, 10, 3.4, 4, -30, -10)]).y < 1, 'climbed into a ceiling');
  }],
  ['respawning clears all movement state', () => {
    const { p, run } = arena([FLOOR]);
    run(1.5, (t) => ({ ...SPRINT, slidePressed: t > 1.2, slideHeld: true, jumpPressed: t > 1.45 }));
    p.reset(3, 0, 4);
    const flat = p.vx === 0 && p.vy === 0 && p.vz === 0 && p.mode === 'ground' && !p.crouched && p.flow === 0;
    check(flat && p.jumpBuffered === 0 && p.slideBuffered === 0 && p.events.length === 0 && p.x === 3, 'state left over');
  }],
  ['random input never leaves the player inside a solid or below the fall limit', () => {
    const course = createCourse();
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    course.checkpoints.forEach(({ spawn }) => {
      const { p, player, world, run } = arena(course.solids, spawn.x, spawn.y, spawn.z, course.cables);
      let intent = SPRINT;
      run(90, (t) => {
        if (Math.round(t / FIXED_DT) % 24 === 0) {
          intent = {
            forward: random() < 0.85 ? 1 : -1, strafe: Math.round(random() * 2 - 1), sprint: random() < 0.8,
            jumpHeld: random() < 0.6, jumpPressed: random() < 0.35, slideHeld: random() < 0.3,
            slidePressed: random() < 0.25, usePressed: random() < 0.3, yaw: intent.yaw + (random() - 0.5) * 1.6,
          };
          return intent;
        }
        return { ...intent, jumpPressed: false, slidePressed: false, usePressed: false };
      }, () => {
        check([p.x, p.y, p.z, p.vx, p.vy, p.vz].every(Number.isFinite), 'non-finite state');
        if (player.hasFallen) p.reset(spawn.x, spawn.y, spawn.z);
        else if (p.mode !== 'scripted' && p.mode !== 'cable') check(world.fits(p.x, p.y + 0.01, p.z, p.height - 0.05, TUNING.radius - 0.02), `${p.mode} inside solid at ${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`);
      });
    });
  }],
  ['the course can be finished, with early or late timing', () => {
    for (const delay of [0, -0.05, -0.03, 0.03, 0.05, 0.08, 0.1]) {
      const { ok, time, checkpoints } = runRoute(delay);
      check(ok, `delay ${delay}: stopped at ${time.toFixed(1)} s`);
      check(checkpoints === 6, `delay ${delay}: ${checkpoints} checkpoints`);
      if (delay === 0) console.log(`       autopilot run: ${time.toFixed(2)} s`);
    }
  }],
  ['city buildings stay clear of the course', () => {
    const course = createCourse();
    const city = generateCity(course);
    for (const a of city.buildings) {
      for (const b of course.buildings) {
        check(a.minX >= b.maxX || a.maxX <= b.minX || a.minZ >= b.maxZ || a.maxZ <= b.minZ, 'overlap');
      }
    }
  }],
];

function runRoute(delay: number) {
  const course = createCourse();
  const { spawn } = course.checkpoints[0];
  const solids = [...course.solids, ...generateCity(course).solids];
  const { player, p } = arena(solids, spawn.x, spawn.y, spawn.z, course.cables);
  const bot = new Autopilot(delay);
  let checkpoints = 0;
  for (let time = 0; time < 120; time += FIXED_DT) {
    player.step(bot.next(p, FIXED_DT), FIXED_DT);
    if (p.grounded) course.checkpoints.forEach((c, i) => (checkpoints = i === checkpoints + 1 && inside(c.zone, p) ? i : checkpoints));
    if (inside(course.finish, p)) return { ok: true, time, checkpoints };
    if (player.hasFallen) return { ok: false, time, checkpoints };
  }
  return { ok: false, time: 120, checkpoints };
}

/** Runs every `of`-th test starting at `shard`, so groups can run in parallel. */
export function runTests(shard = 0, of = 1): number {
  let failed = 0;
  const selected = tests.filter((_, i) => i % of === shard);
  for (const [name, test] of selected) {
    try {
      test();
      console.log(`ok     ${name}`);
    } catch (error) {
      failed++;
      console.log(`FAILED ${name}\n       ${(error as Error).message}`);
    }
  }
  console.log(`\n${selected.length - failed} of ${selected.length} passed`);
  return failed;
}

function check(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}
function near(actual: number, expected: number, tolerance: number): void {
  check(Math.abs(actual - expected) <= tolerance, `expected ${expected}, got ${actual}`);
}
