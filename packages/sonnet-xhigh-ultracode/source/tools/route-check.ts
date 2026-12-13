/**
 * Route completability check (headless, deterministic).
 *
 * A scripted "bot" plays the real level with the real fixed-step physics: it steers toward a
 * waypoint, sprints, and presses jump / slide / vault when it crosses scripted lines - the same
 * inputs a player would use. The run must reach every checkpoint and the finish without a fall.
 *
 *   npm run check:route                 baseline run + tolerance sweeps
 *   npm run check:route -- --quick      baseline run only
 */
import { FIXED_DT } from '../src/config';
import { Sim, yawTo, type Snapshot } from './sim';

type Axis = 'x' | 'z';
interface Act {
  kind: 'jump' | 'slide' | 'vault';
  axis: Axis;
  /** Fires once when the coordinate crosses this value in direction `dir`. */
  at: number;
  dir: 1 | -1;
  /** jump: seconds jump is held (variable height). slide: max seconds held. */
  hold?: number;
  /** slide: release when the coordinate crosses this value. */
  until?: number;
  /** jump: only a take-off, so the bot is airborne until it lands (no further input needed). */
  fired?: boolean;
}
interface Leg {
  name: string;
  /** Point to steer toward (may depend on the current position, e.g. "reach the lane first"). */
  aim: [number, number] | ((s: Snapshot) => [number, number]);
  acts: Act[];
  /** Leg ends when this is true (usually "landed on the next roof"). */
  end: (s: Snapshot) => boolean;
  maxT?: number;
  /** Extra steering while airborne is allowed (aim keeps being applied). */
}

const J = (axis: Axis, at: number, dir: 1 | -1, hold = 0.55): Act => ({ kind: 'jump', axis, at, dir, hold });
const S = (axis: Axis, at: number, dir: 1 | -1, until: number): Act => ({ kind: 'slide', axis, at, dir, until });
const V = (axis: Axis, at: number, dir: 1 | -1): Act => ({ kind: 'vault', axis, at, dir });

/** The intended route, section by section. Coordinates mirror Level.ts. */
function legs(): Leg[] {
  return [
    // 1 - tutorial roof (north): vault wall, slide gantry, 3.2 m gap
    { name: '1 tutorial: run, vault, slide, gap', aim: [0, -75], acts: [V('z', -34.3, -1), S('z', -46.8, -1, -53.2), J('z', -69.8, -1)], end: (s) => s.grounded && s.z < -74 && s.y < 0 },
    // 2 - rooftop jumps
    { name: '2a gap 4.4', aim: [0, -110], acts: [J('z', -99.8, -1)], end: (s) => s.grounded && s.z < -105 },
    { name: '2b hurdle + gap 5.2', aim: [1, -150], acts: [V('z', -114.6, -1), J('z', -127.8, -1)], end: (s) => s.grounded && s.z < -134 },
    { name: '2c gap 4.6 (east)', aim: [30, -147], acts: [J('x', 13.8, 1)], end: (s) => s.grounded && s.x > 19 },
    { name: '2d gap 5.4 (east)', aim: [60, -151], acts: [J('x', 41.8, 1)], end: (s) => s.grounded && s.x > 48 },
    // 3 - slide challenge
    {
      name: '3 slide ducts + hurdle',
      aim: [124, -151],
      acts: [
        S('x', 55.4, 1, 62.4),
        S('x', 67.4, 1, 80.4),
        V('x', 86.2, 1),
        S('x', 93.4, 1, 100.4),
        S('x', 103.4, 1, 110.4),
        J('x', 119.8, 1),
      ],
      end: (s) => s.grounded && s.x > 125,
    },
    // 4 - wall run: follow the red lane along the wall, jump, wall-run across the 11.5 m gap
    {
      name: '4 wall run (11.5 m gap)',
      aim: (s) => (s.x < 136 ? [144, -162.25] : [s.x + 6, -162.25]), // get onto the red lane, then follow it
      acts: [J('x', 147.7, 1, 0.3)],
      end: (s) => s.grounded && s.x > 160,
      maxT: 14,
    },
    // 5 - combination
    { name: '5a run + gap 5.0', aim: [212, -151], acts: [J('x', 194.8, 1)], end: (s) => s.grounded && s.x > 199.5 },
    { name: '5b vault + gap 5.2', aim: [212, -100], acts: [V('z', -143.0, 1), J('z', -120.2, 1)], end: (s) => s.grounded && s.z > -114.5 },
    { name: '5c climb the 2.3 m ledge', aim: [212, -90], acts: [J('z', -107.2, 1, 0.5)], end: (s) => s.grounded && s.z > -96 && s.y < -4 },
    {
      name: '5d wall run (10.5 m gap)',
      aim: (s) => (s.z < -92 ? [200.85, -86] : [200.85, s.z + 6]), // onto the lane beside the wall, then along it
      acts: [J('z', -78.2, 1, 0.3)],
      end: (s) => s.grounded && s.z > -66,
    },
    { name: '5e vault + slide + gap 5.4', aim: [212, -17], acts: [V('z', -60.2, 1), S('z', -50.8, 1, -43.6), J('z', -30.2, 1)], end: (s) => s.grounded && s.z > -24 },
    // 6 - final sprint
    { name: '6a gap 5.4', aim: [212, -4], acts: [J('z', -10.2, 1)], end: (s) => s.grounded && s.z > -5 },
    { name: '6b gap 5.0', aim: [210, 20], acts: [J('z', 8.2, 1)], end: (s) => s.grounded && s.z > 13.8 },
    { name: '6c gap 5.4', aim: [210, 38], acts: [J('z', 26.8, 1)], end: (s) => s.grounded && s.z > 31.4 },
    { name: '6d gap 4.4 (up)', aim: [210, 56], acts: [J('z', 43.8, 1)], end: (s) => s.grounded && s.z > 49.6 },
    { name: '6e gap 5.6 (down)', aim: [210, 80], acts: [J('z', 61.8, 1)], end: (s) => s.grounded && s.z > 67.8 },
    { name: '6f gap 5.8 -> finish', aim: [210, 95], acts: [J('z', 99.0, 1)], end: () => false, maxT: 12 },
  ];
}

interface Options {
  /** Jump this many metres BEFORE the scripted line (negative = late). */
  jumpEarly: number;
  /** Do not build up sprint momentum: cap the approach by delaying the sprint key (m/s lost). */
  noSprintFor: number;
  label: string;
}

interface Result {
  ok: boolean;
  time: number;
  failedLeg: string | null;
  detail: string;
  legTimes: { name: string; t: number }[];
  checkpoints: number;
}

/** Index into legs() of the first leg to play after respawning at each checkpoint (1-based id). */
const RESUME_LEG: Record<number, number> = { 1: 1, 2: 5, 3: 6, 4: 7, 5: 10, 6: 12 };

function playRoute(opts: Options, verbose: boolean, from?: { checkpoint: number }): Result {
  const sim = new Sim();
  const spawn = from ? sim.level.checkpoints[from.checkpoint - 1].spawn : sim.level.start;
  sim.respawn(spawn);
  for (let i = 0; i < 60; i++) sim.step({ yaw: spawn.yaw }); // settle on the roof
  sim.time = 0;

  const legList = from ? legs().slice(RESUME_LEG[from.checkpoint]) : legs();
  const legTimes: { name: string; t: number }[] = [];
  let ok = true;
  let failedLeg: string | null = null;
  let detail = '';

  outer: for (const leg of legList) {
    for (const a of leg.acts) a.fired = false;
    let held: { jumpUntil: number; slideUntil: number; slideCoord: Act | null } = { jumpUntil: -1, slideUntil: -1, slideCoord: null };
    const legStart = sim.time;
    const maxT = leg.maxT ?? 10;
    let s = sim.snapshot();
    // Reached the finish gate during this leg?
    while (sim.time - legStart < maxT) {
      const aim = typeof leg.aim === 'function' ? leg.aim(s) : leg.aim;
      const yaw = yawTo(s.x, s.z, aim[0], aim[1]);
      const ctl = { moveY: 1, sprint: true, yaw, jump: false, slide: false, vault: false, jumpHeld: false, slideHeld: false };
      for (const a of leg.acts) {
        if (a.fired) continue;
        const v = a.axis === 'x' ? s.x : s.z;
        const at = a.kind === 'jump' ? a.at - a.dir * opts.jumpEarly : a.at;
        const crossed = a.dir > 0 ? v >= at : v <= at;
        if (!crossed) continue;
        a.fired = true;
        if (a.kind === 'jump') {
          ctl.jump = true;
          held.jumpUntil = sim.time + (a.hold ?? 0.55);
        } else if (a.kind === 'slide') {
          ctl.slide = true;
          held.slideUntil = sim.time + 4;
          held.slideCoord = a;
        } else {
          ctl.vault = true;
        }
      }
      if (sim.time < held.jumpUntil) ctl.jumpHeld = true;
      if (held.slideCoord) {
        const a = held.slideCoord;
        const v = a.axis === 'x' ? s.x : s.z;
        const released = a.dir > 0 ? v >= a.until! : v <= a.until!;
        if (!released && sim.time < held.slideUntil) ctl.slideHeld = true;
        else held.slideCoord = null;
      }
      s = sim.step(ctl);
      if (sim.fellOff()) {
        ok = false;
        failedLeg = leg.name;
        detail = `fell at (${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)}) mode=${s.mode} v=${s.speed.toFixed(1)}`;
        break outer;
      }
      if (sim.inFinish()) break outer;
      if (leg.end(s)) break;
    }
    if (!leg.end(s) && !sim.inFinish()) {
      ok = false;
      failedLeg = leg.name;
      detail = `timed out at (${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)}) mode=${s.mode} v=${s.speed.toFixed(1)}`;
      break;
    }
    legTimes.push({ name: leg.name, t: sim.time });
    if (verbose) console.log(`  ${leg.name.padEnd(36)} t=${sim.time.toFixed(1).padStart(5)} s  at (${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)}) v=${s.speed.toFixed(1)} ${s.mode}`);
  }
  if (ok && !sim.inFinish()) {
    ok = false;
    failedLeg = 'finish';
    detail = 'route ended without crossing the finish gate';
  }
  void FIXED_DT;
  return { ok, time: sim.time, failedLeg, detail, legTimes, checkpoints: sim.checkpoints.reached };
}

/* ------------------------------------------------------------------------ */

const quick = process.argv.includes('--quick');
console.log('Baseline run (sprint, jump on the edge):');
const base = playRoute({ jumpEarly: 0, noSprintFor: 0, label: 'baseline' }, true);
const total = new Sim().level.checkpoints.length;
console.log(
  base.ok
    ? `  => FINISHED in ${base.time.toFixed(1)} s, checkpoints ${base.checkpoints}/${total}`
    : `  => FAILED in leg "${base.failedLeg}": ${base.detail}`,
);

let failures = base.ok && base.checkpoints === total ? 0 : 1;
if (base.ok && base.checkpoints !== total) console.log(`  !! only ${base.checkpoints}/${total} checkpoints were triggered on the route`);
if (base.ok && (base.time < 45 || base.time > 120)) {
  console.log(`  !! best-case time ${base.time.toFixed(1)} s is outside the sane range`);
  failures++;
}

if (!quick) {
  console.log('\nTolerance sweep (jump early/late by d metres at every take-off):');
  for (const d of [-0.3, -0.15, 0.15, 0.3, 0.45]) {
    const r = playRoute({ jumpEarly: d, noSprintFor: 0, label: `d=${d}` }, false);
    const tag = d < 0 ? `${(-d).toFixed(2)} m late ` : `${d.toFixed(2)} m early`;
    console.log(`  ${tag}: ${r.ok ? `ok (${r.time.toFixed(1)} s)` : `FAILED in "${r.failedLeg}" - ${r.detail}`}`);
    // The beginner-forgiving window is early 0.45 .. late 0.15; beyond that is allowed to fail.
    if (!r.ok && d >= -0.15 && d <= 0.3) failures++;
  }
}

/* ---------------------------- respawn guarantees ---------------------------- */
console.log('\nCheckpoint respawns:');
{
  const probe = new Sim();
  for (const cp of probe.level.checkpoints) {
    const s = new Sim();
    s.respawn(cp.spawn);
    for (let i = 0; i < 120; i++) s.step({ yaw: cp.spawn.yaw });
    const sn = s.snapshot();
    const hull = { minX: sn.x - 0.3, maxX: sn.x + 0.3, minY: sn.y + 0.01, maxY: sn.y + 1.79, minZ: sn.z - 0.3, maxZ: sn.z + 0.3 };
    const standing = s.player.phys.hullHeight === 1.8 && s.world.isFree(hull);
    const dropped = Math.abs(sn.y - cp.spawn.position[1]) < 0.01;
    const stillOnTrigger = cp.trigger.minY < sn.y && sn.y < cp.trigger.maxY;
    const r = playRoute({ jumpEarly: 0, noSprintFor: 0, label: `cp${cp.id}` }, false, { checkpoint: cp.id });
    const good = standing && dropped && sn.grounded && stillOnTrigger && r.ok;
    if (!good) failures++;
    console.log(
      `  ${good ? 'ok  ' : 'FAIL'} CP${cp.id} "${cp.label}": spawn stands (${standing && dropped && sn.grounded}), finish from here ${r.ok ? `ok (${r.time.toFixed(1)} s)` : `FAILED in "${r.failedLeg}" - ${r.detail}`}`,
    );
  }
}

console.log('\nFalling off:');
{
  const s = new Sim();
  s.respawn({ position: [0, -1.6, -120], yaw: 0 });
  for (let i = 0; i < 60; i++) s.step({});
  // Sprint north off the end of the third roof without jumping: straight into the 5 m gap.
  let t = 0;
  while (t < 8 && !s.fellOff()) {
    s.step({ moveY: 1, sprint: true, yaw: 0 });
    t += 1 / 120;
  }
  const ok = s.fellOff() && t < 5;
  if (!ok) failures++;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} running into a gap triggers the kill plane after ${t.toFixed(1)} s`);
}

console.log(failures === 0 ? '\nRoute check passed.' : '\nRoute check FAILED.');
process.exit(failures === 0 ? 0 : 1);
