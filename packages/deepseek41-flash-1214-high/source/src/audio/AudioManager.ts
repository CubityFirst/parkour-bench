import { clamp } from '../utils/math';
import { MOVE } from '../player/PlayerController';

type AudioContextCtor = typeof AudioContext;

const MUTE_KEY = 'rooftop-flow.muted.v1';

interface LoopGraph {
  windGain: GainNode;
  windFilter: BiquadFilterNode;
  slideGain: GainNode;
  slideFilter: BiquadFilterNode;
  wallGain: GainNode;
  wallFilter: BiquadFilterNode;
}

/**
 * Lightweight procedural sound effects built with the Web Audio API.
 * No audio assets are loaded; every whoosh, footstep and chime is synthesised.
 */
export class AudioManager {
  muted = false;

  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private loops: LoopGraph | null = null;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  /** Must be called from a user gesture (Start button click). */
  unlock(): void {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  private init(): void {
    const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.58;
    this.master.connect(ctx.destination);

    // One second of white noise reused by every effect.
    const length = Math.floor(ctx.sampleRate * 1.0);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;

    this.loops = this.createLoops(ctx);
  }

  private createLoops(ctx: AudioContext): LoopGraph {
    const master = this.master!;
    const makeLoop = (
      type: BiquadFilterType,
      frequency: number,
      q: number,
    ): { gain: GainNode; filter: BiquadFilterNode } => {
      const source = ctx.createBufferSource();
      source.buffer = this.noiseBuffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = frequency;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start();
      return { gain, filter };
    };

    const wind = makeLoop('bandpass', 520, 0.55);
    const slide = makeLoop('bandpass', 1050, 0.75);
    const wall = makeLoop('bandpass', 760, 0.65);
    return {
      windGain: wind.gain,
      windFilter: wind.filter,
      slideGain: slide.gain,
      slideFilter: slide.filter,
      wallGain: wall.gain,
      wallFilter: wall.filter,
    };
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.58, this.ctx.currentTime, 0.03);
    }
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // Ignore storage failures.
    }
    return this.muted;
  }

  private get ready(): boolean {
    return this.ctx !== null && this.master !== null && this.noiseBuffer !== null && this.ctx.state === 'running';
  }

  private now(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  private tone(
    freq: number,
    duration: number,
    opts: { when?: number; type?: OscillatorType; gain?: number; freqEnd?: number; attack?: number } = {},
  ): void {
    if (!this.ready || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (opts.when ?? 0);
    const osc = ctx.createOscillator();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (opts.freqEnd && opts.freqEnd > 0) {
      osc.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + duration);
    }
    const gain = ctx.createGain();
    const peak = opts.gain ?? 0.15;
    const attack = opts.attack ?? 0.008;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  private noise(
    duration: number,
    opts: {
      when?: number;
      type?: BiquadFilterType;
      freq?: number;
      q?: number;
      gain?: number;
      freqEnd?: number;
      attack?: number;
      playbackRate?: number;
    } = {},
  ): void {
    if (!this.ready || !this.ctx || !this.master || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (opts.when ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    src.playbackRate.value = opts.playbackRate ?? 1;
    const filter = ctx.createBiquadFilter();
    filter.type = opts.type ?? 'bandpass';
    filter.Q.value = opts.q ?? 0.8;
    filter.frequency.setValueAtTime(opts.freq ?? 800, t0);
    if (opts.freqEnd && opts.freqEnd > 0) {
      filter.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + duration);
    }
    const gain = ctx.createGain();
    const peak = opts.gain ?? 0.15;
    const attack = opts.attack ?? 0.006;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
    src.stop(t0 + duration + 0.04);
  }

  /* ------------------------------------------------------------------ */
  /* One-shots                                                           */
  /* ------------------------------------------------------------------ */

  footstep(speed: number, sprinting: boolean): void {
    const k = clamp(speed / 9.9, 0.35, 1.15);
    const rate = (sprinting ? 0.92 : 0.78) + Math.random() * 0.16;
    this.noise(0.085, {
      type: 'bandpass',
      freq: (sprinting ? 420 : 330) + Math.random() * 80,
      q: 1.15,
      gain: 0.09 * k,
      playbackRate: rate,
      attack: 0.004,
    });
    this.tone(sprinting ? 86 : 72, 0.075, { type: 'sine', gain: 0.08 * k, freqEnd: 46, attack: 0.004 });
  }

  jump(fromSlide: boolean): void {
    this.noise(0.2, { type: 'bandpass', freq: fromSlide ? 620 : 430, freqEnd: 1250, q: 0.7, gain: 0.12, attack: 0.02 });
    this.tone(fromSlide ? 190 : 165, 0.14, { type: 'triangle', gain: 0.06, freqEnd: fromSlide ? 320 : 250 });
  }

  land(impact: number): void {
    const k = clamp(impact / 16, 0.25, 1.15);
    this.tone(118, 0.2, { type: 'sine', gain: 0.3 * k, freqEnd: 42, attack: 0.005 });
    this.noise(0.14, { type: 'lowpass', freq: 260, q: 0.7, gain: 0.22 * k, freqEnd: 110, attack: 0.004 });
  }

  slideStart(): void {
    this.noise(0.32, { type: 'bandpass', freq: 1500, freqEnd: 520, q: 0.65, gain: 0.13, attack: 0.015 });
  }

  slideEnd(): void {
    this.noise(0.11, { type: 'highpass', freq: 900, q: 0.6, gain: 0.05, attack: 0.01 });
  }

  wallRunStart(side: number): void {
    this.noise(0.3, { type: 'bandpass', freq: 760, freqEnd: 520, q: 0.7, gain: 0.09, attack: 0.04 });
    this.tone(side >= 0 ? 160 : 145, 0.2, { type: 'triangle', gain: 0.035, freqEnd: 110, attack: 0.03 });
  }

  wallJump(): void {
    this.noise(0.26, { type: 'bandpass', freq: 520, freqEnd: 1450, q: 0.65, gain: 0.15, attack: 0.02 });
    this.tone(210, 0.16, { type: 'triangle', gain: 0.07, freqEnd: 360, attack: 0.01 });
  }

  vaultStart(): void {
    this.noise(0.14, { type: 'bandpass', freq: 380, freqEnd: 780, q: 0.7, gain: 0.11, attack: 0.02 });
    this.tone(132, 0.12, { type: 'sine', gain: 0.09, freqEnd: 185, attack: 0.01 });
  }

  vaultEnd(): void {
    this.noise(0.09, { type: 'lowpass', freq: 360, q: 0.7, gain: 0.12, attack: 0.004 });
    this.tone(82, 0.09, { type: 'sine', gain: 0.12, freqEnd: 52 });
  }

  mantleStart(): void {
    this.noise(0.12, { type: 'bandpass', freq: 320, q: 1.0, gain: 0.11, attack: 0.015 });
    this.tone(120, 0.1, { type: 'triangle', gain: 0.06, freqEnd: 160 });
  }

  mantleEnd(): void {
    this.noise(0.1, { type: 'lowpass', freq: 300, q: 0.7, gain: 0.09, attack: 0.006 });
  }

  bonk(): void {
    this.tone(95, 0.12, { type: 'sine', gain: 0.16, freqEnd: 55 });
  }

  checkpoint(): void {
    const notes = [587.33, 880.0, 1174.66];
    notes.forEach((f, i) => {
      this.tone(f, 0.55 - i * 0.06, { when: i * 0.085, type: 'triangle', gain: 0.12 - i * 0.018, attack: 0.008 });
      this.tone(f * 2, 0.32, { when: i * 0.085, type: 'sine', gain: 0.035, attack: 0.006 });
    });
    this.noise(0.22, { type: 'highpass', freq: 2600, q: 0.5, gain: 0.035, when: 0.05, attack: 0.02 });
  }

  finish(): void {
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0];
    notes.forEach((f, i) => {
      this.tone(f, 1.1, { when: i * 0.105, type: 'triangle', gain: 0.13, attack: 0.012 });
      this.tone(f / 2, 1.2, { when: i * 0.105, type: 'sine', gain: 0.09, attack: 0.02 });
    });
    this.tone(1174.66, 1.4, { when: 0.62, type: 'sine', gain: 0.1, attack: 0.04 });
    this.noise(0.9, { type: 'highpass', freq: 3200, q: 0.5, gain: 0.035, when: 0.45, attack: 0.15 });
  }

  respawn(): void {
    this.tone(360, 0.28, { type: 'sine', gain: 0.09, freqEnd: 180, attack: 0.02 });
    this.noise(0.22, { type: 'bandpass', freq: 900, freqEnd: 380, q: 0.6, gain: 0.07, attack: 0.02 });
  }

  uiClick(): void {
    this.tone(520, 0.07, { type: 'triangle', gain: 0.07, freqEnd: 660, attack: 0.004 });
  }

  uiBack(): void {
    this.tone(380, 0.08, { type: 'triangle', gain: 0.06, freqEnd: 280, attack: 0.004 });
  }

  /** Update continuous wind, slide and wall-run noise layers. */
  update(
    dt: number,
    state: { active: boolean; speed: number; sliding: boolean; grounded: boolean; sprinting: boolean; wallRunning: boolean },
  ): void {
    if (!this.loops || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const l = this.loops;
    const { active, speed, sliding, grounded, sprinting, wallRunning } = state;
    const fade = 0.12;

    let wind = 0.012; // faint high-altitude air
    if (active) {
      const above = clamp((speed - MOVE.walkSpeed) / (MOVE.sprintSpeed - MOVE.walkSpeed), 0, 1.4);
      wind = 0.012 + above * 0.085 + (sprinting ? 0.012 : 0) + (wallRunning ? 0.04 : 0) + (grounded ? 0 : 0.01);
    }
    l.windGain.gain.setTargetAtTime(wind, t, fade);
    l.windFilter.frequency.setTargetAtTime(430 + Math.min(speed, 13) * 78 + (wallRunning ? 240 : 0), t, 0.14);

    const slideVol = active && sliding && grounded ? clamp(speed / 10, 0.25, 1.1) * 0.17 : 0;
    l.slideGain.gain.setTargetAtTime(slideVol, t, slideVol > 0.001 ? 0.05 : 0.09);
    l.slideFilter.frequency.setTargetAtTime(760 + clamp(speed, 0, 13) * 55, t, 0.08);

    const wallVol = active && wallRunning ? 0.08 : 0;
    l.wallGain.gain.setTargetAtTime(wallVol, t, 0.07);
    l.wallFilter.frequency.setTargetAtTime(620 + Math.min(speed, 13) * 25, t, 0.1);
  }
}
