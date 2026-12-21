/** Headless checks of the movement rules and of the whole course. `npm test` */
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { PlayerController } from '../src/player/PlayerController.ts';
import type { MoveState, PlayerInput } from '../src/player/PlayerTypes.ts';
import { CollisionWorld, type Solid } from '../src/world/CollisionWorld.ts';
import { createLevel } from '../src/world/Level.ts';
import { DT, idle, runRoute } from './bot.ts';

const tests: [string, () => string | void][] = [];
const test = (name: string, fn: () => string | void): void => { tests.push([name, fn]); };
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, extra: Partial<Solid> = {}): Solid =>
  ({ minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: z0, maxZ: z1, ...extra });
const FLOOR = box(-200, 200, -1, 0, -200, 200);

function sim(solids: Solid[], at: Vector3, seconds: number, drive: (i: PlayerInput, t: number, p: PlayerController) => void, yaw = 0) {
  const p = new PlayerController(new CollisionWorld(solids), []);
  p.reset(at);
  const states = new Set<MoveState>();
  let maxY = -Infinity;
  for (let n = 0; n < seconds / DT; n++) {
    const input = idle(yaw);
    drive(input, n * DT, p);
    p.step(DT, input);
    states.add(p.state);
    maxY = Math.max(maxY, p.body.pos.y);
  }
  return { p, states, maxY, pos: p.body.pos };
}
const run = (i: PlayerInput): void => { i.forward = 1; i.sprint = true; };
const at = (t: number, when: number): boolean => Math.abs(t - when) < DT / 2;

test('sprint reaches top speed quickly and stops quickly', () => {
  const a = sim([FLOOR], new Vector3(0, 0, 0), 1.2, run);
  assert.ok(a.p.speed > 9.8, `${a.p.speed}`);
  const b = sim([FLOOR], new Vector3(0, 0, 0), 2, (i, t) => { if (t < 1.3) run(i); });
  assert.ok(b.p.speed < 0.1, `${b.p.speed}`);
});
test('holding jump goes higher than tapping it', () => {
  const hold = sim([FLOOR], new Vector3(), 1.5, (i, t) => { i.jumpPressed = at(t, 0.3); i.jumpHeld = t > 0.29; });
  const tap = sim([FLOOR], new Vector3(), 1.5, (i, t) => { i.jumpPressed = at(t, 0.3); i.jumpHeld = t < 0.34 && t > 0.29; });
  assert.ok(hold.maxY > 1.55 && tap.maxY < hold.maxY * 0.65, `${tap.maxY} ${hold.maxY}`);
  return `tap ${tap.maxY.toFixed(2)} m, hold ${hold.maxY.toFixed(2)} m`;
});
test('coyote time and jump buffering', () => {
  const ledge = [box(-5, 5, -1, 0, -10, 10)];
  let left = -1;
  const late = sim(ledge, new Vector3(), 3, (i, t, p) => {
    run(i);
    if (left < 0 && t > 0.1 && !p.body.grounded) left = t;
    i.jumpPressed = left > 0 && at(t, left + 0.08);
    i.jumpHeld = true;
  });
  assert.ok(late.maxY > 1, 'late jump ignored');
  let jumped = 0;
  sim([FLOOR], new Vector3(0, 3, 0), 1.2, (i, _t, p) => {
    if (!jumped && p.body.pos.y < 0.8) { i.jumpPressed = true; jumped = 1; }
    i.jumpHeld = true;
    if (p.events.some((e) => e.type === 'jump')) jumped = 2;
  });
  assert.equal(jumped, 2, 'buffered jump ignored');
});
test('walls and floors hold at any speed', () => {
  const solids = [FLOOR, box(-20, 20, 0, 9, -10.2, -10)];
  for (const speed of [10, 40, 120, 400]) {
    const p = new PlayerController(new CollisionWorld(solids), []);
    p.reset(new Vector3(0, 0.5, 0));
    p.body.vel.set(0, -speed, -speed);
    for (let i = 0; i < 120; i++) { p.step(DT, idle()); assert.ok(p.body.pos.z > -10 && p.body.pos.y >= -1e-6, `speed ${speed}`); }
  }
});
test('slide passes under a duct; standing does not; no standing up inside', () => {
  const solids = [FLOOR, box(-9, 9, 1.15, 5, -20, -14)];
  const slide = sim(solids, new Vector3(), 3.4, (i, t) => { run(i); i.slidePressed = at(t, 1.3); i.slideHeld = t > 1.29 && t < 1.6; });
  assert.ok(slide.pos.z < -21, `stuck at ${slide.pos.z}`);
  assert.equal(slide.p.body.height, 1.8);
  assert.ok(sim(solids, new Vector3(), 3, run).pos.z > -14);
  // Stopping underneath must still allow crawling out.
  const crawl = sim(solids, new Vector3(), 8, (i, t) => {
    if (t < 1.8 || t > 3) i.forward = 1;
    i.sprint = t < 1.8; i.slidePressed = at(t, 1.3); i.slideHeld = t > 1.29 && t < 1.5;
  });
  assert.ok(crawl.pos.z < -20.4, `crawl stuck at ${crawl.pos.z}`);
});
test('slide can be jumped out of', () => {
  const r = sim([FLOOR], new Vector3(), 2.1, (i, t) => { run(i); i.slidePressed = at(t, 1.2); i.slideHeld = t > 1.19 && t < 1.6; i.jumpPressed = at(t, 1.6); i.jumpHeld = t > 1.59; });
  assert.ok(r.maxY > 1.4);
});
test('vault clears low obstacles and keeps speed; tall walls refuse', () => {
  const low = sim([FLOOR, box(-3, 3, 0, 1.1, -13, -12)], new Vector3(), 2, (i, t, p) => { run(i); i.usePressed = p.body.pos.z < -9.6 && t < 1.4; });
  assert.ok(low.states.has('vault') && low.pos.z < -14 && low.p.speed > 9, `${low.pos.z} ${low.p.speed}`);
  const tall = sim([FLOOR, box(-3, 3, 0, 4.5, -13, -12)], new Vector3(), 3, (i) => { run(i); i.usePressed = true; });
  assert.ok(!tall.states.has('vault') && tall.pos.z > -12);
  const blocked = sim([FLOOR, box(-3, 3, 0, 1.1, -13, -12), box(-3, 3, 1.5, 4, -13, -12)], new Vector3(), 3, (i) => { run(i); i.usePressed = true; });
  assert.ok(blocked.pos.z > -12, 'vaulted through a solid');
});
test('ledge catch pulls up onto a roof just out of reach', () => {
  const r = sim([box(-5, 5, -9, 0, -5, 5), box(-5, 5, -9, 1.9, -25, -11.5)], new Vector3(0, 0, 4), 2.5, (i, _t, p) => {
    run(i); i.jumpPressed = p.body.pos.z < -4.3 && p.body.pos.z > -6 && p.body.grounded; i.jumpHeld = true;
  });
  assert.ok(r.states.has('mantle') && Math.abs(r.pos.y - 1.9) < 1e-6, `${r.pos.toArray()}`);
});
for (const side of [-1, 1]) {
  test(`wall run on the ${side < 0 ? 'left' : 'right'}, limited in time, cannot be chained on one wall`, () => {
    const wall = side < 0 ? box(-3, -1, -50, 30, -300, 300) : box(1, 3, -50, 30, -300, 300);
    const p = new PlayerController(new CollisionWorld([wall]), []);
    p.reset(new Vector3(0, 0, 100));
    p.body.vel.set(side * 2, 3, -10);
    let onWall = 0, runs = 0, prev = '';
    for (let n = 0; n < 6 / DT; n++) {
      const i = idle(); run(i); i.strafe = side; i.jumpPressed = n % 40 === 0; i.jumpHeld = true;
      if (n < 100) i.jumpPressed = false;
      p.step(DT, i);
      if (p.state === 'wallrun') onWall += DT;
      if (p.state === 'wallrun' && prev !== 'wallrun') runs++;
      prev = p.state;
    }
    assert.equal(runs, 1);
    assert.ok(onWall > 0.7 && onWall < 1.9 && p.body.pos.y < -20, `${onWall}`);
  });
}
test('level: gaps meant for wall runs cannot simply be jumped', () => {
  const l = createLevel();
  const w = new CollisionWorld(l.solids.filter((s) => s.look !== 'runwall'));
  for (const [x, y, z, yaw] of [[76, 1, -167, -Math.PI / 2], [108, 0, -163, -Math.PI / 2], [153, -1.2, -209, 0]]) {
    const p = new PlayerController(w, []);
    p.reset(new Vector3(x, y, z));
    p.body.vel.set(-Math.sin(yaw) * 10, 0, -Math.cos(yaw) * 10);
    let off = false;
    for (let n = 0; n < 5 / DT; n++) {
      const i = idle(yaw); run(i); i.jumpHeld = true;
      const probe = yaw ? p.body.pos.x > { 76: 85.9, 108: 123.9 }[x]! : p.body.pos.z < -224.9;
      if (probe && !off) { i.jumpPressed = true; off = true; }
      p.step(DT, i);
    }
    assert.ok(p.body.pos.y < -20, `crossed from ${x},${z} to ${p.body.pos.toArray()}`);
  }
});
const course = createLevel();
const courseWorld = new CollisionWorld(course.solids);
test('slide pressed early in the air starts on landing; a tap survives a long duct', () => {
  const early = sim([FLOOR], new Vector3(), 2.6, (i, t) => { run(i); i.jumpPressed = at(t, 1); i.jumpHeld = t > 0.99; i.slidePressed = at(t, 1.35); i.slideHeld = t > 1.34; });
  assert.ok(early.p.state === 'slide' && early.p.speed > 7, `${early.p.state} ${early.p.speed}`);
  const tap = sim([FLOOR, box(-9, 9, 1.15, 5, -20, -13)], new Vector3(), 2.6, (i, t) => { run(i); i.slidePressed = at(t, 1.3); i.slideHeld = at(t, 1.3); });
  assert.ok(tap.pos.z < -20 && tap.p.speed > 7, `${tap.pos.z} ${tap.p.speed}`);
});
test('jump pressed during a vault fires when it ends', () => {
  let since = -1;
  const r = sim([FLOOR, box(-3, 3, 0, 1.1, -13, -12)], new Vector3(), 2.4, (i, _t, p) => {
    run(i); i.usePressed = p.body.pos.z < -9.6 && since < 0; i.jumpHeld = true;
    if (p.state === 'vault' && since++ === 3) i.jumpPressed = true;
  });
  assert.ok(r.maxY > 2.2, `${r.maxY}`);
});
test('level: cable catches off-centre jumps, survives a double tap, and posts are not walls', () => {
  for (const x of [152.1, 152.5, 153, 153.5, 153.9]) for (const z of [-265, -267, -269, -271, -273, -275]) {
    const p = new PlayerController(courseWorld, course.cables);
    p.reset(new Vector3(x, 0.7, -260));
    p.body.vel.set(0, 0, -10);
    let jumped = -1;
    for (let n = 0; n < 6 / DT && !(p.body.pos.z < -326 && p.body.grounded); n++) {
      const i = idle(); run(i); i.jumpHeld = true;
      if (jumped < 0 && p.body.pos.z < z) { i.jumpPressed = true; jumped = n; }
      if (jumped > 0 && n === jumped + 60) i.jumpPressed = true;
      p.step(DT, i);
      assert.ok(p.state !== 'wallrun', `wall run on a post from ${x},${z}`);
      assert.ok(p.body.pos.y > -13.01, `fell from ${x},${z}`);
    }
    assert.ok(p.body.pos.z < -326, `${x},${z}: ${p.body.pos.toArray()}`);
  }
});
test('level: running straight off a red wall-run line reaches the next roof', () => {
  for (const [x, y, z, yaw, edge, goal] of [
    [77, 1, -169.8, -Math.PI / 2, 85.5, 103], [77, 1, -169.15, -Math.PI / 2, 85.5, 103],
    [112, 0, -162.85, -Math.PI / 2, 123.5, 141], [151.85, -1.2, -214, 0, -224.5, -241],
  ]) {
    const p = new PlayerController(courseWorld, []);
    p.reset(new Vector3(x, y, z));
    let jumped = false;
    const along = (): number => (yaw ? p.body.pos.x : -p.body.pos.z);
    for (let n = 0; n < 7 / DT && !(p.body.grounded && along() > Math.abs(goal)); n++) {
      const i = idle(yaw); run(i); i.jumpHeld = true;
      if (!jumped && along() > Math.abs(edge)) { i.jumpPressed = true; jumped = true; }
      p.step(DT, i);
      assert.ok(p.body.pos.y > y - 6, `fell from ${x},${z} at ${p.body.pos.toArray()}`);
    }
    if (yaw) assert.ok(Math.abs(p.body.vel.z) < 1, `sideways kick ${p.body.vel.z}`);
  }
});
test('level: every checkpoint spawn is free and stands on a roof', () => {
  const l = createLevel();
  for (const c of l.checkpoints) {
    const r = sim(l.solids, c.spawn.clone().setY(c.spawn.y + 0.01), 0.5, () => {});
    assert.ok(Math.abs(r.pos.y - c.spawn.y) < 1e-6 && r.pos.distanceTo(c.spawn) < 0.01, c.name);
  }
});
test('level: clean run finishes in 60-120 s', () => {
  const r = runRoute();
  assert.ok(r.finished && r.falls === 0, r.log.join('\n'));
  assert.ok(r.time >= 60 && r.time <= 120, `${r.time}`);
  for (const s of ['slide', 'vault', 'mantle', 'wallrun', 'cable']) assert.ok(r.seen.has(s), `route never uses ${s}`);
  return `${r.time.toFixed(1)} s`;
});
test('level: route forgives mistimed actions', () => {
  let seed = 7;
  const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let clean = 0, total = 0, falls = 0;
  for (let n = 0; n < 60; n++) {
    const r = runRoute({ jitter: () => -random() * 1.6 });
    total++; falls += r.falls;
    if (r.falls === 0 && r.finished) clean++;
    if (process.env.VERBOSE) console.log(r.log.filter((l) => l.startsWith('FALL')).join(' | '));
    assert.ok(r.finished, r.log.slice(-6).join('\n'));
  }
  assert.ok(clean / total > 0.6, `${clean}/${total}`);
  return `${clean}/${total} runs without a fall when every action is up to 1.6 m early, ${falls} falls`;
});

// `node tests/run.ts movement|level|route` runs one group on its own.
const GROUPS: Record<string, (name: string) => boolean> = {
  movement: (n) => !n.startsWith('level:'),
  level: (n) => n.startsWith('level:') && !n.includes('forgives'),
  route: (n) => n.includes('forgives'),
};
const group = process.argv[2];
if (group && !GROUPS[group]) throw new Error(`unknown group ${group}`);
const selected = tests.filter(([name]) => !group || GROUPS[group](name));

let failed = 0;
for (const [name, fn] of selected) {
  try { const note = fn(); console.log(`ok    ${name}${note ? ` (${note})` : ''}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${(e as Error).message}`); }
}
console.log(failed ? `${failed} failed` : `all ${selected.length} passed`);
process.exitCode = failed ? 1 : 0;
