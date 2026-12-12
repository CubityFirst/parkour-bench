/**
 * All sound is synthesised at runtime with the Web Audio API — no assets.
 * Footsteps, impacts and the slide are short shaped noise bursts; wind is a
 * continuous filtered noise bed whose gain tracks the player's speed.
 */

import { clamp } from '../core/Util';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  private slideSource: AudioBufferSourceNode | null = null;
  private slideGain: GainNode | null = null;

  enabled = true;
  private started = false;

  /** Must be called from a user gesture (the Start button). */
  init(): void {
    if (this.started) {
      void this.ctx?.resume();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);

    // one second of white noise, reused by everything
    const len = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.startWind();
    this.started = true;
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.05);
    }
  }

  suspend(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    void this.ctx?.resume();
  }

  // ------------------------------------------------------------- primitives

  private burst(
    duration: number,
    gain: number,
    type: BiquadFilterType,
    freq: number,
    q = 1,
    sweepTo?: number,
  ): void {
    if (!this.ctx || !this.master || !this.noise || !this.enabled) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;

    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    if (sweepTo !== undefined) filter.frequency.exponentialRampToValueAtTime(Math.max(40, sweepTo), t + duration);
    filter.Q.value = q;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.012, duration * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0008, t + duration);

    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  private tone(freq: number, duration: number, gain: number, type: OscillatorType = 'sine', sweepTo?: number, delay = 0): void {
    if (!this.ctx || !this.master || !this.enabled) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (sweepTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t + duration);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  // ------------------------------------------------------------------ events

  footstep(speed: number): void {
    const s = clamp(speed / 12, 0.2, 1);
    this.burst(0.07 + s * 0.03, 0.1 + s * 0.16, 'bandpass', 900 + Math.random() * 500, 1.1, 320);
    this.tone(70 + Math.random() * 20, 0.055, 0.035 * s, 'sine', 45);
  }

  jump(): void {
    this.burst(0.1, 0.16, 'bandpass', 700, 0.9, 1800);
    this.tone(190, 0.14, 0.07, 'sine', 320);
  }

  land(impact: number): void {
    const i = clamp(impact, 0.1, 1.3);
    this.burst(0.14 + i * 0.1, 0.12 + i * 0.22, 'lowpass', 1500, 0.7, 240);
    this.tone(105, 0.17 + i * 0.1, 0.1 + i * 0.16, 'sine', 42);
  }

  slideStart(): void {
    if (!this.ctx || !this.master || !this.noise || this.slideSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1500;
    filter.Q.value = 0.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, this.ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.2, this.ctx.currentTime + 0.05);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    this.slideSource = src;
    this.slideGain = g;
    this.tone(240, 0.12, 0.05, 'sine', 120);
  }

  slideEnd(): void {
    if (!this.ctx || !this.slideSource || !this.slideGain) return;
    const t = this.ctx.currentTime;
    this.slideGain.gain.cancelScheduledValues(t);
    this.slideGain.gain.setValueAtTime(this.slideGain.gain.value, t);
    this.slideGain.gain.linearRampToValueAtTime(0, t + 0.12);
    this.slideSource.stop(t + 0.16);
    this.slideSource = null;
    this.slideGain = null;
  }

  wallRun(): void {
    this.burst(0.3, 0.18, 'bandpass', 2200, 0.8, 700);
    this.tone(320, 0.18, 0.05, 'triangle', 420);
  }

  vault(): void {
    this.burst(0.16, 0.18, 'bandpass', 1400, 0.8, 500);
    this.tone(150, 0.12, 0.06, 'sine', 240);
  }

  mantle(): void {
    this.burst(0.22, 0.14, 'bandpass', 900, 0.9, 380);
  }

  checkpoint(): void {
    this.tone(660, 0.12, 0.1, 'sine');
    this.tone(990, 0.22, 0.09, 'sine', undefined, 0.09);
  }

  finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.5, 0.11, 'triangle', undefined, i * 0.1));
    this.tone(130.81, 1.2, 0.08, 'sine', undefined, 0);
  }

  respawn(): void {
    this.tone(300, 0.18, 0.07, 'sine', 140);
    this.burst(0.2, 0.1, 'lowpass', 600, 0.7, 150);
  }

  // -------------------------------------------------------------------- wind

  private startWind(): void {
    if (!this.ctx || !this.master || !this.noise) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.4;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    this.windSource = src;
    this.windGain = g;
    this.windFilter = filter;
  }

  /** Called every frame: `speed01` is 0..1, `fall` adds low rumble when falling. */
  updateWind(speed01: number, fall: number): void {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const t = this.ctx.currentTime;
    const target = clamp(speed01 * 0.16 + fall * 0.22, 0, 0.4);
    this.windGain.gain.setTargetAtTime(target, t, 0.12);
    this.windFilter.frequency.setTargetAtTime(380 + speed01 * 700 + fall * 500, t, 0.2);
  }

  dispose(): void {
    this.slideEnd();
    this.windSource?.stop();
    void this.ctx?.close();
    this.ctx = null;
    this.started = false;
  }
}
