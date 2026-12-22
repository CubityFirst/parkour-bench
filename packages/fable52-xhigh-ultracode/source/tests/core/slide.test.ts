import { describe, expect, it } from 'vitest';
import type { Keys } from '../support/TestWorld';
import { box, Sim, slab } from '../support/TestWorld';

const FLOOR = slab(-200, -200, 200, 200);
const SPRINT: Keys = { moveZ: 1, sprint: true };
const SLIDE: Keys = { moveZ: 1, sprint: true, slide: true };
const MAX_PENETRATION = 1e-4;

/** A sim that has sprinted up to exactly 9 m/s toward -Z on a flat floor (plus extra boxes). */
function sprinting(extra: ReturnType<typeof box>[] = [], config = {}): Sim {
  const sim = new Sim([FLOOR, ...extra], { config });
  sim.runUntil((s) => s.speed >= 9, SPRINT, 2);
  return sim;
}

describe('slide', () => {
  it('drops the box at once, eases the eye down, boosts once and then decays', () => {
    const sim = sprinting();
    const entrySpeed = sim.speed;
    const startZ = sim.state.position.z;
    sim.step(SLIDE);
    expect(sim.state.mode).toBe('slide');
    expect(sim.state.crouching).toBe(true);
    expect(sim.state.height).toBe(0.9);
    expect(sim.state.grounded).toBe(true);
    // The eye has only begun to come down.
    expect(sim.state.eyeHeight).toBeLessThan(1.62);
    expect(sim.state.eyeHeight).toBeGreaterThan(1.4);
    const start = sim.eventsOf('slideStart')[0];
    expect(start.speed).toBeCloseTo(entrySpeed + 1.2, 6);
    expect(sim.speed).toBeGreaterThan(entrySpeed + 1.1);

    let previousSpeed = sim.speed;
    let previousEye = sim.state.eyeHeight;
    const startTime = sim.time;
    sim.runUntil((s) => s.state.mode !== 'slide', SLIDE, 5, () => {
      if (sim.state.mode !== 'slide') return;
      expect(sim.speed).toBeLessThan(previousSpeed);
      // Friction is a constant deceleration.
      expect(previousSpeed - sim.speed).toBeCloseTo(4.2 / 120, 6);
      expect(sim.state.eyeHeight).toBeLessThanOrEqual(previousEye);
      previousSpeed = sim.speed;
      previousEye = sim.state.eyeHeight;
    });
    expect(sim.state.eyeHeight).toBeGreaterThanOrEqual(0.68);
    const duration = sim.time - startTime;
    const distance = startZ - sim.state.position.z;
    // v0 = 10.2 down to 2.6 at 4.2 m/s^2.
    expect(duration).toBeCloseTo((entrySpeed + 1.2 - 2.6) / 4.2, 1);
    expect(distance).toBeCloseTo(((entrySpeed + 1.2) ** 2 - 2.6 ** 2) / (2 * 4.2), 0);
    expect(sim.count('slideEnd')).toBe(1);
    // Out in the open the player stands back up, and the eye follows smoothly.
    expect(sim.state.mode).toBe('ground');
    expect(sim.state.crouching).toBe(false);
    expect(sim.state.height).toBe(1.8);
    sim.run(0.6, SLIDE);
    expect(sim.state.eyeHeight).toBeCloseTo(1.62, 2);
    // Still holding the key does not start another slide by itself.
    expect(sim.count('slideStart')).toBe(1);
  });

  it('settles the eye at slide height with a 10-14 Hz response', () => {
    const sim = sprinting();
    sim.step(SLIDE);
    sim.run(1 / 12 - 1 / 120, SLIDE);
    // After one time constant about 63 % of the way down.
    const travelled = (1.62 - sim.state.eyeHeight) / (1.62 - 0.68);
    expect(travelled).toBeGreaterThan(0.55);
    expect(travelled).toBeLessThan(0.75);
    sim.run(0.6, SLIDE);
    expect(sim.state.eyeHeight).toBeCloseTo(0.68, 2);
  });

  it('needs speed and solid ground to start', () => {
    const still = new Sim([FLOOR]);
    still.run(0.3, { slide: true });
    expect(still.count('slideStart')).toBe(0);
    expect(still.state.mode).toBe('ground');
    expect(still.state.crouching).toBe(false);

    const slow = new Sim([FLOOR]);
    slow.run(0.08, { moveZ: 1 });
    expect(slow.speed).toBeLessThan(4);
    slow.step({ moveZ: 1, slide: true });
    expect(slow.state.mode).toBe('ground');
  });

  it('grants the boost only once per cooldown and never above the slide speed cap', () => {
    const sim = sprinting();
    sim.step(SLIDE);
    sim.run(0.3, SLIDE);
    sim.run(0.1, SPRINT);
    expect(sim.state.mode).toBe('ground');
    const before = sim.speed;
    sim.step(SLIDE);
    expect(sim.state.mode).toBe('slide');
    // Second slide 0.4 s after the first: no boost.
    expect(sim.eventsOf('slideStart')[1].speed).toBeCloseTo(before, 1);
    expect(sim.speed).toBeLessThanOrEqual(before + 1e-9);

    const fast = new Sim([FLOOR]);
    fast.state.velocity.set(0, 0, -12);
    fast.step(SLIDE);
    expect(fast.eventsOf('slideStart')[0].speed).toBeCloseTo(12.5, 1);
    const faster = new Sim([FLOOR]);
    faster.state.velocity.set(0, 0, -14);
    faster.step(SLIDE);
    // Already above the cap: the slide keeps the speed but adds nothing.
    expect(faster.eventsOf('slideStart')[0].speed).toBeLessThanOrEqual(14);
    expect(faster.eventsOf('slideStart')[0].speed).toBeGreaterThan(13.8);
  });

  it('ends when the key is released, but not before the minimum slide time', () => {
    const sim = sprinting();
    sim.step(SLIDE);
    const start = sim.time;
    sim.runUntil((s) => s.state.mode !== 'slide', SPRINT, 2);
    expect(sim.time - start).toBeGreaterThanOrEqual(0.25 - 1e-9);
    expect(sim.time - start).toBeLessThan(0.28);
    expect(sim.state.crouching).toBe(false);
    expect(sim.state.height).toBe(1.8);
    // Most of the speed is still there: the slide is a momentum move.
    expect(sim.speed).toBeGreaterThan(9);

    const held = sprinting();
    held.step(SLIDE);
    held.run(0.6, SLIDE);
    expect(held.state.mode).toBe('slide');
    held.step(SPRINT);
    expect(held.state.mode).toBe('ground');
  });

  it('bends the slide toward the view at a limited rate', () => {
    const sim = sprinting();
    sim.step(SLIDE);
    // Look 90 degrees to the left (toward -X) for half a second.
    sim.run(0.5, { ...SLIDE, yaw: Math.PI / 2 });
    const heading = Math.atan2(-sim.state.velocity.x, -sim.state.velocity.z);
    expect(heading).toBeCloseTo(2.2 * 0.5, 1);
    expect(sim.state.mode).toBe('slide');
  });

  it('passes under a beam with 1.1 m of clearance that stops a standing player', () => {
    const beam = box(-3, 1.1, -14.5, 3, 2.2, -14);

    const standing = sprinting([beam]);
    standing.run(2, SPRINT, () => expect(standing.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(standing.state.position.z).toBeCloseTo(-13.7, 6);
    expect(standing.count('bump')).toBe(1);

    const sliding = sprinting([beam]);
    sliding.runUntil((s) => s.state.position.z < -9, SPRINT, 3);
    let passed = false;
    sliding.run(1.2, (s) => ({ ...SLIDE, slide: s.state.position.z > -16 }), () => {
      const state = sliding.state;
      expect(sliding.penetration()).toBeLessThan(MAX_PENETRATION);
      const underBeam = state.position.z - 0.3 < -14 && state.position.z + 0.3 > -14.5;
      if (underBeam) {
        // The camera must be below the beam too, with a margin for the near plane.
        expect(state.eyeHeight).toBeLessThanOrEqual(1.1 - 0.05);
        expect(state.height).toBe(0.9);
      }
      if (state.position.z < -14.8) passed = true;
    });
    expect(passed).toBe(true);
    expect(sliding.count('bump')).toBe(0);
    expect(sliding.state.mode).toBe('ground');
    expect(sliding.state.crouching).toBe(false);
    expect(sliding.state.height).toBe(1.8);
    expect(sliding.speed).toBeGreaterThan(8);
  });

  it('keeps the eye under a beam even when the slide starts right in front of it', () => {
    const beam = box(-3, 1.1, -14.5, 3, 2.2, -14);
    for (const startAt of [-13.2, -13.4, -13.6]) {
      const sim = sprinting([beam]);
      sim.runUntil((s) => s.state.position.z < startAt, SPRINT, 3);
      sim.run(0.8, SLIDE, () => {
        const state = sim.state;
        const underBeam = state.position.z - 0.3 < -14 && state.position.z + 0.3 > -14.5;
        if (underBeam) expect(state.eyeHeight).toBeLessThanOrEqual(1.1 - 0.05);
        expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
      });
      expect(sim.state.position.z).toBeLessThan(-15);
    }
  });

  it('stays crouched under a long low ceiling, crawls out and stands up automatically', () => {
    // 30 m of ceiling 1.1 m above the floor: far longer than any slide.
    const ceiling = box(-3, 1.1, -45, 3, 1.5, -15);
    const sim = sprinting([ceiling]);
    sim.runUntil((s) => s.state.position.z < -12.5, SPRINT, 3);
    sim.step(SLIDE);
    expect(sim.state.mode).toBe('slide');

    // Let go of the slide key at once: the slide must carry on under the ceiling anyway.
    const seen = { crawl: false, jumped: false };
    const exited = sim.runUntil(
      (s) => s.state.position.z < -45.5,
      // Keep trying to jump while underneath (the last press may fire once outside).
      (s) => ({ ...SPRINT, jump: s.state.position.z < -15.5 && s.ticks % 40 < 20 }),
      40,
      () => {
        const state = sim.state;
        expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
        const under = state.position.z - 0.3 < -15 && state.position.z + 0.3 > -45;
        if (under) {
          expect(state.position.y).toBe(0);
          expect(state.height).toBe(0.9);
          expect(state.crouching).toBe(true);
          expect(state.eyeHeight).toBeLessThanOrEqual(1.05);
          // Jumping without headroom is not allowed.
          expect(state.mode === 'slide' || state.mode === 'ground').toBe(true);
          if (state.mode === 'ground') {
            seen.crawl = true;
            expect(sim.speed).toBeLessThanOrEqual(2.8 + 1e-6);
            expect(state.sprinting).toBe(false);
          }
        }
      },
    );
    expect(exited).toBe(true);
    expect(seen.crawl).toBe(true);
    // Never stuck: the crawl kept moving at crouch speed all the way through.
    expect(sim.count('jump')).toBeLessThanOrEqual(1);
    sim.runUntil((s) => s.state.grounded, SPRINT, 2);
    sim.run(0.3, SPRINT);
    expect(sim.state.crouching).toBe(false);
    expect(sim.state.height).toBe(1.8);
    sim.run(0.8, SPRINT);
    expect(sim.speed).toBeGreaterThan(8.5);
    expect(sim.state.eyeHeight).toBeCloseTo(1.62, 2);
  });

  it('can turn around and crawl back out from under a low ceiling', () => {
    const ceiling = box(-3, 1.1, -45, 3, 1.5, -15);
    const sim = sprinting([ceiling]);
    sim.runUntil((s) => s.state.position.z < -12.5, SPRINT, 3);
    sim.step(SLIDE);
    sim.runUntil((s) => s.state.mode === 'ground', SLIDE, 5);
    expect(sim.state.crouching).toBe(true);
    // Standing still under the ceiling stays low and stable.
    sim.run(0.5, {}, () => {
      expect(sim.state.height).toBe(0.9);
      expect(sim.state.position.y).toBe(0);
    });
    const out = sim.runUntil((s) => s.state.position.z > -14.5, { moveZ: 1, yaw: Math.PI }, 15, () => {
      expect(sim.penetration()).toBeLessThan(MAX_PENETRATION);
    });
    expect(out).toBe(true);
    sim.run(0.2, { moveZ: 1, yaw: Math.PI });
    expect(sim.state.crouching).toBe(false);
  });

  it('jumps out of a slide keeping the full horizontal speed', () => {
    const sim = sprinting();
    sim.step(SLIDE);
    sim.run(0.3, SLIDE);
    const speed = sim.speed;
    expect(speed).toBeGreaterThan(8.5);
    sim.step({ ...SLIDE, jump: true });
    expect(sim.state.mode).toBe('air');
    expect(sim.state.velocity.y).toBeGreaterThan(8);
    expect(sim.state.height).toBe(1.8);
    expect(sim.state.crouching).toBe(false);
    // Only the slide friction of that one tick is gone.
    expect(sim.speed).toBeGreaterThan(speed - 0.05);
    expect(sim.eventsOf('jump')).toEqual([{ type: 'jump', kind: 'slide' }]);
    expect(sim.count('slideEnd')).toBe(1);
    const jumpSpeed = sim.speed;
    sim.run(0.3, { ...SPRINT, jump: true });
    expect(sim.speed).toBeCloseTo(jumpSpeed, 6);
  });

  it('slides on landing when the key was pressed shortly before touchdown', () => {
    const block = slab(-5, -5, 5, 5, 1.5);
    const sim = new Sim([FLOOR, block], { spawn: { y: 1.5 } });
    sim.runUntil((s) => !s.state.grounded, SPRINT, 3);
    // 1.5 m of fall takes 0.34 s; tap the key 0.15 s before landing.
    const left = sim.time;
    sim.runUntil(
      (s) => s.state.grounded,
      (s) => ({ ...SPRINT, slide: s.time >= left + 0.19 && s.time < left + 0.23 }),
      2,
    );
    sim.step(SPRINT);
    expect(sim.state.mode).toBe('slide');
    expect(sim.count('slideStart')).toBe(1);

    // Pressed far too early and released: no slide.
    const early = new Sim([FLOOR, block], { spawn: { y: 1.5 } });
    early.runUntil((s) => !s.state.grounded, SPRINT, 3);
    const earlyLeft = early.time;
    early.runUntil(
      (s) => s.state.grounded,
      (s) => ({ ...SPRINT, slide: s.time < earlyLeft + 0.05 }),
      2,
    );
    early.step(SPRINT);
    expect(early.state.mode).toBe('ground');

    // Pressed early but still held at touchdown: slides.
    const held = new Sim([FLOOR, block], { spawn: { y: 1.5 } });
    held.runUntil((s) => !s.state.grounded, SPRINT, 3);
    held.runUntil((s) => s.state.grounded, SLIDE, 2);
    held.step(SLIDE);
    expect(held.state.mode).toBe('slide');
  });

  it('continues low through the air when sliding off an edge', () => {
    const roof = slab(-5, -12, 5, 5, 3);
    const sim = new Sim([FLOOR, roof], { spawn: { y: 3 } });
    sim.runUntil((s) => s.state.position.z < -9, SPRINT, 3);
    sim.step(SLIDE);
    sim.runUntil((s) => !s.state.grounded, SLIDE, 3);
    expect(sim.state.mode).toBe('air');
    expect(sim.state.crouching).toBe(true);
    expect(sim.state.height).toBe(0.9);
    const speed = sim.speed;
    sim.runUntil((s) => s.state.grounded, SLIDE, 3, () => {
      if (!sim.state.grounded) expect(sim.state.height).toBe(0.9);
    });
    // Still holding the key: the slide resumes on the lower floor with its speed.
    expect(sim.state.mode).toBe('slide');
    expect(sim.speed).toBeCloseTo(speed, 6);
    expect(sim.state.position.y).toBe(0);

    // Without the key the body opens up in the air and lands standing.
    const released = new Sim([FLOOR, roof], { spawn: { y: 3 } });
    released.runUntil((s) => s.state.position.z < -9, SPRINT, 3);
    released.step(SLIDE);
    released.runUntil((s) => !s.state.grounded, SLIDE, 3);
    released.run(0.1, SPRINT);
    expect(released.state.crouching).toBe(false);
    expect(released.state.height).toBe(1.8);
    released.runUntil((s) => s.state.grounded, SPRINT, 3);
    expect(released.state.mode).toBe('ground');
  });

  it('ends a slide that hits a wall instead of getting stuck against it', () => {
    const wall = box(-3, 0, -14.2, 3, 3, -14);
    const sim = sprinting([wall]);
    sim.runUntil((s) => s.state.position.z < -11, SPRINT, 3);
    sim.step(SLIDE);
    sim.run(1, SLIDE, () => expect(sim.penetration()).toBeLessThan(MAX_PENETRATION));
    expect(sim.state.mode).toBe('ground');
    expect(sim.state.crouching).toBe(false);
    expect(sim.count('bump')).toBe(1);
    expect(sim.state.position.z).toBeCloseTo(-13.7, 6);
    // And the player can walk away.
    sim.run(1, { moveZ: 1, yaw: Math.PI });
    expect(sim.state.position.z).toBeGreaterThan(-10);
  });
});
