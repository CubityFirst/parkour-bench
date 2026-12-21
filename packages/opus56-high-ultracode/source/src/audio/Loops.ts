import { Filter, Random, SAMPLE_RATE, addGrit, bandNoise, finaliseLoop, lerp, makeSeamless, periodicDrift } from './Dsp.ts';

/** Seamless stereo beds that play for ever; the soundscape only turns their gains and filters. */
type Sound = Float32Array[];

const OVERLAP = Math.round(0.5 * SAMPLE_RATE);

/** Air rushing past the ears: pink-leaning noise with turbulent buffeting, decorrelated left and right. */
export function windLoop(seed: number): Sound {
  const length = 7 * SAMPLE_RATE;
  return finaliseLoop([0, 1].map((side) => {
    const random = new Random(seed + side * 101);
    const rumble = bandNoise(length + OVERLAP, random, 45, 210);
    const body = bandNoise(length + OVERLAP, random, 160, 900);
    const hiss = bandNoise(length + OVERLAP, random, 700, 5200);
    const mix = new Float32Array(length + OVERLAP);
    for (let i = 0; i < mix.length; i++) mix[i] = rumble[i] * 0.75 + body[i] * 0.6 + hiss[i] * 0.3;
    const loop = makeSeamless(mix, length);
    const buffeting = periodicDrift(length, 58, random);
    const gusts = periodicDrift(length, 6, random);
    for (let i = 0; i < length; i++) loop[i] *= (0.6 + 0.55 * buffeting[i]) * (0.75 + 0.4 * gusts[i]);
    return loop;
  }));
}

/** Rubber and denim dragged over a gritty membrane. Also used, thinner, for the brush along a wall. */
export function scrapeLoop(seed: number): Sound {
  const length = Math.round(2.6 * SAMPLE_RATE);
  return finaliseLoop([0, 1].map((side) => {
    const random = new Random(seed + side * 101);
    const drag = bandNoise(length + OVERLAP, random, 240, 1300);
    const scuff = bandNoise(length + OVERLAP, random, 900, 4200);
    const mix = new Float32Array(length + OVERLAP);
    // Stick-slip: the grip lets go dozens of times a second, never quite evenly.
    const chatter = periodicDrift(mix.length, 150, random);
    for (let i = 0; i < mix.length; i++) mix[i] = drag[i] * (0.35 + 0.65 * chatter[i]) + scuff[i] * 0.42 * (0.5 + 0.5 * chatter[i]);
    for (let at = 0; at < 2.9; at += 0.3) {
      addGrit(mix, random, { at, duration: 0.3, density: 420, gain: 0.8, low: 1300, high: 6000 });
    }
    return makeSeamless(mix, length);
  }));
}

/**
 * Trolley wheels on a steel cable, recorded as it were at 10 m/s: a soft whirr with harmonics, bearing noise and the
 * sing of the cable. The soundscape varies the playback rate with speed, which moves everything together.
 */
export function zipLoop(seed: number): Sound {
  const length = 3 * SAMPLE_RATE;
  return finaliseLoop([0, 1].map((side) => {
    const random = new Random(seed + side * 101);
    const bearing = makeSeamless(bandNoise(length + OVERLAP, random, 500, 2600), length);
    const cable = makeSeamless(resonantNoise(length + OVERLAP, random, 1720, 9), length);
    const flutter = periodicDrift(length, 66, random);
    const out = new Float32Array(length);
    // Whole numbers of cycles per loop keep the seam silent.
    const wheel = Math.round((176 * length) / SAMPLE_RATE);
    const partials = [1, 2, 3, 4, 6].map((multiple, index) => ({
      step: (Math.PI * 2 * (wheel * multiple + (side ? index : 0))) / length,
      gain: [0.5, 0.42, 0.24, 0.13, 0.07][index],
      phase: random.range(0, Math.PI * 2),
    }));
    for (let i = 0; i < length; i++) {
      let tone = 0;
      for (const partial of partials) tone += Math.sin(partial.step * i + partial.phase) * partial.gain;
      const wobble = 0.55 + 0.45 * flutter[i];
      out[i] = tone * 0.5 * wobble + bearing[i] * 0.36 * lerp(1, wobble, 0.6) + cable[i] * 0.16;
    }
    return out;
  }));
}

function resonantNoise(length: number, random: Random, frequency: number, q: number): Float32Array {
  const filter = new Filter(frequency, q);
  const out = new Float32Array(length);
  for (let i = -2000; i < length; i++) {
    filter.run(random.noise());
    if (i >= 0) out[i] = filter.band * 6;
  }
  return out;
}

/** The city ninety metres down: a broad traffic hush with single vehicles drifting through it. */
export function cityLoop(seed: number): Sound {
  const length = 11 * SAMPLE_RATE;
  const swell = periodicDrift(length, 5, new Random(seed + 7));
  return finaliseLoop([0, 1].map((side) => {
    const random = new Random(seed + side * 101);
    const roar = makeSeamless(bandNoise(length + OVERLAP, random, 55, 330), length);
    const tyres = makeSeamless(bandNoise(length + OVERLAP, random, 350, 1150), length);
    const passing = periodicDrift(length, 9, random);
    const out = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      out[i] = roar[i] * (0.75 + 0.25 * swell[i]) + tyres[i] * (0.1 + 0.16 * passing[i] ** 2);
    }
    return out;
  }));
}
