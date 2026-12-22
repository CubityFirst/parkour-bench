/**
 * Headless route check: drives the real player controller through the real level
 * collision with a scripted bot, at several physics/frame rates.
 * Run with: npm run sim
 */
import { buildLevel } from '../src/world/Level.ts';
import { PlayerController } from '../src/player/PlayerController.ts';
import type { PlayerInput } from '../src/player/PlayerController.ts';

import { RULES } from './route.ts';

function run(stepHz: number, verbose: boolean): { ok: boolean; time: number; note: string } {
  const level = buildLevel();
  const player = new PlayerController(level.collision);
  const start = level.checkpoints[0];
  player.respawn(start.x, start.y, start.z, 0);
  const dt = 1 / stepHz;
  const input: PlayerInput = { moveX: 0, moveZ: 1, sprint: true, jump: false, slide: false, interact: false };
  const seen = new Set<string>();
  let reached = 0;
  let maxSpeed = 0;

  for (let t = 0; t < 120; t += dt) {
    const d = -player.z;
    let targetX = player.x;
    input.jump = input.slide = input.interact = false;
    for (const r of RULES) {
      if (d < r.from || d >= r.to) continue;
      if (r.x !== undefined) targetX = r.x;
      if (r.jump) input.jump = true;
      if (r.slide) input.slide = true;
      if (r.interact) input.interact = true;
    }
    // Aim at a point a few metres ahead on the target line.
    player.yaw = Math.atan2(-(targetX - player.x), 3);
    player.step(dt, input);
    for (const e of player.events) {
      seen.add(e.type);
      if (verbose) console.log(`  t=${t.toFixed(2)} d=${(-player.z).toFixed(1)} x=${player.x.toFixed(1)} y=${player.y.toFixed(2)} ${e.type} (${e.value.toFixed(1)})`);
    }
    player.events.length = 0;
    maxSpeed = Math.max(maxSpeed, player.horizontalSpeed);

    for (const cp of level.checkpoints) {
      if (cp.index === reached + 1 && player.grounded && -player.z >= -cp.z && Math.abs(player.x - cp.x) <= cp.halfWidth && Math.abs(player.y - cp.y) < 1) {
        reached = cp.index;
      }
    }
    if (player.y < level.killY) {
      return { ok: false, time: t, note: `fell at d=${d.toFixed(1)} x=${player.x.toFixed(1)} (checkpoint ${reached})` };
    }
    const f = level.finish;
    if (player.z <= f.z && player.x >= f.minX && player.x <= f.maxX && Math.abs(player.y - f.y) < 3) {
      const missing = ['jump', 'land', 'slideStart', 'wallStart', 'vault', 'mantle'].filter((m) => !seen.has(m));
      const cpOk = reached === level.checkpoints.length - 1;
      return {
        ok: cpOk && missing.length === 0,
        time: t,
        note: `checkpoints ${reached}/${level.checkpoints.length - 1}, max speed ${maxSpeed.toFixed(1)}` + (missing.length ? `, unused: ${missing.join(',')}` : ''),
      };
    }
  }
  return { ok: false, time: 120, note: `timed out at d=${(-player.z).toFixed(1)} x=${player.x.toFixed(1)} y=${player.y.toFixed(2)} state=${player.state}` };
}

/** Checks that the wall-run gaps really cannot be cleared with a plain sprint jump. */
function plainJumpFails(fromD: number, x: number): boolean {
  const level = buildLevel();
  const player = new PlayerController(level.collision);
  const dt = 1 / 120;
  const y = level.collision.highestTop(x - 0.1, x + 0.1, -5, 5, -fromD - 0.1, -fromD + 0.1) ?? 0;
  player.respawn(x, y, -(fromD - 9), 0);
  const input: PlayerInput = { moveX: 0, moveZ: 1, sprint: true, jump: false, slide: false, interact: false };
  let jumpedAt = -1;
  for (let t = 0; t < 10; t += dt) {
    const d = -player.z;
    input.jump = d >= fromD - 1.8;
    if (input.jump && jumpedAt < 0) jumpedAt = d;
    player.step(dt, input);
    if (process.argv.includes('--gap')) for (const e of player.events) console.log(d.toFixed(1), player.x.toFixed(1), player.y.toFixed(2), e.type);
    player.events.length = 0;
    if (player.y < level.killY) return true;
    if (jumpedAt > 0 && player.grounded && d > fromD + 3) return false;
  }
  return -player.z < fromD + 3;
}

let failed = false;
const verbose = process.argv.includes('--verbose');
for (const hz of [120, 60, 144, 240]) {
  const r = run(hz, verbose && hz === 120);
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${hz} Hz  ${r.time.toFixed(2)}s  ${r.note}`);
  if (!r.ok) failed = true;
}
// Away from the walls, the two wall-run gaps must be too wide to jump.
for (const [d, x] of [[160, 8], [218, 6]] as const) {
  const ok = plainJumpFails(d, x);
  console.log(`${ok ? 'PASS' : 'FAIL'}  gap at d=${d} is not jumpable without the wall`);
  if (!ok) failed = true;
}
process.exit(failed ? 1 : 0);
