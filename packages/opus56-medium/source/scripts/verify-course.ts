/**
 * Runs the real controller over the real course without a browser.
 *   npm run verify
 * 1. A scripted runner must finish the course at several takeoff timings.
 * 2. Each mechanic is checked on its own.
 * 3. Random input must never push the body inside a solid.
 */
import assert from 'node:assert/strict';
import { Course } from '../src/world/Course.ts';
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import type { Collider } from '../src/world/CollisionWorld.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import type { MoveCommand, MoveEvent } from '../src/player/PlayerController.ts';
import { BODY, STEP_DT } from '../src/player/config.ts';

const course = new Course();
const world = new CollisionWorld(course.colliders);

const command = (o: Partial<MoveCommand> = {}): MoveCommand => ({
  forward: 0, right: 0, sprint: false, jumpHeld: false, slideHeld: false,
  jumpPressed: false, slidePressed: false, usePressed: false, ...o,
});

type Action = 'jump' | 'slide' | 'vault' | 'walljump' | 'none';
/** Run towards (x, z); perform the action on reaching it. */
type Leg = [x: number, z: number, action: Action];

const route: Leg[] = [
  [0, -8.6, 'jump'], [0, -21.5, 'slide'], [0, -43.6, 'jump'],
  [1, -71.6, 'jump'], [2, -90, 'none'], [2, -96.6, 'jump'],
  [2, -117, 'none'], [8, -121.4, 'none'], [25, -121.4, 'none'],
  [31.5, -121.4, 'slide'], [42.5, -121.4, 'slide'], [55.5, -121.4, 'slide'], [73.6, -121.4, 'jump'],
  [86, -121.4, 'none'], [94.6, -122.9, 'jump'], [109.4, -123.6, 'walljump'],
  [116, -121, 'none'], [121, -126, 'none'], [122, -132.6, 'vault'], [122, -145.6, 'jump'],
  [122, -158.6, 'slide'], [123, -167, 'none'], [124.9, -174.6, 'jump'], [125.6, -189, 'walljump'],
  [119.5, -200, 'none'], [119.4, -208.2, 'jump'], [119.4, -218.6, 'vault'], [119.4, -235.4, 'jump'],
  [111, -294, 'none'], [111, -302.4, 'jump'], [111, -311.6, 'jump'],
  [111, -325, 'none'], [111, -340, 'none'], [111, -352, 'none'], [108, -364, 'none'], [98.5, -365.4, 'jump'],
  [70, -365.5, 'none'], [66.4, -365.5, 'jump'], [37.2, -365.5, 'jump'], [4, -365.5, 'none'],
];

interface RunResult { time: number; splits: string[]; counts: Map<MoveEvent, number>; top: number }

function runCourse(early: number, dt = STEP_DT): RunResult {
  const p = new PlayerController(world, course.lines);
  const counts = new Map<MoveEvent, number>();
  p.onEvent = (e) => counts.set(e, (counts.get(e) ?? 0) + 1);
  const s = course.checkpoints[0]!.spawn;
  p.respawn(s.x, s.y, s.z);
  let leg = 0, time = 0, jumpUntil = 0, slideUntil = 0, cp = 0, top = 0;
  const splits: string[] = [];
  while (time < 150) {
    const [tx, tz, action] = route[Math.min(leg, route.length - 1)]!;
    const [px, pz] = leg > 0 ? route[leg - 1]! : [s.x, s.z];
    const len = Math.hypot(tx - px, tz - pz);
    const ux = (tx - px) / len, uz = (tz - pz) / len;
    const cmd = command({ forward: 1, sprint: true });
    const left = (tx - p.position.x) * ux + (tz - p.position.z) * uz;
    const margin = action === 'none' ? 0.6 : action === 'walljump' ? early * 2 : early;
    if (left <= margin && leg < route.length) {
      if (action === 'jump' || action === 'walljump') { cmd.jumpPressed = true; jumpUntil = time + 0.4; }
      if (action === 'slide') { cmd.slidePressed = true; slideUntil = time + 0.55; }
      if (action === 'vault') cmd.usePressed = true;
      leg++;
    }
    cmd.jumpHeld = time < jumpUntil;
    cmd.slideHeld = time < slideUntil;
    const [ax, az] = route[Math.min(leg, route.length - 1)]!;
    p.step(dt, cmd, Math.atan2(-(ax - p.position.x), -(az - p.position.z)));
    time += dt;
    top = Math.max(top, p.speed);

    const pos = p.position;
    while (cp + 1 < course.checkpoints.length) {
      const z = course.checkpoints[cp + 1]!.zone;
      if (pos.x < z.x0 || pos.x > z.x1 || pos.z < z.z0 || pos.z > z.z1 || pos.y < course.checkpoints[cp + 1]!.floor - 0.1) break;
      cp++;
      splits.push(`${course.checkpoints[cp]!.name} ${time.toFixed(1)}`);
    }
    if (pos.y < course.checkpoints[cp]!.killY) {
      throw new Error(`fell at leg ${leg} (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}) t=${time.toFixed(1)}, after ${splits.at(-1)}`);
    }
    const f = course.finish;
    if (pos.x < f.x1 && pos.x > f.x0 && pos.z > f.z0 && pos.z < f.z1 && pos.y >= f.y - 0.1) {
      assert.equal(cp, course.checkpoints.length - 1, 'finished without every checkpoint');
      return { time, splits, counts, top };
    }
  }
  throw new Error(`timed out on leg ${leg} at (${p.position.x.toFixed(1)}, ${p.position.y.toFixed(1)}, ${p.position.z.toFixed(1)}) ${p.mode}`);
}

let failed = 0;
function check(name: string, fn: () => string | void): void {
  try {
    const note = fn();
    console.log(`ok    ${name}${note ? `  - ${note}` : ''}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${name}\n      ${(e as Error).message}`);
  }
}

for (const early of [0, 0.4, 0.8, 1.2]) {
  check(`route completes, takeoff ${early} m early`, () => {
    const r = runCourse(early);
    assert.ok(r.time >= 60 && r.time <= 120, `time ${r.time.toFixed(1)} s`);
    if (early === 0) console.log(`      ${r.splits.join(' | ')}\n      ${[...r.counts].map(([k, v]) => `${k}:${v}`).join(' ')}`);
    return `${r.time.toFixed(1)} s, top speed ${r.top.toFixed(1)} m/s`;
  });
}
for (const hz of [60, 90, 240]) check(`route completes at a ${hz} Hz step`, () => `${runCourse(0.4, 1 / hz).time.toFixed(1)} s`);

/** Small flat test arena plus whatever solids a check needs. */
function arena(...extra: Collider[]): PlayerController {
  const floor: Collider = { x0: -50, y0: -5, z0: -200, x1: 50, y1: 0, z1: 50 };
  return new PlayerController(new CollisionWorld([floor, ...extra]), []);
}
function hold(p: PlayerController, seconds: number, o: Partial<MoveCommand>, yaw = 0, each?: () => void): void {
  for (let i = 0; i < seconds / STEP_DT; i++) {
    p.step(STEP_DT, command({ ...o, jumpPressed: i === 0 && o.jumpPressed, slidePressed: i === 0 && o.slidePressed, usePressed: i === 0 && o.usePressed }), yaw);
    each?.();
  }
}

check('jump height varies with hold time', () => {
  const apex = (held: number): number => {
    const p = arena();
    p.respawn(0, 0, 0);
    hold(p, 0.2, {});
    let top = 0;
    const see = (): void => { top = Math.max(top, p.position.y); };
    hold(p, held, { jumpPressed: true, jumpHeld: true }, 0, see);
    hold(p, 1, {}, 0, see);
    return top;
  };
  const tap = apex(0.04), full = apex(0.5);
  assert.ok(full > 1.4 && tap < full * 0.65, `${tap} vs ${full}`);
  return `${tap.toFixed(2)} m tap, ${full.toFixed(2)} m held`;
});

check('sprint reaches top speed and stops cleanly', () => {
  const p = arena();
  p.respawn(0, 0, 0);
  hold(p, 1.2, { forward: 1, sprint: true });
  assert.ok(p.speed > 9.1, `${p.speed}`);
  hold(p, 0.4, {});
  assert.ok(p.speed < 0.01);
});

check('coyote jump works just past an edge, not later', () => {
  for (const [wait, expected] of [[0.08, true], [0.2, false]] as const) {
    const p = new PlayerController(new CollisionWorld([{ x0: -5, y0: -5, z0: -5, x1: 5, y1: 0, z1: 20 }]), []);
    p.respawn(0, 0, 0);
    let jumped = false;
    p.onEvent = (e) => { jumped ||= e === 'jump'; };
    let guard = 0;
    do hold(p, STEP_DT, { forward: 1, sprint: true }); while ((p.physics.grounded || p.position.z > -5) && guard++ < 1000);
    hold(p, wait, { forward: 1, sprint: true });
    hold(p, 0.1, { forward: 1, jumpPressed: true, jumpHeld: true });
    assert.equal(jumped, expected, `after ${wait}s`);
  }
});

check('slide passes a duct and stands up after it, never under it', () => {
  const p = arena({ x0: -20, y0: 1.2, z0: -14, x1: 20, y1: 2.35, z1: -10 });
  p.respawn(0, 0, 0);
  hold(p, 0.95, { forward: 1, sprint: true });
  hold(p, 0.35, { forward: 1, sprint: true, slidePressed: true, slideHeld: true });
  hold(p, 1.5, { forward: 1, sprint: true }, 0, () => {
    const z = p.position.z;
    if (z < -10.4 && z > -13.6) assert.ok(p.crouched, 'stood up inside the duct');
  });
  assert.ok(p.position.z < -15 && !p.crouched);
});

check('a stalled slide can still crawl out', () => {
  const p = arena({ x0: -20, y0: 1.2, z0: -40, x1: 20, y1: 2.35, z1: -4 });
  p.respawn(0, 0, 0);
  hold(p, 0.4, { forward: 1 });
  hold(p, 6, { forward: 1, slidePressed: true, slideHeld: true });
  const z = p.position.z;
  hold(p, 1, { forward: 1 });
  assert.ok(p.position.z < z - 2, `stuck at ${z}`);
});

check('vault clears a barrier at speed and refuses a wall', () => {
  const p = arena({ x0: -20, y0: 0, z0: -12.9, x1: 20, y1: 1.15, z1: -12 });
  p.respawn(0, 0, 0);
  hold(p, 1.25, { forward: 1, sprint: true });
  hold(p, 0.7, { forward: 1, sprint: true, usePressed: true });
  assert.ok(p.position.z < -13.5, `z ${p.position.z}`);
  assert.ok(p.speed > 8.5, `speed ${p.speed}`);
  const q = arena({ x0: -20, y0: 0, z0: -12.9, x1: 20, y1: 3, z1: -12 });
  q.respawn(0, 0, 0);
  hold(q, 1.25, { forward: 1, sprint: true });
  hold(q, 1, { forward: 1, sprint: true, usePressed: true });
  assert.ok(q.position.z > -12);
  return `leaves at ${p.speed.toFixed(1)} m/s`;
});

check('ledge climb pulls up a 3 m step, not a 4.5 m one', () => {
  for (const [h, expected] of [[3, true], [4.5, false]] as const) {
    const p = arena({ x0: -20, y0: 0, z0: -40, x1: 20, y1: h, z1: -8 });
    p.respawn(0, 0, 0);
    hold(p, 0.8, { forward: 1, sprint: true });
    hold(p, 1.6, { forward: 1, sprint: true, jumpPressed: true, jumpHeld: true });
    assert.equal(p.position.y > h - 0.05, expected, `height ${h}, reached ${p.position.y}`);
  }
});

check('wall runs work both sides, end, and cannot be repeated on one wall', () => {
  for (const side of [-1, 1]) {
    const p = new PlayerController(new CollisionWorld([
      { x0: -5, y0: -5, z0: 0, x1: 5, y1: 0, z1: 20 },
      side < 0 ? { x0: -4, y0: -60, z0: -200, x1: -2, y1: 60, z1: 0 } : { x0: 2, y0: -60, z0: -200, x1: 4, y1: 60, z1: 0 },
    ]), []);
    p.respawn(side * 1, 0, 12);
    let runs = 0, wallTime = 0, y = 0;
    p.onEvent = (e) => { if (e === 'wall') runs++; };
    hold(p, 1.3, { forward: 1, sprint: true });
    const yaw = -side * 0.1;
    hold(p, 0.3, { forward: 1, sprint: true, jumpPressed: true, jumpHeld: true }, yaw);
    for (let i = 0; i < 6; i++) hold(p, 0.4, { forward: 1, sprint: true, jumpPressed: i > 3, jumpHeld: true }, yaw, () => {
      if (p.mode === 'wall') { wallTime += STEP_DT; assert.equal(p.wallSide, side); y = p.position.y; }
    });
    assert.equal(runs, 1, `${runs} runs`);
    assert.ok(wallTime > 0.9 && wallTime < 1.5, `${wallTime} s, y ${y}`);
  }
});

check('extreme speed does not tunnel', () => {
  const p = arena({ x0: -20, y0: 0, z0: -10.1, x1: 20, y1: 6, z1: -10 });
  p.respawn(0, 0, 0);
  p.velocity.set(0, 0, -4000);
  hold(p, 0.1, {});
  assert.ok(p.position.z > -10);
  p.respawn(0, 500, 0);
  p.velocity.set(0, -9000, 0);
  hold(p, 0.5, {});
  assert.ok(p.position.y >= 0);
});

check('every checkpoint spawn is clear and on solid ground', () => {
  for (const c of course.checkpoints) {
    assert.ok(world.isFree(c.spawn.x, c.spawn.y + 0.01, c.spawn.z, BODY.radius, BODY.standHeight), c.name);
    assert.ok(!world.isFree(c.spawn.x, c.spawn.y - 0.2, c.spawn.z, 0.1, 0.1), `${c.name} floats`);
  }
});

check('random play never ends up inside geometry', () => {
  let seed = 7;
  const rnd = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const p = new PlayerController(world, course.lines);
  let steps = 0;
  const seen = new Set<string>();
  for (let trial = 0; trial < 240; trial++) {
    const c = course.checkpoints[trial % course.checkpoints.length]!;
    p.respawn(c.spawn.x, c.spawn.y, c.spawn.z);
    let yaw = c.yaw, turn = 0, cmd = command();
    for (let i = 0; i < 1800; i++) {
      if (i % 20 === 0) {
        turn = (rnd() - 0.5) * 3;
        cmd = command({
          forward: rnd() < 0.88 ? 1 : -1, right: Math.round(rnd() * 2 - 1), sprint: rnd() < 0.85,
          jumpHeld: rnd() < 0.5, slideHeld: rnd() < 0.25,
          jumpPressed: rnd() < 0.35, slidePressed: rnd() < 0.2, usePressed: rnd() < 0.4,
        });
      }
      yaw += turn * STEP_DT;
      p.step(STEP_DT, cmd, yaw);
      cmd.jumpPressed = cmd.slidePressed = cmd.usePressed = false;
      steps++;
      seen.add(p.mode);
      const pos = p.position;
      assert.ok(Number.isFinite(pos.x + pos.y + pos.z), 'NaN position');
      if (!p.scripted && p.mode !== 'line') {
        assert.ok(world.isFree(pos.x, pos.y + 0.004, pos.z, BODY.radius - 0.004, p.physics.height - 0.008),
          `embedded (${p.mode}) at ${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(2)} trial ${trial} step ${i}`);
      }
      if (pos.y < c.killY - 10) break;
    }
  }
  return `${steps} steps, modes ${[...seen].join(' ')}`;
});

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
