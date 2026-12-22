/**
 * Measures what the player can actually do, from the real simulation, and prints the
 * numbers as a table: the level is designed against these, not against formulas.
 *
 * Conventions used below
 * - "jump length": distance the body centre travels between take-off and touchdown.
 * - "max gap": widest edge-to-edge gap that is still crossed when the jump key is pressed
 *   with the body centre on the take-off edge (a clean, slightly early jump; found by
 *   widening the gap in 5 cm steps). "bare" = ledge recovery switched off, i.e. the feet
 *   land on the far roof; "with mantle" = the automatic mantle may pull the player up.
 */
import { describe, expect, it } from 'vitest';
import type { PlayerConfig } from '../../src/player/PlayerConfig';
import type { ColliderSpec } from '../../src/world/types';
import type { Keys } from '../support/TestWorld';
import { box, Sim, slab } from '../support/TestWorld';

type Pace = 'run' | 'sprint' | 'flow';

const PACE_SPEED: Record<Pace, number> = { run: 6, sprint: 9, flow: 10.5 };
const FLAT = [slab(-300, -300, 300, 300)];
const NO_MANTLE: Partial<PlayerConfig> = { mantleReach: 0 };
const GAP_STEP = 0.05;

function keysFor(pace: Pace): Keys {
  return { moveZ: 1, sprint: pace !== 'run' };
}

/** A player already moving toward -Z at the given pace, `runUp` metres before z = 0. */
function moving(parts: ColliderSpec[], pace: Pace, config: Partial<PlayerConfig> = {}, x = 0, runUp = 1.2): Sim {
  const sim = new Sim(parts, { config, spawn: { x, z: runUp } });
  sim.state.velocity.set(0, 0, -PACE_SPEED[pace]);
  sim.state.flow = pace === 'flow' ? 1 : 0;
  return sim;
}

/** Roof A ends at z = 0; roof B starts `gap` further on, `rise` higher; a pit in between. */
function roofs(gap: number, rise: number): ColliderSpec[] {
  return [
    slab(-6, 0, 6, 30, 0, 6),
    box(-6, rise - 12, -gap - 60, 6, rise, -gap),
    slab(-300, -300, 300, 300, -40, 2),
  ];
}

/**
 * Sprints off roof A and jumps. `coyoteDelay` < 0 presses jump with the centre on the edge;
 * otherwise the press comes that many seconds after the feet have left the roof.
 */
function crossesGap(gap: number, rise: number, pace: Pace, config: Partial<PlayerConfig>, coyoteDelay = -1): boolean {
  const sim = moving(roofs(gap, rise), pace, config);
  const keys = keysFor(pace);
  if (coyoteDelay < 0) {
    sim.runUntil((s) => s.state.position.z <= 0, keys, 2);
  } else {
    sim.runUntil((s) => !s.state.grounded, keys, 2);
    sim.run(coyoteDelay, keys);
  }
  sim.step({ ...keys, jump: true });
  if (sim.count('jump') !== 1) return false;
  sim.runUntil((s) => (s.state.grounded && s.state.mode === 'ground') || s.state.position.y < -20, { ...keys, jump: true }, 6);
  // Landed on the far roof: any part of the body over it counts.
  return sim.state.grounded && sim.state.position.y === rise && sim.state.position.z < -gap + sim.config.radius;
}

/** Widest gap (to GAP_STEP) for which `crosses` holds, scanning upward from `from`. */
function widest(from: number, to: number, crosses: (gap: number) => boolean): number {
  let best = NaN;
  for (let gap = from; gap <= to + 1e-9; gap += GAP_STEP) {
    if (!crosses(gap)) break;
    best = gap;
  }
  return Math.round(best * 100) / 100;
}

/** The same by bisection (for expensive scans): assumes everything up to the answer is crossable. */
function widestBisect(from: number, to: number, crosses: (gap: number) => boolean): number {
  if (!crosses(from)) return NaN;
  let low = Math.round(from / GAP_STEP);
  let high = Math.round(to / GAP_STEP);
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (crosses(middle * GAP_STEP)) low = middle;
    else high = middle;
  }
  return Math.round(low * GAP_STEP * 100) / 100;
}

/**
 * The most a jump can possibly cover: full flow, a slide started `slideLead` seconds before
 * the edge for its speed boost, and the jump pressed `coyoteDelay` seconds after sliding off.
 */
function crossesGapSlideJump(gap: number, slideLead: number, coyoteDelay: number): boolean {
  const sim = moving(roofs(gap, 0), 'flow', {}, 0, 6);
  const keys = keysFor('flow');
  const edgeLead = slideLead * PACE_SPEED.flow - sim.config.radius;
  sim.runUntil((s) => s.state.position.z <= edgeLead, keys, 2);
  sim.runUntil((s) => !s.state.grounded, { ...keys, slide: true }, 2);
  sim.run(coyoteDelay, { ...keys, slide: true });
  sim.step({ ...keys, jump: true });
  if (sim.count('jump') !== 1) return false;
  sim.runUntil((s) => (s.state.grounded && s.state.mode === 'ground') || s.state.position.y < -20, { ...keys, jump: true }, 6);
  return sim.state.grounded && sim.state.position.y === 0 && sim.state.position.z < -gap + sim.config.radius;
}

function maxGap(rise: number, pace: Pace, config: Partial<PlayerConfig> = {}): number {
  return widest(1, 14, (gap) => crossesGap(gap, rise, pace, config));
}

/** Jump length on the flat: centre travel between take-off and touchdown, and the air time. */
function flatJump(pace: Pace): { length: number; airTime: number; apex: number } {
  const sim = moving(FLAT, pace);
  const keys = keysFor(pace);
  sim.run(0.1, keys);
  const startZ = sim.state.position.z;
  const startTime = sim.time;
  let apex = 0;
  sim.step({ ...keys, jump: true });
  sim.runUntil((s) => s.state.grounded, { ...keys, jump: true }, 3, () => {
    apex = Math.max(apex, sim.state.position.y);
  });
  return { length: startZ - sim.state.position.z, airTime: sim.time - startTime + sim.config.fixedDt, apex };
}

function timeToSpeed(speed: number, keys: Keys): { time: number; distance: number } {
  const sim = new Sim(FLAT);
  sim.runUntil((s) => s.speed >= speed - 1e-9, keys, 10);
  return { time: sim.time, distance: -sim.state.position.z };
}

/** A long wall on the player's right beside a pit; with `gap` > 0 a far roof at the same height. */
function wallWorld(gap: number): ColliderSpec[] {
  const parts = [slab(-6, 0, 6, 30, 0, 6), box(1.0, -10, -200, 1.6, 12, 3), slab(-300, -300, 300, 300, -40, 2)];
  if (gap > 0) parts.push(box(-6, -12, -gap - 60, 6, 0, -gap));
  return parts;
}

interface WallRunMeasure {
  /** Distance along the wall between the take-off edge and the point where the feet are back at take-off height. */
  total: number;
  /** Distance covered while actually on the wall. */
  onWall: number;
  duration: number;
  /** Highest point of the feet above the take-off roof. */
  peak: number;
  /** How far from the wall face the body centre is when the feet are back at take-off height. */
  lateral: number;
}

/**
 * Sprint jump from the roof edge into a wall run. `wallJumpAt` < 0: stay on the wall until
 * the run ends; otherwise wall-jump after that many seconds on the wall.
 */
function wallRun(pace: Pace, wallJumpAt: number): WallRunMeasure {
  const sim = moving(wallWorld(0), pace, {}, 0.5);
  const keys = keysFor(pace);
  sim.runUntil((s) => s.state.position.z <= 0, keys, 2);
  sim.step({ ...keys, jump: true });
  sim.runUntil((s) => s.state.mode === 'wallrun', { ...keys, jump: true }, 1);
  const startZ = sim.state.position.z;
  const startTime = sim.time;
  let endZ = startZ;
  let endTime = startTime;
  let peak = 0;
  let jumped = false;
  let previousY = sim.state.position.y;
  let previousZ = sim.state.position.z;
  let previousX = sim.state.position.x;
  let total = NaN;
  let lateral = NaN;
  sim.runUntil(
    // The flat arc can bring the feet back to take-off height before the run is over: see both.
    () => !Number.isNaN(total) && sim.state.mode !== 'wallrun',
    (s) => {
      const wantJump = !jumped && wallJumpAt >= 0 && s.state.mode === 'wallrun' && s.state.modeTime >= wallJumpAt;
      if (wantJump) jumped = true;
      return { ...keys, jump: wantJump };
    },
    8,
    () => {
      const position = sim.state.position;
      peak = Math.max(peak, position.y);
      if (sim.state.mode === 'wallrun') {
        endZ = position.z;
        endTime = sim.time;
      }
      if (Number.isNaN(total) && position.y <= 0 && previousY > 0) {
        // Interpolate to the moment the feet pass take-off height.
        const t = previousY / (previousY - position.y);
        total = -(previousZ + (position.z - previousZ) * t);
        lateral = 1.0 - (previousX + (position.x - previousX) * t);
      }
      previousY = position.y;
      previousZ = position.z;
      previousX = position.x;
    },
  );
  return { total, onWall: startZ - endZ, duration: endTime - startTime, peak, lateral };
}

/** Highest platform (to 5 cm) the player gets onto with a jump, trying several take-off distances. */
function maxLedge(pace: Pace | 'standing', config: Partial<PlayerConfig>): number {
  const reached = (height: number): boolean => {
    const parts = [slab(-300, -300, 300, 300), box(-60, 0, -70, 60, height, -10)];
    if (pace === 'standing') {
      const sim = new Sim(parts, { config, spawn: { z: -9.69 } });
      sim.run(2, { moveZ: 1, jump: true });
      return sim.state.grounded && sim.state.position.y === height;
    }
    for (let takeOff = 0.6; takeOff <= 4.2; takeOff += 0.3) {
      const sim = new Sim(parts, { config, spawn: { z: -9.7 + takeOff + 1.2 } });
      sim.state.velocity.set(0, 0, -PACE_SPEED[pace]);
      sim.state.flow = pace === 'flow' ? 1 : 0;
      const keys = keysFor(pace);
      sim.runUntil((s) => s.state.position.z <= -9.7 + takeOff, keys, 2);
      sim.run(2, { ...keys, jump: true });
      if (sim.state.grounded && sim.state.position.y === height) return true;
    }
    return false;
  };
  return widest(0.5, 5, reached);
}

const f2 = (value: number): string => value.toFixed(2);

describe('metrics', () => {
  it('prints the movement metrics measured from the simulation', () => {
    const run = timeToSpeed(6, { moveZ: 1 });
    const sprint = timeToSpeed(9, { moveZ: 1, sprint: true });
    const flow = timeToSpeed(10.5, { moveZ: 1, sprint: true });

    const stop = (pace: Pace): { time: number; distance: number } => {
      const sim = moving(FLAT, pace);
      sim.run(0.2, keysFor(pace));
      const z = sim.state.position.z;
      const t = sim.time;
      sim.runUntil((s) => s.speed === 0, {}, 3);
      return { time: sim.time - t, distance: z - sim.state.position.z };
    };
    const stopRun = stop('run');
    const stopSprint = stop('sprint');

    const jumpRun = flatJump('run');
    const jumpSprint = flatJump('sprint');
    const jumpFlow = flatJump('flow');

    const gapRun = maxGap(0, 'run', NO_MANTLE);
    const gapSprint = maxGap(0, 'sprint', NO_MANTLE);
    const gapFlow = maxGap(0, 'flow', NO_MANTLE);
    const gapRunMantle = maxGap(0, 'run');
    const gapSprintMantle = maxGap(0, 'sprint');
    const gapFlowMantle = maxGap(0, 'flow');
    const dropSprint = maxGap(-2, 'sprint', NO_MANTLE);
    const dropSprintMantle = maxGap(-2, 'sprint');
    const dropRun = maxGap(-2, 'run', NO_MANTLE);
    const riseSprint = maxGap(1, 'sprint', NO_MANTLE);
    const riseSprintMantle = maxGap(1, 'sprint');
    const riseRun = maxGap(1, 'run', NO_MANTLE);
    const riseRunMantle = maxGap(1, 'run');

    // The absolute limit of a jump: full flow, latest possible coyote jump, ledge recovery.
    let gapLimit = 0;
    for (let tick = 0; tick < 16; tick++) {
      // (Past the coyote window the jump is refused and nothing is crossed at all.)
      const limit = widest(4, 16, (gap) => crossesGap(gap, 0, 'flow', {}, tick / 120));
      if (limit > gapLimit) gapLimit = limit;
    }

    // ...and with a slide into the edge on top of that (the boost carries into the jump).
    let slideJumpLimit = 0;
    for (const slideLead of [0.05, 0.15, 0.3, 0.5]) {
      for (let tick = 0; tick < 15; tick += 2) {
        const limit = widestBisect(6, 20, (gap) => crossesGapSlideJump(gap, slideLead, tick / 120));
        if (limit > slideJumpLimit) slideJumpLimit = limit;
      }
    }

    // Jump length with a 2 m drop, as centre travel.
    const dropLength = (pace: Pace): number => {
      const sim = moving([slab(-6, 0, 6, 30, 0, 1), slab(-300, -300, 300, 300, -2, 2)], pace);
      const keys = keysFor(pace);
      sim.runUntil((s) => s.state.position.z <= 0, keys, 2);
      const z = sim.state.position.z;
      sim.step({ ...keys, jump: true });
      sim.runUntil((s) => s.state.grounded, { ...keys, jump: true }, 3);
      return z - sim.state.position.z;
    };

    // Slide from a sprint, key held until the slide ends by itself.
    const slide = (pace: Pace): { distance: number; time: number; exitSpeed: number } => {
      const sim = moving(FLAT, pace);
      const keys = keysFor(pace);
      sim.run(0.1, keys);
      const z = sim.state.position.z;
      const t = sim.time;
      sim.step({ ...keys, slide: true });
      sim.runUntil((s) => s.state.mode !== 'slide', { ...keys, slide: true }, 6);
      return { distance: z - sim.state.position.z, time: sim.time - t, exitSpeed: sim.speed };
    };
    const slideSprint = slide('sprint');
    const slideFlow = slide('flow');
    const slideRun = slide('run');

    const wallSprint = wallRun('sprint', -1);
    const wallFlow = wallRun('flow', -1);
    const wallJumpLate = wallRun('sprint', 1.6);
    const wallJumpMid = wallRun('sprint', 0.85);
    const wallJumpEarly = wallRun('sprint', 0.5);
    const wallGap = widest(8, 30, (gap) => {
      const sim = moving(wallWorld(gap), 'sprint', {}, 0.5);
      const keys = keysFor('sprint');
      sim.runUntil((s) => s.state.position.z <= 0, keys, 2);
      sim.step({ ...keys, jump: true });
      sim.runUntil((s) => s.state.grounded || s.state.position.y < -20, { ...keys, jump: true }, 8);
      return sim.state.grounded && sim.state.position.y === 0 && sim.state.position.z < -gap + sim.config.radius;
    });

    const ledgePlainStanding = maxLedge('standing', NO_MANTLE);
    const ledgeStanding = maxLedge('standing', {});
    const ledgeSprint = maxLedge('sprint', {});

    // Vault over the reference obstacle (1.0 m high, 0.8 m deep) at a sprint.
    const vault = new Sim([FLAT[0], box(-30, 0, -10.8, 30, 1.0, -10)], { spawn: { z: -7 } });
    vault.state.velocity.set(0, 0, -9);
    vault.runUntil((s) => s.state.position.z <= -8.6, keysFor('sprint'), 2);
    const vaultEntry = vault.speed;
    vault.step({ ...keysFor('sprint'), interact: true });
    const vaultDuration = vault.eventsOf('vaultStart')[0].duration;
    vault.runUntil((s) => s.state.mode !== 'vault', keysFor('sprint'), 2);
    const vaultExit = vault.speed;

    const rows: [string, string][] = [
      ['time to run speed (6.0 m/s)', `${f2(run.time)} s over ${f2(run.distance)} m`],
      ['time to sprint speed (9.0 m/s)', `${f2(sprint.time)} s over ${f2(sprint.distance)} m`],
      ['time to full-flow speed (10.5 m/s)', `${f2(flow.time)} s over ${f2(flow.distance)} m`],
      ['stop from run / sprint', `${f2(stopRun.distance)} m in ${f2(stopRun.time)} s / ${f2(stopSprint.distance)} m in ${f2(stopSprint.time)} s`],
      ['jump apex / air time (flat)', `${f2(jumpSprint.apex)} m / ${f2(jumpSprint.airTime)} s`],
      ['flat jump length run / sprint / flow', `${f2(jumpRun.length)} / ${f2(jumpSprint.length)} / ${f2(jumpFlow.length)} m`],
      ['max gap, same height, bare: run / sprint / flow', `${f2(gapRun)} / ${f2(gapSprint)} / ${f2(gapFlow)} m`],
      ['max gap, same height, with mantle: run / sprint / flow', `${f2(gapRunMantle)} / ${f2(gapSprintMantle)} / ${f2(gapFlowMantle)} m`],
      ['absolute jump limit (flow + coyote + mantle)', `${f2(gapLimit)} m`],
      ['...with a slide boost into the jump as well', `${f2(slideJumpLimit)} m`],
      ['jump length with a 2 m drop: run / sprint / flow', `${f2(dropLength('run'))} / ${f2(dropLength('sprint'))} / ${f2(dropLength('flow'))} m`],
      ['max gap onto a roof 2 m lower: run / sprint (bare), sprint (mantle)', `${f2(dropRun)} / ${f2(dropSprint)} m, ${f2(dropSprintMantle)} m`],
      ['max gap onto a roof 1 m higher: run / sprint (bare)', `${f2(riseRun)} / ${f2(riseSprint)} m`],
      ['max gap onto a roof 1 m higher: run / sprint (mantle)', `${f2(riseRunMantle)} / ${f2(riseSprintMantle)} m`],
      ['slide from sprint: distance / time / exit speed', `${f2(slideSprint.distance)} m / ${f2(slideSprint.time)} s / ${f2(slideSprint.exitSpeed)} m/s`],
      ['slide from full flow / from run: distance', `${f2(slideFlow.distance)} m / ${f2(slideRun.distance)} m`],
      ['wall run (sprint): on-wall distance / time / peak', `${f2(wallSprint.onWall)} m / ${f2(wallSprint.duration)} s / +${f2(wallSprint.peak)} m`],
      ['wall run (sprint): edge to back at take-off height', `${f2(wallSprint.total)} m`],
      ['wall run (flow): on-wall distance / total', `${f2(wallFlow.onWall)} m / ${f2(wallFlow.total)} m`],
      ['max gap crossed by a wall run alone (sprint)', `${f2(wallGap)} m`],
      ['wall run + wall jump at 1.6 s: total / lateral / peak', `${f2(wallJumpLate.total)} m / ${f2(wallJumpLate.lateral)} m / +${f2(wallJumpLate.peak)} m`],
      ['wall run + wall jump at 0.85 s: total / lateral / peak', `${f2(wallJumpMid.total)} m / ${f2(wallJumpMid.lateral)} m / +${f2(wallJumpMid.peak)} m`],
      ['wall run + wall jump at 0.5 s (the earliest): total / lateral / peak', `${f2(wallJumpEarly.total)} m / ${f2(wallJumpEarly.lateral)} m / +${f2(wallJumpEarly.peak)} m`],
      ['highest ledge, standing jump, no mantle', `${f2(ledgePlainStanding)} m`],
      ['highest ledge, jump + mantle: standing / sprint', `${f2(ledgeStanding)} m / ${f2(ledgeSprint)} m`],
      ['vault 1.0 x 0.8 m box at sprint: time / speed in -> out', `${f2(vaultDuration)} s / ${f2(vaultEntry)} -> ${f2(vaultExit)} m/s`],
    ];
    const width = Math.max(...rows.map(([label]) => label.length));
    console.log(
      ['', 'METRICS (measured from the simulation, 120 Hz)', ...rows.map(([label, value]) => `  ${label.padEnd(width)}  ${value}`), ''].join('\n'),
    );

    // The table is only worth printing if the numbers are sane.
    expect(run.time).toBeLessThan(0.25);
    expect(sprint.time).toBeLessThan(0.6);
    expect(jumpSprint.apex).toBeCloseTo(1.357, 2);
    expect(jumpSprint.length).toBeGreaterThan(5.6);
    expect(jumpSprint.length).toBeLessThan(6.2);
    expect(jumpRun.length).toBeLessThan(jumpSprint.length);
    expect(jumpFlow.length).toBeGreaterThan(jumpSprint.length);
    expect(gapSprint).toBeGreaterThan(jumpSprint.length);
    expect(gapSprintMantle).toBeGreaterThan(gapSprint + 0.5);
    expect(dropSprint).toBeGreaterThan(gapSprint);
    expect(riseSprint).toBeLessThan(gapSprint);
    expect(slideSprint.distance).toBeGreaterThan(9);
    expect(slideSprint.distance).toBeLessThan(13);
    expect(wallSprint.duration).toBeCloseTo(1.7, 1);
    expect(wallSprint.onWall).toBeGreaterThan(13);
    // The run is a flat, athletic arc: about a metre above the take-off roof at its highest.
    expect(wallSprint.peak).toBeGreaterThan(1.0);
    expect(wallSprint.peak).toBeLessThan(1.3);
    // A wall run must reach clearly further than any jump can, or it would not be needed.
    expect(wallGap).toBeGreaterThan(gapLimit + 2);
    expect(wallGap).toBeGreaterThan(slideJumpLimit + 2);
    expect(slideJumpLimit).toBeGreaterThanOrEqual(gapLimit);
    expect(wallJumpLate.total).toBeGreaterThan(wallSprint.total);
    expect(wallJumpMid.lateral).toBeGreaterThan(2);
    expect(ledgePlainStanding).toBeLessThan(1.8);
    expect(ledgeStanding).toBeGreaterThan(3);
    expect(ledgeStanding).toBeLessThan(3.6);
    expect(vaultExit).toBeGreaterThanOrEqual(vaultEntry * 0.9);
  });
});
