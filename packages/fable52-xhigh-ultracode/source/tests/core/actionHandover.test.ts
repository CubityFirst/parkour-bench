/**
 * A vault or a mantle plays back a scripted path whose duration is not a whole number of
 * ticks. The tick in which the path ends must spend what is left of it moving on: otherwise
 * the player covers only a fraction of a tick's way in it, and every vault ends in a hitch
 * of up to one tick (seen in the view as one frame at half speed).
 *
 * The path must also arrive at the speed the run then takes over with. The step onto a ledge
 * used to end at 6..10 m/s whatever came after it (3.6..5.9 m/s): the speed fell by up to
 * 5 m/s within one tick, a lurch at the top of every climb.
 */
import { describe, expect, it } from 'vitest';
import type { ColliderSpec } from '../../src/world/types';
import type { Keys } from '../support/TestWorld';
import { box, Sim, slab } from '../support/TestWorld';

const FLOOR = slab(-200, -200, 200, 200);
const SPRINT: Keys = { moveZ: 1, sprint: true };

interface Handover {
  /** Metres travelled horizontally in the tick before the move ended, the tick it ended in and the tick after. */
  before: number;
  ending: number;
  after: number;
  /** The share of its last tick the scripted path still needed. */
  pathShare: number;
}

/** Plays the vault or mantle that `sim` has just started to its end and measures the ticks around it. */
function measureHandover(sim: Sim, endEvent: 'vaultEnd' | 'mantleEnd', duration: number, keys: Keys = SPRINT): Handover {
  const state = sim.state;
  const travel: number[] = [];
  let endTick = -1;
  for (let i = 0; i < 240 && (endTick < 0 || travel.length < endTick + 2); i++) {
    sim.step(keys);
    travel.push(Math.hypot(state.position.x - state.prevPosition.x, state.position.z - state.prevPosition.z));
    if (endTick < 0 && sim.count(endEvent) > 0) endTick = travel.length - 1;
  }
  expect(endTick).toBeGreaterThan(1);
  // The tick that raised the start event already played one tick of the path.
  const pathShare = duration / sim.config.fixedDt - 1 - endTick;
  expect(pathShare).toBeGreaterThan(0);
  expect(pathShare).toBeLessThanOrEqual(1 + 1e-9);
  return { before: travel[endTick - 1], ending: travel[endTick], after: travel[endTick + 1], pathShare };
}

describe('the tick in which a scripted move ends', () => {
  it('carries a vault over into the run without losing part of a tick', () => {
    const shares: number[] = [];
    // Obstacles of different depths give paths of different lengths, and so every kind of remainder.
    for (let depth = 0.6; depth <= 0.9; depth += 0.013) {
      const obstacle: ColliderSpec = box(-30, 0, -10 - depth, 30, 1.0, -10);
      const sim = new Sim([FLOOR, obstacle]);
      sim.runUntil((s) => s.state.position.z <= -8.6, SPRINT, 5);
      sim.step({ ...SPRINT, interact: true });
      expect(sim.state.mode).toBe('vault');
      const start = sim.eventsOf('vaultStart')[0];
      const handover = measureHandover(sim, 'vaultEnd', start.duration);
      shares.push(handover.pathShare);

      const slowestNeighbour = Math.min(handover.before, handover.after);
      const fastestNeighbour = Math.max(handover.before, handover.after);
      expect(handover.ending).toBeGreaterThan(slowestNeighbour * 0.97);
      expect(handover.ending).toBeLessThan(fastestNeighbour * 1.03);
      expect(sim.state.mode).toBe('ground');
      expect(sim.penetration()).toBe(0);
    }
    // The sweep really contained moves that ended early in their last tick.
    expect(Math.min(...shares)).toBeLessThan(0.35);
    expect(Math.max(...shares)).toBeGreaterThan(0.65);
  });

  it('carries a climb over into the run the same way', () => {
    const ledge: ColliderSpec = box(-30, 0, -40, 30, 2.2, -10);
    const shares: number[] = [];
    for (let takeoff = -6.9; takeoff >= -7.6; takeoff -= 0.05) {
      const sim = new Sim([FLOOR, ledge]);
      sim.runUntil((s) => s.state.position.z <= takeoff, SPRINT, 5);
      sim.step({ ...SPRINT, jump: true });
      const climbing = sim.runUntil((s) => s.state.mode === 'mantle', { ...SPRINT, jump: true }, 2);
      expect(climbing).toBe(true);
      const start = sim.eventsOf('mantleStart')[0];
      const handover = measureHandover(sim, 'mantleEnd', start.duration);
      shares.push(handover.pathShare);

      const slowestNeighbour = Math.min(handover.before, handover.after);
      const fastestNeighbour = Math.max(handover.before, handover.after);
      expect(handover.ending).toBeGreaterThan(slowestNeighbour * 0.97);
      expect(handover.ending).toBeLessThan(fastestNeighbour * 1.03);
      expect(sim.state.mode).toBe('ground');
      expect(sim.state.position.y).toBe(2.2);
      expect(sim.penetration()).toBe(0);
    }
    expect(Math.min(...shares)).toBeLessThan(0.35);
    expect(Math.max(...shares)).toBeGreaterThan(0.65);
  });
});

describe('the speed a climb is handed over with', () => {
  const RUN: Keys = { moveZ: 1 };

  interface Climb {
    keys: Keys;
    /** Where the jump (or the interact key) is pressed; nearer the wall than 1 m the player starts there, standing. */
    takeoff: number;
    interact?: boolean;
  }

  const CLIMBS: Climb[] = [
    ...[-6.6, -7.0, -7.4, -7.8, -8.2].map((takeoff) => ({ keys: SPRINT, takeoff })),
    { keys: RUN, takeoff: -8.4 },
    { keys: RUN, takeoff: -9.69 },
    { keys: RUN, takeoff: -9.5, interact: true },
  ];

  /** Brings the player to the ledge as `climb` says. False when that does not end in a climb. */
  function startClimb(sim: Sim, climb: Climb): boolean {
    if (climb.takeoff > -9) sim.runUntil((s) => s.state.position.z <= climb.takeoff, climb.keys, 5);
    sim.step({ ...climb.keys, jump: !climb.interact, interact: climb.interact });
    // The interact key starts the climb in the tick it is pressed in; a jump has to rise to the ledge first.
    if (sim.state.mode === 'mantle') return true;
    return sim.runUntil((s) => s.state.mode === 'mantle', { ...climb.keys, jump: !climb.interact }, 1.5);
  }

  it('is the speed the step onto the ledge arrives with, from every approach', () => {
    let climbs = 0;
    let slowest = Infinity;
    let fastest = 0;
    for (const height of [1.6, 2.0, 2.2, 2.4, 2.8]) {
      for (const climb of CLIMBS) {
        const standing = climb.takeoff <= -9;
        const sim = new Sim([FLOOR, box(-30, 0, -40, 30, height, -10)], standing ? { spawn: { z: climb.takeoff } } : {});
        // Not every ledge is climbed from everywhere: a low one is cleared by the jump, a high one is out of reach.
        if (!startClimb(sim, climb)) continue;
        climbs++;
        const start = sim.eventsOf('mantleStart')[0];
        const handover = measureHandover(sim, 'mantleEnd', start.duration, climb.keys);
        expect(sim.state.mode).toBe('ground');

        // Twice what the legs themselves change the speed by in a tick: anything above that is a jolt.
        const dt = sim.config.fixedDt;
        const smooth = 2 * sim.config.groundAccel * dt;
        const label = `${height} m ledge, from ${climb.takeoff}`;
        expect(Math.abs(handover.ending - handover.before) / dt, label).toBeLessThan(smooth);
        expect(Math.abs(handover.after - handover.ending) / dt, label).toBeLessThan(smooth);
        slowest = Math.min(slowest, handover.after / dt);
        fastest = Math.max(fastest, handover.after / dt);
      }
    }
    expect(climbs).toBeGreaterThanOrEqual(30);
    // The sweep held climbs that leave at the minimum speed and climbs that keep a share of a sprint.
    expect(slowest).toBeLessThan(4);
    expect(fastest).toBeGreaterThan(5.5);
  });

  it('never has the step onto the ledge start backwards to reach a fast exit', () => {
    // With a tuning that leaves a climb faster than the step can get to from rest in the time
    // it has, the step starts later instead of swinging back first to take a run-up.
    const sim = new Sim([FLOOR, box(-30, 0, -40, 30, 2.0, -10)], { config: { mantleExitSpeed: 14 }, spawn: { z: -9.69 } });
    expect(startClimb(sim, { keys: RUN, takeoff: -9.69 })).toBe(true);
    const state = sim.state;
    const dt = sim.config.fixedDt;
    let lastPathSpeed = 0;
    while (state.mode === 'mantle') {
      sim.step(RUN);
      expect(state.position.z).toBeLessThanOrEqual(state.prevPosition.z);
      if (state.mode === 'mantle') lastPathSpeed = (state.prevPosition.z - state.position.z) / dt;
    }
    expect(sim.count('mantleEnd')).toBe(1);
    expect(state.position.y).toBe(2.0);
    // Still arriving at the exit speed (the last whole tick of the path is a little short of it).
    expect(lastPathSpeed).toBeGreaterThan(14 * 0.7);
    expect(lastPathSpeed).toBeLessThanOrEqual(14);
    expect(-state.velocity.z).toBeCloseTo(14, 0);
  });
});
