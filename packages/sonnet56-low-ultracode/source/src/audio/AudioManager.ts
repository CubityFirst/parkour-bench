/** All sound is synthesized with Web Audio. Every method is safe before unlock() or without audio support. */
import type { MoveState, PlayerEvent } from '../player/types.ts';

interface Loop { gain: GainNode; filter: BiquadFilterNode; }

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wind: Loop | null = null;
  private slide: Loop | null = null;
  private zip: Loop | null = null;
  private zipTone: OscillatorNode | null = null;
  private volume = 0.7;
  private suspended = false;
  private wallTimer = 0;
  private foot = 1;

  /** Call from a user gesture. */
  unlock(): void {
    this.suspended = false;
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
        this.build(this.ctx);
      } catch {
        this.ctx = null;
        return;
      }
    }
    this.wake();
  }

  setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
    if (this.master) this.master.gain.value = this.volume;
  }

  handle(event: PlayerEvent): void {
    if (!this.ctx || this.suspended) return;
    switch (event.type) {
      case 'step': this.footstep(0.16 + Math.min(0.16, event.speed * 0.016)); break;
      case 'jump':
        this.burst(0.14, 'bandpass', 700, 0.8, 0.22, 1600);
        if (event.spring) this.tone('triangle', 160, 520, 0.35, 0.3);
        break;
      case 'land': {
        const k = Math.min(1, Math.max(0.15, event.impact / 18));
        this.burst(0.1 + 0.2 * k, 'lowpass', 500 + 500 * k, 0.7, 0.2 + 0.55 * k);
        this.tone('sine', 110, 45, 0.12 + 0.12 * k, 0.15 + 0.4 * k);
        break;
      }
      case 'slideStart': this.burst(0.25, 'bandpass', 1800, 0.6, 0.18, 600); break;
      case 'wallStart': this.footstep(0.3); this.wallTimer = 0.19; break;
      case 'wallJump': this.footstep(0.4); this.burst(0.2, 'bandpass', 600, 0.9, 0.3, 1900); break;
      case 'vault':
        this.burst(0.07, 'lowpass', 900, 0.7, 0.35);
        this.burst(0.28, 'bandpass', 800, 1, 0.2, 1700, 0.05);
        break;
      case 'mantle':
        this.burst(0.08, 'lowpass', 700, 0.7, 0.4);
        this.burst(0.3, 'bandpass', 450, 1.2, 0.22, 1100, 0.1);
        break;
      case 'zipStart': this.tone('square', 1400, 500, 0.09, 0.12); this.burst(0.08, 'highpass', 2500, 0.7, 0.25); break;
      case 'zipEnd': this.burst(0.1, 'highpass', 1800, 0.7, 0.18); break;
      // loops follow the move state in update(); these need no one-shot
      case 'slideEnd':
      case 'wallEnd': break;
    }
  }

  checkpoint(): void {
    this.tone('triangle', 660, 660, 0.16, 0.22);
    this.tone('triangle', 990, 990, 0.3, 0.2, 0.11);
  }

  finish(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, f, i === 3 ? 0.9 : 0.25, 0.25, i * 0.13));
  }

  /** Per frame. Loops are derived from the move state so a missed end event cannot leave one running. */
  update(speed: number, moveState: MoveState, dt: number): void {
    const ctx = this.ctx;
    if (!ctx || this.suspended) return;
    const moving = speed > 0.5;
    const rush = Math.min(1, Math.max(0, (speed - 3) / 12));
    this.drive(this.wind, moving ? rush * rush * 0.5 + rush * 0.05 : 0, 350 + 1500 * rush, 0.25);
    this.drive(this.slide, moving && moveState === 'slide' ? Math.min(0.3, speed * 0.03) : 0, 900 + speed * 110, 0.04);
    const zipping = moving && moveState === 'zip';
    this.drive(this.zip, zipping ? 0.1 : 0, 900 + speed * 90, 0.05);
    if (zipping) this.zipTone?.frequency.setTargetAtTime(110 + speed * 14, ctx.currentTime, 0.1);

    if (moving && moveState === 'wallrun') {
      this.wallTimer -= dt;
      if (this.wallTimer <= 0) {
        this.wallTimer = 0.19;
        this.footstep(0.24);
      }
    } else {
      this.wallTimer = 0;
    }
  }

  suspend(): void {
    this.suspended = true;
    const ctx = this.ctx;
    if (!ctx) return;
    for (const loop of [this.wind, this.slide, this.zip]) {
      if (!loop) continue;
      loop.gain.gain.cancelScheduledValues(ctx.currentTime);
      loop.gain.gain.value = 0;
    }
    ctx.suspend().catch(() => { /* closed */ });
  }

  resume(): void {
    this.suspended = false;
    this.wake();
  }

  dispose(): void {
    this.ctx?.close().catch(() => { /* already closed */ });
    this.ctx = this.master = this.noise = this.zipTone = null;
    this.wind = this.slide = this.zip = null;
  }

  private wake(): void {
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => { /* needs a gesture */ });
  }

  private build(ctx: AudioContext): void {
    const limiter = ctx.createDynamicsCompressor();
    limiter.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(limiter);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this.wind = this.loop(ctx, 'lowpass', 0.5);
    this.slide = this.loop(ctx, 'bandpass', 0.9);
    this.zip = this.loop(ctx, 'bandpass', 4);
    this.zipTone = ctx.createOscillator();
    this.zipTone.type = 'sawtooth';
    this.zipTone.connect(this.zip.filter);
    this.zipTone.start();
  }

  private loop(ctx: AudioContext, type: BiquadFilterType, q: number): Loop {
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master!);
    src.start();
    return { gain, filter };
  }

  private drive(loop: Loop | null, level: number, freq: number, tau: number): void {
    if (!loop || !this.ctx) return;
    const t = this.ctx.currentTime;
    loop.gain.gain.setTargetAtTime(level, t, tau);
    loop.filter.frequency.setTargetAtTime(freq, t, tau);
  }

  private footstep(level: number): void {
    this.foot = -this.foot;
    const pitch = 1 + this.foot * 0.08 + (Math.random() - 0.5) * 0.2;
    this.burst(0.07, 'lowpass', 850 * pitch, 0.8, level);
    this.burst(0.025, 'highpass', 2600 * pitch, 0.7, level * 0.3);
  }

  /** Filtered noise with a fast attack and exponential tail. */
  private burst(dur: number, type: BiquadFilterType, freq: number, q: number, level: number, sweepTo = freq, delay = 0): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.suspended) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const gain = this.envelope(ctx, t, dur, level);
    src.connect(filter).connect(gain);
    src.start(t, Math.random() * 1.2, dur + 0.02);
    src.onended = () => gain.disconnect();
  }

  private tone(type: OscillatorType, from: number, to: number, dur: number, level: number, delay = 0): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.suspended) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    const gain = this.envelope(ctx, t, dur, level);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    osc.onended = () => gain.disconnect();
  }

  private envelope(ctx: AudioContext, t: number, dur: number, level: number): GainNode {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    gain.connect(this.master!);
    return gain;
  }
}
