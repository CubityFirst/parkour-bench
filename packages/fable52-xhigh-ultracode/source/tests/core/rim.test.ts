/**
 * The rim of a roof. A parapet is a wall for whoever stands on the roof, also for somebody who
 * has got onto something beside it, and for somebody who has run off that: the body is never
 * stepped up onto a ledge that has only a fall behind it. Everything else a step does stays: the
 * same wall with a floor behind it is stepped onto, and a jump is lifted over a rim as it always
 * was, on its way up and on its way down.
 */
import { describe, expect, it } from 'vitest';
import { PLAYER } from '../../src/player/PlayerConfig';
import { RIM_DROP } from '../../src/player/PlayerPhysics';
import type { ColliderSpec } from '../../src/world/types';
import type { Keys } from '../support/TestWorld';
import { box, Sim, slab } from '../support/TestWorld';

const STREET_Y = -12;
const STREET = slab(-200, -200, 200, 200, STREET_Y);
/** The roof: its floor at 0, its north edge at z = -10. */
const ROOF = box(-30, -3, -10, 30, 0, 40);
const PARAPET_HEIGHT = 1.05;
/** The parapet along that edge, 0.3 m thick: its inner face at z = -9.7. */
const PARAPET = box(-30, 0, -10, 30, PARAPET_HEIGHT, -9.7);
/** A body pressed against the parapet from the roof side has its centre here. */
const AGAINST_PARAPET = -9.7 + PLAYER.radius;
const WALK: Keys = { moveZ: 1 };
const SPRINT: Keys = { moveZ: 1, sprint: true };

/** True once the player has left the roof: over the parapet's outer face, or on the way down to the street. */
function overTheEdge(sim: Sim): boolean {
  return sim.state.position.z < -10 || sim.state.position.y < -0.5;
}

describe('a parapet with only the street behind it', () => {
  it.each([
    ['a hedge 0.91 m high', 0.91],
    ['a unit 1.0 m high', 1.0],
    ['a wall top a step below it', PARAPET_HEIGHT - PLAYER.stepHeight],
  ])('stops a body that walks at it along the top of %s standing against it', (_name, height) => {
    const world = [STREET, ROOF, PARAPET, box(-2, 0, -9.7, 2, height, -6)];
    for (const keys of [WALK, SPRINT]) {
      const sim = new Sim(world, { spawn: { y: height, z: -6.5 } });
      let left = false;
      sim.run(3, keys, (s) => {
        left ||= overTheEdge(s);
      });
      expect(left).toBe(false);
      expect(sim.state.grounded).toBe(true);
      expect(sim.state.position.y).toBe(height);
      expect(sim.state.position.z).toBeCloseTo(AGAINST_PARAPET, 6);
    }
  });

  it('stops a body that runs off a unit standing short of it, in the air and a step below its top', () => {
    for (const gap of [0.6, 0.9, 1.2]) {
      const world = [STREET, ROOF, PARAPET, box(-2, 0, -9.7 + gap, 2, 1.0, 0)];
      const sim = new Sim(world, { spawn: { y: 1.0, z: -1 } });
      let left = false;
      let touchedInTheAir = false;
      sim.run(4, SPRINT, (s) => {
        left ||= overTheEdge(s);
        const state = s.state;
        if (!state.grounded && state.position.z < AGAINST_PARAPET + 1e-6 && state.position.y > PARAPET_HEIGHT - PLAYER.stepHeight) touchedInTheAir = true;
      });
      // It did reach the parapet with its feet within a step of the top: the lift a step would have given.
      expect(touchedInTheAir, `gap ${gap} m`).toBe(true);
      expect(left, `gap ${gap} m`).toBe(false);
      expect(sim.state.grounded, `gap ${gap} m`).toBe(true);
      expect(sim.state.position.y, `gap ${gap} m`).toBe(0);
    }
  });

  it('is still a step for a body that comes at it from below on the street side', () => {
    // A ledge outside the parapet, a step below its top: the roof is behind the parapet from here.
    const ledgeTop = PARAPET_HEIGHT - 0.3;
    const world = [STREET, ROOF, PARAPET, box(-2, -3, -14, 2, ledgeTop, -10)];
    const sim = new Sim(world, { spawn: { y: ledgeTop, z: -13, yaw: Math.PI } });
    const reached = sim.runUntil((s) => s.state.grounded && s.state.position.y === 0 && s.state.position.z > -9, WALK, 4);
    expect(reached).toBe(true);
  });

  it('is still a step when what lies behind it is a floor no deeper than a storey', () => {
    for (const drop of [1.05, 2, RIM_DROP - 0.5]) {
      // The same wall across a roof that goes on behind it, `drop` below the wall's top.
      const behind = box(-30, -3, -40, 30, PARAPET_HEIGHT - drop, -10);
      const world = [STREET, ROOF, PARAPET, behind, box(-2, 0, -9.7, 2, 0.91, -6)];
      const sim = new Sim(world, { spawn: { y: 0.91, z: -6.5 } });
      const over = sim.runUntil((s) => s.state.grounded && s.state.position.z < -10.5, WALK, 4);
      expect(over, `${drop} m down behind the wall`).toBe(true);
      expect(sim.state.position.y, `${drop} m down behind the wall`).toBeCloseTo(PARAPET_HEIGHT - drop, 6);
    }
  });

  it('lifts the rising part of a jump over it as it always did', () => {
    // A jump from the roof floor, begun close enough that the feet are still under the top at the
    // parapet and within a step of it: that lift is the jump's, and it is not taken away.
    let lifted = 0;
    for (let runUp = 0.8; runUp <= 1.6; runUp += 0.04) {
      const sim = new Sim([STREET, ROOF, PARAPET], { spawn: { z: 6 } });
      sim.runUntil((s) => s.state.position.z <= AGAINST_PARAPET + runUp, SPRINT, 4);
      let feetAtTheFace = Infinity;
      let rising = false;
      sim.runUntil(
        (s) => s.state.position.z < -10 || s.state.grounded,
        { ...SPRINT, jump: true },
        2,
        (s) => {
          if (feetAtTheFace === Infinity && s.state.position.z <= AGAINST_PARAPET + 1e-6) {
            feetAtTheFace = s.state.position.y;
            rising = s.state.velocity.y > 0;
          }
        },
      );
      if (rising && feetAtTheFace < PARAPET_HEIGHT - 0.02 && sim.state.position.z < -10) lifted++;
    }
    expect(lifted).toBeGreaterThan(2);
  });

  it('lifts the falling part of a jump over it as it always did', () => {
    // A jump begun so far back that it is past its top at the parapet and its feet come down
    // against the face within a step of the top. A jump is the player's own from take-off to
    // touchdown: the rule is for a body that walks, and for one that has merely run off something.
    let lifted = 0;
    for (let runUp = 3.6; runUp <= 5.6; runUp += 0.04) {
      const sim = new Sim([STREET, ROOF, PARAPET], { spawn: { z: 16 } });
      sim.runUntil((s) => s.state.position.z <= AGAINST_PARAPET + runUp, SPRINT, 4);
      let feetBefore = sim.state.position.y;
      let fallingBefore = false;
      let liftedHere = false;
      sim.runUntil(
        (s) => s.state.position.z < -10 || s.state.grounded,
        { ...SPRINT, jump: true },
        2,
        (s) => {
          const state = s.state;
          // Past the inner face a tick after being short of it, falling, with the feet under the top.
          if (state.position.z < AGAINST_PARAPET - 1e-6 && fallingBefore && feetBefore < PARAPET_HEIGHT - 0.02) liftedHere = true;
          if (state.position.z >= AGAINST_PARAPET - 1e-6) {
            feetBefore = state.position.y;
            fallingBefore = state.velocity.y < 0;
          }
        },
      );
      if (liftedHere) {
        expect(sim.state.position.y, `run-up ${runUp.toFixed(2)} m`).toBeGreaterThanOrEqual(PARAPET_HEIGHT - 1e-9);
        lifted++;
      }
    }
    expect(lifted).toBeGreaterThan(2);
  });
});

describe('a ledge that is no rim', () => {
  const flight: ColliderSpec[] = [];
  for (let step = 0; step < 6; step++) flight.push(box(-3, 0, -40, 3, 0.3 * (step + 1), -10 - 0.4 * step));

  it('is stepped onto as ever: narrow treads with the next one behind them', () => {
    const sim = new Sim([slab(-200, -200, 200, 200), ...flight], { spawn: { z: -6 } });
    const top = sim.runUntil((s) => s.state.position.z < -14, SPRINT, 4);
    expect(top).toBe(true);
    expect(sim.state.position.y).toBeCloseTo(1.8, 6);
    expect(sim.count('bump')).toBe(0);
  });

  it('is stepped onto as ever: a kerb at the very edge of a deck, wide enough to stand on', () => {
    // 0.7 m of kerb before the fall: more than a body, so the body stands on it like on any floor.
    const world = [STREET, ROOF, box(-30, 0, -10, 30, 0.2, -9.3)];
    const sim = new Sim(world, { spawn: { z: -6 } });
    const onKerb = sim.runUntil((s) => s.state.position.y === 0.2, WALK, 3);
    expect(onKerb).toBe(true);
  });
});
