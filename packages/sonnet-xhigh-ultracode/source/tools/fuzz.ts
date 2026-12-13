/**
 * Randomised robustness test (headless, deterministic seeds).
 *
 * Spawns the real PlayerController on random roofs of the real level and feeds it random but
 * plausible inputs (sprint, strafe, jump, slide, vault, mouse turns) for many thousands of fixed
 * steps. After EVERY step it asserts the invariants the brief demands:
 *   - state is finite, speed and height stay sane (no explosions)
 *   - the collision hull never penetrates level geometry (no walking through walls / falling through floors)
 *   - hull height is always one of the two legal sizes
 *   - vault / mantle never hang
 *   - respawning always yields a clean, standing, grounded player
 *
 *   npm run check:fuzz            (default 60 runs)
 *   npm run check:fuzz -- --runs=200
 */
import { FIXED_DT, PLAYER } from '../src/config';
import type { AABB } from '../src/types';
import { Sim, type Ctl } from './sim';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const runsArg = process.argv.find((a) => a.startsWith('--runs='));
const RUNS = runsArg ? Number(runsArg.split('=')[1]) : 60;
const STEPS_PER_RUN = 120 * 40; // 40 simulated seconds

interface Violation {
  run: number;
  step: number;
  what: string;
}
const violations: Violation[] = [];
const fail = (run: number, step: number, what: string): void => {
  if (violations.length < 25) violations.push({ run, step, what });
  else if (violations.length === 25) violations.push({ run, step, what: '... (further violations suppressed)' });
};

const stats = {
  steps: 0,
  respawns: 0,
  modes: new Map<string, number>(),
  maxSpeed: 0,
  vaults: 0,
  mantles: 0,
  wallRuns: 0,
  slides: 0,
  jumps: 0,
};

const probe = new Sim();
const roofs = probe.level.buildings.filter((b) => b.topY > -20 && b.rect.x1 - b.rect.x0 >= 5 && b.rect.z1 - b.rect.z0 >= 5 && b.topY < 5);

for (let run = 0; run < RUNS; run++) {
  const rand = mulberry32(1000 + run);
  const sim = new Sim();
  const pick = roofs[Math.floor(rand() * roofs.length)];
  const spawnX = pick.rect.x0 + 1 + rand() * (pick.rect.x1 - pick.rect.x0 - 2);
  const spawnZ = pick.rect.z0 + 1 + rand() * (pick.rect.z1 - pick.rect.z0 - 2);
  const spawn = { position: [spawnX, pick.topY, spawnZ] as [number, number, number], yaw: rand() * Math.PI * 2 };
  sim.respawn(spawn);

  let ctl: Ctl = {};
  let hold = 0;
  let yaw = spawn.yaw;
  let traversalSteps = 0;
  let lastCheckpointSpawn = spawn;
  const trace: string[] = [];
  let traced = false;

  for (let step = 0; step < STEPS_PER_RUN; step++) {
    if (hold <= 0) {
      hold = Math.floor((0.12 + rand() * 0.7) / FIXED_DT);
      ctl = {
        moveY: rand() < 0.75 ? 1 : rand() < 0.5 ? 0 : -1,
        moveX: rand() < 0.6 ? 0 : rand() < 0.5 ? -1 : 1,
        sprint: rand() < 0.75,
        slideHeld: rand() < 0.18,
        jumpHeld: rand() < 0.5,
      };
      if (rand() < 0.35) yaw += (rand() - 0.5) * 1.1;
    }
    hold--;
    const frame: Ctl = { ...ctl, yaw };
    if (rand() < 0.012) frame.jump = true;
    if (rand() < 0.01) frame.slide = true;
    if (rand() < 0.01) frame.vault = true;

    sim.step(frame);
    stats.steps++;
    const p = sim.player;
    const pos = p.phys.pos;
    const vel = p.phys.vel;
    trace.push(`s${step} ${p.mode} pos(${pos.x.toFixed(3)},${pos.y.toFixed(3)},${pos.z.toFixed(3)}) vel(${vel.x.toFixed(2)},${vel.y.toFixed(2)},${vel.z.toFixed(2)}) h=${p.phys.hullHeight.toFixed(2)} yaw=${p.yaw.toFixed(3)}`);
    if (trace.length > 14) trace.shift();

    stats.modes.set(p.mode, (stats.modes.get(p.mode) ?? 0) + 1);
    stats.maxSpeed = Math.max(stats.maxSpeed, Math.hypot(vel.x, vel.z));

    // ---- invariants ----
    if (![pos.x, pos.y, pos.z, vel.x, vel.y, vel.z, p.yaw, p.pitch].every(Number.isFinite)) {
      fail(run, step, 'non-finite state');
      break;
    }
    const horiz = Math.hypot(vel.x, vel.z);
    if (horiz > 16) fail(run, step, `horizontal speed explosion ${horiz.toFixed(1)} m/s`);
    if (Math.abs(vel.y) > PLAYER.terminalVelocity + 1) fail(run, step, `vertical speed beyond terminal velocity ${vel.y.toFixed(1)} m/s`);
    const h = p.phys.hullHeight;
    if (Math.abs(h - PLAYER.standHeight) > 1e-6 && Math.abs(h - PLAYER.slideHeight) > 1e-6) fail(run, step, `illegal hull height ${h}`);
    if (p.mode === 'slide' && Math.abs(h - PLAYER.slideHeight) > 1e-6) fail(run, step, 'slide with a standing hull');
    if ((p.mode === 'vault' || p.mode === 'mantle') && Math.abs(h - PLAYER.standHeight) > 1e-6) fail(run, step, `${p.mode} with a short hull`);

    // Scripted vault/mantle paths are validated with a 1 cm hull shrink and sampled every ~1.5 cm,
    // so overlaps up to ~2.5 cm can occur by design for a frame or two; anything deeper is a bug.
    const m = 0.026;
    const hull: AABB = {
      minX: pos.x - PLAYER.halfWidth + m,
      maxX: pos.x + PLAYER.halfWidth - m,
      minZ: pos.z - PLAYER.halfWidth + m,
      maxZ: pos.z + PLAYER.halfWidth - m,
      minY: pos.y + m,
      maxY: pos.y + h - m,
    };
    if (!sim.world.isFree(hull)) {
      const hit = sim.world
        .query(hull, [])
        .map((b) => `[x ${b.minX.toFixed(2)}..${b.maxX.toFixed(2)} y ${b.minY.toFixed(2)}..${b.maxY.toFixed(2)} z ${b.minZ.toFixed(2)}..${b.maxZ.toFixed(2)}]`)
        .join(' ');
      fail(run, step, `hull penetrates geometry at (${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(2)}) mode=${p.mode} yaw=${p.yaw.toFixed(2)} vs ${hit}`);
      if (!traced && process.argv.includes('--trace')) {
        traced = true;
        console.log(`--- trace before first penetration in run ${run} ---\n${trace.join('\n')}`);
      }
    }

    if (p.mode === 'vault' || p.mode === 'mantle') {
      traversalSteps++;
      if (traversalSteps > Math.ceil(1.0 / FIXED_DT)) {
        fail(run, step, `${p.mode} hung for > 1 s`);
        traversalSteps = 0;
      }
    } else traversalSteps = 0;

    for (const e of sim.events) {
      if (e.type === 'vault') stats.vaults++;
      else if (e.type === 'mantle') stats.mantles++;
      else if (e.type === 'wallRunStart') stats.wallRuns++;
      else if (e.type === 'slideStart') stats.slides++;
      else if (e.type === 'jump' || e.type === 'wallJump') stats.jumps++;
    }
    sim.events.length = 0;

    // ---- game rules: kill plane -> respawn must give a clean standing player ----
    const cp = sim.checkpoints.spawn;
    if (cp.position[1] !== lastCheckpointSpawn.position[1] || cp.position[0] !== lastCheckpointSpawn.position[0]) lastCheckpointSpawn = cp;
    if (sim.fellOff()) {
      stats.respawns++;
      const target = sim.checkpoints.reached === 0 ? spawn : cp;
      sim.respawn(target);
      yaw = target.yaw;
      if (p.phys.vel.length() !== 0) fail(run, step, 'respawn left velocity behind');
      // A short hull is only legitimate when the random spawn point sits under a low beam.
      if (p.phys.hullHeight !== PLAYER.standHeight && p.phys.canFit(PLAYER.standHeight)) fail(run, step, 'respawn left a short hull although the standing hull fits');
      if (p.mode !== 'ground' && p.mode !== 'air') fail(run, step, `respawn left mode ${p.mode}`);
      for (let i = 0; i < 30; i++) sim.step({ yaw });
      if (!p.phys.grounded) fail(run, step, 'respawn point is not grounded');
    }
  }
}

console.log(`Fuzz: ${RUNS} runs x ${STEPS_PER_RUN} steps = ${stats.steps.toLocaleString()} fixed steps (${(stats.steps * FIXED_DT / 60).toFixed(0)} simulated minutes)`);
console.log(`  respawns ${stats.respawns}, jumps ${stats.jumps}, slides ${stats.slides}, vaults ${stats.vaults}, mantles ${stats.mantles}, wall-runs ${stats.wallRuns}`);
console.log(`  max speed ${stats.maxSpeed.toFixed(1)} m/s; time in mode: ${[...stats.modes.entries()].map(([m, n]) => `${m} ${((n / stats.steps) * 100).toFixed(0)}%`).join(', ')}`);
if (violations.length === 0) {
  console.log('  ok   no invariant violations');
  process.exit(0);
}
for (const v of violations) console.log(` FAIL  run ${v.run} step ${v.step}: ${v.what}`);
console.log(`\n${violations.length} violation(s).`);
process.exit(1);
