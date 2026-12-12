/**
 * Procedural sound effects via the Web Audio API — no audio files.
 *
 * Everything is built from one shared noise buffer plus oscillators, so the
 * whole soundtrack costs a few kilobytes of code and nothing to download.
 */

const NOISE_SECONDS = 2;

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  private slideSource: AudioBufferSourceNode | null = null;
  private slideGain: GainNode | null = null;
  private slideFilter: BiquadFilterNode | null = null;

  private volume = 0.7;
  private muted = false;
  private footFlip = 1;

  /** Must be called from a user gesture (the Start button). */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctor: typeof AudioContext =
        window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume;
      master.connect(ctx.destination);
      this.master = master;

      // One shared buffer of white noise.
      const len = Math.floor(ctx.sampleRate * NOISE_SECONDS);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        // A touch of brown noise makes the wind and slides less hissy.
        last = (last + 0.02 * white) / 1.02;
        data[i] = white * 0.6 + last * 2.4;
      }
      this.noise = buf;

      this.buildWind();
      this.buildSlide();
      void ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.master) this.master.gain.value = this.muted ? 0 : v;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : this.volume;
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /* -------------------------------------------------------------- helpers */

  private now(): number { return this.ctx ? this.ctx.currentTime : 0; }

  private noiseBurst(
    duration: number, gain: number,
    filterType: BiquadFilterType, freq: number, q = 1,
    sweepTo?: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.master) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.value = q;
    if (sweepTo !== undefined) filter.frequency.exponentialRampToValueAtTime(Math.max(40, sweepTo), t + duration);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + duration * 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    src.connect(filter).connect(g).connect(this.master);
    src.start(t, Math.random() * (NOISE_SECONDS - 0.3));
    src.stop(t + duration + 0.02);
    src.onended = () => { src.disconnect(); filter.disconnect(); g.disconnect(); };
  }

  private tone(
    freq: number, duration: number, gain: number,
    type: OscillatorType = 'sine', sweepTo?: number, delay = 0,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (sweepTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t + duration);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + Math.min(0.02, duration * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
  }

  /* ------------------------------------------------------------- the kit */

  footstep(speed: number): void {
    if (!this.ctx) return;
    const fast = Math.min(1, speed / 11.5);
    this.footFlip *= -1;
    const base = this.footFlip > 0 ? 1 : 0.82;
    this.noiseBurst(0.085 + fast * 0.03, 0.09 + fast * 0.1, 'bandpass', (820 + Math.random() * 420) * base, 1.1);
    this.tone(78 * base, 0.07, 0.035 + fast * 0.03, 'sine', 52);
  }

  jump(kind: 'jump' | 'wall' | 'slide'): void {
    if (!this.ctx) return;
    this.noiseBurst(0.16, 0.1, 'bandpass', kind === 'wall' ? 900 : 620, 0.9, 260);
    this.tone(kind === 'wall' ? 210 : 165, 0.16, 0.075, 'triangle', kind === 'slide' ? 300 : 250);
  }

  land(impact: number, rolled: boolean): void {
    if (!this.ctx) return;
    const n = Math.min(1, impact / 20);
    this.noiseBurst(0.13 + n * 0.1, 0.1 + n * 0.22, 'lowpass', 900 + n * 900, 0.8, 220);
    this.tone(62 + n * 18, 0.17 + n * 0.1, 0.1 + n * 0.22, 'sine', 34);
    if (rolled) this.noiseBurst(0.42, 0.13, 'lowpass', 1400, 0.7, 320);
  }

  vault(): void {
    if (!this.ctx) return;
    this.noiseBurst(0.22, 0.12, 'bandpass', 1500, 0.8, 500);
    this.tone(320, 0.1, 0.045, 'triangle', 190);
  }

  mantle(): void {
    if (!this.ctx) return;
    this.noiseBurst(0.3, 0.13, 'bandpass', 760, 0.7, 320);
  }

  wallRun(): void {
    if (!this.ctx) return;
    this.noiseBurst(0.5, 0.14, 'bandpass', 420, 1.4, 1500);
    this.tone(150, 0.3, 0.05, 'sawtooth', 240);
  }

  checkpoint(): void {
    if (!this.ctx) return;
    this.tone(760, 0.1, 0.1, 'sine');
    this.tone(1140, 0.22, 0.09, 'sine', undefined, 0.09);
  }

  finish(): void {
    if (!this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(f, 0.75 - i * 0.08, 0.1, 'triangle', undefined, i * 0.1));
    this.tone(130.81, 1.1, 0.07, 'sine', undefined, 0);
  }

  respawn(): void {
    if (!this.ctx) return;
    this.tone(320, 0.2, 0.08, 'sine', 160);
    this.noiseBurst(0.3, 0.08, 'lowpass', 600, 0.8, 160);
  }

  /* ------------------------------------------------------------ loops */

  private buildWind(): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.master) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 500;
    filter.Q.value = 0.55;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    this.windSource = src;
    this.windGain = g;
    this.windFilter = filter;
  }

  private buildSlide(): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.master) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1500;
    filter.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    this.slideSource = src;
    this.slideGain = g;
    this.slideFilter = filter;
  }

  /** Wind volume tracks speed; called every frame. */
  setWind(speed: number): void {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const n = Math.max(0, Math.min(1.25, (speed - 4.5) / 8));
    const target = n * n * 0.17;
    this.windGain.gain.setTargetAtTime(target, this.now(), 0.12);
    this.windFilter.frequency.setTargetAtTime(420 + n * 760, this.now(), 0.2);
  }

  setSliding(active: boolean, speed = 0): void {
    if (!this.ctx || !this.slideGain || !this.slideFilter) return;
    const t = this.now();
    this.slideGain.gain.setTargetAtTime(active ? 0.1 + Math.min(0.1, speed * 0.008) : 0, t, active ? 0.02 : 0.08);
    this.slideFilter.frequency.setTargetAtTime(active ? 700 + speed * 90 : 500, t, 0.1);
  }

  dispose(): void {
    for (const src of [this.windSource, this.slideSource]) {
      try { src?.stop(); src?.disconnect(); } catch { /* already stopped */ }
    }
    this.windSource = null;
    this.slideSource = null;
    void this.ctx?.close();
    this.ctx = null;
  }
}
