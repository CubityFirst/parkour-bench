import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIXED_DT, JUMP_BUFFER, STAND_HEIGHT } from '../src/player/constants.ts';
import { GameState } from '../src/game/GameState.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import { emptyInput, type PlayerState, type SimEvent, type SimInput } from '../src/player/types.ts';
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import { playerInVolume } from '../src/world/Checkpoints.ts';
import { createLevel, DUCT_CLEARANCE } from '../src/world/Level.ts';
import type { BoxDef, ZiplineDef } from '../src/world/types.ts';
import { ROUTE, runRoute } from './bot.ts';

/** A box given as [x0, x1, y0, y1, z0, z1]. */
const solid = (b: number[], extra: Partial<BoxDef> = {}): BoxDef => ({
  min: [b[0], b[2], b[4]],
  max: [b[1], b[3], b[5]],
  style: 'white',
  ...extra,
});
const floor = solid([-50, 50, -1, 0, -200, 50]);

interface Rig {
  player: PlayerController;
  events: SimEvent[];
  /** Step for `seconds`, with input chosen per tick. */
  run(seconds: number, input: Partial<SimInput> | ((t: number) => Partial<SimInput>)): void;
  has(type: SimEvent['type']): boolean;
}

function rig(boxes: BoxDef[], spawn: [number, number, number] = [0, 0, 0], ziplines: ZiplineDef[] = []): Rig {
  const player = new PlayerController(new CollisionWorld(boxes), ziplines);
  player.spawn(spawn[0], spawn[1], spawn[2], 0);
  const events: SimEvent[] = [];
  return {
    player,
    events,
    run(seconds, input) {
      const ticks = Math.round(seconds / FIXED_DT);
      for (let i = 0; i < ticks; i++) {
        const partial = typeof input === 'function' ? input(i * FIXED_DT) : input;
        const full = { ...emptyInput(), ...partial };
        // "Pressed" flags are edges: true on the first tick only, unless chosen per tick.
        if (typeof input !== 'function' && i > 0) {
          full.jumpPressed = full.slidePressed = full.actionPressed = false;
        }
        player.step(full, FIXED_DT, events);
      }
    },
    has: (type) => events.some((e) => e.type === type),
  };
}

const sprint: Partial<SimInput> = { moveZ: 1, sprint: true };

function apex(r: Rig, holdSeconds: number): number {
  let best = 0;
  const ticks = Math.round(1.2 / FIXED_DT);
  for (let i = 0; i < ticks; i++) {
    const t = i * FIXED_DT;
    r.run(FIXED_DT, { jumpPressed: i === 0, jumpHeld: t < holdSeconds });
    best = Math.max(best, r.player.state.pos.y);
  }
  return best;
}

test('jump height follows how long the button is held', () => {
  const full = apex(rig([floor]), 1);
  const tap = apex(rig([floor]), 0.02);
  assert.ok(full > 1.2 && full < 1.45, `full ${full}`);
  assert.ok(tap > 0.4 && tap < full - 0.4, `tap ${tap}`);
});

test('sprinting accelerates smoothly and builds flow', () => {
  const r = rig([floor]);
  r.run(0.1, sprint);
  const early = Math.hypot(r.player.state.vel.x, r.player.state.vel.z);
  assert.ok(early > 2 && early < 6, `early ${early}`);
  r.run(5, sprint);
  const top = Math.hypot(r.player.state.vel.x, r.player.state.vel.z);
  assert.ok(top > 10 && top <= 10.25, `top ${top}`);
});

test('coyote time forgives a late jump off an edge', () => {
  const ledge = solid([-5, 5, -1, 0, -5, 5]);
  const r = rig([ledge], [0, 0, -3]);
  while (r.player.state.onGround) r.run(FIXED_DT, sprint);
  r.run(0.08, sprint);
  r.run(FIXED_DT, { ...sprint, jumpPressed: true, jumpHeld: true });
  assert.ok(r.player.state.vel.y > 6, 'jumped after leaving the edge');
});

test('a jump pressed just before landing is remembered', () => {
  const r = rig([floor], [0, 0.6, 0]);
  while (r.player.state.pos.y > 0.3) r.run(FIXED_DT, {});
  r.run(JUMP_BUFFER, (t) => ({ jumpPressed: t === 0, jumpHeld: true }));
  assert.ok(r.has('jump'), 'buffered jump fired on touchdown');
});

test('a low duct stops a runner but lets a slide through', () => {
  const duct = solid([-3, 3, DUCT_CLEARANCE, 3.9, -12, -10]);
  const standing = rig([floor, duct]);
  standing.run(3, sprint);
  assert.ok(standing.player.state.pos.z > -10, 'blocked while standing');

  const sliding = rig([floor, duct]);
  sliding.run(0.85, sprint);
  sliding.run(1.5, { ...sprint, slidePressed: true, slideHeld: true });
  assert.ok(sliding.player.state.pos.z < -12.4, `slid through (z=${sliding.player.state.pos.z})`);
});

test('letting go of slide under a duct never traps or clips the player', () => {
  // A very long low tunnel: the slide runs out of speed inside it.
  const tunnel = solid([-3, 3, DUCT_CLEARANCE, 3.9, -40, -9]);
  const r = rig([floor, tunnel]);
  r.run(0.85, sprint);
  r.run(FIXED_DT, { ...sprint, slidePressed: true, slideHeld: true });
  r.run(1, { moveZ: 1 });
  assert.ok(r.player.state.height < STAND_HEIGHT, 'still ducked inside');
  r.run(14, { moveZ: 1 });
  assert.ok(r.player.state.pos.z < -40.3, `walked out (z=${r.player.state.pos.z})`);
  assert.equal(r.player.state.height, STAND_HEIGHT);
});

test('jumping out of a slide keeps the momentum', () => {
  const r = rig([floor]);
  r.run(2, sprint);
  r.run(0.3, { ...sprint, slidePressed: true, slideHeld: true });
  const before = Math.hypot(r.player.state.vel.x, r.player.state.vel.z);
  r.run(0.1, { ...sprint, jumpPressed: true, jumpHeld: true });
  assert.equal(r.player.state.mode, 'air');
  assert.ok(Math.hypot(r.player.state.vel.x, r.player.state.vel.z) > before - 0.5);
});

test('fast falls and fast runs do not tunnel through thin geometry', () => {
  const thin = solid([-5, 5, -0.2, 0, -5, 5]);
  const falling = rig([thin], [0, 80, 0]);
  falling.run(3, {});
  assert.ok(Math.abs(falling.player.state.pos.y) < 0.01, `landed on the slab (y=${falling.player.state.pos.y})`);

  const wall = solid([-5, 5, 0, 4, -20.1, -20]);
  const running = rig([floor, wall]);
  running.run(5, sprint);
  assert.ok(running.player.state.pos.z > -19.7, 'stopped by a 10 cm wall');
});

test('vault crosses a low obstacle and refuses a wall', () => {
  const low = solid([-3, 3, 0, 1, -6, -5.5]);
  const r = rig([floor, low]);
  while (!r.player.state.canVault) r.run(FIXED_DT, sprint);
  r.run(FIXED_DT, { ...sprint, actionPressed: true });
  assert.equal(r.player.state.mode, 'vault');
  r.run(0.8, sprint);
  assert.ok(r.player.state.pos.z < -6.3, `across (z=${r.player.state.pos.z})`);

  for (const tall of [solid([-3, 3, 0, 3, -6, -5.5]), solid([-3, 3, 0, 1.0, -12, -5.5])]) {
    const blocked = rig([floor, tall], [0, 0, -4]);
    blocked.run(1, { moveZ: 1, actionPressed: true });
    assert.ok(!blocked.has('vault'), 'no vault through a tall or deep obstacle');
  }
});

test('ledge recovery mantles onto a platform within reach only', () => {
  const reachable = solid([-3, 3, 0, 2.0, -12, -6]);
  const r = rig([floor, reachable], [0, 0, -2]);
  r.run(0.35, sprint);
  r.run(1.2, { moveZ: 1, jumpPressed: true, jumpHeld: true });
  assert.ok(r.has('mantle'));
  assert.ok(Math.abs(r.player.state.pos.y - 2) < 0.01, `on top (y=${r.player.state.pos.y})`);

  const tooHigh = solid([-3, 3, 0, 4.2, -12, -6]);
  const no = rig([floor, tooHigh], [0, 0, -2]);
  no.run(0.35, sprint);
  no.run(1.2, { moveZ: 1, jumpPressed: true, jumpHeld: true });
  assert.ok(!no.has('mantle'));
});

test('one wall cannot be run twice without touching the ground', () => {
  const wall = solid([1, 2, -30, 30, -200, 50], { runnable: true });
  const ledge = solid([-5, 1, -1, 0, -8, 5]);
  const r = rig([ledge, wall], [0.3, 0, 2]);
  r.run(0.9, sprint);
  r.run(0.1, { ...sprint, jumpPressed: true, jumpHeld: true });
  r.run(3, sprint);
  assert.equal(r.events.filter((e) => e.type === 'wallrun-start').length, 1);
  assert.equal(r.events.filter((e) => e.type === 'wallrun-end').length, 1);
  assert.ok(r.player.state.pos.y < -5, 'fell away after the run timed out');
});

test('respawn clears velocity and movement state', () => {
  const r = rig([floor]);
  r.run(2, sprint);
  r.run(0.2, { ...sprint, slidePressed: true, slideHeld: true });
  r.player.spawn(0, 0, 0, 0);
  const s = r.player.state;
  assert.equal(s.vel.length(), 0);
  assert.equal(s.mode, 'ground');
  assert.equal(s.height, STAND_HEIGHT);
  assert.equal(s.flow, 0);
  assert.equal(s.move, null);
});

test('the same inputs always give the same result', () => {
  const a = runRoute();
  const b = runRoute();
  assert.deepEqual(a.log, b.log);
  assert.equal(a.game.time, b.game.time);
});

test('the long gaps cannot be crossed without running the wall', () => {
  for (const [from, to, stayX] of [
    ['jump to wall', 'run the wall', 89],
    ['jump to left wall', 'run left wall', 89],
  ] as const) {
    const route = ROUTE.map((step) => {
      if (step.label.startsWith('approach') && step.label.includes(from.includes('left') ? 'left' : 'wall')) {
        return { ...step, aim: [stayX, step.aim[1]] as [number, number] };
      }
      if (step.label === from || step.label === to) return { ...step, aim: [stayX, -400] as [number, number] };
      return step;
    });
    const run = runRoute(route, 90);
    assert.ok(run.game.falls > 0, `${from}: crossed without the wall\n${run.log.slice(-6).join('\n')}`);
  }
});

test('falling returns the player to the latest checkpoint', () => {
  const level = createLevel();
  const run = runRoute(
    ROUTE.map((s) => (s.label === 'gap 2' ? { ...s, when: () => false } : s)),
    30,
  );
  assert.equal(run.game.falls, 1);
  assert.equal(run.game.checkpoint, 1);
  const spawn = level.checkpoints[1].spawn;
  assert.ok(Math.abs(run.game.player.state.pos.x - spawn[0]) < 0.01);
  assert.ok(Math.abs(run.game.player.state.pos.z - spawn[2]) < 0.01);
});

/** Drive the real course from a standing start, choosing input from the player's state. */
function drive(from: [number, number, number, number], seconds: number, input: (p: PlayerState, t: number) => Partial<SimInput>) {
  const game = new GameState(createLevel());
  game.player.spawn(from[0], from[1], from[2], from[3]);
  const events: SimEvent[] = [];
  let lowest = Infinity;
  for (let i = 0; i < Math.round(seconds / FIXED_DT); i++) {
    const p = game.player.state;
    game.player.step({ ...emptyInput(), yaw: from[3], ...input(p, i * FIXED_DT) }, FIXED_DT, events);
    lowest = Math.min(lowest, p.pos.y);
    if (p.pos.y < 20) break;
  }
  return { p: game.player.state, events, lowest };
}

/** Sprint, then press jump once, the first time `when` holds. */
function jumpOnce(when: (p: PlayerState) => boolean): (p: PlayerState) => Partial<SimInput> {
  let pressed = false;
  let held = 0;
  return (p) => {
    const now = !pressed && when(p);
    pressed ||= now;
    held = now ? 60 : Math.max(0, held - 1);
    return { ...sprint, jumpPressed: now, jumpHeld: held > 0 };
  };
}

const NORTH_WALLS: [string, [number, number, number, number], number, number][] = [
  ['the long wall', [95.2, 40.6, -159, 0], -180, -193],
  ['the left wall', [82.6, 39.6, -233.5, 0], -246, -259],
];

test('a jump pressed early or late beside a wall never throws the runner off it', () => {
  for (const [name, start, edge, landing] of NORTH_WALLS) {
    for (let past = -1; past <= 3.5; past += 0.25) {
      const run = drive(start, 4, jumpOnce((p) => p.pos.z <= edge - past));
      assert.ok(run.p.pos.z < landing && run.p.pos.y > 39, `${name}: pressed ${past} m past the edge (z=${run.p.pos.z.toFixed(1)}, y=${run.p.pos.y.toFixed(1)})`);
    }
  }
});

test('mashing jump on a wall does not kill, and looking away kicks at once', () => {
  for (const [name, start, edge, landing] of NORTH_WALLS) {
    for (const delay of [0.1, 0.25, 0.45, 0.7, 1.0, 1.2]) {
      let onWall = -1;
      const first = jumpOnce((p) => p.pos.z <= edge + 1);
      const run = drive(start, 4, (p, t) => {
        if (p.mode === 'wallrun' && onWall < 0) onWall = t;
        const kick = onWall >= 0 && t >= onWall + delay && t < onWall + delay + FIXED_DT;
        const input = first(p);
        return kick ? { ...input, jumpPressed: true, jumpHeld: true } : input;
      });
      assert.ok(run.p.pos.z < landing && run.p.pos.y > 39, `${name}: kick ${delay}s into the run (z=${run.p.pos.z.toFixed(1)}, y=${run.p.pos.y.toFixed(1)})`);
    }
  }
  // Turning to look where you want to go and pressing jump kicks without the wait.
  const takeOff = jumpOnce((q) => q.pos.z <= -179);
  let ticksOnWall = 0;
  const aimed = drive([95.2, 40.6, -159, 0], 3.5, (p) => {
    const input = takeOff(p);
    if (p.mode !== 'wallrun') return input;
    ticksOnWall++;
    return { ...input, yaw: 1.3, jumpPressed: ticksOnWall === 2 };
  });
  assert.ok(aimed.events.some((e) => e.type === 'walljump'), 'kicked straight away');
  assert.ok(ticksOnWall <= 3, `stayed on the wall for ${ticksOnWall} ticks`);
});

test('a slide into a late jump still cannot clear the long gap', () => {
  for (const slideAt of [-179.4, -179.7, -180, -180.3]) {
    for (let late = 1; late <= 36; late += 1) {
      let off = 0;
      let slid = false;
      const run = drive([86, 40.6, -159, 0], 5, (p) => {
        const slide = !slid && p.pos.z <= slideAt;
        slid ||= slide;
        if (p.pos.z < -180.3 && !p.onGround) off++;
        return { ...sprint, slidePressed: slide, slideHeld: slid, jumpPressed: off === late, jumpHeld: off >= late };
      });
      assert.ok(run.lowest < 30, `crossed: slide at ${slideAt}, jump ${late} ticks late`);
    }
  }
});

test('wall panels and ducts cannot be climbed', () => {
  for (const style of ['duct-red', 'white'] as const) {
    const ledge = solid([-3, 3, 0, 2.0, -12, -6], { style, runnable: style === 'white' });
    const r = rig([floor, ledge], [0, 0, -2]);
    r.run(0.35, sprint);
    r.run(1.2, { moveZ: 1, jumpPressed: true, jumpHeld: true });
    assert.ok(!r.has('mantle'), style);
  }
});

test('every respawn point has a clear run ahead of it', () => {
  for (const c of createLevel().checkpoints) {
    const run = drive([c.spawn[0], c.spawn[1], c.spawn[2], c.yaw], 1.1, () => sprint);
    const travelled = Math.hypot(run.p.pos.x - c.spawn[0], run.p.pos.z - c.spawn[2]);
    assert.ok(travelled > 6.5 && run.p.pos.y > c.spawn[1] - 0.5, `${c.name}: travelled ${travelled.toFixed(1)} m`);
  }
});

test('an action press just before reaching an obstacle is remembered', () => {
  const low = solid([-3, 3, 0, 1, -9, -8.5]);
  const r = rig([floor, low]);
  while (r.player.state.pos.z > -5.0) r.run(FIXED_DT, sprint);
  r.run(FIXED_DT, { ...sprint, actionPressed: true });
  assert.ok(!r.has('vault'), 'still out of reach');
  r.run(0.3, sprint);
  assert.ok(r.has('vault'), 'fired once in reach');
});

test('both springboards accept a press anywhere along the run onto them', () => {
  for (let z = -147.2; z >= -150.4; z -= 0.4) {
    const run = drive([2.2, 39.6, -130, 0], 4, jumpOnce((p) => p.pos.z <= z));
    assert.ok(run.p.pos.z < -158 && run.p.pos.y > 41, `corner ramp at z=${z.toFixed(1)}`);
  }
  for (let x = 156.6; x <= 160.0; x += 0.4) {
    // Slide under the duct on the way, as a runner has to.
    const jump = jumpOnce((p) => p.pos.x >= x);
    let slid = false;
    const run = drive([137, 30.6, -352, -Math.PI / 2], 5, (p) => {
      const slide = !slid && p.pos.x >= 144.6;
      slid ||= slide;
      return { ...jump(p), slidePressed: slide, slideHeld: slid && p.pos.x < 148 };
    });
    assert.ok(run.p.pos.x > 167.6 && run.p.pos.y > 31, `final ramp at x=${x.toFixed(1)}`);
  }
});

test('letting go of the cable at any moment never leaves the runner inside geometry', () => {
  for (let x = 86.8; x <= 91.3; x += 0.3) {
    for (let z = -289.2; z >= -292.4; z -= 0.4) {
      for (let hold = 0; hold < 40; hold += 3) {
        const game = new GameState(createLevel());
        const p = game.player.state;
        game.player.spawn(x, 41.8, z, 0);
        const events: SimEvent[] = [];
        let riding = 0;
        for (let i = 0; i < 90; i++) {
          if (p.mode === 'zip') riding++;
          const input = { ...emptyInput(), actionPressed: i === 0, jumpPressed: riding === hold + 1, jumpHeld: riding > hold };
          game.player.step(input, FIXED_DT, events);
          if (p.mode !== 'zip') {
            assert.ok(!game.world.bodyBlocked(p.pos.x, p.pos.y, p.pos.z, 0.34, 1.78), `from ${x.toFixed(1)},${z.toFixed(1)} held ${hold}: ${p.pos.toArray()}`);
          }
        }
      }
    }
  }
});

test('no low neighbouring roof can strand a runner who has fallen off the course', () => {
  const level = createLevel();
  const lowestKill = Math.min(...level.checkpoints.map((c) => c.killY));
  // Course roofs are all above 30 m; anything lower must be out of reach of a fall.
  for (const b of level.boxes) {
    if (b.style.startsWith('tower') && b.max[1] < 30) {
      const after = level.checkpoints.filter((c) => c.killY < b.max[1]);
      assert.ok(after.length === 0, `roof at ${b.max[1]} m (x ${b.min[0]}, z ${b.min[2]}) is above the fall line ${lowestKill}`);
    }
  }
});

test('falling past a roof edge never awards its checkpoint', () => {
  // Missed springboard leap, and a long wall run abandoned just short.
  for (const press of [-145, -146, -146.8]) {
    const game = new GameState(createLevel());
    game.checkpoint = 1;
    game.player.spawn(2.2, 39.6, -136, 0);
    let pressed = false;
    for (let i = 0; i < 120 * 4; i++) {
      const p = game.player.state;
      const now: boolean = !pressed && p.pos.z <= press;
      pressed ||= now;
      game.step({ ...emptyInput(), ...sprint, jumpPressed: now, jumpHeld: pressed }, FIXED_DT, []);
      if (p.pos.y < 40) assert.equal(game.checkpoint, 1, `press at ${press}: awarded at y=${p.pos.y.toFixed(2)}`);
    }
  }
  for (const [jumpAt, release] of [[-177, 1.2], [-176, 1.4], [-178, 1.3]]) {
    const game = new GameState(createLevel());
    game.checkpoint = 3;
    game.player.spawn(95.2, 40.6, -159, 0);
    let pressed = false;
    let onWall = 0;
    for (let i = 0; i < 120 * 6; i++) {
      const p = game.player.state;
      const now: boolean = !pressed && p.pos.z <= jumpAt;
      pressed ||= now;
      if (p.mode === 'wallrun') onWall += FIXED_DT;
      const moveZ = onWall >= release ? 0 : 1;
      game.step({ ...emptyInput(), ...sprint, moveZ, jumpPressed: now, jumpHeld: pressed && !onWall }, FIXED_DT, []);
      if (p.pos.y < 39.4) assert.equal(game.checkpoint, 3, `release ${release}s: awarded at y=${p.pos.y.toFixed(2)}`);
    }
  }
});

test('glancing toward the wall does not lose the ledge at the end of a wall run', () => {
  // Left wall on the left, long wall on the right; "toward" is a different sign on each.
  const runs: [[number, number, number, number], number, number, number][] = [
    [[82.8, 39.6, -236, 0], -242, 1, -259],
    [[95.2, 40.6, -159, 0], -175, -1, -193],
  ];
  for (const [start, jumpAt, toward, landing] of runs) {
    for (const degrees of [0, 1, 3, 10, 20]) {
      const takeOff = jumpOnce((p) => p.pos.z <= jumpAt);
      let onWall = false;
      const run = drive(start, 5, (p) => {
        onWall ||= p.mode === 'wallrun';
        const glance = onWall && !p.onGround ? (toward * degrees * Math.PI) / 180 : 0;
        return { ...takeOff(p), yaw: glance };
      });
      assert.ok(run.p.pos.z < landing && run.p.pos.y > 39, `${jumpAt}: ${degrees} deg (z=${run.p.pos.z.toFixed(1)}, y=${run.p.pos.y.toFixed(1)})`);
    }
  }
});

test('a slide held from early in a vault still starts on landing', () => {
  const low = solid([-3, 3, 0, 1, -9, -8.5]);
  const r = rig([floor, low]);
  while (r.player.state.pos.z > -7.0) r.run(FIXED_DT, sprint);
  r.run(FIXED_DT, { ...sprint, actionPressed: true });
  assert.equal(r.player.state.mode, 'vault');
  r.run(0.05, sprint);
  r.run(0.7, { ...sprint, slideHeld: true, slidePressed: false });
  assert.ok(r.has('slide-start'));
});

test('the corner springboard carries a runner who presses as they reach it, from a short run-up', () => {
  for (const start of [-136, -140, -145]) {
    for (let z = -147.0; z >= -149.8; z -= 0.4) {
      const run = drive([2.2, 39.6, start, 0], 4, jumpOnce((p) => p.pos.z <= z));
      assert.ok(run.p.pos.z < -158 && run.p.pos.y > 41, `from ${start}, press at ${z.toFixed(1)}`);
    }
  }
});

test('a trigger volume ignores a body hanging below its floor', () => {
  const roof = { min: [-5, 40, -5], max: [5, 46, 5] } as const;
  const player = rig([floor]).player;
  const at = (y: number): boolean => {
    player.state.pos.set(0, y, 0);
    return playerInVolume(player.state, { min: [...roof.min], max: [...roof.max] });
  };
  assert.ok(at(40) && at(42), 'standing on it or jumping over it');
  assert.ok(!at(39.5) && !at(38.5), 'falling past its edge, head still level with the roof');
});
