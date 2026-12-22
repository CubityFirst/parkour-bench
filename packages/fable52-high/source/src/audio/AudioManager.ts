/**
 * All sound is synthesised with the Web Audio API: filtered noise bursts for steps,
 * landings and slides, a looping wind bed tied to speed, and short tones for events.
 * Nothing is downloaded. The context is created on the first user gesture.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private slideFilter: BiquadFilterNode | null = null;
  private volume = 0.7;
  private stepFlip = false;

  /** Must be called from a user gesture (button click / key press). */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
      return;
    }
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      const ctx = new Ctor();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.volume;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.ratio.value = 8;
      this.master.connect(limiter).connect(ctx.destination);

      // Two seconds of white noise, shared by every noise-based sound.
      const length = ctx.sampleRate * 2;
      this.noise = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      let seed = 1234567;
      for (let i = 0; i < length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        data[i] = (seed / 4294967296) * 2 - 1;
      }

      this.windFilter = ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 500;
      this.windFilter.Q.value = 0.6;
      this.windGain = ctx.createGain();
      this.windGain.gain.value = 0;
      this.loopNoise().connect(this.windFilter).connect(this.windGain).connect(this.master);

      this.slideFilter = ctx.createBiquadFilter();
      this.slideFilter.type = 'bandpass';
      this.slideFilter.frequency.value = 1500;
      this.slideFilter.Q.value = 0.9;
      this.slideGain = ctx.createGain();
      this.slideGain.gain.value = 0;
      this.loopNoise().connect(this.slideFilter).connect(this.slideGain).connect(this.master);
    } catch {
      this.ctx = null;
    }
  }

  private loopNoise(): AudioBufferSourceNode {
    const ctx = this.ctx as AudioContext;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.start();
    return src;
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.03);
  }

  /** Silences the continuous beds (pause / menu). */
  setActive(active: boolean): void {
    if (!this.ctx) return;
    if (!active) {
      this.windGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      this.slideGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  /** Per-frame: wind follows speed, slide hiss follows the slide. */
  updateContinuous(speed: number, airborne: boolean, sliding: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.windGain || !this.windFilter || !this.slideGain || !this.slideFilter) return;
    const t = Math.max(0, Math.min(1, (speed - 5) / 9));
    const wind = t * t * (airborne ? 0.3 : 0.2);
    this.windGain.gain.setTargetAtTime(wind, ctx.currentTime, 0.12);
    this.windFilter.frequency.setTargetAtTime(380 + t * 900 + (airborne ? 250 : 0), ctx.currentTime, 0.15);
    this.slideGain.gain.setTargetAtTime(sliding ? 0.05 + Math.min(0.16, speed * 0.014) : 0, ctx.currentTime, 0.04);
    this.slideFilter.frequency.setTargetAtTime(900 + speed * 110, ctx.currentTime, 0.08);
  }

  private burst(frequency: number, q: number, gain: number, attack: number, decay: number, type: BiquadFilterType = 'bandpass'): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noise || ctx.state !== 'running') return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loopStart = Math.random() * 1.5;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);
    src.connect(filter).connect(g).connect(this.master);
    src.start(now, Math.random() * 1.5);
    src.stop(now + attack + decay + 0.05);
  }

  private tone(freqFrom: number, freqTo: number, gain: number, duration: number, type: OscillatorType = 'sine', delay = 0): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || ctx.state !== 'running') return;
    const osc = ctx.createOscillator();
    osc.type = type;
    const g = ctx.createGain();
    const now = ctx.currentTime + delay;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), now + duration);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  footstep(sprint: boolean): void {
    this.stepFlip = !this.stepFlip;
    const pitch = (this.stepFlip ? 1 : 0.9) * (0.94 + Math.random() * 0.12);
    this.burst(1700 * pitch, 1.1, sprint ? 0.16 : 0.1, 0.004, 0.07);
    this.tone(105 * pitch, 55, sprint ? 0.2 : 0.12, 0.08);
  }

  jump(): void {
    this.burst(650, 0.8, 0.14, 0.01, 0.16);
    this.tone(150, 260, 0.1, 0.13, 'triangle');
  }

  land(impact: number): void {
    const s = Math.max(0.25, Math.min(1, impact / 16));
    this.burst(900, 0.7, 0.2 * s + 0.06, 0.004, 0.13, 'lowpass');
    this.tone(120, 42, 0.42 * s, 0.2);
  }

  slideStart(): void {
    this.burst(2400, 0.8, 0.14, 0.01, 0.2);
  }

  wallContact(): void {
    this.burst(1200, 1.0, 0.14, 0.005, 0.1);
    this.tone(180, 90, 0.12, 0.1);
  }

  vault(): void {
    this.burst(1400, 0.9, 0.13, 0.006, 0.1);
    this.burst(520, 0.7, 0.12, 0.05, 0.22);
    this.tone(90, 60, 0.2, 0.1, 'sine', 0.02);
  }

  checkpoint(): void {
    this.tone(660, 660, 0.14, 0.16, 'triangle');
    this.tone(990, 990, 0.14, 0.3, 'triangle', 0.11);
  }

  finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, n, 0.15, 0.5, 'triangle', i * 0.11));
    this.tone(261.6, 261.6, 0.12, 0.9, 'sine', 0.33);
  }

  fall(): void {
    this.tone(420, 110, 0.16, 0.4, 'sawtooth');
    this.burst(400, 0.6, 0.12, 0.05, 0.4, 'lowpass');
  }

  ui(): void {
    this.tone(820, 820, 0.07, 0.06, 'triangle');
  }

  dispose(): void {
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
  }
}
