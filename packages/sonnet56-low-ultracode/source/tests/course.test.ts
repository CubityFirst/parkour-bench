import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOVE } from '../src/config.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import { idleIntent, type Intent } from '../src/player/types.ts';
import { Checkpoints } from '../src/world/Checkpoints.ts';
import { CollisionWorld, type Solid } from '../src/world/CollisionWorld.ts';
import { buildLevel, YAW_NORTH, YAW_WEST, type Zipline } from '../src/world/Level.ts';
import { ROUTE, runRoute } from './bot.ts';

const solid = (id: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, kind: Solid['kind'] = 'roof'): Solid =>
  ({ id, kind, red: false, min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
const floor = solid(0, -50, 50, -5, 0, -200, 50);

function make(solids: Solid[], zips: Zipline[] = []): PlayerController {
  const p = new PlayerController(new CollisionWorld(solids), zips);
  p.respawn({ x: 0, y: 0, z: 0 }, 0);
  return p;
}
function run(p: PlayerController, seconds: number, intent: Partial<Intent> = {}, first: Partial<Intent> = {}): void {
  const n = Math.round(seconds / MOVE.step);
  for (let i = 0; i < n; i++) p.update({ ...idleIntent(), ...intent, ...(i === 0 ? first : {}) });
}
const sprint = { forward: 1, sprint: true };

test('the whole course can be completed from start to finish', () => {
  const r = runRoute();
  assert.equal(r.respawns, 0);
  assert.ok(r.finished, `stopped at step ${r.step}/${ROUTE.length}`);
});

test('walls stop the player and fast bodies do not tunnel', () => {
  const p = make([floor, solid(1, -5, 5, 0, 4, -6.05, -6)]);
  run(p, 3, sprint);
  assert.ok(p.pos.z >= -6 + MOVE.radius - 1e-6);
  p.respawn({ x: 0, y: 0, z: 0 }, 0);
  p.vel.z = -500;
  run(p, 0.1);
  assert.ok(p.pos.z >= -6 + MOVE.radius - 1e-6);
});

test('a terminal-velocity fall lands on a thin floor', () => {
  const p = make([solid(0, -5, 5, -0.05, 0, -5, 5)]);
  p.respawn({ x: 0, y: 30, z: 0 }, 0);
  p.body.grounded = false;
  run(p, 3);
  assert.equal(p.pos.y, 0);
});

test('holding jump goes higher than tapping it', () => {
  const peak = (held: boolean): number => {
    const p = make([floor]);
    let max = 0;
    for (let i = 0; i < 120; i++) {
      p.update({ ...idleIntent(), jumpPressed: i === 0, jumpHeld: held || i < 3 });
      max = Math.max(max, p.pos.y);
    }
    return max;
  };
  assert.ok(peak(true) > peak(false) + 0.4);
});

test('sliding fits under a duct and never leaves the player stuck', () => {
  const p = make([floor, solid(1, -5, 5, 1.12, 3, -20, -10, 'duct')]);
  run(p, 0.9, sprint);
  run(p, 4, { slideHeld: true }, { slidePressed: true });
  assert.ok(p.pos.z < -20, `z=${p.pos.z}`);
  run(p, 0.2);
  assert.equal(p.body.height, MOVE.standHeight);
});

test('releasing slide under a duct stays low until there is headroom', () => {
  const p = make([floor, solid(1, -5, 5, 1.12, 3, -16, -10, 'duct')]);
  run(p, 0.9, sprint);
  run(p, 0.3, { slideHeld: true }, { slidePressed: true });
  for (let i = 0; i < 600; i++) {
    p.update({ ...idleIntent(), forward: 1, jumpPressed: i % 30 === 0 });
    if (p.pos.z < -10.4 && p.pos.z > -15.6) assert.ok(p.body.height < MOVE.standHeight);
  }
  assert.ok(p.pos.z < -16);
});

test('vault carries momentum over a low barrier, but not over a thick block', () => {
  const p = make([floor, solid(1, -5, 5, 0, 0.95, -6.5, -6, 'vault')]);
  run(p, 0.5, sprint);
  for (let i = 0; i < 120; i++) p.update({ ...idleIntent(), ...sprint, usePressed: p.pos.z < -4.6 && p.pos.z > -4.8 });
  assert.ok(p.pos.z < -7 && p.speed > 7, `z=${p.pos.z} v=${p.speed}`);
  const q = make([floor, solid(1, -5, 5, 0, 0.95, -20, -2, 'vault')]);
  run(q, 1, { forward: 1 }, { usePressed: true });
  assert.ok(q.pos.z > -2);
});

test('the same wall cannot be run twice without landing', () => {
  const p = make([solid(0, -5, 5, -5, 0, -2, 5), solid(1, 0.8, 2, -20, 20, -60, 0, 'wall')]);
  let starts = 0;
  for (let i = 0; i < 600; i++) {
    p.update({ ...idleIntent(), ...sprint, jumpPressed: i === 20, jumpHeld: i >= 20 && i < 80 });
    starts += p.events.filter((e) => e.type === 'wallStart').length;
    p.events.length = 0;
  }
  assert.ok(starts <= 1, `starts=${starts}`);
});

test('the long wall gap cannot be crossed with a plain jump', () => {
  const route = ROUTE.map((s) => (s.to[0] === 2.75 ? { ...s, to: [-2, s.to[1]] as [number, number] } : s));
  const r = runRoute(route);
  assert.ok(!r.finished && r.pos.z > -176, `z=${r.pos.z}`);
});

test('every checkpoint spawn is clear and stands on a floor', () => {
  const level = buildLevel();
  for (const c of level.checkpoints) {
    const p = new PlayerController(new CollisionWorld(level.solids), level.ziplines);
    p.respawn(c.spawn, c.yaw);
    assert.ok(p.body.canStand(), `${c.name} spawn is blocked`);
    run(p, 0.2);
    assert.ok(p.body.grounded, `${c.name} spawn has no floor`);
  }
});


/** Put the player on the real course at (x, y, z). */
function onCourse(x: number, y: number, z: number, yaw: number): PlayerController {
  const level = buildLevel();
  const p = new PlayerController(new CollisionWorld(level.solids), level.ziplines);
  p.respawn({ x, y, z }, yaw);
  return p;
}

// each painted take-off line, followed dead straight, with up to half a metre of lateral error
for (const wall of [
  { name: 'long wall', yaw: YAW_NORTH, line: 2.75, start: -152, jumpAt: -159.2, far: -177, y: -0.5 },
  { name: 'combination wall', yaw: YAW_WEST, line: -189.75, start: -30, jumpAt: -37.4, far: -55, y: -0.5 },
  { name: 'left wall', yaw: YAW_NORTH, line: -93.95, start: -383, jumpAt: -389.2, far: -408, y: -2.8 },
]) {
  test(`${wall.name}: running straight along the paint gets across`, () => {
    for (const error of [-0.5, -0.25, 0, 0.25, 0.5]) {
      const north = wall.yaw === YAW_NORTH;
      const across = wall.line + error;
      const p = north ? onCourse(across, wall.y, wall.start, wall.yaw) : onCourse(wall.start, wall.y, across, wall.yaw);
      const ahead = (): number => (north ? p.pos.z : p.pos.x);
      let jumped = -1;
      let ran = false;
      for (let i = 0; i < 600 && !(p.body.grounded && ahead() < wall.far); i++) {
        const press = jumped < 0 && ahead() <= wall.jumpAt;
        if (press) jumped = i;
        p.update({ ...idleIntent(), ...sprint, jumpPressed: press, jumpHeld: jumped >= 0 && i - jumped < 48 });
        ran ||= p.state === 'wallrun';
      }
      assert.ok(ran && p.body.grounded && ahead() < wall.far && Math.abs(p.pos.y - wall.y) < 0.1,
        `error ${error}: ran=${ran} at (${p.pos.x.toFixed(2)}, ${p.pos.y.toFixed(2)}, ${p.pos.z.toFixed(2)})`);
    }
  });
}

test('without jumping the route fails at the first gap', () => {
  const r = runRoute(ROUTE.map(({ jump: _, ...s }) => s));
  assert.ok(!r.finished && r.pos.z > -44 && r.pos.y < -5, `reached (${r.pos.x}, ${r.pos.y}, ${r.pos.z})`);
});

test('walking off any roof edge never carries across a gap', () => {
  // [x, y, start z, z of the far roof edge]
  for (const [x, y, z, far] of [
    [0, 0, -31, -43], [0, 0, -48, -62], [0, 0.8, -66, -81.5], [-92, -2, -240, -260.5], [-92, -1.4, -271, -283],
    [-92, -2.4, -305, -317], [-92, -2.8, -340, -355], [-92, -0.9, -461, -473], [-92, -1.7, -490, -509],
  ] as const) {
    const p = onCourse(x, y, z, YAW_NORTH);
    let across = false;
    for (let i = 0; i < 480; i++) {
      p.update({ ...idleIntent(), ...sprint });
      across ||= p.body.grounded && p.pos.z < far;
    }
    assert.ok(!across, `crossed to z=${far} without jumping`);
  }
});

test('walking west off the far side roof does not carry across either', () => {
  const p = onCourse(-4, -0.5, -183, YAW_WEST);
  for (let i = 0; i < 480; i++) {
    p.update({ ...idleIntent(), ...sprint });
    assert.ok(!(p.body.grounded && p.pos.x < -14), 'crossed without jumping');
  }
});

test('a tapped slide lasts long enough to matter, and a jump still cancels it', () => {
  const slideFor = (jumpAt: number): number => {
    const p = make([floor]);
    run(p, 0.6, sprint);
    let steps = 0;
    for (let i = 0; i < 240; i++) {
      p.update({ ...idleIntent(), ...sprint, slidePressed: i === 0, slideHeld: i < 6, jumpPressed: i === jumpAt });
      if (p.state === 'slide') steps++;
    }
    return steps * MOVE.step;
  };
  assert.ok(Math.abs(slideFor(-1) - MOVE.slideMinTime) < 0.05, `${slideFor(-1)}`);
  assert.ok(slideFor(20) < 0.25);
});

test('every lane across the signal tower roof registers its checkpoint', () => {
  const level = buildLevel();
  const tower = level.checkpoints.find((c) => c.name === 'Signal Tower')!;
  for (let z = -195.6; z <= -177.4; z += 0.5) {
    const cps = new Checkpoints(level);
    assert.equal(cps.update({ x: -90, y: 1.4, z })?.id, tower.id, `missed at z=${z}`);
  }
});

test('the run walls cannot be mantled onto', () => {
  for (const [x, y, z, yaw] of [[2.9, 3.5, -160, -Math.PI / 2], [-45, 3.5, -189.9, 0]] as const) {
    const p = onCourse(x, y, z, yaw);
    p.body.grounded = false;
    for (let i = 0; i < 360; i++) {
      p.update({ ...idleIntent(), forward: 1, jumpPressed: i === 0 });
      assert.ok(!(p.body.grounded && p.pos.y > 5), `stood on the wall at y=${p.pos.y}`);
    }
  }
});

test('a clean run takes 62 to 80 seconds and passes every checkpoint', () => {
  const r = runRoute(ROUTE, { trace: true });
  assert.ok(r.finished && r.respawns === 0 && r.time >= 62 && r.time <= 80, `t=${r.time}`);
  const reached = r.log.filter((l) => l.includes('checkpoint')).map((l) => l.trim().slice('checkpoint '.length));
  assert.deepEqual(reached, buildLevel().checkpoints.slice(1).map((c) => c.name));
});

test('nothing solid stands in the path of a cable rider', () => {
  const level = buildLevel();
  const world = new CollisionWorld(level.solids);
  for (const { start, end } of level.ziplines) {
    for (let i = 0; i <= 200; i++) {
      const t = i / 200;
      const feet = {
        x: start.x + (end.x - start.x) * t,
        y: start.y + (end.y - start.y) * t - MOVE.zipHang,
        z: start.z + (end.z - start.z) * t,
      };
      const hit = world.overlap(CollisionWorld.body(feet, MOVE.radius, MOVE.standHeight));
      // the hanging body may skim a roof it is about to land on
      assert.ok(!hit || hit.kind === 'roof', `${hit?.kind} at t=${t}`);
    }
  }
});
