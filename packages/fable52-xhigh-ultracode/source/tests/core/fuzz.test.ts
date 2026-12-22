import { describe, expect, it } from 'vitest';
import { ColliderFlags } from '../../src/world/types';
import type { ColliderSpec } from '../../src/world/types';
import type { MoveMode } from '../../src/player/PlayerTypes';
import type { Keys } from '../support/TestWorld';
import { box, buildWorld, createRandom, Sim, slab } from '../support/TestWorld';

const ARENA = 32;
/** The body may sit this deep in a collider: scripted moves are validated with a 0.01 mm skin. */
const MAX_PENETRATION = 1e-4;

/**
 * A walled arena on a base floor (top at y = 0) filled with everything the movement code
 * has to cope with: crates to vault, blocks and stacked roofs to mantle, tall thin walls to
 * run along, low beams and long low ceilings to slide under, kerbs and stairs, raised
 * decks with gaps between them, thin posts, and boxes that overlap each other at random.
 */
function clutteredWorld(seed: number): ColliderSpec[] {
  const random = createRandom(seed);
  const range = (min: number, max: number): number => min + random() * (max - min);
  const parts: ColliderSpec[] = [
    slab(-ARENA - 4, -ARENA - 4, ARENA + 4, ARENA + 4, 0, 2),
    box(-ARENA - 1, 0, -ARENA - 1, ARENA + 1, 14, -ARENA),
    box(-ARENA - 1, 0, ARENA, ARENA + 1, 14, ARENA + 1),
    box(-ARENA - 1, 0, -ARENA, -ARENA, 14, ARENA),
    box(ARENA, 0, -ARENA, ARENA + 1, 14, ARENA),
  ];

  const cell = 5.5;
  for (let cellX = -ARENA + 1; cellX < ARENA - cell; cellX += cell) {
    for (let cellZ = -ARENA + 1; cellZ < ARENA - cell; cellZ += cell) {
      // Keep the spawn area open.
      if (Math.abs(cellX + cell / 2) < 4 && Math.abs(cellZ + cell / 2) < 4) continue;
      const x = cellX + range(0.3, cell - 0.3);
      const z = cellZ + range(0.3, cell - 0.3);
      const kind = Math.floor(random() * 11);
      const alongX = random() < 0.5;
      if (kind === 0) {
        // Crate.
        const w = range(0.5, 2.4);
        const d = range(0.5, 2.4);
        parts.push(box(x, 0, z, x + w, range(0.5, 1.3), z + d));
      } else if (kind === 1) {
        // Roof block, sometimes with a second storey set back on top.
        const w = range(2, 5);
        const d = range(2, 5);
        const h = range(1.4, 3.3);
        parts.push(box(x, 0, z, x + w, h, z + d));
        if (random() < 0.5) parts.push(box(x + 0.9, h, z + 0.9, x + w, h + range(0.6, 2.2), z + d));
      } else if (kind === 2) {
        // Tall thin wall, built from two or three segments.
        const length = range(6, 12);
        const thickness = range(0.2, 0.5);
        const cut = range(0.3, 0.7) * length;
        if (alongX) {
          parts.push(box(x, 0, z, x + cut, 7, z + thickness), box(x + cut, 0, z, x + length, 7, z + thickness));
        } else {
          parts.push(box(x, 0, z, x + thickness, 7, z + cut), box(x, 0, z + cut, x + thickness, 7, z + length));
        }
      } else if (kind === 3) {
        // Low beam to slide under.
        const bottom = range(0.95, 1.35);
        const span = range(3, 6);
        const depth = range(0.3, 1.2);
        if (alongX) parts.push(box(x, bottom, z, x + span, bottom + range(0.3, 1.5), z + depth));
        else parts.push(box(x, bottom, z, x + depth, bottom + range(0.3, 1.5), z + span));
      } else if (kind === 4) {
        // Long low ceiling on two side walls: a crawl space.
        const length = range(4, 8);
        const bottom = range(1.0, 1.5);
        if (alongX) {
          parts.push(box(x, bottom, z, x + length, bottom + 0.4, z + 2.2));
          parts.push(box(x, 0, z, x + length, bottom, z + 0.2), box(x, 0, z + 2, x + length, bottom, z + 2.2));
        } else {
          parts.push(box(x, bottom, z, x + 2.2, bottom + 0.4, z + length));
          parts.push(box(x, 0, z, x + 0.2, bottom, z + length), box(x + 2, 0, z, x + 2.2, bottom, z + length));
        }
      } else if (kind === 5) {
        // Stairs.
        const rise = range(0.15, 0.35);
        const run = range(0.3, 0.6);
        const count = 3 + Math.floor(random() * 6);
        for (let i = 0; i < count; i++) {
          if (alongX) parts.push(box(x + i * run, 0, z, x + (i + 1) * run, rise * (i + 1), z + 2.5));
          else parts.push(box(x, 0, z + i * run, x + 2.5, rise * (i + 1), z + (i + 1) * run));
        }
      } else if (kind === 6) {
        // Raised decks with a gap between them.
        const h = range(0.8, 2.6);
        const gap = range(1.5, 4);
        parts.push(box(x, h - 0.3, z, x + 2.5, h, z + 2.5));
        if (alongX) parts.push(box(x + 2.5 + gap, h - 0.3, z, x + 5 + gap, h + range(-0.5, 0.8), z + 2.5));
        else parts.push(box(x, h - 0.3, z + 2.5 + gap, x + 2.5, h + range(-0.5, 0.8), z + 5 + gap));
      } else if (kind === 7) {
        // Thin post and a railing that cannot be climbed.
        parts.push(box(x, 0, z, x + 0.15, range(1, 4), z + 0.15, ColliderFlags.NoLedge));
        parts.push(box(x + 1, 0, z, x + 1.08, 1.05, z + range(1, 3), random() < 0.5 ? ColliderFlags.NoLedge : 0));
      } else if (kind === 8) {
        // Kerb or low plinth, and a machine that cannot be run along.
        parts.push(box(x, 0, z, x + range(0.5, 3), range(0.05, 0.5), z + range(0.5, 3)));
        parts.push(box(x + 1.5, 0, z + 1.5, x + 3, range(1.6, 2.6), z + 3, ColliderFlags.NoWallRun));
      } else if (kind === 9) {
        // Two facing walls: a corridor to chain wall runs in.
        const length = range(6, 10);
        const width = range(1.4, 3.2);
        if (alongX) {
          parts.push(box(x, 0, z, x + length, 8, z + 0.3), box(x, 0, z + 0.3 + width, x + length, 8, z + 0.6 + width));
        } else {
          parts.push(box(x, 0, z, x + 0.3, 8, z + length), box(x + 0.3 + width, 0, z, x + 0.6 + width, 8, z + length));
        }
      } else {
        // Random boxes that overlap whatever is already there.
        for (let i = 0; i < 3; i++) {
          const bx = x + range(-1.5, 1.5);
          const bz = z + range(-1.5, 1.5);
          const by = random() < 0.5 ? 0 : range(0, 2.2);
          parts.push(box(bx, by, bz, bx + range(0.2, 2.5), by + range(0.1, 2.5), bz + range(0.2, 2.5)));
        }
      }
    }
  }
  return parts;
}

interface FuzzResult {
  modes: Set<MoveMode>;
  sim: Sim;
  distance: number;
}

/** Drives a player with seeded random inputs and checks the invariants after every tick. */
function fuzz(worldSeed: number, inputSeed: number, seconds: number, config = {}): FuzzResult {
  const world = buildWorld(clutteredWorld(worldSeed));
  const sim = new Sim(world, { config, spawn: { x: 0, y: 0, z: 0 } });
  const random = createRandom(inputSeed);
  const modes = new Set<MoveMode>();
  const state = sim.state;
  let keys: Keys = {};
  let hold = 0;
  let yaw = 0;
  let distance = 0;

  const ticks = Math.round(seconds / sim.config.fixedDt);
  for (let tick = 0; tick < ticks; tick++) {
    hold -= sim.config.fixedDt;
    if (hold <= 0) {
      hold = 0.04 + random() * 0.5;
      const turn = random();
      if (turn < 0.3) yaw += (random() - 0.5) * 0.8;
      else if (turn < 0.5) yaw = (Math.round(random() * 4) * Math.PI) / 2 + (random() - 0.5) * 0.5;
      else if (turn < 0.6) yaw = random() * Math.PI * 2;
      const forward = random();
      const strafe = random();
      keys = {
        moveZ: forward < 0.8 ? 1 : forward < 0.9 ? 0 : -1,
        moveX: strafe < 0.72 ? 0 : strafe < 0.86 ? -1 : 1,
        sprint: random() < 0.8,
        jump: random() < 0.4,
        slide: random() < 0.22,
        interact: random() < 0.3,
        yaw,
        pitch: (random() - 0.5) * 1.2,
      };
    }
    sim.step(keys);
    modes.add(state.mode);
    distance += Math.hypot(state.position.x - state.prevPosition.x, state.position.z - state.prevPosition.z);

    const position = state.position;
    const velocity = state.velocity;
    const finite =
      Number.isFinite(position.x) &&
      Number.isFinite(position.y) &&
      Number.isFinite(position.z) &&
      Number.isFinite(velocity.x) &&
      Number.isFinite(velocity.y) &&
      Number.isFinite(velocity.z) &&
      Number.isFinite(state.eyeHeight) &&
      Number.isFinite(state.speed) &&
      Number.isFinite(state.flow) &&
      Number.isFinite(state.stridePhase) &&
      Number.isFinite(state.actionProgress);
    const penetration = sim.penetration();
    if (
      !finite ||
      penetration > MAX_PENETRATION ||
      position.y < -1e-9 ||
      Math.abs(position.x) > ARENA ||
      Math.abs(position.z) > ARENA ||
      state.height < sim.config.slideHeight ||
      state.height > sim.config.standHeight ||
      state.eyeHeight < 0.3 ||
      state.eyeHeight > sim.config.standEyeHeight + 0.46 ||
      Math.abs(velocity.y) > sim.config.terminalSpeed + 1e-9 ||
      state.speed > 30
    ) {
      // One readable failure instead of thousands of passing expects per second.
      expect.fail(
        `invariant broken at t=${sim.time.toFixed(3)} (world ${worldSeed}, input ${inputSeed}): ` +
          `mode=${state.mode} pos=(${position.x}, ${position.y}, ${position.z}) ` +
          `vel=(${velocity.x}, ${velocity.y}, ${velocity.z}) height=${state.height} eye=${state.eyeHeight} ` +
          `penetration=${penetration} keys=${JSON.stringify(keys)}`,
      );
    }
  }
  return { modes, sim, distance };
}

describe('randomised input', () => {
  it('survives 100 s in a cluttered world: no overlap, no NaN, never through the floor', () => {
    const { modes, sim, distance } = fuzz(11, 2024, 100);
    // The run really exercised everything.
    expect([...modes].sort()).toEqual(['air', 'ground', 'mantle', 'slide', 'vault', 'wallrun']);
    expect(distance).toBeGreaterThan(300);
    expect(sim.count('jump')).toBeGreaterThan(30);
    expect(sim.count('land')).toBeGreaterThan(30);
    expect(sim.count('bump')).toBeGreaterThan(5);
    // Every start has its end (the run may stop in the middle of one move).
    for (const [start, end] of [
      ['slideStart', 'slideEnd'],
      ['wallRunStart', 'wallRunEnd'],
      ['vaultStart', 'vaultEnd'],
      ['mantleStart', 'mantleEnd'],
    ] as const) {
      expect(sim.count(start) - sim.count(end)).toBeGreaterThanOrEqual(0);
      expect(sim.count(start) - sim.count(end)).toBeLessThanOrEqual(1);
    }
  });

  it.each([
    [1, 7],
    [2, 99],
    [3, 4242],
    [4, 31337],
    [5, 5],
    [6, 606],
  ])('survives 40 s in world %i with input seed %i', (worldSeed, inputSeed) => {
    const { distance } = fuzz(worldSeed, inputSeed, 40);
    expect(distance).toBeGreaterThan(80);
  });

  it.each([30, 60, 240])('survives 40 s at %i Hz', (hz) => {
    const { distance } = fuzz(11, 77, 40, { fixedDt: 1 / hz });
    expect(distance).toBeGreaterThan(80);
  });

  it('is never stopped for good: a bot that keeps trying gets around the arena', () => {
    // Long run with one input stream; the player must keep visiting new places to the end.
    const world = buildWorld(clutteredWorld(11));
    const sim = new Sim(world);
    const random = createRandom(8);
    const visited = new Set<string>();
    let visitedAtHalf = 0;
    let keys: Keys = {};
    let hold = 0;
    let yaw = 0;
    const ticks = 120 * 120;
    for (let tick = 0; tick < ticks; tick++) {
      hold -= sim.config.fixedDt;
      if (hold <= 0) {
        hold = 0.3 + random() * 1.2;
        yaw += (random() - 0.5) * 2.5;
        keys = { moveZ: 1, sprint: true, jump: random() < 0.5, slide: random() < 0.2, interact: random() < 0.5, yaw };
      }
      sim.step(keys);
      visited.add(`${Math.floor(sim.state.position.x / 4)},${Math.floor(sim.state.position.z / 4)}`);
      if (tick === ticks / 2) visitedAtHalf = visited.size;
    }
    expect(visitedAtHalf).toBeGreaterThan(25);
    expect(visited.size).toBeGreaterThan(visitedAtHalf + 10);
  });
});
