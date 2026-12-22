import { describe, expect, it } from 'vitest';
import { box, Sim, slab, YAW } from '../support/TestWorld';

/** The key collision tests are repeated at a coarse, the default and a fine tick rate. */
const TICK_RATES = [30, 120, 240];

/** Overlap deeper than this counts as "inside geometry". */
const MAX_PENETRATION = 1e-4;

describe.each(TICK_RATES)('floors at %i Hz', (hz) => {
  const config = { fixedDt: 1 / hz };

  it('stands still on a floor without sinking or jittering', () => {
    const sim = new Sim([slab(-5, -5, 5, 5)], { config });
    sim.run(3, {}, () => {
      expect(sim.state.position.y).toBe(0);
      expect(sim.state.grounded).toBe(true);
      expect(sim.state.mode).toBe('ground');
    });
    expect(sim.count('land')).toBe(0);
  });

  it('lands on a 0.2 m slab at terminal speed', () => {
    const sim = new Sim([slab(-5, -5, 5, 5, 0, 0.2)], { config, spawn: { y: 30 } });
    sim.state.velocity.set(0, -55, 0);
    const landed = sim.runUntil((s) => s.state.grounded, {}, 3, () => {
      expect(sim.state.position.y).toBeGreaterThanOrEqual(0);
    });
    expect(landed).toBe(true);
    expect(sim.state.position.y).toBe(0);
    expect(sim.state.velocity.y).toBe(0);
    const land = sim.eventsOf('land')[0];
    expect(land.impact).toBeCloseTo(55, 5);
    expect(land.hard).toBe(true);
    sim.run(1, {}, () => expect(sim.state.position.y).toBe(0));
  });

  it('lands on a thin slab after a long free fall, moving sideways fast', () => {
    const sim = new Sim([slab(-200, -200, 200, 200, 0, 0.2)], { config, spawn: { y: 180 } });
    sim.state.velocity.set(20, 0, -20);
    const landed = sim.runUntil((s) => s.state.grounded, {}, 12);
    expect(landed).toBe(true);
    expect(sim.state.position.y).toBe(0);
    expect(sim.eventsOf('land')[0].impact).toBeCloseTo(55, 5);
  });

  it('keeps a jump from passing through a ceiling and kills the upward speed', () => {
    // Ceiling 0.5 m above the head.
    const sim = new Sim([slab(-5, -5, 5, 5), box(-5, 2.3, -5, 5, 2.5, 5)], { config });
    sim.step({ jump: true });
    let highest = 0;
    let bumped = false;
    sim.runUntil((s) => s.state.grounded, { jump: true }, 2, () => {
      highest = Math.max(highest, sim.state.position.y);
      if (Math.abs(sim.state.position.y - 0.5) < 1e-9 && sim.state.velocity.y <= 0) bumped = true;
      expect(sim.state.position.y + sim.state.height).toBeLessThanOrEqual(2.3 + 1e-9);
    });
    expect(bumped).toBe(true);
    expect(highest).toBeCloseTo(0.5, 9);
    expect(sim.state.position.y).toBe(0);
  });
});

describe.each(TICK_RATES)('walls at %i Hz', (hz) => {
  const config = { fixedDt: 1 / hz };
  // A 0.2 m thin wall at x = 6 .. 6.2, on a big floor.
  const thinWall = [slab(-20, -20, 20, 20), box(6, 0, -10, 6.2, 4, 10)];

  it('stops a 14 m/s run at a 0.2 m wall', () => {
    const sim = new Sim(thinWall, { config, spawn: { yaw: YAW.posX } });
    sim.state.velocity.set(14, 0, 0);
    sim.run(1.5, { moveZ: 1, sprint: true }, () => {
      expect(sim.state.position.x).toBeLessThanOrEqual(5.7 + 1e-9);
      expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    });
    expect(sim.state.position.x).toBeCloseTo(5.7, 9);
    expect(sim.state.velocity.x).toBe(0);
    expect(sim.count('bump')).toBe(1);
    expect(sim.eventsOf('bump')[0].speedLost).toBeGreaterThan(8);
  });

  it('stops a 55 m/s airborne body at a 0.2 m wall', () => {
    const sim = new Sim(thinWall, { config, spawn: { y: 1.5 } });
    sim.state.velocity.set(55, 4, 0);
    sim.run(1, {}, () => {
      expect(sim.state.position.x).toBeLessThanOrEqual(5.7 + 1e-9);
      expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    });
    expect(sim.state.position.x).toBeCloseTo(5.7, 9);
  });

  it('stops fast movement along every axis direction', () => {
    const room = [
      slab(-20, -20, 20, 20),
      box(6, 0, -10, 6.2, 4, 10),
      box(-6.2, 0, -10, -6, 4, 10),
      box(-10, 0, 6, 10, 4, 6.2),
      box(-10, 0, -6.2, 10, 4, -6),
    ];
    const directions: [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dirX, dirZ] of directions) {
      const sim = new Sim(room, { config });
      sim.state.velocity.set(dirX * 30, 0, dirZ * 30);
      sim.run(0.6, {}, () => expect(sim.penetration()).toBeLessThan(MAX_PENETRATION));
      expect(sim.state.position.x).toBeCloseTo(dirX * 5.7, 9);
      expect(sim.state.position.z).toBeCloseTo(dirZ * 5.7, 9);
    }
  });

  it('slides along a wall when running into it diagonally', () => {
    // A wall long enough that the two seconds of sliding never reach its end.
    const longWall = [slab(-20, -40, 20, 20), box(6, 0, -40, 6.2, 4, 10)];
    const sim = new Sim(longWall, { config, spawn: { x: 3, z: 0 } });
    // Looking 45 degrees between +X and -Z.
    const yaw = -Math.PI / 4;
    sim.run(2, { moveZ: 1, yaw }, () => {
      expect(sim.state.position.x).toBeLessThanOrEqual(5.7 + 1e-9);
      expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    });
    expect(sim.state.position.x).toBeCloseTo(5.7, 9);
    // Still travelling along the wall at a useful pace, not stuck on it.
    expect(sim.state.velocity.x).toBe(0);
    expect(-sim.state.velocity.z).toBeGreaterThan(3.5);
    expect(sim.state.position.z).toBeLessThan(-5);
  });

  it('comes to rest in an inside corner without jitter', () => {
    const corner = [slab(-20, -20, 20, 20), box(6, 0, -10, 6.2, 4, 10), box(-10, 0, -6.2, 10, 4, -6)];
    const sim = new Sim(corner, { config, spawn: { x: 2, z: -2 } });
    const yaw = -Math.PI / 4;
    sim.run(2.5, { moveZ: 1, sprint: true, yaw }, () => expect(sim.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(sim.state.position.x).toBeCloseTo(5.7, 9);
    expect(sim.state.position.z).toBeCloseTo(-5.7, 9);
    const x = sim.state.position.x;
    const z = sim.state.position.z;
    sim.run(0.5, { moveZ: 1, sprint: true, yaw }, () => {
      expect(sim.state.position.x).toBe(x);
      expect(sim.state.position.z).toBe(z);
      expect(sim.state.position.y).toBe(0);
    });
  });
});

describe('seams and edges', () => {
  it('runs across the seams of a floor built from many boxes without a hitch', () => {
    const tiles = [];
    for (let i = -2; i < 30; i++) tiles.push(slab(i * 1.3, -2, (i + 1) * 1.3, 2));
    const sim = new Sim(tiles, { spawn: { yaw: YAW.posX } });
    sim.run(3.5, { moveZ: 1, sprint: true }, () => {
      expect(sim.state.position.y).toBe(0);
      expect(sim.state.mode).toBe('ground');
    });
    // Sprint speed plus the full flow bonus: nothing on the way cost any speed.
    expect(sim.state.velocity.x).toBeCloseTo(10.5, 6);
    expect(sim.count('bump')).toBe(0);
    expect(sim.count('land')).toBe(0);
  });

  it('slides along a wall built from several boxes while pushing into it', () => {
    const parts = [slab(-40, -10, 40, 10)];
    for (let i = -4; i < 30; i++) parts.push(box(i * 1.1, 0, -3.2, (i + 1) * 1.1, 3, -3));
    const sim = new Sim(parts, { spawn: { z: -2 } });
    // Looking mostly along +X, slightly into the wall at z = -3.
    const yaw = YAW.posX + 0.35;
    sim.run(3, { moveZ: 1, sprint: true, yaw }, () => {
      expect(sim.state.position.z).toBeGreaterThanOrEqual(-2.7 - 1e-9);
      expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    });
    expect(sim.state.position.z).toBeCloseTo(-2.7, 9);
    expect(sim.state.velocity.x).toBeGreaterThan(7.5);
    expect(sim.state.position.x).toBeGreaterThan(18);
    // One bump at most (the first touch); the seams must not produce any.
    expect(sim.count('bump')).toBe(0);
  });

  it('walks off an edge cleanly: supported until the whole box has left, then falls', () => {
    const sim = new Sim([slab(-5, -5, 5, 5, 10)], { spawn: { y: 10, yaw: YAW.posX } });
    let leftAt = NaN;
    sim.run(2, { moveZ: 1 }, () => {
      const state = sim.state;
      if (state.mode === 'ground') {
        expect(state.position.y).toBe(10);
      } else if (Number.isNaN(leftAt)) {
        leftAt = state.position.x;
      }
    });
    // The feet box is 0.6 wide: it leaves the roof once its trailing side passes the edge.
    expect(leftAt).toBeGreaterThan(5.3);
    expect(leftAt).toBeLessThan(5.3 + 6 / 120 + 1e-6);
    expect(sim.state.position.y).toBeLessThan(5);
    expect(sim.count('bump')).toBe(0);
  });

  it('pushes the body out when it starts inside a collider', () => {
    const sim = new Sim([slab(-5, -5, 5, 5), box(1, 0, -1, 3, 2, 1)], { spawn: { x: 1.2, y: 0 } });
    expect(sim.penetration()).toBeGreaterThan(0.1);
    sim.run(0.2);
    expect(sim.penetration()).toBeLessThan(2e-3);
    expect(Number.isFinite(sim.state.position.x)).toBe(true);
    expect(sim.state.position.y).toBeGreaterThanOrEqual(0);
  });
});

describe.each(TICK_RATES)('steps and stairs at %i Hz', (hz) => {
  const config = { fixedDt: 1 / hz };

  it('walks up a 0.3 m ledge without losing speed', () => {
    const sim = new Sim([slab(-10, -5, 4, 5), slab(4, -5, 20, 5, 0.3)], { config, spawn: { yaw: YAW.posX } });
    sim.run(1.5, { moveZ: 1, sprint: true });
    const speedBefore = sim.speed;
    sim.runUntil((s) => s.state.position.x > 6, { moveZ: 1, sprint: true }, 3, () => {
      expect(sim.state.mode).toBe('ground');
      expect(sim.speed).toBeGreaterThanOrEqual(speedBefore - 1e-9);
    });
    expect(sim.state.position.y).toBeCloseTo(0.3, 12);
    expect(sim.count('bump')).toBe(0);
    expect(sim.count('land')).toBe(0);
  });

  it('refuses to walk up a 0.5 m ledge', () => {
    const sim = new Sim([slab(-10, -5, 4, 5), slab(4, -5, 20, 5, 0.5)], { config, spawn: { yaw: YAW.posX } });
    sim.run(2.5, { moveZ: 1, sprint: true }, () => {
      expect(sim.state.position.y).toBe(0);
      expect(sim.state.position.x).toBeLessThanOrEqual(3.7 + 1e-9);
    });
    expect(sim.state.position.x).toBeCloseTo(3.7, 9);
    expect(sim.count('bump')).toBe(1);
  });

  it('does not step up into a space without headroom', () => {
    // A 0.3 m ledge under a ceiling that leaves only 1.7 m above it.
    const sim = new Sim([slab(-10, -5, 4, 5), slab(4, -5, 20, 5, 0.3), box(3, 2.0, -5, 20, 2.4, 5)], {
      config,
      spawn: { yaw: YAW.posX },
    });
    sim.run(2.5, { moveZ: 1 }, () => {
      expect(sim.state.position.y).toBe(0);
      expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    });
    expect(sim.state.position.x).toBeCloseTo(3.7, 9);
  });

  it('climbs a flight of 0.3 m stairs at a run', () => {
    const parts = [slab(-10, -5, 4, 5)];
    for (let i = 0; i < 8; i++) parts.push(box(4 + i * 0.45, -1, -5, 4 + (i + 1) * 0.45, 0.3 * (i + 1), 5));
    parts.push(slab(4 + 8 * 0.45, -5, 30, 5, 2.4));
    const sim = new Sim(parts, { config, spawn: { yaw: YAW.posX } });
    sim.runUntil((s) => s.state.position.x > 10, { moveZ: 1 }, 5, () => {
      expect(sim.state.mode).toBe('ground');
      expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    });
    expect(sim.state.position.y).toBeCloseTo(2.4, 12);
    expect(sim.speed).toBeGreaterThan(5.9);
    expect(sim.count('bump')).toBe(0);
  });

  it('runs down 0.3 m stairs without being launched', () => {
    const parts = [slab(-10, -5, 4, 5, 2.4)];
    for (let i = 0; i < 8; i++) parts.push(box(4 + i * 0.45, -1, -5, 4 + (i + 1) * 0.45, 2.4 - 0.3 * (i + 1), 5));
    parts.push(slab(4 + 8 * 0.45, -5, 40, 5, 0));
    const sim = new Sim(parts, { config, spawn: { y: 2.4, yaw: YAW.posX } });
    sim.runUntil((s) => s.state.position.x > 12, { moveZ: 1, sprint: true }, 5, () => {
      expect(sim.state.mode).toBe('ground');
      expect(sim.state.grounded).toBe(true);
      expect(sim.state.velocity.y).toBe(0);
    });
    expect(sim.state.position.y).toBe(0);
    expect(sim.count('land')).toBe(0);
    expect(sim.speed).toBeGreaterThan(8.5);
  });

  it('keeps the eye path continuous on stairs (the camera sees a ramp, not steps)', () => {
    const parts = [slab(-10, -5, 4, 5)];
    for (let i = 0; i < 6; i++) parts.push(box(4 + i * 0.45, -1, -5, 4 + (i + 1) * 0.45, 0.3 * (i + 1), 5));
    parts.push(slab(4 + 6 * 0.45, -5, 30, 5, 1.8));
    const sim = new Sim(parts, { config, spawn: { yaw: YAW.posX } });
    let previousEye = sim.state.position.y + sim.state.eyeHeight;
    let lowestEyeHeight = Infinity;
    sim.runUntil((s) => s.state.position.x > 9, { moveZ: 1 }, 5, () => {
      const rise = sim.state.position.y + sim.state.eyeHeight - previousEye;
      // The eye only ever climbs, and in small increments: no tick jumps a whole 0.3 m step.
      expect(rise).toBeGreaterThan(-1e-9);
      expect(rise).toBeLessThan(Math.max(0.075, 7.5 / hz));
      previousEye += rise;
      lowestEyeHeight = Math.min(lowestEyeHeight, sim.state.eyeHeight);
    });
    // It trails the body by less than a step and a half.
    expect(lowestEyeHeight).toBeGreaterThan(sim.config.standEyeHeight - 0.45);
    sim.run(1, { moveZ: 1 });
    expect(sim.state.eyeHeight).toBeCloseTo(sim.config.standEyeHeight, 3);
  });

  it('keeps the eye close to the body when sprinting down steep stairs', () => {
    const parts = [slab(-10, -5, 4, 5, 7)];
    for (let i = 0; i < 20; i++) parts.push(box(4 + i * 0.35, -1, -5, 4 + (i + 1) * 0.35, 7 - 0.35 * (i + 1), 5));
    parts.push(slab(4 + 20 * 0.35, -5, 60, 5, 0));
    const sim = new Sim(parts, { config, spawn: { y: 7, yaw: YAW.posX } });
    let highestEyeHeight = 0;
    sim.runUntil((s) => s.state.position.x > 12, { moveZ: 1, sprint: true }, 4, () => {
      expect(sim.state.grounded).toBe(true);
      expect(sim.state.eyeHeight).toBeLessThanOrEqual(sim.config.standEyeHeight + 0.45 + 1e-9);
      expect(sim.state.eyeHeight).toBeGreaterThanOrEqual(sim.config.standEyeHeight - 1e-9);
      highestEyeHeight = Math.max(highestEyeHeight, sim.state.eyeHeight);
    });
    expect(sim.state.position.y).toBe(0);
    // Descending at about 9 m/s the eye does lag, but by less than half a metre.
    expect(highestEyeHeight).toBeGreaterThan(sim.config.standEyeHeight + 0.2);
  });
});
