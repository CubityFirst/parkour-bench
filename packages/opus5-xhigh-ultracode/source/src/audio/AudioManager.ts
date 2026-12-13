import type { PlayerEvent, PlayerState } from '../player/PlayerState';
import { CFG } from '../player/PlayerConfig';

/**
 * All sound is synthesised with the Web Audio API - there are no audio files to
 * download. Everything is short, dry and tied to a movement event so the audio
 * reinforces what the body is doing rather than playing music over it.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private slideGain: GainNode | null = null;
  private volume = 0.7;
  private footFlip = 0;

  /** Must be called from a user gesture or the browser will keep it suspended. */
  init(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      this.ctx = ctx;
      const master = ctx.createGain();
      master.gain.value = this.volume;
      master.connect(ctx.destination);
      this.master = master;

      // Shared white-noise buffer used by every noise-based effect.
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = white * 0.6 + last * 2.4;
      }
      this.noise = buffer;

      this.windGain = this.makeLoop(360, 'lowpass', 0.9);
      this.slideGain = this.makeLoop(1700, 'bandpass', 1.1);
    } catch {
      this.ctx = null;
    }
  }

  private makeLoop(freq: number, type: BiquadFilterType, q: number): GainNode | null {
    if (!this.ctx || !this.noise || !this.master) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    return gain;
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.master) this.master.gain.value = v;
  }

  suspend(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    void this.ctx?.resume();
  }

  private get now(): number {
    return this.ctx?.currentTime ?? 0;
  }

  /** One-shot filtered noise burst. */
  private burst(opts: {
    gain: number;
    duration: number;
    freq: number;
    type?: BiquadFilterType;
    q?: number;
    sweepTo?: number;
  }): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.master) return;
    const t = this.now;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = opts.type ?? 'bandpass';
    filter.Q.value = opts.q ?? 1;
    filter.frequency.setValueAtTime(opts.freq, t);
    if (opts.sweepTo) filter.frequency.exponentialRampToValueAtTime(opts.sweepTo, t + opts.duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(opts.gain, 0.0002), t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + opts.duration);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t, Math.random() * 1.5);
    src.stop(t + opts.duration + 0.05);
  }

  /** One-shot tone, optionally sweeping. */
  private tone(freq: number, duration: number, gainValue: number, sweepTo?: number, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = this.now;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (sweepTo) osc.frequency.exponentialRampToValueAtTime(sweepTo, t + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(gainValue, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  // ------------------------------------------------------------- effects
  footstep(speed: number): void {
    const intensity = Math.min(speed / CFG.sprintSpeed, 1.2);
    this.footFlip ^= 1;
    this.burst({
      gain: 0.05 + intensity * 0.09,
      duration: 0.085,
      freq: (this.footFlip ? 980 : 1240) + Math.random() * 180,
      q: 1.3,
    });
    this.tone(this.footFlip ? 78 : 66, 0.07, 0.035 + intensity * 0.04, undefined, 'sine');
  }

  jump(): void {
    this.burst({ gain: 0.07, duration: 0.13, freq: 700, sweepTo: 1800, q: 0.8 });
    this.tone(190, 0.12, 0.05, 330);
  }

  land(impact: number): void {
    const i = Math.min(impact / 20, 1.3);
    this.burst({ gain: 0.06 + i * 0.13, duration: 0.17, freq: 420, type: 'lowpass', q: 0.9 });
    this.tone(92, 0.16, 0.05 + i * 0.09, 54);
  }

  slideStart(): void {
    if (!this.slideGain || !this.ctx) return;
    const t = this.now;
    this.slideGain.gain.cancelScheduledValues(t);
    this.slideGain.gain.setValueAtTime(this.slideGain.gain.value, t);
    this.slideGain.gain.linearRampToValueAtTime(0.16, t + 0.06);
    this.tone(150, 0.2, 0.04, 90);
  }

  slideEnd(): void {
    if (!this.slideGain || !this.ctx) return;
    const t = this.now;
    this.slideGain.gain.cancelScheduledValues(t);
    this.slideGain.gain.setValueAtTime(this.slideGain.gain.value, t);
    this.slideGain.gain.linearRampToValueAtTime(0, t + 0.18);
  }

  wallrun(): void {
    this.burst({ gain: 0.12, duration: 0.3, freq: 480, sweepTo: 1500, q: 0.7 });
  }

  wallJump(): void {
    this.burst({ gain: 0.11, duration: 0.16, freq: 1500, sweepTo: 520, q: 0.9 });
    this.tone(240, 0.13, 0.05, 420);
  }

  vault(): void {
    this.burst({ gain: 0.09, duration: 0.16, freq: 1600, sweepTo: 700, q: 1.1 });
  }

  mantle(): void {
    this.burst({ gain: 0.1, duration: 0.26, freq: 600, sweepTo: 1200, q: 1 });
    this.tone(160, 0.2, 0.04, 260);
  }

  checkpoint(): void {
    this.tone(880, 0.12, 0.08, undefined, 'triangle');
    window.setTimeout(() => this.tone(1320, 0.2, 0.07, undefined, 'triangle'), 90);
  }

  finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.tone(n, i === 3 ? 0.7 : 0.22, 0.09, undefined, 'triangle'), i * 110);
    });
  }

  respawn(): void {
    this.burst({ gain: 0.1, duration: 0.3, freq: 1400, sweepTo: 240, type: 'lowpass', q: 0.8 });
  }

  /** Continuous wind that rises with speed. */
  update(state: PlayerState, playing: boolean): void {
    if (!this.windGain || !this.ctx) return;
    const speed = state.horizontalSpeed;
    const t = Math.max(0, (speed - CFG.walkSpeed * 0.6) / (CFG.sprintSpeed * 1.2));
    const target = playing ? Math.min(t, 1) * 0.16 + (state.mode === 'air' ? 0.03 : 0) : 0;
    const g = this.windGain.gain;
    g.setTargetAtTime(target, this.now, 0.12);
  }

  /** Routes simulation events to sounds. */
  handleEvents(events: PlayerEvent[]): void {
    for (const e of events) {
      switch (e.type) {
        case 'footstep':
          this.footstep(e.strength);
          break;
        case 'jump':
          this.jump();
          break;
        case 'land':
          if (e.strength > 2) this.land(e.strength);
          break;
        case 'slideStart':
          this.slideStart();
          break;
        case 'slideEnd':
          this.slideEnd();
          break;
        case 'wallrunStart':
          this.wallrun();
          break;
        case 'wallJump':
          this.wallJump();
          break;
        case 'vault':
          this.vault();
          break;
        case 'mantle':
          this.mantle();
          break;
        case 'respawn':
          this.respawn();
          break;
        default:
          break;
      }
    }
  }

  dispose(): void {
    this.slideEnd();
    void this.ctx?.close();
    this.ctx = null;
  }
}
