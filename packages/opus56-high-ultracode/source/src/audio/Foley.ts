import { Random, addBurst, addGrit, addModes, addThump, addWhoosh, finalise, lerp, seconds } from './Dsp.ts';
import type { Mode } from './Dsp.ts';

/** Movement sounds. Each function paints one variant and returns its channels. */
type Sound = Float32Array[];

/** Resonances of a light steel deck. Shared by all metal sounds, so they belong to the same structure. */
const STEEL_RATIOS = [1, 1.52, 2.21, 2.93, 3.77, 5.08, 6.83, 9.1];

function steelModes(random: Random, fundamental: number, decay: number, brightness: number): Mode[] {
  return STEEL_RATIOS.map((ratio, index) => ({
    frequency: random.vary(fundamental * ratio, 0.025),
    gain: random.range(0.55, 1) * brightness ** index,
    decay: (decay * random.range(0.8, 1.2)) / (1 + index * 0.45),
  }));
}

/**
 * Rubber sole on a membrane roof. `effort` 0 is a jog that rolls from heel to forefoot,
 * 1 a sprint that hits the forefoot once, harder and shorter.
 */
export function roofStep(random: Random, effort: number): Sound {
  const out = seconds(0.26);
  const contacts = effort > 0.5
    ? [{ at: 0, gain: 1 }]
    : [{ at: 0, gain: 0.8 }, { at: random.range(0.048, 0.066), gain: 0.62 }];
  for (const contact of contacts) {
    const { at } = contact;
    // Tread edges touching down.
    addBurst(out, random, { at, attack: 0.0005, decay: 0.022, gain: 0.13 * contact.gain, low: 1700, high: random.vary(5200, 0.2) });
    // The sole flattening: most of what identifies a shoe.
    addBurst(out, random, {
      at, attack: 0.0012, decay: random.vary(0.085, 0.2), gain: 0.5 * contact.gain,
      low: random.vary(330, 0.15), high: random.vary(lerp(1250, 1700, effort), 0.18),
    });
    addBurst(out, random, { at, attack: 0.002, decay: 0.12, gain: 0.3 * contact.gain, low: 110, high: random.vary(430, 0.15) });
    addThump(out, {
      at, from: random.vary(135, 0.1), to: random.vary(64, 0.1), glide: 0.022,
      decay: random.vary(lerp(0.1, 0.12, effort), 0.12), gain: lerp(0.36, 0.44, effort) * contact.gain,
    });
  }
  const pushOff = contacts[contacts.length - 1].at + 0.028;
  addBurst(out, random, {
    at: pushOff, attack: 0.018, decay: random.vary(0.11, 0.25), gain: random.range(0.035, 0.075), low: 1300, high: random.vary(4300, 0.2),
  });
  addGrit(out, random, { at: 0.004, duration: 0.13, density: 260, gain: random.range(0.06, 0.13), low: 1800, high: 7000 });
  return finalise([out]);
}

/** The same shoe on a gangway or duct: less thud, a damped steel ring and a faint rattle. */
export function metalStep(random: Random): Sound {
  const out = seconds(0.5);
  addBurst(out, random, { attack: 0.0006, decay: 0.03, gain: 0.2, low: 1500, high: 6500 });
  addBurst(out, random, { attack: 0.001, decay: random.vary(0.08, 0.2), gain: 0.4, low: 300, high: random.vary(2000, 0.15) });
  addThump(out, { from: 170, to: random.vary(92, 0.1), glide: 0.02, decay: 0.12, gain: 0.35 });
  addModes(out, steelModes(random, 214, random.vary(0.3, 0.2), 0.86), 0, random.range(0.13, 0.2));
  const rattleAt = random.range(0.03, 0.055);
  addModes(out, steelModes(random, 1180, 0.09, 0.7), rattleAt, random.range(0.02, 0.045));
  addBurst(out, random, { at: 0.035, attack: 0.015, decay: 0.09, gain: 0.05, low: 1800, high: 6000 });
  return finalise([out]);
}

/** Forefoot on a vertical panel: a light flat slap with a scrape as the foot pushes down and back. */
export function wallStep(random: Random): Sound {
  const out = seconds(0.26);
  addBurst(out, random, { attack: 0.0006, decay: 0.03, gain: 0.16, low: 1900, high: 6200 });
  addBurst(out, random, { attack: 0.001, decay: random.vary(0.07, 0.2), gain: 0.48, low: 450, high: random.vary(2300, 0.15) });
  addModes(out, [
    { frequency: random.vary(168, 0.06), gain: 1, decay: 0.12 },
    { frequency: random.vary(291, 0.06), gain: 0.6, decay: 0.09 },
    { frequency: random.vary(452, 0.06), gain: 0.35, decay: 0.07 },
  ], 0, 0.3);
  addBurst(out, random, { at: 0.022, attack: 0.02, decay: random.vary(0.15, 0.2), gain: random.range(0.08, 0.14), low: 1100, high: 4600 });
  addGrit(out, random, { at: 0.01, duration: 0.14, density: 320, gain: 0.1, low: 2000, high: 7500 });
  return finalise([out]);
}

/** Touch-down after an ordinary jump: two feet a few milliseconds apart, knees absorbing the rest. */
export function softLanding(random: Random): Sound {
  const out = seconds(0.42);
  const second = random.range(0.016, 0.03);
  for (const [at, gain] of [[0, 1], [second, 0.75]] as const) {
    addBurst(out, random, { at, attack: 0.0008, decay: 0.03, gain: 0.14 * gain, low: 1500, high: 5500 });
    addBurst(out, random, { at, attack: 0.0015, decay: 0.12, gain: 0.46 * gain, low: 260, high: random.vary(1300, 0.15) });
    addBurst(out, random, { at, attack: 0.003, decay: 0.19, gain: 0.34 * gain, low: 85, high: 380 });
    addThump(out, { at, from: 125, to: random.vary(54, 0.08), glide: 0.03, decay: 0.19, gain: 0.5 * gain });
  }
  addClothing(out, random, 0.05, 0.028);
  addGrit(out, random, { at: 0.01, duration: 0.22, density: 300, gain: 0.12, low: 1700, high: 6500 });
  return finalise([out]);
}

/** A long drop: the roof itself answers, then a skidding step to recover. */
export function hardLanding(random: Random): Sound {
  const out = seconds(0.8);
  const second = random.range(0.02, 0.034);
  for (const [at, gain] of [[0, 1], [second, 0.8]] as const) {
    addBurst(out, random, { at, attack: 0.0008, decay: 0.045, gain: 0.2 * gain, low: 1300, high: 5200 });
    addBurst(out, random, { at, attack: 0.002, decay: 0.18, gain: 0.5 * gain, low: 200, high: random.vary(1150, 0.15) });
    addBurst(out, random, { at, attack: 0.004, decay: 0.3, gain: 0.4 * gain, low: 65, high: 300 });
    addThump(out, { at, from: 118, to: random.vary(43, 0.06), glide: 0.045, decay: 0.34, gain: 0.66 * gain });
  }
  addModes(out, [
    { frequency: random.vary(88, 0.05), gain: 1, decay: 0.36 },
    { frequency: random.vary(141, 0.05), gain: 0.5, decay: 0.26 },
  ], 0.004, 0.13, 0.006);
  addClothing(out, random, 0.06, 0.045);
  addBurst(out, random, { at: 0.13, attack: 0.05, decay: 0.28, gain: 0.09, low: 700, high: 3400 });
  addGrit(out, random, { at: 0.01, duration: 0.45, density: 380, gain: 0.16, low: 1500, high: 6500 });
  return finalise([out]);
}

/** Jacket and trousers catching up with a sudden movement. */
function addClothing(out: Float32Array, random: Random, at: number, gain: number): void {
  addWhoosh(out, random, { at, duration: random.range(0.16, 0.22), peak: 0.35, frequencies: [900, 1900, 1100], q: 0.7, gain });
  addGrit(out, random, { at: at + 0.02, duration: 0.14, density: 180, gain: gain * 0.5, low: 1200, high: 4200 });
}

/** Push-off: the sole twists free, then sleeves and air. */
export function jumpOff(random: Random): Sound {
  const out = seconds(0.42);
  addBurst(out, random, { attack: 0.004, decay: 0.1, gain: 0.36, low: 300, high: random.vary(1500, 0.15) });
  addThump(out, { from: 105, to: 70, glide: 0.03, decay: 0.12, gain: 0.4 });
  addBurst(out, random, { at: 0.012, attack: 0.022, decay: 0.12, gain: 0.16, low: 1200, high: 4800 });
  addGrit(out, random, { at: 0.01, duration: 0.12, density: 340, gain: 0.12, low: 2000, high: 7000 });
  addWhoosh(out, random, { at: 0.035, duration: 0.34, peak: 0.32, frequencies: [380, 1050, 520], q: 0.8, gain: 0.05 });
  addClothing(out, random, 0.04, 0.03);
  return finalise([out]);
}

/** Dropping into a slide: hip and shoes meet the roof and the scrape begins under the loop's fade-in. */
export function slideStart(random: Random): Sound {
  const out = seconds(0.55);
  addThump(out, { from: 115, to: 58, glide: 0.03, decay: 0.17, gain: 0.5 });
  addBurst(out, random, { attack: 0.003, decay: 0.16, gain: 0.4, low: 180, high: 1000 });
  addBurst(out, random, { at: 0.01, attack: 0.035, decay: 0.4, gain: 0.34, low: 500, high: random.vary(2700, 0.12) });
  addGrit(out, random, { at: 0.02, duration: 0.4, density: 520, gain: 0.18, low: 1400, high: 6000 });
  return finalise([out]);
}

/** Getting up again: a short scrape and one planted foot. */
export function slideEnd(random: Random): Sound {
  const out = seconds(0.34);
  addBurst(out, random, { attack: 0.03, decay: 0.12, gain: 0.2, low: 700, high: 3000 });
  addBurst(out, random, { at: 0.075, attack: 0.0015, decay: 0.09, gain: 0.4, low: 280, high: 1400 });
  addThump(out, { at: 0.075, from: 120, to: 66, glide: 0.025, decay: 0.12, gain: 0.4 });
  addGrit(out, random, { duration: 0.18, density: 320, gain: 0.12, low: 1600, high: 6000 });
  return finalise([out]);
}

/** An open palm on sheet metal, soft enough to be a hand and hollow enough to be a duct. */
function addPalm(out: Float32Array, random: Random, at: number, gain: number): void {
  addBurst(out, random, { at, attack: 0.0008, decay: 0.05, gain: 0.42 * gain, low: 500, high: random.vary(2400, 0.15) });
  addModes(out, [
    { frequency: random.vary(132, 0.05), gain: 1, decay: 0.24 },
    { frequency: random.vary(207, 0.05), gain: 0.7, decay: 0.2 },
    { frequency: random.vary(338, 0.05), gain: 0.45, decay: 0.16 },
    { frequency: random.vary(561, 0.05), gain: 0.25, decay: 0.1 },
  ], at, 0.42 * gain, 0.0015);
}

export function vault(random: Random): Sound {
  const out = seconds(0.6);
  addPalm(out, random, 0, 1);
  addPalm(out, random, random.range(0.03, 0.05), 0.55);
  addWhoosh(out, random, { at: 0.04, duration: 0.42, peak: 0.4, frequencies: [420, 1250, 560], q: 0.8, gain: 0.062 });
  addClothing(out, random, 0.08, 0.035);
  return finalise([out]);
}

/** Catching a ledge, hauling up, and a knee or foot coming over the edge. */
export function mantle(random: Random): Sound {
  const out = seconds(0.85);
  addPalm(out, random, 0, 0.85);
  addPalm(out, random, random.range(0.045, 0.07), 0.7);
  addBurst(out, random, { at: 0.12, attack: 0.09, decay: 0.36, gain: 0.1, low: 600, high: 2800 });
  addClothing(out, random, 0.16, 0.045);
  addClothing(out, random, 0.36, 0.035);
  addBurst(out, random, { at: 0.46, attack: 0.002, decay: 0.09, gain: 0.22, low: 280, high: 1500 });
  addThump(out, { at: 0.46, from: 110, to: 66, glide: 0.025, decay: 0.12, gain: 0.26 });
  addGrit(out, random, { at: 0.14, duration: 0.5, density: 260, gain: 0.1, low: 1800, high: 6500 });
  return finalise([out]);
}

/** Trolley latching on to the cable. */
export function zipAttach(random: Random): Sound {
  const out = seconds(0.9);
  addBurst(out, random, { attack: 0.0005, decay: 0.03, gain: 0.34, low: 1200, high: 6000 });
  addModes(out, steelModes(random, 392, 0.42, 0.82), 0, 0.2);
  addModes(out, steelModes(random, 523, 0.3, 0.8), 0.052, 0.16);
  addBurst(out, random, { at: 0.052, attack: 0.0005, decay: 0.04, gain: 0.26, low: 900, high: 5000 });
  addThump(out, { from: 150, to: 82, glide: 0.03, decay: 0.16, gain: 0.4 });
  // The tensioned cable passes the blow along as a falling chirp.
  addWhoosh(out, random, { at: 0.02, duration: 0.6, peak: 0.04, frequencies: [3400, 2900, 700], q: 7, gain: 0.028 });
  return finalise([out]);
}

export function zipRelease(random: Random): Sound {
  const out = seconds(0.5);
  addBurst(out, random, { attack: 0.0005, decay: 0.03, gain: 0.3, low: 1000, high: 5500 });
  addModes(out, steelModes(random, 466, 0.26, 0.8), 0, 0.18);
  addWhoosh(out, random, { at: 0.03, duration: 0.36, peak: 0.3, frequencies: [450, 1100, 500], q: 0.8, gain: 0.045 });
  addClothing(out, random, 0.05, 0.03);
  return finalise([out]);
}
