import { Runner, STEP } from './Runner';
import { PlayerController } from '../src/player/PlayerController';
import type { PlayerInput } from '../src/player/PlayerState';
import { buildLevel } from '../src/world/Level';
import { Vector3 } from 'three';

/** Headless checks: the course can be finished, the wall gap needs a wall run, and bodies never end up in walls. */
let failed = false;
const check = (name: string, ok: boolean, info = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? `  (${info})` : ''}`);
  failed ||= !ok;
};

const run = new Runner();
const seen = new Set<string>();
let last = 0;
while (!run.finished && run.time < 180 && !run.checkpoints.hasFallen(run.player.state)) {
  run.step();
  const s = run.player.state;
  for (const e of s.events) {
    if (e.type !== 'step') {
      seen.add(e.type);
      if (process.argv.includes('-v')) console.log(run.time.toFixed(2), e.type, 'leg', run.leg, s.pos.toArray().map((v) => v.toFixed(1)).join(' '), 'v', s.speed.toFixed(1));
    }
  }
  s.events.length = 0;
  if (run.checkpoints.index !== last) {
    last = run.checkpoints.index;
    console.log(`     ${run.time.toFixed(2)}s  ${run.checkpoints.current.name}`);
  }
}
const s = run.player.state;
check('scripted run reaches the finish', run.finished, `${run.time.toFixed(2)}s, leg ${run.leg}, at ${s.pos.toArray().map((v) => v.toFixed(1)).join(' ')}`);
check('time is within 60-120 s', run.time >= 60 && run.time <= 120);
for (const move of ['jump', 'slide', 'vault', 'wall', 'wallJump', 'mantle', 'zip']) check(`run uses ${move}`, seen.has(move));

const level = buildLevel();
const idle: PlayerInput = {
  forward: 0, strafe: 0, yaw: 0, sprint: true, jumpHeld: false, jumpPressed: false, slideHeld: false, slidePressed: false, vaultPressed: false,
};

// A plain sprint jump down the middle must not cross the wall-run gap.
{
  const p = new PlayerController(level.world);
  p.respawn(new Vector3(134, -0.6, -120));
  let best = 0;
  for (let i = 0; i < 600; i++) {
    const jump = p.state.pos.z < -146.8;
    p.step({ ...idle, forward: 1, jumpHeld: jump, jumpPressed: jump && p.state.grounded }, STEP);
    if (p.state.pos.y > -3) best = p.state.pos.z;
  }
  check('wall gap cannot be crossed with a plain jump', p.state.pos.y < -10, `got to z ${best.toFixed(1)} of -166`);
}

// Every checkpoint spawn is on solid ground.
for (const c of level.checkpoints) {
  const p = new PlayerController(level.world);
  p.respawn(c.spawn);
  for (let i = 0; i < 60; i++) p.step(idle, STEP);
  check(`spawn "${c.name}" stands`, p.state.grounded && p.state.pos.distanceTo(c.spawn) < 0.01);
}

// Random mashing: positions stay finite and the body never overlaps geometry.
{
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const boxes: import('../src/world/CollisionWorld').Box[] = [];
  let worst = 0, bad = '', stuck = 0;
  for (let trial = 0; trial < 160; trial++) {
    const p = new PlayerController(level.world);
    const c = level.checkpoints[trial % level.checkpoints.length];
    p.respawn(c.spawn);
    let inp = { ...idle };
    for (let i = 0; i < 1800; i++) {
      if (i % 12 === 0) {
        inp = {
          forward: rnd() < 0.85 ? 1 : -1, strafe: rnd() < 0.3 ? (rnd() < 0.5 ? 1 : -1) : 0, yaw: inp.yaw + (rnd() - 0.5) * 1.4, sprint: rnd() < 0.9,
          jumpHeld: rnd() < 0.5, jumpPressed: rnd() < 0.35, slideHeld: rnd() < 0.3, slidePressed: rnd() < 0.2, vaultPressed: rnd() < 0.3,
        };
      } else inp = { ...inp, jumpPressed: false, slidePressed: false, vaultPressed: false };
      p.step(inp, STEP);
      const s = p.state;
      if (s.pos.y < c.killY) p.respawn(c.spawn);
      if (s.mode === 'vault' || s.mode === 'mantle' || s.mode === 'zip') continue;
      level.world.gather(s.pos.x, s.pos.z, 2, boxes);
      for (const b of boxes) {
        const d = Math.min(s.pos.x + 0.35 - b.minX, b.maxX - s.pos.x + 0.35, s.pos.z + 0.35 - b.minZ, b.maxZ - s.pos.z + 0.35, s.pos.y + s.height - b.minY, b.maxY - s.pos.y);
        if (d > worst) { worst = d; bad = `trial ${trial} step ${i} ${s.mode} ${s.pos.toArray().map((v) => v.toFixed(2))}`; }
        if (d > 0.05) stuck++;
      }
    }
  }
  check('random play never penetrates geometry', worst < 0.1 && !Number.isNaN(worst), `deepest ${worst.toFixed(3)} m, ${stuck} steps, ${bad}`);
}
process.exit(failed ? 1 : 0);
