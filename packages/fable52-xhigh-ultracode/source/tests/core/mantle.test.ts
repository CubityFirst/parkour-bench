import { describe, expect, it } from 'vitest';
import { ColliderFlags } from '../../src/world/types';
import type { ColliderSpec } from '../../src/world/types';
import type { Keys } from '../support/TestWorld';
import { box, Sim, slab } from '../support/TestWorld';

const FLOOR = slab(-200, -200, 200, 200);
const RUN: Keys = { moveZ: 1 };
const SPRINT: Keys = { moveZ: 1, sprint: true };
const MAX_PENETRATION = 1e-4;

/** A platform across the path toward -Z: its face is at z = -10 and its top `height` above the floor. */
function platform(height: number, flags = 0): ColliderSpec {
  return box(-60, 0, -40, 60, height, -10, flags);
}

/** Runs the current mantle to its end, checking that the body never clips. */
function finishMantle(sim: Sim, keys: Keys): void {
  let previousProgress = 0;
  let previousY = sim.state.position.y;
  const done = sim.runUntil((s) => s.state.mode !== 'mantle', keys, 3, () => {
    const state = sim.state;
    expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    if (state.mode !== 'mantle') return;
    expect(state.actionProgress).toBeGreaterThan(previousProgress);
    previousProgress = state.actionProgress;
    expect(state.grounded).toBe(false);
    expect(state.height).toBe(1.8);
    // The feet go up and over the edge: they never move down by more than the small settle at the end.
    expect(state.position.y).toBeGreaterThan(previousY - 0.02);
    previousY = state.position.y;
  });
  expect(done).toBe(true);
}

describe('mantle', () => {
  it('pulls the player onto a 2.4 m ledge after a jump toward it', () => {
    const sim = new Sim([FLOOR, platform(2.4)]);
    sim.runUntil((s) => s.state.position.z <= -7.6, SPRINT, 5);
    const approachSpeed = sim.speed;
    sim.step({ ...SPRINT, jump: true });
    expect(sim.runUntil((s) => s.state.mode === 'mantle', { ...SPRINT, jump: true }, 1)).toBe(true);
    const start = sim.eventsOf('mantleStart')[0];
    const feet = sim.state.prevPosition.y;
    expect(start.height).toBeCloseTo(2.4 - feet, 6);
    expect(start.height).toBeLessThanOrEqual(2.15 + 0.011);
    expect(start.duration).toBeCloseTo(0.28 + 0.16 * start.height, 9);
    const startTime = sim.time;

    finishMantle(sim, SPRINT);
    expect(sim.time - startTime).toBeCloseTo(start.duration, 1);
    expect(sim.count('mantleEnd')).toBe(1);
    // Standing on the platform, just past its edge, moving on in the same direction.
    expect(sim.state.position.y).toBe(2.4);
    expect(sim.state.mode).toBe('ground');
    expect(sim.state.grounded).toBe(true);
    expect(sim.state.position.z).toBeLessThan(-10.3);
    expect(sim.state.position.z).toBeGreaterThan(-10.6);
    expect(-sim.state.velocity.z).toBeGreaterThanOrEqual(0.6 * approachSpeed - 1e-6);
    expect(Math.abs(sim.state.velocity.x)).toBeLessThan(1e-9);
    expect(sim.state.actionProgress).toBe(0);
    sim.run(0.5, SPRINT);
    expect(sim.state.position.y).toBe(2.4);
    expect(sim.speed).toBeGreaterThan(8.5);
  });

  it('exits at the minimum speed after a slow approach', () => {
    const sim = new Sim([FLOOR, platform(2.0)], { spawn: { z: -9.69 } });
    sim.step({ moveZ: 1, jump: true });
    expect(sim.runUntil((s) => s.state.mode === 'mantle', { moveZ: 1, jump: true }, 1)).toBe(true);
    finishMantle(sim, {});
    expect(sim.state.position.y).toBe(2.0);
    expect(-sim.state.velocity.z).toBeCloseTo(3.6, 1);
  });

  it('leaves a ledge the jump almost reaches to the step-up instead', () => {
    // 1.6 m: the apex of a standing jump is 0.24 m short, which the feet simply step over.
    const sim = new Sim([FLOOR, platform(1.6)], { spawn: { z: -9.69 } });
    sim.step({ moveZ: 1, jump: true });
    sim.runUntil((s) => s.state.grounded, { moveZ: 1, jump: true }, 2, () => {
      expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    });
    expect(sim.count('mantleStart')).toBe(0);
    expect(sim.state.position.y).toBe(1.6);

    // 1.75 m is beyond that: the mantle takes over, so there is no height that is neither.
    const higher = new Sim([FLOOR, platform(1.75)], { spawn: { z: -9.69 } });
    higher.step({ moveZ: 1, jump: true });
    higher.runUntil((s) => s.state.grounded, { moveZ: 1, jump: true }, 2);
    expect(higher.count('mantleStart')).toBe(1);
    expect(higher.state.position.y).toBe(1.75);
  });

  it('is not triggered when the jump clears the ledge anyway', () => {
    // A 1.0 m platform is simply jumped onto.
    const sim = new Sim([FLOOR, platform(1.0)]);
    sim.runUntil((s) => s.state.position.z <= -7.6, SPRINT, 5);
    sim.step({ ...SPRINT, jump: true });
    sim.runUntil((s) => s.state.grounded, { ...SPRINT, jump: true }, 2);
    expect(sim.count('mantleStart')).toBe(0);
    expect(sim.state.position.y).toBe(1.0);
    expect(sim.count('bump')).toBe(0);
  });

  it('is not triggered without input toward the wall, and never on the ground', () => {
    // Falling down a wall face without touching the keys.
    const drop = new Sim([FLOOR, platform(2.0)], { spawn: { y: 6, z: -9.69 } });
    drop.runUntil((s) => s.state.grounded, {}, 3);
    expect(drop.count('mantleStart')).toBe(0);

    // Running into a wall on the ground does nothing by itself.
    const ground = new Sim([FLOOR, platform(1.6)]);
    ground.run(2.5, SPRINT);
    expect(ground.count('mantleStart')).toBe(0);
    expect(ground.state.position.z).toBeCloseTo(-9.7, 6);
    expect(ground.state.context).toBe('climb');

    // Steering away from the wall cancels the grab.
    const away = new Sim([FLOOR, platform(2.0)], { spawn: { y: 6, z: -9.69 } });
    away.runUntil((s) => s.state.grounded, { moveZ: -1 }, 3);
    expect(away.count('mantleStart')).toBe(0);
  });

  it('climbs with the interact key from the ground', () => {
    const sim = new Sim([FLOOR, platform(2.0)], { spawn: { z: -9.5 } });
    sim.step({});
    expect(sim.state.context).toBe('climb');
    sim.step({ interact: true });
    expect(sim.state.mode).toBe('mantle');
    expect(sim.eventsOf('mantleStart')[0].height).toBeCloseTo(2.0, 9);
    finishMantle(sim, {});
    expect(sim.state.position.y).toBe(2.0);

    // A 2.4 m wall is out of reach from the ground.
    const high = new Sim([FLOOR, platform(2.4)], { spawn: { z: -9.5 } });
    high.step({});
    expect(high.state.context).toBe('none');
    high.step({ interact: true });
    expect(high.state.mode).toBe('ground');
  });

  it('grabs the ledge when pressed against the wall face, rising or falling', () => {
    // Standing jump while pushing into a 2.4 m wall: grabbed as soon as the top is within reach.
    const rising = new Sim([FLOOR, platform(2.4)], { spawn: { z: -9.7 } });
    rising.run(0.2, RUN);
    expect(rising.speed).toBe(0);
    rising.step({ ...RUN, jump: true });
    expect(rising.runUntil((s) => s.state.mode === 'mantle', { ...RUN, jump: true }, 1)).toBe(true);
    finishMantle(rising, RUN);
    expect(rising.state.position.y).toBe(2.4);

    // Falling down the face, touching it, feet already 0.5 m below the edge: pushing into it grabs.
    const falling = new Sim([FLOOR, platform(4)], { spawn: { y: 3.5, z: -9.7 } });
    falling.state.velocity.set(0, -4, 0);
    expect(falling.runUntil((s) => s.state.mode === 'mantle', RUN, 0.05)).toBe(true);
    expect(falling.eventsOf('mantleStart')[0].height).toBeLessThan(0.6);
    finishMantle(falling, RUN);
    expect(falling.state.position.y).toBe(4);

    // The same fall a moment after the keys were let go: the wall is not grabbed.
    const passive = new Sim([FLOOR, platform(4)], { spawn: { y: 3.5, z: -9.7 } });
    passive.state.velocity.set(0, -4, 0);
    passive.runUntil((s) => s.state.grounded, {}, 2);
    expect(passive.count('mantleStart')).toBe(0);
    expect(passive.state.position.y).toBe(0);
  });

  it('still grabs a ledge that only comes within reach after the impact', () => {
    // A 3.2 m wall: at impact the top is out of reach; it comes into reach as the jump rises.
    const sim = new Sim([FLOOR, platform(3.2)]);
    sim.runUntil((s) => s.state.position.z <= -9.0, SPRINT, 5);
    sim.step({ ...SPRINT, jump: true });
    expect(sim.runUntil((s) => s.state.mode === 'mantle', { ...SPRINT, jump: true }, 1)).toBe(true);
    expect(sim.count('bump')).toBe(1);
    finishMantle(sim, SPRINT);
    expect(sim.state.position.y).toBe(3.2);

    // 3.6 m is beyond jump height + reach.
    const tooHigh = new Sim([FLOOR, platform(3.6)]);
    tooHigh.runUntil((s) => s.state.position.z <= -9.0, SPRINT, 5);
    tooHigh.step({ ...SPRINT, jump: true });
    tooHigh.run(1.5, { ...SPRINT, jump: true });
    expect(tooHigh.count('mantleStart')).toBe(0);
    expect(tooHigh.state.position.y).toBe(0);
  });

  it.each([0, 20, 40, 60, -60])('recovers a jump at %i degrees off the wall normal', (degrees) => {
    const yaw = (degrees * Math.PI) / 180;
    const sim = new Sim([FLOOR, platform(2.0)], { spawn: { yaw } });
    // Jump 2.5 m before the wall, measured along the path.
    sim.runUntil((s) => s.state.position.z <= -9.7 + 2.5 * Math.cos(yaw), SPRINT, 5);
    sim.step({ ...SPRINT, jump: true });
    expect(sim.runUntil((s) => s.state.mode === 'mantle', { ...SPRINT, jump: true }, 1.2)).toBe(true);
    finishMantle(sim, SPRINT);
    expect(sim.state.position.y).toBe(2.0);
    expect(sim.state.mode).toBe('ground');
    // The climb goes straight over the edge, whatever the approach angle.
    expect(-sim.state.velocity.z).toBeGreaterThan(3.5);
  });

  it('does not grab a wall the player merely passes along', () => {
    // Travelling almost parallel to the face (80 degrees off the normal).
    const yaw = (80 * Math.PI) / 180;
    const sim = new Sim([FLOOR, platform(2.0)], { spawn: { z: -9.0, yaw } });
    sim.runUntil((s) => s.speed >= 9, SPRINT, 2);
    sim.step({ ...SPRINT, jump: true });
    sim.runUntil((s) => s.state.grounded, { ...SPRINT, jump: true }, 2);
    expect(sim.count('mantleStart')).toBe(0);
  });

  it('refuses a ledge without standing room on top', () => {
    // A ceiling 1.5 m above the platform.
    const world = [FLOOR, platform(2.0), box(-60, 3.5, -40, 60, 4, -10)];
    const sim = new Sim(world);
    sim.runUntil((s) => s.state.position.z <= -7.6, SPRINT, 5);
    sim.step({ ...SPRINT, jump: true });
    sim.run(1.5, { ...SPRINT, jump: true }, () => expect(sim.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(sim.count('mantleStart')).toBe(0);
    expect(sim.state.position.y).toBe(0);
    expect(sim.state.position.z).toBeCloseTo(-9.7, 6);
    expect(sim.state.context).toBe('none');

    // With 1.9 m of room the same jump is recovered.
    const roomy = new Sim([FLOOR, platform(2.0), box(-60, 3.9, -40, 60, 4.4, -10)]);
    roomy.runUntil((s) => s.state.position.z <= -7.6, SPRINT, 5);
    roomy.step({ ...SPRINT, jump: true });
    expect(roomy.runUntil((s) => s.state.mode === 'mantle', { ...SPRINT, jump: true }, 1)).toBe(true);
    finishMantle(roomy, SPRINT);
    expect(roomy.state.position.y).toBe(2.0);
  });

  it('refuses when something is in the way of the climb', () => {
    // An upper storey sticks out over the wall face, starting 0.5 m above the ledge.
    const overhang = [FLOOR, platform(2.0), box(-60, 2.5, -10, 60, 9, -9.6)];
    const sim = new Sim(overhang, { spawn: { z: -9.3 } });
    for (let attempt = 0; attempt < 3; attempt++) {
      sim.run(0.1, RUN);
      sim.run(1.2, { ...RUN, jump: true }, () => expect(sim.penetration()).toBeLessThan(MAX_PENETRATION));
    }
    expect(sim.count('jump')).toBe(3);
    expect(sim.count('mantleStart')).toBe(0);
    expect(sim.state.position.y).toBe(0);
    expect(sim.state.context).toBe('none');

    // A tall crate on the ledge right behind its edge.
    const crate = [FLOOR, platform(2.0), box(-60, 2.0, -11, 60, 9, -10.1)];
    const blocked = new Sim(crate);
    blocked.runUntil((s) => s.state.position.z <= -7.6, SPRINT, 5);
    blocked.step({ ...SPRINT, jump: true });
    blocked.run(1.5, { ...SPRINT, jump: true }, () => expect(blocked.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(blocked.count('mantleStart')).toBe(0);
    expect(blocked.state.position.y).toBe(0);
  });

  it('grabs a balcony that sticks out of a wall', () => {
    // A slab 1 m deep whose top is 2.8 m up: within reach of a jump, with room to stand on it.
    const sim = new Sim([FLOOR, box(-60, 0, -40, 60, 9, -10), box(-60, 2.5, -10, 60, 2.8, -9)]);
    sim.runUntil((s) => s.state.position.z <= -7.2, SPRINT, 5);
    sim.step({ ...SPRINT, jump: true });
    expect(sim.runUntil((s) => s.state.mode === 'mantle', { ...SPRINT, jump: true }, 1)).toBe(true);
    finishMantle(sim, SPRINT);
    expect(sim.state.position.y).toBe(2.8);
    sim.run(0.5, SPRINT, () => expect(sim.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(sim.state.position.y).toBe(2.8);
  });

  it('climbs around a coping that overhangs the wall face', () => {
    // The top 0.2 m of the platform sticks out 0.1 m.
    const world = [FLOOR, box(-60, 0, -40, 60, 1.8, -10), box(-60, 1.8, -40, 60, 2.0, -9.9)];
    const sim = new Sim(world);
    sim.runUntil((s) => s.state.position.z <= -7.6, SPRINT, 5);
    sim.step({ ...SPRINT, jump: true });
    expect(sim.runUntil((s) => s.state.mode === 'mantle', { ...SPRINT, jump: true }, 1)).toBe(true);
    finishMantle(sim, SPRINT);
    expect(sim.state.position.y).toBe(2.0);
    expect(sim.state.position.z).toBeLessThan(-10.2);
  });

  it('climbs onto the top box of a wall built from stacked boxes', () => {
    const world = [FLOOR, box(-60, 0, -40, 60, 0.8, -10), box(-60, 0.8, -40, 60, 1.5, -10), box(-60, 1.5, -40, 60, 2.2, -10)];
    const sim = new Sim(world);
    sim.runUntil((s) => s.state.position.z <= -7.6, SPRINT, 5);
    sim.step({ ...SPRINT, jump: true });
    expect(sim.runUntil((s) => s.state.mode === 'mantle', { ...SPRINT, jump: true }, 1)).toBe(true);
    finishMantle(sim, SPRINT);
    expect(sim.state.position.y).toBe(2.2);
  });

  it('ignores ledges flagged NoLedge and falls too fast to catch one from a long drop', () => {
    const flagged = new Sim([FLOOR, platform(2.0, ColliderFlags.NoLedge)]);
    flagged.runUntil((s) => s.state.position.z <= -7.6, SPRINT, 5);
    flagged.step({ ...SPRINT, jump: true });
    flagged.run(1.5, { ...SPRINT, jump: true });
    expect(flagged.count('mantleStart')).toBe(0);
    expect(flagged.state.context).toBe('none');

    // Dropping 12 m past a ledge: at more than 20 m/s it cannot be caught any more.
    const fast = new Sim([slab(-200, -200, 200, 200, -30), platform(2.0)], { spawn: { y: 14, z: -9.7 } });
    fast.runUntil((s) => s.state.position.y < 1.5, {}, 2);
    expect(fast.state.velocity.y).toBeLessThan(-20);
    fast.run(0.4, RUN);
    expect(fast.count('mantleStart')).toBe(0);
    expect(fast.state.position.y).toBeLessThan(-5);

    // The same drop from 4 m up is caught.
    const slow = new Sim([slab(-200, -200, 200, 200, -30), platform(2.0)], { spawn: { y: 6, z: -9.7 } });
    slow.runUntil((s) => s.state.position.y < 1.5, {}, 2);
    slow.run(0.6, RUN);
    expect(slow.count('mantleStart')).toBe(1);
  });

  it('recovers a sprint jump that comes up 0.5 m short of a roof edge', () => {
    /** Roofs at the same height with a gap between z = 0 and z = -gap, over a 30 m drop. */
    const roofs = (gap: number): ColliderSpec[] => [
      slab(-200, -200, 200, 200, -30),
      slab(-5, 0, 5, 20, 0, 3),
      slab(-5, -gap - 30, 5, -gap, 0, 3),
    ];
    const attempt = (gap: number, config = {}): Sim => {
      const sim = new Sim(roofs(gap), { spawn: { z: 12 }, config });
      // Take off with the centre of the body on the roof edge.
      sim.runUntil((s) => s.state.position.z <= 0.075, SPRINT, 5);
      sim.step({ ...SPRINT, jump: true });
      sim.runUntil((s) => s.state.grounded, { ...SPRINT, jump: true }, 4, () => {
        expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
      });
      return sim;
    };
    const noMantle = { mantleReach: 0 };

    // The widest gap the bare jump makes (to the nearest 5 cm), without any ledge recovery.
    let widest = 0;
    for (let gap = 5; gap < 9; gap += 0.05) {
      if (attempt(gap, noMantle).state.position.y !== 0) break;
      widest = gap;
    }
    expect(widest).toBeGreaterThan(5.8);
    expect(widest).toBeLessThan(7.2);

    // Half a metre further the jump comes up short: without the mantle it is a fall...
    const short = widest + 0.5;
    const missed = attempt(short, noMantle);
    expect(missed.state.position.y).toBe(-30);
    expect(missed.count('mantleStart')).toBe(0);

    // ...with it the player is pulled up onto the roof and keeps running.
    const recovered = attempt(short);
    expect(recovered.count('mantleStart')).toBe(1);
    expect(recovered.eventsOf('mantleStart')[0].height).toBeGreaterThan(0.35);
    expect(recovered.eventsOf('mantleStart')[0].height).toBeLessThan(1.6);
    expect(recovered.state.position.y).toBe(0);
    expect(recovered.state.position.z).toBeLessThan(-short - 0.3);
    expect(recovered.state.mode).toBe('ground');
    expect(-recovered.state.velocity.z).toBeGreaterThan(5);
    // Every shortfall up to that one is recovered too.
    for (let extra = 0.05; extra < 0.5; extra += 0.05) {
      expect(attempt(widest + extra).state.position.y).toBe(0);
    }
  });

  it('does not lift the player over a wall with nothing behind it, asked or not', () => {
    // A roof that ends in a wall 0.3 m thick with a 30 m drop behind it: too high to jump, within reach of a climb.
    const street = slab(-200, -200, 200, 200, -30);
    const world = [street, slab(-60, -10, 60, 40, 0, 3), box(-60, 0, -10.3, 60, 2.0, -10)];
    const sim = new Sim(world);
    sim.runUntil((s) => s.state.position.z <= -7.6, SPRINT, 5);
    sim.step({ ...SPRINT, jump: true });
    sim.run(2, { ...SPRINT, jump: true }, () => expect(sim.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(sim.count('bump')).toBeGreaterThan(0);
    expect(sim.count('mantleStart')).toBe(0);
    expect(sim.state.position.y).toBe(0);
    expect(sim.state.position.z).toBeCloseTo(-9.7, 6);

    // The interact key is no way over it either: a prompt there would be an invitation to step off the roof.
    expect(sim.state.context).toBe('none');
    sim.run(1, (s) => ({ ...SPRINT, interact: s.ticks % 15 === 0 }));
    expect(sim.count('mantleStart')).toBe(0);
    expect(sim.count('vaultStart')).toBe(0);
    expect(sim.state.position.y).toBe(0);
    expect(sim.state.position.z).toBeCloseTo(-9.7, 6);

    // The same wall with the roof going on behind it is the player's to climb.
    const across = new Sim([street, slab(-60, -40, 60, 40, 0, 3), box(-60, 0, -10.3, 60, 2.0, -10)]);
    across.run(2.5, SPRINT);
    expect(across.state.position.z).toBeCloseTo(-9.7, 6);
    expect(across.state.context).toBe('climb');
    across.step({ ...SPRINT, interact: true });
    expect(across.state.mode).toBe('mantle');
    finishMantle(across, {});
    across.run(1, {});
    expect(across.state.position.y).toBe(0);
    expect(across.state.position.z).toBeLessThan(-10.6);
  });

  it('still recovers a short jump over a parapet, and onto a girder two metres wide', () => {
    /** Take off from a roof edge at z = 0 toward a landing `gap` metres away, over a 30 m drop. */
    const jumpAt = (landing: ColliderSpec[]): Sim => {
      const sim = new Sim([slab(-200, -200, 200, 200, -30), slab(-5, 0, 5, 20, 0, 3), ...landing], { spawn: { z: 12 } });
      sim.runUntil((s) => s.state.position.z <= 0.075, SPRINT, 5);
      sim.step({ ...SPRINT, jump: true });
      expect(sim.runUntil((s) => s.state.mode === 'mantle', { ...SPRINT, jump: true }, 2)).toBe(true);
      return sim;
    };

    // The parapet of the roof the jump was aimed at is the same thin wall, met from outside:
    // behind it is the roof, a step down.
    const gap = 6.4;
    const overParapet = jumpAt([slab(-5, -gap - 30, 5, -gap, 0, 3), box(-5, 0, -gap - 0.3, 5, 1.05, -gap)]);
    finishMantle(overParapet, SPRINT);
    expect(overParapet.state.position.y).toBe(1.05);
    overParapet.run(0.6, SPRINT, () => expect(overParapet.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(overParapet.state.position.y).toBe(0);
    expect(overParapet.state.position.z).toBeLessThan(-gap - 0.6);

    // A bridge girder caught on its long side: the far edge is two strides away.
    const far = 6.9;
    const ontoGirder = jumpAt([slab(-5, -far - 2, 5, -far, 0, 0.5)]);
    finishMantle(ontoGirder, {});
    ontoGirder.run(0.6, {});
    expect(ontoGirder.state.position.y).toBe(0);
    expect(ontoGirder.state.grounded).toBe(true);
    expect(ontoGirder.state.position.z).toBeGreaterThan(-far - 2);
  });

  it('respects the cooldown after a mantle', () => {
    // Two 2 m steps in a row: the second one cannot be grabbed in the same breath.
    const world = [FLOOR, platform(2.0), box(-60, 0, -40, 60, 4.0, -10.75)];
    const sim = new Sim(world, { spawn: { z: -9.69 } });
    sim.step({ moveZ: 1, jump: true });
    sim.runUntil((s) => s.state.mode === 'mantle', { moveZ: 1, jump: true }, 1);
    finishMantle(sim, RUN);
    const firstEnd = sim.time;
    expect(sim.state.position.y).toBe(2.0);
    // Jump again at once: the next ledge is within reach from the first airborne tick.
    sim.runUntil((s) => s.count('mantleStart') === 2, (s) => ({ moveZ: 1, jump: s.time > firstEnd }), 3);
    expect(sim.count('mantleStart')).toBe(2);
    expect(sim.time - firstEnd).toBeGreaterThanOrEqual(0.25 - 1e-9);
    expect(sim.time - firstEnd).toBeLessThan(0.3);
    finishMantle(sim, RUN);
    expect(sim.state.position.y).toBe(4.0);
  });
});
