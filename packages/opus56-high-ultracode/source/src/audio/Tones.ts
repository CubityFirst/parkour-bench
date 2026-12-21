import { Filter, Random, SAMPLE_RATE, addBurst, addModes, addThump, addWhoosh, finalise, seconds } from './Dsp.ts';

/** Musical cues and interface sounds. All pitches belong to D major, the key of the pad. */
type Sound = Float32Array[];

const NOTE = { D3: 146.83, A3: 220, D4: 293.66, Fs4: 369.99, A4: 440, D5: 587.33, E5: 659.26, A5: 880, D6: 1174.66, E6: 1318.51, Fs6: 1479.98 };

/** A soft mallet on glass: a clear fundamental and overtones that die away first. */
function addChime(out: Sound, frequency: number, at: number, gain: number, decay: number, pan: number): void {
  out.forEach((channel, side) => {
    const level = gain * Math.sqrt(side ? (1 + pan) / 2 : (1 - pan) / 2) * Math.SQRT2;
    // The sides are detuned by a hair, which gives width without an audible wobble.
    const base = frequency * (side ? 1.0007 : 0.9993);
    addModes(channel, [
      { frequency: base, gain: 1, decay },
      { frequency: base * 2, gain: 0.26, decay: decay * 0.55 },
      { frequency: base * 3.01, gain: 0.1, decay: decay * 0.3 },
      { frequency: base * 5.4, gain: 0.045, decay: 0.09 },
    ], at, level, 0.004);
  });
}

/** Two rising notes, a fifth apart. */
export function checkpointChime(): Sound {
  const out = [seconds(1.5), seconds(1.5)];
  addChime(out, NOTE.A5, 0, 0.5, 0.95, -0.25);
  addChime(out, NOTE.E6, 0.105, 0.42, 1.25, 0.25);
  addChime(out, NOTE.A4, 0, 0.16, 0.8, 0);
  return finalise(out);
}

/** Three rising notes that open into a warm chord. */
export function finishChime(): Sound {
  const out = [seconds(4.2), seconds(4.2)];
  addChime(out, NOTE.D5, 0, 0.46, 1.5, -0.3);
  addChime(out, NOTE.A5, 0.14, 0.44, 1.7, 0.3);
  addChime(out, NOTE.Fs6, 0.28, 0.36, 2.3, 0);
  addChime(out, NOTE.D6, 0.28, 0.2, 2.1, 0);
  const chord = [[NOTE.D3, 0.2], [NOTE.A3, 0.17], [NOTE.D4, 0.15], [NOTE.Fs4, 0.12], [NOTE.A4, 0.09]] as const;
  out.forEach((channel, side) => {
    chord.forEach(([frequency, gain], index) => {
      const base = frequency * (1 + (index % 2 === side ? 1 : -1) * 0.0011);
      addModes(channel, [
        { frequency: base, gain: 1, decay: 3.4 },
        { frequency: base * 2, gain: 0.3, decay: 2.8 },
        { frequency: base * 3, gain: 0.1, decay: 2.2 },
      ], 0.26, gain, 0.35);
    });
  });
  return finalise(out);
}

/** Losing the roof: air rising past and the stomach dropping. */
export function fallRush(random: Random): Sound {
  const out = [seconds(1.1), seconds(1.1)];
  for (const channel of out) {
    addWhoosh(channel, random, { duration: 1.05, peak: 0.45, frequencies: [350, 1300, 260], q: 0.9, gain: 0.4 });
    addThump(channel, { at: 0.04, from: 130, to: 42, glide: 0.24, decay: 0.95, gain: 0.35 });
  }
  return finalise(out);
}

/** Back on the roof: a breath of air that closes quickly, and one low, calm note. */
export function respawnBreath(random: Random): Sound {
  const out = [seconds(1.2), seconds(1.2)];
  for (const channel of out) {
    addWhoosh(channel, random, { duration: 0.42, peak: 0.78, frequencies: [420, 2100, 900], q: 0.8, gain: 0.2 });
  }
  addChime(out, NOTE.A4, 0.3, 0.3, 0.8, 0);
  addChime(out, NOTE.E5, 0.3, 0.1, 0.7, 0);
  return finalise(out);
}

export function uiHover(random: Random): Sound {
  const out = seconds(0.07);
  addModes(out, [{ frequency: 1480, gain: 0.5, decay: 0.035 }, { frequency: 2217, gain: 0.2, decay: 0.02 }], 0, 0.4, 0.0015);
  addBurst(out, random, { attack: 0.001, decay: 0.012, gain: 0.12, low: 1500, high: 5000 });
  return finalise([out]);
}

export function uiClick(random: Random): Sound {
  const out = seconds(0.16);
  addBurst(out, random, { attack: 0.0006, decay: 0.022, gain: 0.3, low: 900, high: 4500 });
  addModes(out, [{ frequency: 587, gain: 1, decay: 0.09 }, { frequency: 1175, gain: 0.35, decay: 0.05 }], 0, 0.4, 0.0015);
  addThump(out, { from: 230, to: 120, glide: 0.012, decay: 0.06, gain: 0.3 });
  return finalise([out]);
}

/** A car horn streets away, dull with distance. */
export function distantHorn(random: Random): Sound {
  const length = random.range(0.28, 0.6);
  const out = seconds(length + 0.3);
  const base = random.range(330, 420);
  const muffle = new Filter(620, 0.6);
  for (let i = 0; i < out.length; i++) {
    const time = i / SAMPLE_RATE;
    let wave = 0;
    for (const pitch of [base, base * 1.26]) {
      for (let partial = 1; partial <= 5; partial++) wave += Math.sin(Math.PI * 2 * pitch * partial * time) / partial;
    }
    muffle.run(wave * Math.min(1, time / 0.04) * Math.min(1, Math.max(0, (length - time) / 0.06)));
    out[i] = muffle.low;
  }
  return finalise([out]);
}

/** Impulse response: a dense tail that loses its treble as it fades. */
export function reverbTail(random: Random, duration: number, brightness: number): Sound {
  return [0, 1].map(() => {
    const out = seconds(duration);
    const tone = new Filter(brightness);
    let energy = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / out.length;
      if (i % 64 === 0) tone.set(brightness * (1 - 0.75 * t));
      tone.run(random.noise());
      out[i] = tone.low * Math.min(1, i / 480) * Math.exp(-6.9 * t) * (1 - t);
      energy += out[i] * out[i];
    }
    const scale = 1 / Math.sqrt(energy);
    for (let i = 0; i < out.length; i++) out[i] *= scale;
    return out;
  });
}

/** Impulse response of an open roof: a handful of scattered reflections off parapets, huts and the block opposite. */
export function roofReflections(random: Random): Sound {
  return [0, 1].map(() => {
    const out = seconds(0.4);
    for (let i = 0; i < 26; i++) {
      const at = 0.011 + 0.33 * random.next() ** 1.7;
      const level = Math.exp(-at * 13) * random.range(0.3, 1) * (random.next() < 0.5 ? -1 : 1);
      addBurst(out, random, { at, attack: 0.0008, decay: 0.012, gain: level, low: 220, high: 2600 });
    }
    let energy = 0;
    for (const sample of out) energy += sample * sample;
    const scale = 1 / Math.sqrt(energy);
    for (let i = 0; i < out.length; i++) out[i] *= scale;
    return out;
  });
}
