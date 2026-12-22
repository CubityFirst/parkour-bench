/**
 * The first-person view, measured frame by frame through the game's own frame loop
 * (see ViewRig). Each block pins down one thing a player would feel as a hitch: the numbers
 * in the comments are what the view did before it was fixed.
 */
import { describe, expect, it } from 'vitest';
import { renderedStridePhase } from '../../src/player/FirstPersonCamera';
import { PLAYER } from '../../src/player/PlayerConfig';
import type { ColliderSpec } from '../../src/world/types';
import type { Keys } from '../support/TestWorld';
import { box, Sim, slab } from '../support/TestWorld';
import { nearPlaneInsideWorld, steps, ViewRig } from './support/ViewRig';
import type { ViewSample } from './support/ViewRig';

const FLOOR = slab(-40, -200, 40, 40);
const SPRINT: Keys = { moveZ: 1, sprint: true };
const SLIDE: Keys = { moveZ: 1, sprint: true, slide: true };
const BASE_FOV = 74;
const MM = 0.001;

/** A rig that has been sprinting toward -Z long enough to be at full speed. */
function sprinting(rate: number, boxes: ColliderSpec[] = [FLOOR], seconds = 1.6): ViewRig {
  const rig = new ViewRig(new Sim(boxes));
  rig.run(rate, seconds, SPRINT);
  return rig;
}

/** How far the view came down in each frame (positive = down). */
function descents(samples: readonly ViewSample[]): number[] {
  return steps(samples, (sample) => sample.y).map((step) => -step);
}

/** Largest change from one frame's step to the next: what a jolt looks like in numbers. */
function roughness(stepsPerFrame: readonly number[]): number {
  let worst = 0;
  for (let i = 1; i < stepsPerFrame.length; i++) worst = Math.max(worst, Math.abs(stepsPerFrame[i] - stepsPerFrame[i - 1]));
  return worst;
}

describe('going into a slide and out of it', () => {
  it('sets off gently instead of at full speed', () => {
    const rig = sprinting(60);
    const start = rig.samples.length;
    rig.run(60, 0.6, SLIDE);
    const down = descents(rig.samples.slice(start - 1));
    // Was 170 mm in the very first frame (a third of the way down at once).
    expect(down[0]).toBeLessThan(40 * MM);
    expect(Math.max(...down)).toBeLessThan(110 * MM);
    expect(down.indexOf(Math.max(...down))).toBeGreaterThanOrEqual(2);
    const low = rig.samples[rig.samples.length - 1];
    expect(low.y - low.feetY).toBeLessThan(PLAYER.slideEyeHeight + 0.04);

    const end = rig.samples.length;
    rig.run(60, 0.7, SPRINT);
    const up = steps(rig.samples.slice(end - 1), (sample) => sample.y - sample.feetY);
    expect(up[0]).toBeLessThan(40 * MM);
    expect(Math.max(...up)).toBeLessThan(100 * MM);
    const tall = rig.samples[rig.samples.length - 1];
    expect(tall.eyeHeight).toBeGreaterThan(PLAYER.standEyeHeight - 0.02);
  });

  it.each([30, 60, 90, 144, 240])('takes the same time at %i frames per second', (rate) => {
    const rig = sprinting(rate);
    const before = rig.samples[rig.samples.length - 1];
    const travel = PLAYER.standEyeHeight - PLAYER.slideEyeHeight;
    rig.run(rate, 0.8, SLIDE, (sample) => sample.y - sample.feetY < PLAYER.slideEyeHeight + 0.05 * travel);
    const taken = rig.samples[rig.samples.length - 1].time - before.time;
    expect(taken).toBeGreaterThan(0.27);
    expect(taken).toBeLessThan(0.37);
  });

  it.each([60, 144])('is under a duct before the lens gets there, however late the key is pressed (%i Hz)', (rate) => {
    // A duct across the way with 1.2 m clear below it, as on the level's slide roof.
    const duct = box(-3, 1.2, -30, 3, 2.2, -26);
    for (let press = 0.32; press <= 4; press += 0.04) {
      const rig = new ViewRig(new Sim([FLOOR, duct]));
      let pressed = false;
      let worstDrop = 0;
      let previousY = Infinity;
      for (let frame = 0; frame < rate * 5 && rig.state.position.z > -32; frame++) {
        const sample = rig.frame(1 / rate, (sim) => {
          if (sim.state.position.z < -26 + press) pressed = true;
          return pressed ? SLIDE : SPRINT;
        });
        if (pressed) worstDrop = Math.max(worstDrop, previousY - sample.y);
        previousY = sample.y;
        expect(nearPlaneInsideWorld(rig, rig.sim.world), `pressed ${press.toFixed(2)} m before the duct`).toBe(false);
      }
      // With a tenth of a second or more in hand the player gets through, and the view is not
      // thrown down on the way: it was 424 mm in one 60 Hz frame.
      if (press >= 1.04) expect(rig.state.position.z, `pressed ${press.toFixed(2)} m before`).toBeLessThanOrEqual(-32);
      if (rate === 60 && press >= 1.04) expect(worstDrop, `pressed ${press.toFixed(2)} m before`).toBeLessThan(150 * MM);
    }
  });
});

describe('running up stairs', () => {
  const stairs = Array.from({ length: 10 }, (_, i) =>
    box(-3, 0, -20 - 0.5 * (i + 1), 3, 0.2 * (i + 1), -20 - 0.5 * i),
  );
  const landing = box(-3, 0, -80, 3, 2, -25);

  it.each([
    [60, 20],
    [144, 6],
  ])('carries the view up a ramp, not up the steps (%i Hz)', (rate, roughestMillimetres) => {
    const rig = new ViewRig(new Sim([FLOOR, ...stairs, landing]));
    rig.run(rate, 3.2, SPRINT);
    expect(rig.state.position.y).toBe(2);
    const onFlight = rig.samples.filter((sample) => sample.feetY > 0.3 && sample.feetY < 1.7);
    const rise = steps(onFlight, (sample) => sample.y);
    // Was a 24 Hz sawtooth: 32..113 mm per 60 Hz frame, 81 mm from one frame to the next.
    expect(Math.min(...rise)).toBeGreaterThan(0);
    expect(roughness(rise)).toBeLessThan(roughestMillimetres * MM);
    if (rate === 60) {
      expect(Math.min(...rise)).toBeGreaterThan(40 * MM);
      expect(Math.max(...rise)).toBeLessThan(95 * MM);
    }
  });
});

describe('landing', () => {
  const heights = [1.2, 2.5, 4, 7];
  const rates = [60, 90, 144, 240];

  it.each(rates)('hands the fall over to the dip without racing ahead or standing still (%i Hz)', (rate) => {
    for (const height of heights) {
      // A few centimetres of difference move the touchdown through every part of a tick and of a frame.
      for (let shift = 0; shift < 12; shift++) {
        const sim = new Sim([FLOOR], { spawn: { x: 0, y: height + shift * 0.013, z: 0 } });
        const rig = new ViewRig(sim);
        rig.run(rate, 2.5);
        const impact = sim.eventsOf('land')[0].impact;
        const down = descents(rig.samples);
        const fastest = Math.max(...down);
        // Never faster than the fall itself: was 199 mm in the touchdown frame of a 152 mm-per-frame fall.
        expect(fastest).toBeLessThanOrEqual((impact / rate) * 1.002);
        // From the touchdown to the bottom of the dip the view only ever slows down:
        // was 160 -> 9 -> 42 mm (a frame standing still), then 66 -> 54 -> 7 -> 19 at 144 Hz.
        for (let i = down.indexOf(fastest); i < down.length - 1 && down[i + 1] > 0; i++) {
          expect(down[i + 1], `drop ${height} m, shift ${shift}, frame ${i}`).toBeLessThanOrEqual(down[i] + 0.2 * MM);
        }
      }
    }
  });

  it('dips in proportion to the impact and is settled within half a second', () => {
    let previousDip = 0;
    for (const height of [0.6, 1.2, 2.5, 4, 7]) {
      const sim = new Sim([FLOOR], { spawn: { x: 0, y: height, z: 0 } });
      const rig = new ViewRig(sim);
      rig.run(60, 3);
      const landed = rig.samples.findIndex((sample) => sample.grounded);
      const after = rig.samples.slice(landed);
      const dip = -Math.min(...after.map((sample) => sample.offset));
      expect(dip).toBeGreaterThan(previousDip);
      expect(dip).toBeLessThanOrEqual(0.16 + 1e-9);
      previousDip = dip;
      // Critically damped: back up without rising above where it rests.
      expect(Math.max(...after.slice(2).map((sample) => sample.offset))).toBeLessThan(1 * MM);
      const settled = after.filter((sample) => sample.time - after[0].time > 0.5);
      expect(Math.max(...settled.map((sample) => Math.abs(sample.offset)))).toBeLessThan(4 * MM);
    }
    expect(previousDip).toBeGreaterThan(0.12);
  });

  it('keeps the landing of an ordinary jump light', () => {
    const sim = new Sim([FLOOR]);
    const rig = new ViewRig(sim);
    rig.run(60, 0.9, { jump: true });
    const impact = sim.eventsOf('land')[0].impact;
    expect(impact).toBeGreaterThan(8);
    expect(impact).toBeLessThan(9);
    const landed = rig.samples.findIndex((sample, index) => index > 5 && sample.grounded);
    const dip = -Math.min(...rig.samples.slice(landed).map((sample) => sample.offset));
    expect(dip).toBeGreaterThan(0.025);
    expect(dip).toBeLessThan(0.06);
  });
});

describe('head bob and stride', () => {
  it.each([60, 90, 144])('advances the stride evenly on every frame at %i Hz', (rate) => {
    const rig = sprinting(rate, [FLOOR], 3);
    const advances: number[] = [];
    let previous = renderedStridePhase(rig.state, rig.alpha);
    for (let frame = 0; frame < rate; frame++) {
      rig.frame(1 / rate, SPRINT);
      const phase = renderedStridePhase(rig.state, rig.alpha);
      advances.push((phase - previous + 4 * Math.PI) % (2 * Math.PI));
      previous = phase;
    }
    // Read at tick resolution the stride stood still in one frame out of six at 144 Hz.
    const mean = advances.reduce((sum, advance) => sum + advance, 0) / advances.length;
    expect(Math.min(...advances)).toBeGreaterThan(mean * 0.98);
    expect(Math.max(...advances)).toBeLessThan(mean * 1.02);
  });

  it('bobs smoothly when the frame rate is not the tick rate', () => {
    const rig = sprinting(144, [FLOOR], 3);
    const bob = steps(rig.samples.slice(-144), (sample) => sample.offset);
    // A smooth bob of this size changes its step by 1.5 mm per frame at most; it was 7.8 mm.
    expect(roughness(bob)).toBeLessThan(2.2 * MM);
  });

  it('stays subtle and bottoms out just after each footstep', () => {
    const sim = new Sim([FLOOR]);
    const rig = new ViewRig(sim);
    rig.run(120, 3, SPRINT);
    const tail = rig.samples.slice(-240);
    const offsets = tail.map((sample) => sample.offset);
    expect(Math.max(...offsets)).toBeLessThan(0.03);
    expect(Math.min(...offsets)).toBeGreaterThan(-0.03);
    // Every footstep of the last second is followed by a low point within 40 ms.
    const from = tail[0].time;
    const footsteps = sim.log.filter((entry) => entry.event.type === 'footstep' && entry.time > from + 0.1 && entry.time < from + 1.8);
    expect(footsteps.length).toBeGreaterThan(6);
    for (const footstep of footsteps) {
      const window = tail.filter((sample) => sample.time >= footstep.time - 0.06 && sample.time <= footstep.time + 0.1);
      const lowest = window.reduce((best, sample) => (sample.offset < best.offset ? sample : best));
      expect(lowest.time - footstep.time).toBeGreaterThan(-0.005);
      expect(lowest.time - footstep.time).toBeLessThan(0.04);
    }
  });
});

describe('reduced camera motion', () => {
  it('leaves nothing but the place the player is in, and a quarter of the speed lens', () => {
    const rig = new ViewRig(new Sim([FLOOR]));
    rig.camera.setReduceMotion(true);
    rig.body.setReduceMotion(true);
    rig.run(60, 2, SPRINT);
    rig.frame(1 / 60, { ...SPRINT, jump: true });
    rig.run(60, 1.2, { ...SPRINT, jump: true });
    rig.run(60, 0.6, { moveX: 1, moveZ: 1, sprint: true });
    expect(rig.sim.count('land')).toBeGreaterThan(0);
    for (const sample of rig.samples) {
      expect(Math.abs(sample.offset)).toBeLessThan(1e-9);
      expect(Math.abs(sample.roll)).toBe(0);
      expect(Math.abs(sample.pitch)).toBe(0);
      expect(sample.fov).toBeLessThanOrEqual(BASE_FOV + 2.76);
    }
  });

  it('still eases the view into a slide: that removes motion, it does not add any', () => {
    const rig = new ViewRig(new Sim([FLOOR]));
    rig.camera.setReduceMotion(true);
    rig.run(60, 1.6, SPRINT);
    const start = rig.samples.length;
    rig.run(60, 0.6, SLIDE);
    const window = rig.samples.slice(start - 1);
    expect(descents(window)[0]).toBeLessThan(40 * MM);
    for (const sample of window) {
      expect(Math.abs(sample.roll)).toBe(0);
      expect(Math.abs(sample.pitch)).toBe(0);
    }
  });
});

describe('respawn', () => {
  it('starts from a settled view whatever was going on', () => {
    const rig = sprinting(60);
    rig.run(60, 0.2, SLIDE);
    rig.frame(1 / 60, { ...SPRINT, jump: true });
    rig.run(60, 0.1, { moveX: 1, moveZ: 1, sprint: true, jump: true });
    rig.respawn(5, 0, 5, Math.PI / 2);
    const first = rig.frame(1 / 60);
    expect(first.x).toBe(5);
    expect(first.z).toBe(5);
    expect(first.y).toBeCloseTo(PLAYER.standEyeHeight, 9);
    expect(Math.abs(first.roll)).toBe(0);
    expect(Math.abs(first.pitch)).toBe(0);
    expect(first.fov).toBe(BASE_FOV);
    rig.run(60, 0.5);
    for (const sample of rig.samples.slice(-30)) {
      expect(sample.y).toBeCloseTo(PLAYER.standEyeHeight, 9);
      expect(sample.fov).toBeCloseTo(BASE_FOV, 6);
    }
  });
});
