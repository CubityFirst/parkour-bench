/**
 * The soundtrack: airy pads, sparse plucks with a dotted echo and a soft pulse, in D major at 96 bpm.
 * Speed adds a little drive (brighter pad, fuller pulse, busier plucks) without changing the music.
 * Notes are scheduled a short way ahead from update(), so it also renders offline.
 */
import { mulberry32 } from '../core/math.ts';
import { midiToHz, type NoiseBank } from './dsp.ts';
import { SynthKit, type Voice } from './voice.ts';

const BPM = 96;
/** One sixteenth note in seconds. */
const STEP = 60 / BPM / 4;
/** Each chord lasts two bars. */
const CHORD_STEPS = 32;

interface Chord {
  /** Bass root (MIDI). */
  root: number;
  /** Pad voicing (MIDI). */
  pad: number[];
  /** Notes the plucks may use (MIDI). */
  pluck: number[];
}

/** Dmaj9, Bm11, Gmaj9, A7sus, then D/F#, Gmaj9, Em9, A7sus. */
const PROGRESSION: Chord[] = [
  { root: 38, pad: [54, 57, 61, 64], pluck: [74, 76, 78, 81, 85, 86] },
  { root: 35, pad: [54, 57, 62, 64], pluck: [71, 74, 76, 78, 81, 83] },
  { root: 43, pad: [59, 62, 66, 69], pluck: [71, 74, 78, 81, 83, 86] },
  { root: 45, pad: [59, 62, 64, 67], pluck: [74, 76, 79, 81, 83, 86] },
  { root: 42, pad: [57, 62, 64, 69], pluck: [74, 76, 78, 81, 86, 88] },
  { root: 43, pad: [57, 59, 62, 66], pluck: [74, 78, 81, 83, 86, 90] },
  { root: 40, pad: [55, 59, 62, 66], pluck: [71, 74, 76, 79, 83, 86] },
  { root: 45, pad: [55, 59, 62, 64], pluck: [69, 74, 76, 79, 81, 85] },
];

/** Where plucks may fall within a bar of sixteenths, favouring the eighths. */
const SLOTS = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14];

interface Pluck {
  step: number;
  note: number;
  accent: number;
}

export class Soundtrack {
  private readonly ctx: BaseAudioContext;
  private readonly kit: SynthKit;
  private readonly wave: PeriodicWave;
  private readonly echoIn: GainNode;
  private readonly nodes: AudioNode[] = [];
  private step = 0;
  private nextTime = -1;
  private motif: Pluck[] = [];
  private motifChord = -1;

  constructor(ctx: BaseAudioContext, noise: NoiseBank, out: AudioNode, reverb: AudioNode) {
    this.ctx = ctx;
    this.kit = new SynthKit(ctx, noise, { dry: out, reverb }, 48, mulberry32(0xc0de));
    // A rounded, slightly organ-like wave: warm without the buzz of a sawtooth.
    const harmonics = [0, 1, 0.34, 0.16, 0.07, 0.045, 0.02, 0.012];
    this.wave = ctx.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics));

    // Ping-free echo for the plucks: dotted eighth, darkening as it repeats.
    const echoIn = ctx.createGain();
    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = STEP * 3;
    const damping = ctx.createBiquadFilter();
    damping.type = 'lowpass';
    damping.frequency.value = 2300;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.36;
    const wet = ctx.createGain();
    wet.gain.value = 0.42;
    echoIn.connect(delay);
    delay.connect(damping);
    damping.connect(feedback);
    feedback.connect(delay);
    damping.connect(wet);
    wet.connect(out);
    wet.connect(reverb);
    this.echoIn = echoIn;
    this.nodes.push(echoIn, delay, damping, feedback, wet);
  }

  /** Schedule everything due before `now + horizon`. `drive` 0..1 follows the player's speed. */
  schedule(now: number, horizon: number, drive: number): void {
    if (this.nextTime < 0) this.nextTime = now + 0.1;
    else if (this.nextTime < now) {
      // Fell behind (hidden tab, hitch): skip ahead on the grid instead of bunching notes up.
      const missed = Math.ceil((now - this.nextTime) / STEP);
      this.step += missed;
      this.nextTime += missed * STEP;
      this.motifChord = -1;
    }
    while (this.nextTime < now + horizon) {
      this.playStep(this.step, this.nextTime, drive);
      this.step++;
      this.nextTime += STEP;
    }
  }

  dispose(): void {
    this.kit.stopAll(this.ctx.currentTime);
    for (const node of this.nodes) node.disconnect();
  }

  private playStep(step: number, at: number, drive: number): void {
    const chordIndex = Math.floor(step / CHORD_STEPS);
    const chord = PROGRESSION[chordIndex % PROGRESSION.length];
    const cycle = Math.floor(chordIndex / PROGRESSION.length);
    const inChord = step % CHORD_STEPS;
    const inBar = step % 16;

    if (inChord === 0) {
      this.pad(chord, at, drive);
      this.writeMotif(chordIndex, chord, drive);
    } else if (this.motifChord !== chordIndex) {
      this.writeMotif(chordIndex, chord, drive);
    }

    for (const pluck of this.motif) {
      if (pluck.step === inChord) this.pluck(pluck.note, at, pluck.accent * (0.85 + 0.3 * drive));
    }

    // Soft heartbeat on one and three; fills in toward a light four-on-the-floor when running fast.
    const breathing = cycle % 3 === 2 && chordIndex % PROGRESSION.length < 2;
    if (!breathing) {
      if (inBar === 0 || inBar === 8) this.thump(at, 0.048 + 0.04 * drive);
      else if ((inBar === 4 || inBar === 12) && drive > 0.45) this.thump(at, 0.048 * drive);
    }

    if (inBar % 4 === 2) this.shaker(at, 0.012 + 0.026 * drive);
    else if (inBar % 2 === 1 && drive > 0.7) this.shaker(at, 0.015 * drive);

    if (inBar === 0) this.bass(chord.root, at, 0.052, STEP * 13);
    else if (drive > 0.55 && inBar % 2 === 0 && inBar !== 14) this.bass(chord.root + (inBar === 8 ? 12 : 0), at, 0.034 * drive, STEP * 1.4);
  }

  /** A short phrase over the chord; it repeats in the second bar with small changes. */
  private writeMotif(chordIndex: number, chord: Chord, drive: number): void {
    this.motifChord = chordIndex;
    this.motif = [];
    const random = mulberry32(0x9100 + chordIndex * 31);
    // Every few chords leave the plucks out entirely so the air can be heard.
    if (chordIndex % PROGRESSION.length === 0 && Math.floor(chordIndex / PROGRESSION.length) % 2 === 1) return;
    if (random() < 0.14) return;

    const count = 3 + Math.floor(random() * 2) + (drive > 0.6 ? 1 : 0);
    const slots = [...SLOTS];
    const first: Pluck[] = [];
    let index = Math.floor(random() * chord.pluck.length);
    for (let i = 0; i < count; i++) {
      first.push({ step: slots.splice(Math.floor(random() * slots.length), 1)[0], note: 0, accent: 0.6 + random() * 0.4 });
    }
    // Pitches follow the order they sound in, always moving and turning back at the ends of the range,
    // so a phrase never hammers one note.
    first.sort((a, b) => a.step - b.step);
    const top = chord.pluck.length - 1;
    for (const pluck of first) {
      pluck.note = chord.pluck[index];
      let next = index + (random() < 0.5 ? -1 : 1) * (random() < 0.65 ? 1 : 2);
      if (next < 0) next = -next;
      if (next > top) next = 2 * top - next;
      index = next;
    }
    this.motif.push(...first);
    for (const pluck of first) {
      if (random() < 0.3) continue;
      const note = random() < 0.25 ? chord.pluck[Math.floor(random() * chord.pluck.length)] : pluck.note;
      this.motif.push({ step: pluck.step + 16, note, accent: pluck.accent * 0.75 });
    }
  }

  private pad(chord: Chord, at: number, drive: number): void {
    const voice = this.kit.voice(5, at, { wet: 0.55 });
    if (!voice) return;
    const hold = CHORD_STEPS * STEP;
    const envelope = voice.gain(0);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(1, at + 1.3);
    envelope.gain.setTargetAtTime(0, at + hold, 0.7);
    const cutoff = 1600 + 1900 * drive;
    const filter = voice.filter('lowpass', cutoff, 0.4, envelope);
    filter.frequency.setValueAtTime(cutoff * 0.72, at);
    filter.frequency.linearRampToValueAtTime(cutoff, at + hold * 0.6);
    const stop = at + hold + 3;
    chord.pad.forEach((note, i) => {
      const side = voice.pan((i % 2 === 0 ? -1 : 1) * (0.3 + 0.12 * i), filter);
      for (const detune of [-5, 6]) {
        const oscillator = voice.oscillator('sine', midiToHz(note), at, stop, voice.gain(0.029, side));
        oscillator.setPeriodicWave(this.wave);
        oscillator.detune.value = detune;
      }
    });
    // An octave above the upper notes, soft and wide: the airy part of the pad.
    const shimmer = voice.gain(0.0105 + 0.004 * drive, envelope);
    chord.pad.slice(1).forEach((note, i) => {
      const oscillator = voice.oscillator('sine', midiToHz(note + 12), at, stop, voice.pan((i - 1) * 0.75, shimmer));
      oscillator.detune.value = 4 - i * 4;
    });
    // A whisper of high air on top of the chord.
    const sheen = voice.gain(0.011, envelope);
    voice.noise(this.kit.noise.pink, at, hold + 3, voice.filter('highpass', 5200, 0.5, sheen));
  }

  private pluck(note: number, at: number, accent: number): void {
    const voice = this.kit.voice(3, at, { pan: (this.kit.random() - 0.5) * 1.1, wet: 0.45 });
    if (!voice) return;
    voice.input.connect(voice.gain(0.55, this.echoIn));
    this.ping(voice, midiToHz(note), at, 0.14 * accent, 0.7, 'triangle');
    this.ping(voice, midiToHz(note) * 2.0, at, 0.03 * accent, 0.25, 'sine');
  }

  private ping(voice: Voice, frequency: number, at: number, gain: number, decay: number, type: OscillatorType): void {
    const envelope = voice.gain(0);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(gain, at + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    voice.oscillator(type, frequency, at, at + decay + 0.02, envelope);
  }

  private thump(at: number, gain: number): void {
    const voice = this.kit.voice(2, at);
    if (!voice) return;
    const envelope = voice.gain(0);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(gain, at + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
    const oscillator = voice.oscillator('sine', 92, at, at + 0.26, envelope);
    oscillator.frequency.setValueAtTime(92, at);
    oscillator.frequency.exponentialRampToValueAtTime(46, at + 0.12);
  }

  private shaker(at: number, gain: number): void {
    const voice = this.kit.voice(1, at, { pan: 0.25, wet: 0.2 });
    if (!voice) return;
    const envelope = voice.gain(0);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(gain, at + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
    voice.noise(this.kit.noise.white, at, 0.07, voice.filter('highpass', 7200, 0.7, envelope));
  }

  private bass(note: number, at: number, gain: number, length: number): void {
    const voice = this.kit.voice(4, at, { wet: 0.06 });
    if (!voice) return;
    const envelope = voice.gain(0);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(gain, at + 0.02);
    envelope.gain.setTargetAtTime(0, at + length * 0.55, length * 0.2);
    const filter = voice.filter('lowpass', 420, 0.5, envelope);
    voice.oscillator('sine', midiToHz(note), at, at + length + 0.3, envelope);
    // An octave up as well, so the line survives small laptop speakers.
    voice.oscillator('triangle', midiToHz(note + 12), at, at + length + 0.3, filter);
  }
}
