/**
 * One-shot effects. Each function schedules a small graph starting at context time `at`; all the
 * variation comes from the kit's random source, so no two footsteps sound the same.
 */
import { clamp01 } from '../core/math.ts';
import type { JumpKind, LandKind } from '../game/events.ts';
import { midiToHz } from './dsp.ts';
import type { SynthKit, Voice } from './voice.ts';

export type Surface = 'roof' | 'metal' | 'wall';

/**
 * Relative loudness of each sound, balanced on the offline renders: movement is soft but present,
 * the chimes and the finish sit clearly above it.
 */
const LEVEL = {
  step: 1.12,
  jump: 2.3,
  springboard: 1.6,
  softLand: 2.6,
  mediumLand: 2.2,
  hardLand: 1.7,
  roll: 1.9,
  slide: 2.2,
  wall: 2.4,
  vault: 1.5,
  mantle: 1.9,
  zip: 1,
  zipRelease: 1.3,
  bonk: 1.6,
  fall: 1,
  respawn: 0.85,
  checkpoint: 1.25,
  finish: 1.4,
  ui: 1,
};

interface Envelope {
  at: number;
  gain: number;
  attack?: number;
  decay: number;
  into?: AudioNode;
}

interface Hiss extends Envelope {
  type: BiquadFilterType;
  freq: number;
  /** Sweep the filter to this frequency over the sound. */
  to?: number;
  q?: number;
  buffer?: AudioBuffer;
}

interface Tone extends Envelope {
  wave?: OscillatorType;
  freq: number;
  /** Glide the pitch to this frequency over the sound. */
  to?: number;
}

/** Attack then exponential fall to silence. */
function envelope(voice: Voice, spec: Envelope): GainNode {
  const { at, gain, attack = 0.002, decay, into } = spec;
  const node = voice.gain(0, into);
  node.gain.setValueAtTime(0, at);
  node.gain.linearRampToValueAtTime(gain, at + attack);
  node.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  return node;
}

/** Filtered noise: cloth, grit, air, slaps. */
function hiss(voice: Voice, spec: Hiss): void {
  const length = (spec.attack ?? 0.002) + spec.decay;
  const filter = voice.filter(spec.type, spec.freq, spec.q ?? 0.8, envelope(voice, spec));
  if (spec.to !== undefined) {
    filter.frequency.setValueAtTime(spec.freq, spec.at);
    filter.frequency.exponentialRampToValueAtTime(spec.to, spec.at + length);
  }
  voice.noise(spec.buffer ?? voice.kit.noise.white, spec.at, length + 0.01, filter);
}

/** An oscillator: thumps, knocks, bells. */
function tone(voice: Voice, spec: Tone): void {
  const length = (spec.attack ?? 0.002) + spec.decay;
  const oscillator = voice.oscillator(spec.wave ?? 'sine', spec.freq, spec.at, spec.at + length + 0.01, envelope(voice, spec));
  if (spec.to !== undefined) {
    oscillator.frequency.setValueAtTime(spec.freq, spec.at);
    oscillator.frequency.exponentialRampToValueAtTime(spec.to, spec.at + length);
  }
}

/** A short breathy exhale (the courier's effort), shaped like an open vowel. */
function breath(voice: Voice, at: number, gain: number, length: number, low = 820, high = 2100): void {
  // Never quite the same grunt twice: it is heard at every jump.
  const { kit } = voice;
  const loud = gain * kit.vary(0.3);
  const long = length * kit.vary(0.2);
  const shape = kit.vary(0.14);
  hiss(voice, { at, type: 'bandpass', freq: low * shape, q: 3, gain: loud, attack: 0.025, decay: long });
  hiss(voice, { at, type: 'bandpass', freq: high * shape * kit.vary(0.08), q: 4, gain: loud * 0.55, attack: 0.018, decay: long * 0.75 });
}

/** A palm or sole catching a hard surface. */
function slap(voice: Voice, at: number, gain: number, into?: AudioNode): void {
  hiss(voice, { at, type: 'lowpass', freq: 2400, q: 0.7, gain, decay: 0.05, into });
  hiss(voice, { at, type: 'highpass', freq: 3800, q: 0.7, gain: gain * 0.25, decay: 0.018, into });
  tone(voice, { at, freq: 170, to: 95, gain: gain * 0.7, decay: 0.075, into });
}

// -----------------------------------------------------------------------------------------------
// Footsteps
// -----------------------------------------------------------------------------------------------

export function footstep(kit: SynthKit, at: number, speed: number, foot: -1 | 1, surface: Surface, wallSide: -1 | 1): void {
  const drive = clamp01((speed - 3) / 7.5);
  const level = (0.55 + 0.45 * drive) * kit.vary(0.16);
  // Left and right shoes are voiced a little apart, and jitter keeps a run from machine-gunning.
  const pitch = (foot < 0 ? 0.92 : 1.08) * kit.vary(0.07);
  const bright = 0.85 + 0.3 * drive;
  const voice = kit.voice(1, at, {
    pan: surface === 'wall' ? wallSide * 0.55 : foot * 0.16,
    wet: surface === 'metal' ? 0.1 : 0.035,
    level: LEVEL.step,
  });
  if (!voice) return;

  if (surface === 'metal') {
    // Hollow duct work: a muted thump and a few inharmonic partials.
    tone(voice, { at, freq: 150 * pitch, to: 78, gain: 0.15 * level, decay: 0.07 });
    const partials = foot < 0 ? [318, 547, 911, 1389] : [352, 604, 1003, 1512];
    partials.forEach((f, i) => {
      tone(voice, { at, freq: f * pitch, gain: (0.06 - i * 0.011) * level, attack: 0.001, decay: 0.16 - i * 0.025 });
    });
    hiss(voice, { at, type: 'bandpass', freq: 2700 * pitch * bright, q: 2.2, gain: 0.17 * level, decay: 0.022 });
  } else if (surface === 'wall') {
    // Rubber dragging on rendered concrete: longer, higher, lighter.
    hiss(voice, { at, type: 'bandpass', freq: 1250 * pitch * bright, q: 0.9, gain: 0.3 * level, attack: 0.005, decay: 0.075 });
    hiss(voice, { at: at + 0.012, type: 'highpass', freq: 3200, gain: 0.05 * level, attack: 0.008, decay: 0.05 });
    tone(voice, { at, freq: 210 * pitch, to: 120, gain: 0.1 * level, decay: 0.045 });
  } else {
    // Concrete roof: heel thump, sole tap, a little grit. The tap's tone and length wander so a long
    // run never settles into a pattern, and now and then loose grit crunches underfoot.
    tone(voice, { at, freq: 135 * pitch, to: 55, gain: 0.2 * level, decay: 0.07 });
    hiss(voice, { at, type: 'bandpass', freq: 1800 * pitch * bright * kit.vary(0.18), q: 1.1 * kit.vary(0.3), gain: 0.4 * level, decay: 0.045 * kit.vary(0.3) });
    hiss(voice, { at: at + 0.006, type: 'lowpass', freq: 850 * pitch, gain: 0.26 * level, decay: 0.055, buffer: kit.noise.pink });
    hiss(voice, { at, type: 'highpass', freq: 4800, gain: 0.07 * level * bright * kit.vary(0.5), decay: 0.022 });
    if (kit.random() < 0.3) {
      hiss(voice, { at: at + 0.02, type: 'bandpass', freq: 3000 * kit.vary(0.3), q: 1.4, gain: 0.14 * level, attack: 0.006, decay: 0.04, buffer: kit.noise.grit });
    }
  }
}

// -----------------------------------------------------------------------------------------------
// Jumps and landings
// -----------------------------------------------------------------------------------------------

export function jump(kit: SynthKit, at: number, kind: JumpKind, wallSide: -1 | 1): void {
  const voice = kit.voice(3, at, {
    pan: kind === 'wall' ? wallSide * 0.45 : 0,
    wet: 0.08,
    level: kind === 'springboard' ? LEVEL.springboard : LEVEL.jump,
  });
  if (!voice) return;
  const air = kit.noise.pink;

  if (kind === 'wall') {
    // A sharp kick off the concrete, then a rush of air away from it.
    slap(voice, at, 0.45);
    hiss(voice, { at: at + 0.02, type: 'bandpass', freq: 480 * kit.vary(0.1), to: 2300, q: 1.1, gain: 0.55, attack: 0.07, decay: 0.3, buffer: air });
    hiss(voice, { at: at + 0.02, type: 'highpass', freq: 2500, gain: 0.05, attack: 0.08, decay: 0.22 });
    breath(voice, at + 0.01, 0.15, 0.13, 900, 2400);
  } else if (kind === 'springboard') {
    // A hollow plate kick, a lift of air and a small rising note for the boost.
    tone(voice, { at, freq: 120, to: 58, gain: 0.45, decay: 0.16 });
    tone(voice, { at, freq: 262, to: 190, gain: 0.14, decay: 0.2, wave: 'triangle' });
    hiss(voice, { at, type: 'bandpass', freq: 2100, q: 2, gain: 0.2, decay: 0.05 });
    hiss(voice, { at: at + 0.02, type: 'bandpass', freq: 520, to: 3100, q: 1, gain: 0.6, attack: 0.14, decay: 0.42, buffer: air });
    tone(voice, { at: at + 0.02, freq: midiToHz(69), to: midiToHz(81), gain: 0.07, attack: 0.05, decay: 0.3 });
    breath(voice, at + 0.02, 0.2, 0.18, 760, 1900);
  } else {
    const soft = kind === 'coyote' ? 0.75 : 1;
    const zip = kind === 'zip';
    if (zip) {
      // Unclip from the trolley before the leap.
      tone(voice, { at, freq: 2350, gain: 0.09, decay: 0.05 });
      hiss(voice, { at, type: 'highpass', freq: 4000, gain: 0.12, decay: 0.02 });
    } else {
      tone(voice, { at, freq: 112 * kit.vary(0.08), to: 68, gain: 0.2 * soft, decay: 0.06 });
      hiss(voice, { at, type: 'lowpass', freq: 900, gain: 0.18 * soft, decay: 0.04 });
    }
    hiss(voice, {
      at: at + 0.012,
      type: 'bandpass',
      freq: 520 * kit.vary(0.12),
      to: zip ? 2100 : 1500,
      q: 1,
      gain: (zip ? 0.5 : 0.36) * soft,
      attack: 0.055,
      decay: zip ? 0.3 : 0.2,
      buffer: air,
    });
    breath(voice, at + 0.015, 0.12 * soft, 0.11);
    if (kind === 'slide') hiss(voice, { at, type: 'bandpass', freq: 2600, q: 1, gain: 0.2, attack: 0.004, decay: 0.09 });
  }
}

export function land(kit: SynthKit, at: number, impact: number, kind: LandKind): void {
  const weight = clamp01((impact - 4) / 16);
  const levels = { soft: LEVEL.softLand, medium: LEVEL.mediumLand, hard: LEVEL.hardLand, roll: LEVEL.roll };
  const voice = kit.voice(3, at, { wet: kind === 'hard' ? 0.14 : 0.05, level: levels[kind] });
  if (!voice) return;
  const air = kit.noise.pink;

  if (kind === 'roll') {
    // A tumble: shoulder, hips, then feet, under one long sweep of cloth.
    hiss(voice, { at, type: 'bandpass', freq: 750, to: 1900, q: 0.8, gain: 0.34, attack: 0.16, decay: 0.34, buffer: air });
    const bumps: [number, number, number][] = [
      [0, 1, 112],
      [0.13, 0.72, 92],
      [0.29, 0.55, 126],
    ];
    for (const [delay, strength, freq] of bumps) {
      tone(voice, { at: at + delay, freq: freq * kit.vary(0.06), to: 46, gain: 0.42 * strength, decay: 0.1 });
      hiss(voice, { at: at + delay, type: 'lowpass', freq: 1100, gain: 0.3 * strength, decay: 0.07, buffer: air });
      hiss(voice, { at: at + delay, type: 'bandpass', freq: 450 * kit.vary(0.15), q: 1, gain: 0.4 * strength, decay: 0.075 });
      hiss(voice, { at: at + delay + 0.01, type: 'bandpass', freq: 2500 * kit.vary(0.2), q: 1.2, gain: 0.11 * strength, decay: 0.05 });
    }
    // The bright little lift that says the momentum survived.
    tone(voice, { at: at + 0.3, freq: midiToHz(74), to: midiToHz(81), gain: 0.05, attack: 0.04, decay: 0.2 });
  } else if (kind === 'hard') {
    // Heavy and crunchy: the run is gone for a moment.
    tone(voice, { at, freq: 92, to: 32, gain: 0.66, decay: 0.3 });
    tone(voice, { at, freq: 205, to: 82, gain: 0.45, decay: 0.13, wave: 'triangle' });
    hiss(voice, { at, type: 'lowpass', freq: 900, gain: 0.7, decay: 0.2 });
    hiss(voice, { at, type: 'bandpass', freq: 460, q: 1.1, gain: 0.85, decay: 0.13 });
    hiss(voice, { at, type: 'bandpass', freq: 1500, q: 0.9, gain: 0.7, decay: 0.08 });
    for (let i = 0; i < 4; i++) {
      hiss(voice, { at: at + 0.02 + i * 0.028 * kit.vary(0.3), type: 'highpass', freq: 3000 + i * 600, gain: 0.09 - i * 0.017, decay: 0.022 });
    }
    hiss(voice, { at: at + 0.04, type: 'bandpass', freq: 900, q: 0.8, gain: 0.16, attack: 0.03, decay: 0.28, buffer: air });
    breath(voice, at + 0.05, 0.34, 0.24, 540, 1250);
  } else {
    const medium = kind === 'medium' ? 1 : 0;
    const level = (0.42 + 0.58 * weight + 0.12 * medium) * kit.vary(0.1);
    tone(voice, { at, freq: (105 - medium * 14) * kit.vary(0.06), to: 42, gain: 0.44 * level, decay: 0.09 + weight * 0.08 });
    tone(voice, { at, freq: 215 - medium * 25, to: 110, gain: 0.2 * level, decay: 0.07, wave: 'triangle' });
    hiss(voice, { at, type: 'lowpass', freq: 1300 - weight * 500, gain: 0.55 * level, decay: 0.07 + weight * 0.05 });
    hiss(voice, { at, type: 'bandpass', freq: 430 * kit.vary(0.1), q: 1, gain: 0.55 * level, decay: 0.08 + weight * 0.04 });
    hiss(voice, { at, type: 'bandpass', freq: 2100 * kit.vary(0.12), q: 1, gain: 0.42 * level, decay: 0.045 });
    // The second shoe lands a heartbeat later.
    hiss(voice, { at: at + 0.035, type: 'bandpass', freq: 1700 * kit.vary(0.12), q: 1.1, gain: 0.17 * level, decay: 0.04 });
    tone(voice, { at: at + 0.035, freq: 120, to: 58, gain: 0.2 * level, decay: 0.06 });
    if (medium || weight > 0.3) {
      hiss(voice, { at: at + 0.02, type: 'bandpass', freq: 1100, to: 600, q: 0.8, gain: 0.14, attack: 0.02, decay: 0.16, buffer: air });
      breath(voice, at + 0.04, 0.1 + weight * 0.12, 0.13, 640, 1500);
    }
  }
}

// -----------------------------------------------------------------------------------------------
// Slide, wall run, vault, mantle
// -----------------------------------------------------------------------------------------------

export function slideStart(kit: SynthKit, at: number): void {
  const voice = kit.voice(2, at, { wet: 0.05, level: LEVEL.slide });
  if (!voice) return;
  hiss(voice, { at, type: 'bandpass', freq: 750, to: 2700, q: 1, gain: 0.34, attack: 0.03, decay: 0.17, buffer: kit.noise.pink });
  tone(voice, { at, freq: 100, to: 52, gain: 0.24, decay: 0.09 });
  hiss(voice, { at, type: 'lowpass', freq: 1400, gain: 0.26, decay: 0.05 });
}

export function slideEnd(kit: SynthKit, at: number): void {
  const voice = kit.voice(2, at, { wet: 0.03, level: LEVEL.slide });
  if (!voice) return;
  hiss(voice, { at, type: 'bandpass', freq: 1900, to: 900, q: 0.9, gain: 0.17, attack: 0.015, decay: 0.12, buffer: kit.noise.pink });
  tone(voice, { at: at + 0.05, freq: 125 * kit.vary(0.08), to: 60, gain: 0.15, decay: 0.06 });
}

export function wallGrab(kit: SynthKit, at: number, side: -1 | 1): void {
  const voice = kit.voice(3, at, { pan: side * 0.55, wet: 0.08, level: LEVEL.wall });
  if (!voice) return;
  slap(voice, at, 0.4);
  hiss(voice, { at: at + 0.02, type: 'bandpass', freq: 600, to: 1700, q: 1, gain: 0.22, attack: 0.07, decay: 0.19, buffer: kit.noise.pink });
}

export function wallRelease(kit: SynthKit, at: number, side: -1 | 1): void {
  const voice = kit.voice(2, at, { pan: side * 0.45, wet: 0.05, level: LEVEL.wall });
  if (!voice) return;
  hiss(voice, { at, type: 'bandpass', freq: 1700 * kit.vary(0.1), q: 0.9, gain: 0.2, attack: 0.004, decay: 0.07 });
  tone(voice, { at, freq: 150, to: 90, gain: 0.1, decay: 0.05 });
}

export function vault(kit: SynthKit, at: number, duration: number): void {
  const voice = kit.voice(3, at, { wet: 0.07, level: LEVEL.vault });
  if (!voice) return;
  // Hand plant on the obstacle.
  slap(voice, at, 0.46);
  // Clothing rushing over it, swelling and dying with the hop.
  hiss(voice, { at: at + 0.02, type: 'bandpass', freq: 560, to: 1900, q: 0.9, gain: 0.36, attack: duration * 0.48, decay: duration * 0.52, buffer: kit.noise.pink });
  hiss(voice, { at: at + duration * 0.2, type: 'highpass', freq: 3000, gain: 0.045, attack: duration * 0.3, decay: duration * 0.4 });
  breath(voice, at + duration * 0.1, 0.1, 0.12);
  // Feet clearing and touching down.
  hiss(voice, { at: at + duration * 0.9, type: 'bandpass', freq: 1600 * kit.vary(0.1), q: 1.1, gain: 0.22, decay: 0.045 });
  tone(voice, { at: at + duration * 0.9, freq: 118, to: 56, gain: 0.24, decay: 0.07 });
}

export function mantle(kit: SynthKit, at: number, duration: number): void {
  const voice = kit.voice(3, at, { wet: 0.08, level: LEVEL.mantle });
  if (!voice) return;
  // Both hands catch the ledge.
  slap(voice, at, 0.4, voice.pan(-0.35));
  slap(voice, at + 0.04, 0.34, voice.pan(0.35));
  // Hauling up: cloth dragging on the edge, grip grit, effort.
  hiss(voice, { at: at + 0.05, type: 'bandpass', freq: 380, to: 1150, q: 1, gain: 0.34, attack: duration * 0.42, decay: duration * 0.38, buffer: kit.noise.pink });
  hiss(voice, { at: at + duration * 0.18, type: 'bandpass', freq: 2900, q: 2.5, gain: 0.07, attack: 0.04, decay: duration * 0.35, buffer: kit.noise.grit });
  breath(voice, at + duration * 0.16, 0.2, duration * 0.45, 600, 1500);
  // Knee onto the ledge, then a foot.
  tone(voice, { at: at + duration * 0.66, freq: 108, to: 52, gain: 0.28, decay: 0.09 });
  hiss(voice, { at: at + duration * 0.66, type: 'lowpass', freq: 1200, gain: 0.18, decay: 0.06 });
  hiss(voice, { at: at + duration * 0.95, type: 'bandpass', freq: 1800 * kit.vary(0.1), q: 1.1, gain: 0.2, decay: 0.045 });
  tone(voice, { at: at + duration * 0.95, freq: 128, to: 60, gain: 0.16, decay: 0.06 });
}

// -----------------------------------------------------------------------------------------------
// Zipline
// -----------------------------------------------------------------------------------------------

export function zipGrab(kit: SynthKit, at: number): void {
  const voice = kit.voice(3, at, { wet: 0.16, level: LEVEL.zip });
  if (!voice) return;
  // Trolley snapping onto the cable: a click and a ring of steel.
  hiss(voice, { at, type: 'highpass', freq: 4500, gain: 0.3, attack: 0.001, decay: 0.018 });
  const ring: [number, number, number][] = [
    [1130, 0.13, 0.28],
    [1785, 0.085, 0.22],
    [2640, 0.06, 0.15],
    [3390, 0.035, 0.1],
  ];
  for (const [freq, gain, decay] of ring) tone(voice, { at, freq: freq * kit.vary(0.012), gain, attack: 0.001, decay });
  tone(voice, { at, freq: 135, to: 80, gain: 0.3, decay: 0.09 });
  hiss(voice, { at: at + 0.03, type: 'bandpass', freq: 600, to: 2200, q: 1, gain: 0.24, attack: 0.1, decay: 0.24, buffer: kit.noise.pink });
}

export function zipRelease(kit: SynthKit, at: number): void {
  const voice = kit.voice(2, at, { wet: 0.12, level: LEVEL.zipRelease });
  if (!voice) return;
  hiss(voice, { at, type: 'highpass', freq: 3800, gain: 0.2, attack: 0.001, decay: 0.016 });
  tone(voice, { at, freq: 1480, gain: 0.07, decay: 0.09 });
  tone(voice, { at, freq: 2290, gain: 0.04, decay: 0.06 });
  hiss(voice, { at, type: 'bandpass', freq: 1700, to: 500, q: 0.9, gain: 0.18, attack: 0.03, decay: 0.18, buffer: kit.noise.pink });
}

// -----------------------------------------------------------------------------------------------
// Mishaps
// -----------------------------------------------------------------------------------------------

export function bonk(kit: SynthKit, at: number, speed: number): void {
  const force = clamp01((speed - 6) / 5);
  const voice = kit.voice(4, at, { wet: 0.09, level: LEVEL.bonk });
  if (!voice) return;
  tone(voice, { at, freq: 102, to: 36, gain: 0.5 + 0.22 * force, decay: 0.2 });
  tone(voice, { at, freq: 224, to: 98, gain: 0.36, decay: 0.11, wave: 'triangle' });
  hiss(voice, { at, type: 'bandpass', freq: 520, q: 1.2, gain: 0.75 + 0.2 * force, decay: 0.09 });
  hiss(voice, { at, type: 'lowpass', freq: 640, gain: 0.55 + 0.2 * force, decay: 0.12 });
  hiss(voice, { at, type: 'bandpass', freq: 1550, q: 1.2, gain: 0.55, decay: 0.045 });
  breath(voice, at + 0.04, 0.24, 0.17, 520, 1100);
}

export function fall(kit: SynthKit, at: number): void {
  const voice = kit.voice(6, at, { wet: 0.3, level: LEVEL.fall });
  if (!voice) return;
  // The bottom drops out: air sweeping down and a note falling away with it.
  hiss(voice, { at, type: 'bandpass', freq: 2600, to: 230, q: 1.3, gain: 0.55, attack: 0.09, decay: 0.55, buffer: kit.noise.pink });
  tone(voice, { at, freq: 440, to: 98, gain: 0.13, attack: 0.05, decay: 0.55, wave: 'triangle' });
  tone(voice, { at: at + 0.03, freq: 330, to: 73, gain: 0.09, attack: 0.05, decay: 0.5 });
}

export function respawn(kit: SynthKit, at: number): void {
  const voice = kit.voice(6, at, { wet: 0.45, level: LEVEL.respawn });
  if (!voice) return;
  // A breath of air drawing you back, settling on a soft open fifth.
  hiss(voice, { at, type: 'bandpass', freq: 500, to: 3600, q: 1.4, gain: 0.22, attack: 0.2, decay: 0.2, buffer: kit.noise.pink });
  bell(voice, at + 0.16, midiToHz(69), 0.11, 0.55);
  bell(voice, at + 0.25, midiToHz(76), 0.085, 0.65);
}

// -----------------------------------------------------------------------------------------------
// Rewards
// -----------------------------------------------------------------------------------------------

/** A struck glassy bell: a few partials with faster decay the higher they are. */
function bell(voice: Voice, at: number, freq: number, gain: number, decay: number): void {
  const partials: [number, number, number][] = [
    [1, 1, 1],
    [2.0, 0.34, 0.62],
    [3.01, 0.16, 0.42],
    [4.19, 0.09, 0.24],
  ];
  for (const [ratio, level, length] of partials) {
    tone(voice, { at, freq: freq * ratio, gain: gain * level, attack: 0.0035, decay: decay * length });
  }
}

/** Each checkpoint rings the same bright triad a step higher than the last. */
const CHECKPOINT_STEPS = [0, 2, 4, 5, 7, 9, 11, 12];

export function checkpoint(kit: SynthKit, at: number, index: number): void {
  const voice = kit.voice(8, at, { wet: 0.4, level: LEVEL.checkpoint });
  if (!voice) return;
  const root = 74 + CHECKPOINT_STEPS[Math.max(0, index - 1) % CHECKPOINT_STEPS.length];
  hiss(voice, { at, type: 'bandpass', freq: 1400, to: 5200, q: 1.2, gain: 0.12, attack: 0.13, decay: 0.2 });
  [0, 4, 7, 12].forEach((interval, i) => {
    bell(voice, at + i * 0.075, midiToHz(root + interval), 0.21 - i * 0.022, 0.95 + i * 0.12);
  });
}

export function finish(kit: SynthKit, at: number, isNewBest: boolean): void {
  const voice = kit.voice(9, at, { wet: 0.5, level: LEVEL.finish });
  if (!voice) return;

  // A grounded thump and a wide wash of air to mark the line.
  tone(voice, { at, freq: 128, to: 44, gain: 0.5, decay: 0.34 });
  hiss(voice, { at, type: 'highpass', freq: 4200, gain: 0.13, attack: 0.04, decay: 1.5 });
  hiss(voice, { at, type: 'bandpass', freq: 500, to: 3400, q: 0.9, gain: 0.2, attack: 0.38, decay: 0.5, buffer: kit.noise.pink });

  // D major, rising through two octaves.
  [62, 66, 69, 74, 78, 81].forEach((note, i) => bell(voice, at + 0.05 + i * 0.095, midiToHz(note), 0.14, 1.1 + i * 0.1));

  // The chord that resolves it: swells, then rings out.
  const chordAt = at + 0.62;
  [50, 57, 62, 66, 69, 76].forEach((note, i) => {
    const pan = voice.pan((i % 2 === 0 ? -1 : 1) * 0.35);
    tone(voice, { at: chordAt, freq: midiToHz(note), gain: 0.085, attack: 0.12, decay: 2.5, wave: 'triangle', into: pan });
    tone(voice, { at: chordAt, freq: midiToHz(note) * 1.004, gain: 0.045, attack: 0.16, decay: 2.2, into: pan });
  });
  bell(voice, chordAt, midiToHz(86), 0.17, 1.9);

  if (isNewBest) {
    // A sprinkle on top for a personal best.
    [86, 90, 93, 98].forEach((note, i) => bell(voice, chordAt + 0.3 + i * 0.11, midiToHz(note), 0.07, 0.7));
  }
}

// -----------------------------------------------------------------------------------------------
// Interface
// -----------------------------------------------------------------------------------------------

export function uiHover(kit: SynthKit, at: number): void {
  const voice = kit.voice(2, at, { level: LEVEL.ui });
  if (!voice) return;
  tone(voice, { at, freq: 1750, to: 1900, gain: 0.05, attack: 0.002, decay: 0.028 });
}

export function uiClick(kit: SynthKit, at: number): void {
  const voice = kit.voice(2, at, { wet: 0.08, level: LEVEL.ui });
  if (!voice) return;
  hiss(voice, { at, type: 'highpass', freq: 3500, gain: 0.07, decay: 0.012 });
  tone(voice, { at, freq: midiToHz(81), gain: 0.16, attack: 0.002, decay: 0.06, wave: 'triangle' });
  tone(voice, { at: at + 0.035, freq: midiToHz(86), gain: 0.14, attack: 0.002, decay: 0.09 });
}
