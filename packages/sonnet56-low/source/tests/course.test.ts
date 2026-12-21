/** An input-only bot plays the whole course through the real controller. No browser needed. */
import assert from 'node:assert/strict';
import { buildLevel } from '../src/world/Level.ts';
import { Checkpoints } from '../src/world/Checkpoints.ts';
import { PlayerController, emptyInput } from '../src/player/PlayerController.ts';

type Action = 'jump' | 'slide' | 'vault' | 'walljump';
// [distance along course, action]
const at = (offset: number, list: [number, Action][]) => list.map(([d, a]): [number, Action] => [d + offset, a]);
const script: [number, Action][] = [
  [14.9, 'vault'], [27.5, 'slide'], [43.2, 'jump'],
  [64.2, 'jump'], [83.2, 'jump'],
  [106.4, 'jump'], [127.2, 'jump'], [151.6, 'vault'], [182.7, 'jump'],
  ...at(100, [
    [98.5, 'slide'], [107.5, 'slide'], [116.5, 'slide'],
    [132.5, 'jump'], [143, 'walljump'],
    [160.9, 'vault'], [171.2, 'jump'], [181.9, 'vault'],
    [194.5, 'jump'], [205, 'walljump'],
    [216.5, 'slide'], [235.2, 'jump'],
  ]),
  [349.5, 'slide'], [363.5, 'jump'], [374, 'walljump'], [387.9, 'vault'], [397.2, 'jump'], [415.2, 'jump'],
  ...at(180, [[255.2, 'jump']]),
];
// Lateral target x at a given distance.
const line = (d: number) => ((d > 222 && d < 246) || (d > 352 && d < 376) ? 2.3 : d > 286 && d < 308 ? -2.3 : 0);

function play(hz: number) {
  const level = buildLevel();
  const player = new PlayerController(level);
  const cps = new Checkpoints(level.checkpoints);
  player.reset(0, 0, 0);
  const input = emptyInput();
  input.forward = input.sprint = true;
  const todo = [...script];
  const seen = new Set<string>();
  let time = 0;
  const dt = 1 / hz;
  while (time < 150) {
    const p = player.body;
    const d = -p.z;
    if (todo.length && d >= todo[0][0]) {
      const action = todo.shift()![1];
      if (action === 'slide') { input.slidePressed = true; input.slide = true; }
      else if (action === 'vault') input.interactPressed = true;
      else { input.jumpPressed = true; input.jump = true; }
      if (action === 'walljump') assert.ok(player.parkour.wall, `expected a wall run at d=${d.toFixed(1)} x=${p.x.toFixed(2)} y=${p.y.toFixed(2)}`);
      if (action !== 'slide') input.slide = false;
    }
    if (input.slide && player.sliding === false && p.grounded) input.slide = false;
    // Gentle steering toward the racing line (yaw > 0 turns left).
    const yaw = player.parkour.wall ? 0 : Math.max(-0.35, Math.min(0.35, (p.x - line(d)) * 0.25));
    player.step(dt, input, yaw);
    player.events.splice(0).forEach((e) => seen.add(e));
    cps.update(p.y, p.z, p.grounded);
    time += dt;
    assert.ok(p.y > cps.current.killY, `fell at d=${d.toFixed(1)} x=${p.x.toFixed(2)} (${hz} Hz), next=${todo[0]}`);
    assert.ok(level.world.free(p.x, p.y, p.z, p.height) || player.parkour.traverse || player.parkour.zip !== null, `inside geometry at d=${d.toFixed(1)}`);
    if (p.z <= level.finishZ) return { time, seen, cp: cps.index, total: level.checkpoints.length };
  }
  throw new Error(`timed out at d=${(-player.body.z).toFixed(1)}, y=${player.body.y}`);
}

for (const hz of [120, 60]) {
  const run = play(hz);
  for (const e of ['jump', 'slide', 'vault', 'wallrun', 'zip', 'land']) assert.ok(run.seen.has(e), `${e} never happened`);
  assert.equal(run.cp, run.total - 1);
  console.log(`ok  course completed at ${hz} Hz in ${run.time.toFixed(1)} s`);
}

// A plain sprint jump must not clear the wall-run gap.
{
  const level = buildLevel();
  const player = new PlayerController(level);
  player.reset(-2, -0.5, -223);
  const input = emptyInput();
  input.forward = input.sprint = true;
  let jumped = false;
  for (let i = 0; i < 480; i++) {
    if (!jumped && -player.body.z >= 233.5) { input.jumpPressed = input.jump = true; jumped = true; }
    player.step(1 / 120, input, 0);
  }
  assert.ok(player.body.y < -5, 'gap should need the wall');
  console.log('ok  wall-run gap cannot be jumped');
}
