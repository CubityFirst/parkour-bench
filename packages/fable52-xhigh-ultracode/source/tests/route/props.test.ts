/**
 * What looks solid is solid, on the real controller in the real level: the slim things a box
 * test passes over (mast poles, pipes on stands) stop a body that walks, runs or sprints at them.
 */
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import { buildLevel } from '../../src/world/Level';
import type { Part } from '../../src/world/types';
import { canStandAt, collectSolids, floorAtPoint } from '../level/levelGeometry';
import { worldOf } from '../support/RoutePilot';
import type { Keys } from '../support/TestWorld';
import { Sim } from '../support/TestWorld';

const level = buildLevel();
const solids = collectSolids(level);
const world = worldOf(level);

const GAITS: Array<[string, Keys]> = [
  ['walking', { moveZ: 0.5 }],
  ['running', { moveZ: 1 }],
  ['sprinting', { moveZ: 1, sprint: true }],
];
const DIRECTIONS = [
  { x: 1, z: 0 },
  { x: -1, z: 0 },
  { x: 0, z: 1 },
  { x: 0, z: -1 },
];
/** How far from the prop an approach starts. */
const RUN_UP = 2.5;

/** The roof surface a prop stands on: the walkable collider top under a point just beside it. */
function roofUnder(x: number, z: number, below: number): number | null {
  return floorAtPoint(solids, x, z, below);
}

/** Upright poles: the masts. */
const poles = level.parts.filter((part) => part.shape === 'cylinder' && !part.rotX && !part.rotZ && part.sx < 0.2 && part.sy > 3);
/** Pipes lying on stands. */
const pipes = level.parts.filter((part) => part.shape === 'cylinder' && (part.rotX || part.rotZ) && part.sx > 0.08 && part.sy > 2);

/** The roof a pipe lies on. */
function floorOf(pipe: Part): number {
  const alongX = Boolean(pipe.rotZ);
  const floorY = roofUnder(pipe.x + (alongX ? 0 : 1), pipe.z + (alongX ? 1 : 0), pipe.y) ?? roofUnder(pipe.x - (alongX ? 0 : 1), pipe.z - (alongX ? 1 : 0), pipe.y);
  if (floorY === null) throw new Error(`no roof under the pipe ${JSON.stringify(pipe)}`);
  return floorY;
}

/** Height of a pipe's crown above its roof. */
function crownOf(pipe: Part): number {
  return pipe.y + pipe.sx / 2 - floorOf(pipe);
}

/** A pipe a stride steps over, and the kind that has to be hopped. */
const lowPipes = pipes.filter((pipe) => crownOf(pipe) <= PLAYER.stepHeight);
const raisedPipes = pipes.filter((pipe) => crownOf(pipe) > PLAYER.stepHeight);

function yawAlong(direction: { x: number; z: number }): number {
  return Math.atan2(-direction.x, -direction.z);
}

/**
 * Heads at the point (x, z) from `RUN_UP` metres away along `direction` for two seconds and returns
 * how far past the point the body's centre got (negative: stopped short of it).
 */
function advancePast(x: number, z: number, floorY: number, direction: { x: number; z: number }, keys: Keys): number | null {
  const startX = x - direction.x * RUN_UP;
  const startZ = z - direction.z * RUN_UP;
  // Only approaches over open roof count: a pole in a corner cannot be run at from the parapet side.
  // (The last stretch is left out: a mast's own foot is in it.)
  for (let back = 0.75; back <= RUN_UP; back += 0.25) {
    if (!canStandAt(solids, x - direction.x * back, floorY, z - direction.z * back)) return null;
  }
  const sim = new Sim(world, { spawn: { x: startX, y: floorY, z: startZ, yaw: yawAlong(direction) } });
  let furthest = -Infinity;
  sim.run(2, keys, (s) => {
    const along = (s.state.position.x - x) * direction.x + (s.state.position.z - z) * direction.z;
    furthest = Math.max(furthest, along);
  });
  return furthest;
}

describe('props: slim things are solid', () => {
  it('finds the masts and the pipes of the level', () => {
    expect(poles.length).toBeGreaterThanOrEqual(3);
    expect(pipes.length).toBeGreaterThanOrEqual(2);
  });

  it.each(GAITS)('stops a body at every mast pole, %s', (_name, keys) => {
    let approaches = 0;
    for (const pole of poles) {
      const floorY = roofUnder(pole.x + 1, pole.z, pole.y) ?? roofUnder(pole.x - 1, pole.z, pole.y);
      expect(floorY, JSON.stringify(pole)).not.toBeNull();
      if (floorY === null) continue;
      for (const direction of DIRECTIONS) {
        const furthest = advancePast(pole.x, pole.z, floorY, direction, keys);
        if (furthest === null) continue;
        approaches++;
        // The body's centre never comes closer to the pole's axis than its own half width.
        expect(furthest, `pole at (${pole.x}, ${pole.z}) from (${-direction.x}, ${-direction.z})`).toBeLessThan(-PLAYER.radius + 0.01);
      }
    }
    expect(approaches).toBeGreaterThanOrEqual(poles.length);
  });

  it('carries its pipes either shin high or low enough to step over, the teal one low', () => {
    expect(raisedPipes.length).toBeGreaterThanOrEqual(1);
    expect(lowPipes.length).toBeGreaterThanOrEqual(1);
    for (const pipe of raisedPipes) expect(crownOf(pipe), JSON.stringify(pipe)).toBeGreaterThanOrEqual(0.45);
    // A step over a low pipe is a small one: well inside the step-up height.
    for (const pipe of lowPipes) expect(crownOf(pipe), JSON.stringify(pipe)).toBeLessThanOrEqual(PLAYER.stepHeight - 0.08);
    // The Wayline pipe lies across the run-out of a wall run: it must never be the raised kind.
    for (const pipe of pipes.filter((part) => part.mat === 'accent')) expect(lowPipes, JSON.stringify(pipe)).toContain(pipe);
  });

  it.each(GAITS)('steps over a low pipe in stride from both sides, square and slanting, %s', (_name, keys) => {
    let crossings = 0;
    for (const pipe of lowPipes) {
      const alongX = Boolean(pipe.rotZ);
      const floorY = floorOf(pipe);
      for (let share = 0.1; share < 1; share += 0.1) {
        const x = alongX ? pipe.x + (share - 0.5) * pipe.sy : pipe.x;
        const z = alongX ? pipe.z : pipe.z + (share - 0.5) * pipe.sy;
        for (const side of [-1, 1]) {
          for (const degrees of [90, 45, 20]) {
            // `degrees` off the pipe's own axis, heading across it.
            const slant = (degrees * Math.PI) / 180;
            const direction = alongX ? { x: Math.cos(slant), z: Math.sin(slant) * side } : { x: Math.sin(slant) * side, z: Math.cos(slant) };
            let open = true;
            for (let along = -RUN_UP; along <= 2.5 && open; along += 0.25) {
              if (Math.abs(along) < 0.75) continue;
              open = canStandAt(solids, x + direction.x * along, floorY, z + direction.z * along);
            }
            if (!open) continue;
            crossings++;
            const sim = new Sim(world, { spawn: { x: x - direction.x * RUN_UP, y: floorY, z: z - direction.z * RUN_UP, yaw: yawAlong(direction) } });
            const along = (): number => (sim.state.position.x - x) * direction.x + (sim.state.position.z - z) * direction.z;
            let top = floorY;
            let slowest = Infinity;
            const arrived = sim.runUntil(() => along() > 2, keys, 3, (s) => {
              top = Math.max(top, s.state.position.y);
              // Once the body is moving: it never loses its pace on the pipe.
              if (along() > -1) slowest = Math.min(slowest, Math.hypot(s.state.velocity.x, s.state.velocity.z));
            });
            const label = `pipe at (${x.toFixed(1)}, ${z.toFixed(1)}), side ${side}, ${degrees} deg`;
            expect(arrived, label).toBe(true);
            expect(sim.count('bump'), label).toBe(0);
            expect(sim.count('jump'), label).toBe(0);
            expect(top - floorY, label).toBeCloseTo(crownOf(pipe), 2);
            expect(sim.state.position.y, label).toBeCloseTo(floorY, 6);
            expect(sim.state.grounded, label).toBe(true);
            expect(slowest, label).toBeGreaterThan(2);
          }
        }
      }
    }
    expect(crossings).toBeGreaterThanOrEqual(12);
  });

  it.each(GAITS)('stops a body at every raised pipe, %s', (_name, keys) => {
    let approaches = 0;
    for (const pipe of raisedPipes) {
      const alongX = Boolean(pipe.rotZ);
      const length = pipe.sy;
      const floorY = floorOf(pipe);
      let reached = 0;
      for (let share = 0.05; share < 1; share += 0.05) {
        const x = alongX ? pipe.x + (share - 0.5) * length : pipe.x;
        const z = alongX ? pipe.z : pipe.z + (share - 0.5) * length;
        for (const direction of alongX ? [DIRECTIONS[2], DIRECTIONS[3]] : [DIRECTIONS[0], DIRECTIONS[1]]) {
          const furthest = advancePast(x, z, floorY, direction, keys);
          if (furthest === null) continue;
          reached++;
          expect(furthest, `pipe at (${x.toFixed(1)}, ${z.toFixed(1)}) from (${-direction.x}, ${-direction.z})`).toBeLessThan(-PLAYER.radius + 0.01);
        }
      }
      expect(reached, `no open approach to the pipe at (${pipe.x}, ${pipe.z})`).toBeGreaterThan(0);
      approaches += reached;
    }
    expect(approaches).toBeGreaterThanOrEqual(raisedPipes.length);
  });

  it('lets a pipe be hopped over, and never offers it as a vault or a climb', () => {
    // Wherever a pipe has open roof on both sides: run at it, jump, come down behind it.
    let hops = 0;
    for (const pipe of pipes as Part[]) {
      const alongX = Boolean(pipe.rotZ);
      const length = pipe.sy;
      const across = alongX ? [DIRECTIONS[2], DIRECTIONS[3]] : [DIRECTIONS[0], DIRECTIONS[1]];
      for (let share = 0.1; share < 1; share += 0.2) {
        const x = alongX ? pipe.x + (share - 0.5) * length : pipe.x;
        const z = alongX ? pipe.z : pipe.z + (share - 0.5) * length;
        for (const direction of across) {
          const floorY = roofUnder(x - direction.x, z - direction.z, pipe.y);
          if (floorY === null) continue;
          let open = true;
          for (let along = -RUN_UP - 1; along <= 3 && open; along += 0.25) {
            if (Math.abs(along) < 0.5) continue;
            open = canStandAt(solids, x + direction.x * along, floorY, z + direction.z * along);
          }
          if (!open) continue;
          hops++;
          const sim = new Sim(world, { spawn: { x: x - direction.x * (RUN_UP + 1), y: floorY, z: z - direction.z * (RUN_UP + 1), yaw: yawAlong(direction) } });
          const prompts = new Set<string>();
          const along = (): number => (sim.state.position.x - x) * direction.x + (sim.state.position.z - z) * direction.z;
          sim.runUntil(() => along() > -1.2, { moveZ: 1 }, 2, (s) => prompts.add(s.state.context));
          sim.runUntil((s) => s.state.grounded && along() > 0, { moveZ: 1, jump: true }, 1.5, (s) => prompts.add(s.state.context));
          const label = `pipe at (${x.toFixed(1)}, ${z.toFixed(1)}) toward (${direction.x}, ${direction.z})`;
          expect(along(), label).toBeGreaterThan(PLAYER.radius);
          expect(sim.state.position.y, label).toBeCloseTo(floorY, 6);
          expect(sim.count('bump'), label).toBe(0);
          expect([...prompts], label).toEqual(['none']);
        }
      }
    }
    expect(hops).toBeGreaterThan(0);
  });
});
