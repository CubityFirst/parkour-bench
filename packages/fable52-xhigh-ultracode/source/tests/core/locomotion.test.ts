import { describe, expect, it } from 'vitest';
import type { Keys } from '../support/TestWorld';
import { box, createRandom, Sim, slab, snapshot, YAW } from '../support/TestWorld';

const FLAT = [slab(-200, -200, 200, 200)];
const RUN: Keys = { moveZ: 1 };
const SPRINT: Keys = { moveZ: 1, sprint: true };

describe('running', () => {
  it('reaches run speed quickly and holds it exactly', () => {
    const sim = new Sim(FLAT);
    const reached = sim.runUntil((s) => s.speed >= 6 - 1e-9, RUN, 2);
    expect(reached).toBe(true);
    expect(sim.time).toBeGreaterThan(0.12);
    expect(sim.time).toBeLessThan(0.25);
    sim.run(2, RUN, () => expect(sim.speed).toBeCloseTo(6, 9));
    expect(sim.state.sprinting).toBe(false);
    // yaw 0 runs toward -Z.
    expect(sim.state.velocity.z).toBeCloseTo(-6, 9);
    expect(sim.state.velocity.x).toBeCloseTo(0, 9);
  });

  it('builds sprint speed on top of run speed, then the flow bonus', () => {
    const sim = new Sim(FLAT);
    expect(sim.runUntil((s) => s.speed >= 9 - 1e-9, SPRINT, 3)).toBe(true);
    expect(sim.time).toBeGreaterThan(0.35);
    expect(sim.time).toBeLessThan(0.6);
    expect(sim.state.sprinting).toBe(true);

    // Flow fills over about 3 s of sustained speed and lifts the top speed to 10.5 m/s.
    sim.run(3.2, SPRINT, () => expect(sim.speed).toBeLessThanOrEqual(10.5 + 1e-9));
    expect(sim.state.flow).toBe(1);
    expect(sim.speed).toBeCloseTo(10.5, 6);
  });

  it('does not sprint sideways or backward, and backpedals slower', () => {
    const strafe = new Sim(FLAT);
    strafe.run(2, { moveX: 1, sprint: true });
    expect(strafe.speed).toBeCloseTo(6, 6);
    expect(strafe.state.velocity.x).toBeCloseTo(6, 6);
    expect(strafe.state.sprinting).toBe(false);

    const back = new Sim(FLAT);
    back.run(2, { moveZ: -1, sprint: true });
    expect(back.speed).toBeCloseTo(6 * 0.7, 6);
    expect(back.state.velocity.z).toBeGreaterThan(0);

    const diagonal = new Sim(FLAT);
    diagonal.run(2, { moveZ: 1, moveX: 1 });
    // Normalised: holding two keys is not faster than holding one.
    expect(diagonal.speed).toBeCloseTo(6, 6);
    expect(diagonal.state.velocity.x).toBeCloseTo(6 * Math.SQRT1_2, 6);
  });

  it('follows the yaw convention on all four axes', () => {
    const cases: [number, number, number][] = [
      [YAW.negZ, 0, -1],
      [YAW.posZ, 0, 1],
      [YAW.negX, -1, 0],
      [YAW.posX, 1, 0],
    ];
    for (const [yaw, x, z] of cases) {
      const sim = new Sim(FLAT, { spawn: { yaw } });
      sim.run(1, RUN);
      expect(sim.state.velocity.x).toBeCloseTo(6 * x, 6);
      expect(sim.state.velocity.z).toBeCloseTo(6 * z, 6);
    }
    // Strafing right while looking toward -Z moves toward +X.
    const sim = new Sim(FLAT);
    sim.run(1, { moveX: 1 });
    expect(sim.state.velocity.x).toBeCloseTo(6, 6);
  });

  it('stops within a quarter of a second from a run, a little longer from a sprint', () => {
    const run = new Sim(FLAT);
    run.run(1, RUN);
    const runStart = run.state.position.z;
    const runStartTime = run.time;
    expect(run.runUntil((s) => s.speed === 0, {}, 2)).toBe(true);
    expect(run.time - runStartTime).toBeLessThanOrEqual(0.25);
    expect(runStart - run.state.position.z).toBeLessThan(0.75);

    const sprint = new Sim(FLAT);
    sprint.run(1, SPRINT);
    const sprintStart = sprint.state.position.z;
    const sprintStartTime = sprint.time;
    expect(sprint.runUntil((s) => s.speed === 0, {}, 2)).toBe(true);
    expect(sprint.time - sprintStartTime).toBeLessThanOrEqual(0.36);
    expect(sprintStart - sprint.state.position.z).toBeLessThan(1.6);
  });

  it('turns by redirecting speed instead of braking', () => {
    const sim = new Sim(FLAT);
    sim.run(1.5, SPRINT);
    const before = sim.speed;
    // Snap the view 45 degrees: the run bends without dropping below run pace.
    let slowest = Infinity;
    sim.run(0.5, { ...SPRINT, yaw: Math.PI / 4 }, () => {
      slowest = Math.min(slowest, sim.speed);
    });
    expect(slowest).toBeGreaterThan(before * 0.97);
    const heading = Math.atan2(-sim.state.velocity.x, -sim.state.velocity.z);
    expect(heading).toBeCloseTo(Math.PI / 4, 3);
  });

  it('reverses direction by braking first', () => {
    const sim = new Sim(FLAT);
    sim.run(1, RUN);
    sim.run(0.5, { moveZ: -1 });
    expect(sim.state.velocity.z).toBeGreaterThan(3.5);
  });

  it('lets speed above the target bleed off gradually instead of clamping it', () => {
    const sim = new Sim(FLAT);
    sim.state.velocity.set(0, 0, -13);
    sim.step(RUN);
    expect(sim.speed).toBeGreaterThan(12.9);
    sim.run(0.5, RUN);
    expect(sim.speed).toBeGreaterThan(9.5);
    expect(sim.speed).toBeLessThan(10.5);
    sim.run(1.5, RUN);
    expect(sim.speed).toBeCloseTo(6, 6);
  });

  it('emits alternating footsteps, one per PI of stride phase, slower cadence at lower speed', () => {
    const sprint = new Sim(FLAT);
    sprint.run(1, SPRINT);
    sprint.clearEvents();
    sprint.run(4, SPRINT);
    const steps = sprint.eventsOf('footstep');
    expect(steps.length).toBeGreaterThan(12);
    expect(steps.length).toBeLessThan(22);
    for (let i = 1; i < steps.length; i++) expect(steps[i].foot).not.toBe(steps[i - 1].foot);
    expect(steps[0].speed).toBeGreaterThan(9);
    expect(sprint.state.stridePhase).toBeGreaterThanOrEqual(0);
    expect(sprint.state.stridePhase).toBeLessThan(2 * Math.PI);

    const run = new Sim(FLAT);
    run.run(1, RUN);
    run.clearEvents();
    run.run(4, RUN);
    expect(run.count('footstep')).toBeLessThan(steps.length);
    expect(run.count('footstep')).toBeGreaterThan(9);

    const idle = new Sim(FLAT);
    idle.run(2);
    expect(idle.count('footstep')).toBe(0);
  });
});

describe('jumping', () => {
  it('reaches an apex of about 1.36 m and stays in the air about 0.65 s', () => {
    const sim = new Sim(FLAT);
    sim.run(0.1);
    let apex = 0;
    sim.step({ jump: true });
    expect(sim.state.mode).toBe('air');
    expect(sim.state.grounded).toBe(false);
    const start = sim.time;
    sim.runUntil((s) => s.state.grounded, { jump: true }, 2, () => {
      apex = Math.max(apex, sim.state.position.y);
    });
    expect(apex).toBeCloseTo(8.4 ** 2 / (2 * 26), 2);
    expect(sim.time - start).toBeCloseTo((2 * 8.4) / 26, 1);
    expect(sim.eventsOf('jump')).toEqual([{ type: 'jump', kind: 'ground' }]);
    const land = sim.eventsOf('land')[0];
    expect(land.impact).toBeCloseTo(8.4, 1);
    expect(land.hard).toBe(false);
    expect(sim.state.position.y).toBe(0);
  });

  it.each([30, 60, 120, 240])('jumps to the same height at %i Hz', (hz) => {
    const sim = new Sim(FLAT, { config: { fixedDt: 1 / hz } });
    sim.run(0.5, SPRINT);
    const startZ = sim.state.position.z;
    const startSpeed = sim.speed;
    let apex = 0;
    sim.step({ ...SPRINT, jump: true });
    sim.runUntil((s) => s.state.grounded, { ...SPRINT, jump: true }, 2, () => {
      apex = Math.max(apex, sim.state.position.y);
    });
    // The integration is exact for constant gravity, so only the sampling of the apex differs.
    const exactApex = 8.4 ** 2 / (2 * 26);
    expect(apex).toBeGreaterThan(exactApex - 0.5 * 26 * (0.5 / hz) ** 2 - 1e-9);
    expect(apex).toBeLessThanOrEqual(exactApex + 1e-9);
    const length = startZ - sim.state.position.z;
    expect(length).toBeGreaterThan(startSpeed * 0.646);
    expect(length).toBeLessThan(startSpeed * (0.646 + 2 / hz) + 0.2);
  });

  it('makes a short hop when the key is released early', () => {
    const tap = new Sim(FLAT);
    let tapApex = 0;
    tap.step({ jump: true });
    tap.runUntil((s) => s.state.grounded, {}, 2, () => {
      tapApex = Math.max(tapApex, tap.state.position.y);
    });
    expect(tapApex).toBeGreaterThan(0.2);
    expect(tapApex).toBeLessThan(0.45);

    // Holding for a tenth of a second lands in between a tap and a full jump.
    const half = new Sim(FLAT);
    let halfApex = 0;
    half.runUntil(
      (s) => s.ticks > 3 && s.state.grounded,
      (s) => ({ jump: s.time < 0.1 }),
      2,
      () => {
        halfApex = Math.max(halfApex, half.state.position.y);
      },
    );
    expect(halfApex).toBeGreaterThan(tapApex + 0.3);
    expect(halfApex).toBeLessThan(1.2);
  });

  it('keeps horizontal momentum: a sprint jump covers about 5.8 m on the flat', () => {
    const sim = new Sim(FLAT);
    sim.runUntil((s) => s.speed >= 9, SPRINT, 2);
    expect(sim.speed).toBeLessThan(9.1);
    const startZ = sim.state.position.z;
    const speed = sim.speed;
    sim.step({ ...SPRINT, jump: true });
    expect(sim.speed).toBeCloseTo(speed, 9);
    sim.runUntil((s) => s.state.grounded, { ...SPRINT, jump: true }, 2, () => {
      if (!sim.state.grounded) expect(sim.speed).toBeCloseTo(speed, 9);
    });
    const length = startZ - sim.state.position.z;
    expect(length).toBeGreaterThan(5.6);
    expect(length).toBeLessThan(6.2);
  });

  it('allows a jump shortly after walking off an edge (coyote time) but not later', () => {
    const roof = [slab(-5, -5, 5, 5, 10)];
    const jumpAfter = (delay: number): Sim => {
      const sim = new Sim(roof, { spawn: { y: 10, yaw: YAW.posX } });
      sim.runUntil((s) => !s.state.grounded, RUN, 3);
      const left = sim.time;
      sim.run(1, (s) => ({ ...RUN, jump: s.time >= left + delay }));
      return sim;
    };
    const early = jumpAfter(0.08);
    expect(early.eventsOf('jump')).toEqual([{ type: 'jump', kind: 'ground' }]);
    const late = jumpAfter(0.2);
    expect(late.count('jump')).toBe(0);
  });

  it('does not allow a second jump in the air after a real jump', () => {
    const sim = new Sim(FLAT);
    // A full jump lasts 0.65 s; hammer the key through the middle of it (not close enough
    // to the landing for the jump buffer to carry a press over).
    sim.run(0.25, { jump: true });
    sim.run(0.2, (s) => ({ jump: s.ticks % 6 < 3 }));
    sim.run(0.15, {});
    expect(sim.state.grounded).toBe(false);
    expect(sim.count('jump')).toBe(1);
    sim.run(0.5, {});
    expect(sim.count('jump')).toBe(1);
  });

  it('buffers a jump pressed just before landing, and forgets one pressed too early', () => {
    const dropAndPress = (pressBeforeLanding: number): Sim => {
      // Falling 2 m takes 0.392 s.
      const sim = new Sim(FLAT, { spawn: { y: 2 } });
      const fallTime = Math.sqrt((2 * 2) / 26);
      const pressAt = fallTime - pressBeforeLanding;
      sim.run(1.2, (s) => ({ jump: s.time >= pressAt && s.time < pressAt + 0.03 }));
      return sim;
    };
    const buffered = dropAndPress(0.1);
    expect(buffered.count('land')).toBe(2);
    expect(buffered.eventsOf('jump')).toEqual([{ type: 'jump', kind: 'ground' }]);
    // The buffered jump fires on the landing tick.
    expect(buffered.timeOf('jump') - buffered.timeOf('land')).toBeLessThanOrEqual(1 / 120 + 1e-9);

    const tooEarly = dropAndPress(0.25);
    expect(tooEarly.count('jump')).toBe(0);
  });

  it('steers a little in the air but never gains speed beyond the take-off speed', () => {
    const sim = new Sim(FLAT);
    sim.run(0.6, SPRINT);
    const takeOff = sim.speed;
    sim.step({ ...SPRINT, jump: true });
    // Steer hard right for the whole jump.
    sim.runUntil((s) => s.state.grounded, { moveX: 1, jump: true }, 2, () => {
      expect(sim.speed).toBeLessThanOrEqual(takeOff + 1e-9);
    });
    expect(sim.state.position.x).toBeGreaterThan(0.8);
    expect(sim.state.position.x).toBeLessThan(3.5);

    // From a standing jump the air input can build up to airMaxWishSpeed, no more.
    const standing = new Sim(FLAT, { spawn: { y: 30 } });
    standing.run(1.4, RUN, () => expect(standing.speed).toBeLessThanOrEqual(6 + 1e-9));
    expect(standing.speed).toBeCloseTo(6, 6);
  });

  it('has no air drag without input and can brake with back input', () => {
    const coast = new Sim(FLAT, { spawn: { y: 20 } });
    coast.state.velocity.set(0, 0, -8);
    coast.run(1, {});
    expect(coast.state.velocity.z).toBe(-8);

    const brake = new Sim(FLAT, { spawn: { y: 20 } });
    brake.state.velocity.set(0, 0, -8);
    brake.run(0.5, { moveZ: -1 });
    expect(brake.state.velocity.z).toBeCloseTo(-2, 6);
  });
});

describe('landing', () => {
  it('relaxes friction right after touchdown so carried speed survives', () => {
    const sim = new Sim([slab(-200, -200, 200, 200, 0), slab(-5, -5, 5, 5, 1.2)], { spawn: { y: 1.2 } });
    sim.run(0.6, SPRINT);
    // Run off the block with no keys held: lands on the lower floor at speed.
    sim.runUntil((s) => !s.state.grounded, SPRINT, 2);
    const speed = sim.speed;
    sim.runUntil((s) => s.state.grounded, {}, 2);
    expect(sim.speed).toBeCloseTo(speed, 9);
    sim.run(0.1, {});
    // Full friction would have removed 3 m/s by now.
    expect(sim.speed).toBeGreaterThan(speed - 0.6);
    sim.run(0.5, {});
    expect(sim.speed).toBe(0);
  });

  it('reports a hard landing, slows the player and empties the flow meter', () => {
    const sim = new Sim([slab(-200, -200, 200, 200, 0), slab(-5, -20, 5, 5, 6)], { spawn: { y: 6 } });
    expect(sim.runUntil((s) => !s.state.grounded, SPRINT, 5)).toBe(true);
    expect(sim.state.flow).toBeGreaterThan(0.3);
    const speed = sim.speed;
    expect(sim.runUntil((s) => s.state.grounded, SPRINT, 3)).toBe(true);
    expect(sim.eventsOf('land')).toHaveLength(1);
    const land = sim.eventsOf('land')[0];
    expect(land.hard).toBe(true);
    expect(land.impact).toBeCloseTo(Math.sqrt(2 * 26 * 6), 1);
    expect(sim.speed).toBeLessThan(speed * 0.6 + 0.2);
    expect(sim.speed).toBeGreaterThan(speed * 0.6 - 0.2);
    expect(sim.state.flow).toBeLessThan(0.01);
  });

  it('reports a soft landing below the hard-landing speed', () => {
    const sim = new Sim(FLAT, { spawn: { y: 3 } });
    sim.runUntil((s) => s.state.grounded, {}, 2);
    const land = sim.eventsOf('land')[0];
    expect(land.hard).toBe(false);
    expect(land.impact).toBeCloseTo(Math.sqrt(2 * 26 * 3), 1);
  });
});

describe('flow', () => {
  it('rises while moving fast, drains when slow and is zeroed by running into a wall', () => {
    const sim = new Sim([slab(-200, -200, 200, 200), box(-10, 0, -60.2, 10, 4, -60)]);
    sim.run(0.3, SPRINT);
    expect(sim.state.flow).toBe(0);
    sim.run(1.7, SPRINT);
    expect(sim.state.flow).toBeGreaterThan(0.5);
    expect(sim.state.flow).toBeLessThan(0.6);
    const flow = sim.state.flow;
    // Jogging is below flowMinSpeed: the meter drains in about 1.2 s.
    sim.run(0.6, RUN);
    expect(sim.state.flow).toBeLessThan(flow);
    expect(sim.state.flow).toBeGreaterThan(0);
    sim.run(1, RUN);
    expect(sim.state.flow).toBe(0);

    sim.run(1.5, SPRINT);
    expect(sim.state.flow).toBeGreaterThan(0.3);
    sim.runUntil((s) => s.count('bump') > 0, SPRINT, 5);
    expect(sim.state.flow).toBeLessThan(0.01);
  });

  it('is held through a climb and a vault, and for a moment after them', () => {
    // A 2.2 m ledge across the path, then a 1 m block to vault on top of it.
    const sim = new Sim([slab(-200, -200, 200, 200), box(-60, 0, -80, 60, 2.2, -40), box(-60, 2.2, -60.8, 60, 3.2, -60)]);
    sim.run(3.5, SPRINT);
    expect(sim.state.flow).toBe(1);
    sim.runUntil((s) => s.state.position.z <= -37.6, SPRINT, 5);
    expect(sim.runUntil((s) => s.state.mode === 'mantle', { ...SPRINT, jump: true }, 1)).toBe(true);
    // The climb takes half a second at a standstill: without the hold that alone costs 0.4 of the meter.
    sim.runUntil((s) => s.state.mode !== 'mantle', SPRINT, 2, () => expect(sim.state.flow).toBe(1));
    expect(sim.speed).toBeLessThan(sim.config.flowMinSpeed);
    // Back above the flow speed before the hold runs out, so nothing is lost at all.
    sim.runUntil((s) => s.speed > sim.config.flowMinSpeed, SPRINT, 1, () => expect(sim.state.flow).toBe(1));
    expect(sim.count('mantleEnd')).toBe(1);

    sim.runUntil((s) => s.state.position.z <= -58.6, SPRINT, 5);
    expect(sim.runUntil((s) => s.state.mode === 'vault', { ...SPRINT, interact: true }, 1)).toBe(true);
    sim.runUntil((s) => s.state.mode !== 'vault', SPRINT, 2, () => expect(sim.state.flow).toBe(1));
    sim.run(0.5, SPRINT);
    expect(sim.state.flow).toBe(1);

    // The hold is a grace, not a loophole: dawdling after the move drains the meter as always.
    const dawdler = new Sim([slab(-200, -200, 200, 200), box(-60, 0, -80, 60, 2.2, -40)]);
    dawdler.run(3.5, SPRINT);
    dawdler.runUntil((s) => s.state.position.z <= -37.6, SPRINT, 5);
    dawdler.runUntil((s) => s.state.mode === 'mantle', { ...SPRINT, jump: true }, 1);
    dawdler.runUntil((s) => s.state.mode !== 'mantle', SPRINT, 2);
    dawdler.run(dawdler.config.flowHoldTime - 0.05, RUN);
    expect(dawdler.state.flow).toBe(1);
    dawdler.run(0.5, RUN);
    expect(dawdler.state.flow).toBeLessThan(0.7);
    dawdler.run(1.2, RUN);
    expect(dawdler.state.flow).toBe(0);
  });
});

describe('the sprinting flag', () => {
  it('is off while a wall has stopped the player, and back on once they move again', () => {
    const sim = new Sim([slab(-200, -200, 200, 200), box(-10, 0, -20.2, 10, 4, -20)]);
    sim.runUntil((s) => s.state.position.z <= -10, SPRINT, 5);
    expect(sim.state.sprinting).toBe(true);
    sim.run(2, SPRINT);
    // Shift and W are still down, but the player is standing against the wall.
    expect(sim.speed).toBeLessThan(0.01);
    expect(sim.state.sprinting).toBe(false);

    sim.run(0.5, { ...SPRINT, yaw: YAW.posX });
    expect(sim.speed).toBeGreaterThan(8);
    expect(sim.state.sprinting).toBe(true);
  });

  it('comes on with the first step from a standstill', () => {
    const sim = new Sim(FLAT);
    sim.run(0.05, SPRINT);
    expect(sim.speed).toBeGreaterThan(1);
    expect(sim.state.sprinting).toBe(true);
  });
});

describe('determinism and bookkeeping', () => {
  const playground = [
    slab(-40, -40, 40, 40),
    box(3, 0, -6, 4, 1, -3),
    box(-8, 0, -12, -7.8, 4, 6),
    box(-3, 1.1, -14, 3, 1.5, -12),
    box(6, 0, 4, 12, 2.4, 10),
    box(-2, 0, 8, 2, 0.3, 10),
  ];

  function randomKeys(random: () => number, previous: Keys): Keys {
    if (random() > 0.08) return previous;
    return {
      moveX: Math.round(random() * 2 - 1),
      moveZ: random() < 0.75 ? 1 : Math.round(random() * 2 - 1),
      sprint: random() < 0.7,
      jump: random() < 0.3,
      slide: random() < 0.2,
      interact: random() < 0.2,
      yaw: (previous.yaw ?? 0) + (random() - 0.5) * 1.5,
      pitch: (random() - 0.5) * 0.6,
    };
  }

  it('produces bit-identical results for identical inputs', () => {
    const first = new Sim(playground);
    const second = new Sim(playground);
    const randomA = createRandom(1234);
    const randomB = createRandom(1234);
    let keysA: Keys = {};
    let keysB: Keys = {};
    for (let i = 0; i < 120 * 40; i++) {
      keysA = randomKeys(randomA, keysA);
      keysB = randomKeys(randomB, keysB);
      first.step(keysA);
      second.step(keysB);
      if (i % 7 === 0) expect(snapshot(first.state)).toEqual(snapshot(second.state));
    }
    expect(snapshot(first.state)).toEqual(snapshot(second.state));
    expect(first.log).toEqual(second.log);
    // The run was not trivial.
    expect(first.count('jump')).toBeGreaterThan(5);
    expect(first.count('footstep')).toBeGreaterThan(20);
  });

  it('respawn resets everything: a used controller then behaves exactly like a fresh one', () => {
    const used = new Sim(playground);
    const random = createRandom(99);
    let keys: Keys = {};
    for (let i = 0; i < 120 * 20; i++) {
      keys = randomKeys(random, keys);
      used.step(keys);
    }
    // Leave it in the middle of something: sprinting, airborne, slide key down.
    used.step({ moveZ: 1, sprint: true, jump: true, slide: true, interact: true });
    used.respawn({ x: 1, y: 0, z: 2, yaw: 0.3 });
    // Release the keys for one tick so both sims see the same press edges afterwards.
    const fresh = new Sim(playground, { spawn: { x: 1, y: 0, z: 2, yaw: 0.3 } });

    const state = used.state;
    expect(state.position.toArray()).toEqual([1, 0, 2]);
    expect(state.prevPosition.toArray()).toEqual([1, 0, 2]);
    expect(state.velocity.toArray()).toEqual([0, 0, 0]);
    expect(state.mode).toBe('ground');
    expect(state.grounded).toBe(true);
    expect(state.flow).toBe(0);
    expect(state.speed).toBe(0);
    expect(state.crouching).toBe(false);
    expect(state.sprinting).toBe(false);
    expect(state.height).toBe(1.8);
    expect(state.eyeHeight).toBe(1.62);
    expect(state.prevEyeHeight).toBe(1.62);
    expect(state.wallSide).toBe(0);
    expect(state.modeTime).toBe(0);
    expect(state.airTime).toBe(0);
    expect(state.actionProgress).toBe(0);
    expect(state.stridePhase).toBe(0);
    expect(snapshot(used.state)).toEqual(snapshot(fresh.state));

    used.step({});
    fresh.step({});
    const randomA = createRandom(5);
    const randomB = createRandom(5);
    let keysA: Keys = {};
    let keysB: Keys = {};
    for (let i = 0; i < 120 * 15; i++) {
      keysA = randomKeys(randomA, keysA);
      keysB = randomKeys(randomB, keysB);
      used.step(keysA);
      fresh.step(keysB);
      expect(snapshot(used.state)).toEqual(snapshot(fresh.state));
    }
  });

  it('respawns in mid-air without a ground under the spawn point', () => {
    const sim = new Sim(FLAT, { spawn: { y: 5 } });
    expect(sim.state.mode).toBe('air');
    expect(sim.state.grounded).toBe(false);
    expect(sim.state.position.y).toBe(5);
    sim.runUntil((s) => s.state.grounded, {}, 2);
    expect(sim.state.position.y).toBe(0);
  });

  it('keeps prevPosition, prevEyeHeight, speed and timers current every tick', () => {
    const sim = new Sim(playground);
    const random = createRandom(42);
    let keys: Keys = {};
    let previous = sim.state.position.clone();
    let previousEye = sim.state.eyeHeight;
    let previousMode = sim.state.mode;
    let previousModeTime = sim.state.modeTime;
    for (let i = 0; i < 120 * 30; i++) {
      keys = randomKeys(random, keys);
      sim.step(keys);
      const state = sim.state;
      expect(state.prevPosition.equals(previous)).toBe(true);
      expect(state.prevEyeHeight).toBe(previousEye);
      expect(state.speed).toBe(Math.sqrt(state.velocity.x ** 2 + state.velocity.z ** 2));
      expect(state.height).toBeGreaterThanOrEqual(0.9);
      expect(state.height).toBeLessThanOrEqual(1.8);
      expect(state.flow).toBeGreaterThanOrEqual(0);
      expect(state.flow).toBeLessThanOrEqual(1);
      if (state.grounded) expect(state.airTime).toBe(0);
      if (state.mode !== 'vault' && state.mode !== 'mantle') expect(state.actionProgress).toBe(0);
      if (state.mode !== 'wallrun') expect(state.wallSide).toBe(0);
      if (state.mode === previousMode) expect(state.modeTime).toBeGreaterThan(previousModeTime);
      else expect(state.modeTime).toBeLessThanOrEqual(1 / 120 + 1e-12);
      expect(state.grounded).toBe(state.mode === 'ground' || state.mode === 'slide');
      previous = state.position.clone();
      previousEye = state.eyeHeight;
      previousMode = state.mode;
      previousModeTime = state.modeTime;
    }
  });
});
