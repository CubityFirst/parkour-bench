/** Headless regression checks for the course and the movement rules (`npm test`). */
import { FIXED_DT, Simulation } from '../src/game/Simulation';
import type { InputFrame, LevelData, PlayerState } from '../src/types';
import { createLevel } from '../src/world/Level';
import { idleInput, PLAN, runPlan } from './route-bot';

const level = createLevel();
let failures = 0;
const check = (name: string, ok: boolean, detail = ''): void => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
};

type Policy = (s: PlayerState, t: number, input: InputFrame) => void;

/** Drops a runner in already moving and plays `policy` until `done`, a fall, or time runs out. */
function drive(
  x: number, y: number, z: number, speed: number, policy: Policy,
  done: (s: PlayerState) => boolean, seconds = 6, data: LevelData = level,
): boolean {
  const sim = new Simulation(data);
  sim.player.reset(x, y, z, 0);
  sim.player.state.vel.z = -speed;
  let jumped = false;
  let slid = false;
  for (let k = 0; k < seconds / FIXED_DT; k++) {
    const input = idleInput();
    policy(sim.player.state, k * FIXED_DT, input);
    input.jumpPressed = input.jumpHeld && !jumped;
    input.slidePressed = input.slideHeld && !slid;
    jumped = input.jumpHeld;
    slid = input.slideHeld;
    sim.step(input);
    if (sim.events.splice(0).some((e) => e.type === 'respawn')) return false;
    if (done(sim.player.state)) return true;
  }
  return false;
}

/** Sprint forward, pressing jump `before` metres ahead of the edge (null: never). */
function leap(edge: number, before: number | null, slideBefore = -Infinity, sprint = true): Policy {
  let pressed = -1;
  return (s, t, input) => {
    input.forward = 1;
    input.sprint = sprint;
    if (before !== null && pressed < 0 && s.pos.z <= edge + before) pressed = t;
    input.jumpHeld = pressed >= 0 && t - pressed < 0.45;
    input.slideHeld = pressed < 0 && s.pos.z <= edge + slideBefore;
  };
}

const landed = (z: number, top: number) => (s: PlayerState) => s.pos.z < z && s.mode === 'ground' && s.pos.y >= top - 0.05;

// ------------------------------------------------ the whole course
{
  const report = runPlan(new Simulation(level));
  check('scripted run finishes', report.finished && report.falls === 0, `${report.time.toFixed(1)} s`);
  check('a perfect run is near the 60 s floor', report.time > 55 && report.time < 90);
  const slow = runPlan(new Simulation(level), PLAN, 150, 4);
  check('finishes with input sampled at 30 Hz', slow.finished && slow.falls === 0, `${slow.time.toFixed(1)} s`);
}

for (const [i, c] of level.checkpoints.entries()) {
  const sim = new Simulation(level);
  sim.checkpoints.update({ x: (c.min[0] + c.max[0]) / 2, y: c.spawn[1], z: (c.min[2] + c.max[2]) / 2 });
  sim.respawn(false);
  sim.events.length = 0;
  const z = sim.player.state.pos.z;
  const report = runPlan(sim, { ...PLAN, jumps: PLAN.jumps.filter((j) => j < z), vaults: PLAN.vaults.filter((j) => j < z) });
  check(`respawn at checkpoint ${i + 1} (${c.label}) can finish`, report.finished && report.falls === 0);
}

// ------------------------------------------------ take-off forgiveness
// name, take-off top, edge z, far edge z, far top, x, run-up start z
const GAPS: [string, number, number, number, number, number, number][] = [
  ['tutorial', 12, -60, -63.5, 12, 0, -50],
  ['second', 12, -90, -94, 10.8, 2, -80],
  ['rising', 10.8, -118, -122.5, 11.8, 6, -110],
  ['springboard', 11.8, -143, -148, 14.4, 8.5, -132],
  ['descending', 14.4, -170, -174, 13, 9.5, -159],
  ['after circuit vault', 12, -268, -272, 12, 8, -260],
  ['final 1', 9, -428, -432.5, 9, 4, -417],
  ['final 2', 9, -455, -460, 8, 2, -445],
  ['final 3', 8, -482, -487, 8.4, 3, -473],
  ['final 4', 8.4, -510, -514.5, 7.6, 5, -500],
  ['final 5', 7.6, -538, -542.5, 8, 2, -527],
];
for (const [name, top, edge, far, farTop, x, start] of GAPS) {
  const bad: number[] = [];
  for (let before = 1.2; before >= -0.6; before -= 0.2) {
    if (!drive(x, top, start, 9.6, leap(edge, before), landed(far - 1.2, farTop))) bad.push(+before.toFixed(1));
  }
  check(`${name} gap: jump anywhere from 1.2 m early to 0.6 m late`, bad.length === 0, bad.join(' '));
}
check('running off a level edge without jumping falls', !drive(0, 12, -50, 9.6, leap(-60, null), landed(-65, 12)));

// ------------------------------------------------ wall runs
// name, take-off top, edge z, far edge z, far top, panel face x, side (+1 wall on the right), start z
const WALLS: [string, number, number, number, number, number, number, number][] = [
  ['first wall', 13, -228.5, -242, 12, 14.6, 1, -215],
  ['second wall', 12, -292.5, -306, 11, 1.8, -1, -282],
];
for (const [name, top, edge, far, farTop, face, side, start] of WALLS) {
  const bad: string[] = [];
  for (const offset of [0.05, 0.4, 0.65]) {
    for (let before = 3; before >= -0.2; before -= 0.4) {
      const x = face - side * (0.35 + offset);
      if (!drive(x, top, start, 9.6, leap(edge, before), landed(far - 1.2, farTop))) bad.push(`${offset}/${before.toFixed(1)}`);
    }
  }
  check(`${name}: catches up to 0.65 m from the panel over a 3 m take-off window`, bad.length === 0, bad.join(' '));

  let cheats = 0;
  const away = face - side * 5;
  for (let slide = -1; slide <= 8; slide += 0.5) {
    for (let before = 3; before >= -1.6; before -= 0.2) {
      const policy = leap(edge, before, slide < 0 ? -Infinity : slide);
      if (drive(away, top, start, 9.6, policy, landed(far - 0.3, farTop))) cheats++;
    }
  }
  check(`${name}: gap cannot be crossed without the wall`, cheats === 0, `${cheats} crossings`);
}

// ------------------------------------------------ cable
{
  const bare = { ...level, ziplines: [] };
  const over = landed(-405, 9);
  let missed = 0;
  let caught = 0;
  let tries = 0;
  for (let before = 6; before >= -1; before -= 0.5) {
    for (const x of [3, 4, 5]) {
      tries++;
      if (drive(x, 14, -356, 9.6, leap(-370, before), over, 10)) caught++;
      if (drive(x, 14, -356, 9.6, leap(-370, before), over, 10, bare)) missed++;
    }
  }
  check('cable catches however the runner leaves the roof', caught === tries, `${caught}/${tries}`);
  check('cable gap cannot be crossed without the cable', missed === 0);
}

// ------------------------------------------------ ducts
// name, roof top, near face z, depth, centre x, roof half-width, run-up start z
const DUCTS: [string, number, number, number, number, number, number][] = [
  ['tutorial', 12, -36, 1.4, 0, 10, -25],
  ['low clearance', 13, -186, 1.6, 10, 8, -178],
  ['long', 13, -207, 5, 10, 8, -200],
  ['circuit', 11, -318, 1.6, 5, 8, -310],
  ['final', 8, -470, 1.2, 3, 7, -462],
  ['last', 7.6, -525, 1.2, 2, 7, -517],
];
for (const [name, top, z, depth, cx, half, start] of DUCTS) {
  const through = (s: PlayerState) => s.pos.z < z - depth - 0.6 && s.pos.y >= top - 0.05;
  const slideAt = (before: number): Policy => (s, _t, input) => {
    input.forward = 1;
    input.sprint = true;
    input.slideHeld = s.pos.z <= z + before;
  };
  check(`${name} duct: slide works early or late`, [6, 3, 1, 0.5].every((b) => drive(cx, top, start, 9.6, slideAt(b), through, 3)));
  check(`${name} duct: after hitting it, crouching gets through`, drive(cx, top, start, 9.6, (_s, t, input) => {
    input.forward = 1;
    input.sprint = true;
    input.slideHeld = t > 1.8;
  }, through, 9));

  let around = 0;
  for (const side of [-1, 1]) {
    for (let jump = 1; jump <= 5; jump += 1) {
      for (let out = 0.1; out <= 1; out += 0.15) {
        for (let yaw = 0.2; yaw <= 1; yaw += 0.2) {
          let pressed = -1;
          const ok = drive(cx + side * (half - 0.5), top, z + jump + 3, 9.6, (s, t, input) => {
            input.forward = 1;
            input.sprint = true;
            if (pressed < 0 && s.pos.z <= z + jump) pressed = t;
            const outward = pressed < 0 || t - pressed < out;
            input.jumpHeld = pressed >= 0 && t - pressed < 0.5;
            s.yaw = (outward ? -side : side) * yaw;
            if (pressed >= 0) input.strafe = outward ? side : -side;
          }, through, 3);
          if (ok) around++;
        }
      }
    }
  }
  check(`${name} duct: cannot be swung around over the roof edge`, around === 0, `${around} ways`);
}

// ------------------------------------------------ random play
{
  let seed = 1;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const spawns = [level.start.pos, ...level.checkpoints.map((c) => c.spawn)];
  let inside = 0;
  for (let episode = 0; episode < 350; episode++) {
    const [x, y, z] = spawns[episode % spawns.length];
    const sim = new Simulation(level);
    sim.player.reset(x + (random() - 0.5) * 6, y, z, 0);
    const s = sim.player.state;
    let next = 0;
    let held = idleInput();
    let yaw = 0;
    for (let k = 0; k < 15 / FIXED_DT; k++) {
      const t = k * FIXED_DT;
      const input = { ...held, jumpPressed: false, slidePressed: false, interactPressed: false };
      if (t >= next) {
        next = t + 0.05 + random() * 0.5;
        yaw = (random() - 0.5) * (random() < 0.85 ? 0.8 : 6);
        held = {
          ...idleInput(),
          forward: random() < 0.85 ? 1 : -1,
          strafe: random() < 0.7 ? 0 : random() < 0.5 ? 1 : -1,
          sprint: random() < 0.85,
          jumpHeld: random() < 0.35,
          slideHeld: random() < 0.2,
        };
        Object.assign(input, held, { jumpPressed: held.jumpHeld, slidePressed: held.slideHeld, interactPressed: random() < 0.15 });
      }
      s.yaw = yaw;
      sim.step(input);
      if (sim.events.splice(0).some((e) => e.type === 'respawn')) break;
      if (!sim.world.isFree(s.pos.x, s.pos.y + 0.002, s.pos.z, 0.34, s.height - 0.004)) {
        inside++;
        break;
      }
    }
  }
  check('random play never puts the body inside geometry', inside === 0, `${inside} episodes`);
}

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
