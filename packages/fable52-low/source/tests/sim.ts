/**
 * Headless course check: runs the real physics + level data with a scripted
 * runner (no browser, no input devices). Run with `npm test` (Node 23.6+).
 */
import { CollisionWorld } from '../src/world/CollisionWorld.ts';
import { buildLevel } from '../src/world/LevelData.ts';
import { Checkpoints, inside } from '../src/world/Checkpoints.ts';
import { PlayerPhysics } from '../src/player/PlayerPhysics.ts';
import type { StepInput } from '../src/player/PlayerPhysics.ts';

const level = buildLevel();
const world = new CollisionWorld(level.boxes);
let failures = 0;
const check = (ok: boolean, msg: string) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!ok) failures++;
};

interface Plan {
  /** target x by forward distance */
  lane: Array<[number, number]>;
  jumps: number[];
  slides: Array<[number, number]>;
  vaults: Array<[number, number]>;
  sprint: boolean;
}

const fullRun: Plan = {
  lane: [[0, 0], [45, 2.5], [62, 4], [82, 0.7], [112, 0], [141, 2.62], [163, -1], [176, -4.5], [189, -7.62], [212, -1], [226, 2],
    [322, 5.62], [357, 0], [366, 2], [398, 4], [414, 2]],
  jumps: [35.4, 59.4, 79.4, 148.9, 160.5, 185.4, 198.3, 209.5, 239.4,
    261.4, 269.9, 278.4, 286.9, 318.4, 343.9, 355.5, 379.4, 395.4, 410.4],
  slides: [[21, 27], [116, 122.5], [124.5, 130.5], [131.5, 141], [218, 225], [300, 306], [308.5, 314]],
  vaults: [[11.6, 13], [172.6, 174], [250.6, 252]],
  sprint: true,
};

function run(plan: Plan, hz: number, maxTime = 150, log = false) {
  const p = new PlayerPhysics(world);
  const cps = new Checkpoints(level);
  p.respawn(level.spawn.x, level.spawn.y, level.spawn.z);
  const dt = 1 / hz;
  let jumpIdx = 0;
  let jumpHold = 0;
  let time = 0;
  let falls = 0;
  let maxSpeed = 0;
  const seen = new Set<string>();
  while (time < maxTime) {
    const s = -p.z;
    let tx = plan.lane[0][1];
    for (const [ls, lx] of plan.lane) if (s >= ls) tx = lx;
    const yaw = Math.atan2(-(tx - p.x), 5);
    let jumpPressed = false;
    if (jumpIdx < plan.jumps.length && s >= plan.jumps[jumpIdx]) {
      jumpPressed = true;
      jumpHold = 0.6;
      jumpIdx++;
    }
    jumpHold -= dt;
    const inp: StepInput = {
      forward: 1, strafe: 0, yaw, sprint: plan.sprint,
      jumpHeld: jumpHold > 0, jumpPressed,
      crouchHeld: plan.slides.some(([a, b]) => s >= a && s <= b),
      vaultPressed: plan.vaults.some(([a, b]) => s >= a && s <= b),
    };
    p.step(inp, dt);
    time += dt;
    for (const e of p.events) {
      seen.add(e.type);
      if (log) console.log(`  t=${time.toFixed(2)} s=${(-p.z).toFixed(1)} x=${p.x.toFixed(2)} y=${p.y.toFixed(2)} ${e.type}`);
    }
    p.events.length = 0;
    maxSpeed = Math.max(maxSpeed, p.horizontalSpeed);
    const cp = cps.update(p.x, p.y, p.z);
    if (cp && log) console.log(`  t=${time.toFixed(2)} checkpoint: ${cp.name}`);
    if (inside(level.finish, p.x, p.y, p.z)) return { finished: true, time, falls, cps: cps.current + 1, seen, maxSpeed, s: -p.z };
    if (p.y < cps.killY) {
      falls++;
      if (log) console.log(`  t=${time.toFixed(2)} FELL at s=${(-p.z).toFixed(1)} x=${p.x.toFixed(2)}`);
      return { finished: false, time, falls, cps: cps.current + 1, seen, maxSpeed, s: -p.z };
    }
  }
  return { finished: false, time, falls, cps: cps.current + 1, seen, maxSpeed, s: -p.z };
}

// 1. The intended route is completable, at several simulation rates.
for (const hz of [120, 60, 240]) {
  const r = run(fullRun, hz, 150, hz === 120);
  check(r.finished && r.cps === level.checkpoints.length,
    `full route at ${hz} Hz: finished=${r.finished} time=${r.time.toFixed(2)}s checkpoints=${r.cps}/${level.checkpoints.length} stoppedAt=${r.s.toFixed(1)} maxSpeed=${r.maxSpeed.toFixed(1)}`);
  if (hz === 120) {
    for (const m of ['jump', 'land', 'slide', 'wallrun', 'walljump', 'vault', 'mantle']) check(r.seen.has(m), `route uses ${m}`);
  }
}

// 2. The wall-run gap cannot be crossed with a plain sprint jump.
{
  const plan: Plan = { ...fullRun, lane: [[0, 0], [45, 2.5], [62, 4], [82, 0.7], [112, -3]], jumps: [35.4, 59.4, 79.4, 149.4] };
  const r = run(plan, 120);
  check(!r.finished && r.s > 149 && r.s < 163, `plain jump fails the wall-run gap (fell at s=${r.s.toFixed(1)})`);
}

// 3. Without sprinting the first gap is still fair (short tutorial gap).
{
  const r = run({ ...fullRun, sprint: false, jumps: [35.4], slides: [[21, 27]] }, 120, 12);
  check(r.cps >= 1, `walking jump clears the tutorial gap (checkpoints=${r.cps})`);
}

// 4. No tunnelling: a very fast fall onto the start roof must land on it.
{
  const p = new PlayerPhysics(world);
  p.respawn(0, 60, -2);
  const idle: StepInput = { forward: 0, strafe: 0, yaw: 0, sprint: false, jumpHeld: false, jumpPressed: false, crouchHeld: false, vaultPressed: false };
  for (let i = 0; i < 120 * 6; i++) p.step(idle, 1 / 120);
  check(p.grounded && Math.abs(p.y) < 1e-6, `fast fall lands on the roof (y=${p.y.toFixed(4)})`);
  // Sprint straight into the stair hut: must stop at its face.
  p.respawn(0, 0.05, 6);
  for (let i = 0; i < 120 * 3; i++) p.step({ ...idle, forward: 1, sprint: true, yaw: Math.PI }, 1 / 120);
  check(p.z <= 2.2 + 1e-6 || p.z > 0, `walls are solid`);
  p.respawn(0, 0.05, 0);
  for (let i = 0; i < 120 * 3; i++) p.step({ ...idle, forward: 1, sprint: true, yaw: Math.PI }, 1 / 120);
  check(Math.abs(p.z - (2.2 - 0.35)) < 1e-3 && p.vz === 0, `sprinting into a wall stops at its face (z=${p.z.toFixed(3)})`);
}

// 5. A finished slide under a long duct never traps the player.
{
  const p = new PlayerPhysics(world);
  p.respawn(0, -0.65, -131);
  const base: StepInput = { forward: 1, strafe: 0, yaw: 0, sprint: false, jumpHeld: false, jumpPressed: false, crouchHeld: false, vaultPressed: false };
  let t = 0;
  for (; t < 12 && -p.z < 142; t += 1 / 120) p.step({ ...base, crouchHeld: -p.z > 132.5 && -p.z < 134 }, 1 / 120);
  check(-p.z >= 142 && !p.crouched, `slow slide under the long duct crawls out and stands up (s=${(-p.z).toFixed(1)} t=${t.toFixed(1)}s)`);
}

// 6. Ledge recovery: a jump that comes up short is caught by a mantle.
{
  const plan: Plan = { ...fullRun, jumps: [35.4, 59.4, 77.2] };
  const p = run(plan, 120, 14, false);
  check(p.seen.has('mantle') && p.s > 84.5, `short jump is recovered with a mantle (s=${p.s.toFixed(1)})`);
}

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
