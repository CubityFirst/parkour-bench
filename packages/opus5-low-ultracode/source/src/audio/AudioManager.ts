/**
 * Entirely synthesised audio — no files, no downloads.
 *
 * Footsteps and impacts are filtered noise bursts; jumps and UI stings are
 * short pitched blips; the sprint wind is a continuously running noise loop
 * whose filter and gain track the player's speed.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  private slideSource: AudioBufferSourceNode | null = null;
  private slideGain: GainNode | null = null;

  enabled = true;
  private started = false;

  /** Must be called from a user gesture (the Start button). */
  async start(): Promise<void> {
    if (this.started) {
      await this.ctx?.resume();
      return;
    }
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this.makeNoise(2.0);
      this.setupWind();
      this.setupSlide();
      this.started = true;
    } catch {
      this.enabled = false;
    }
  }

  private makeNoise(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      // Slightly brown-ish noise: nicer for wind and scrapes than pure white.
      const white = Math.random() * 2 - 1;
      last = (last + 0.035 * white) / 1.035;
      data[i] = last * 3.2;
    }
    return buf;
  }

  private setupWind(): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 600;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master!);
    src.start();
    this.windSource = src;
    this.windFilter = filter;
    this.windGain = gain;
  }

  private setupSlide(): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master!);
    src.start();
    this.slideSource = src;
    this.slideGain = gain;
  }

  /** Continuous signals, called every frame. */
  setContinuous(speedRatio: number, sliding: boolean, muted: boolean): void {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    if (this.windGain) {
      const target = muted ? 0 : Math.max(0, speedRatio - 0.32) * 0.3;
      this.windGain.gain.setTargetAtTime(target, t, 0.18);
    }
    if (this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(500 + speedRatio * 1400, t, 0.2);
    }
    if (this.slideGain) {
      this.slideGain.gain.setTargetAtTime(
        sliding && !muted ? 0.22 : 0,
        t,
        sliding ? 0.03 : 0.12
      );
    }
  }

  private burst(
    freq: number,
    q: number,
    duration: number,
    volume: number,
    type: BiquadFilterType = 'bandpass'
  ): void {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(gain).connect(this.master!);
    src.start(t, Math.random() * 1.5);
    src.stop(t + duration + 0.02);
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'sine'
  ): void {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(this.master!);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  footstep(speedRatio: number): void {
    this.burst(900 + speedRatio * 600, 1.1, 0.085, 0.1 + speedRatio * 0.11);
  }

  jump(): void {
    this.burst(520, 1.0, 0.1, 0.13);
    this.tone(320, 180, 0.11, 0.05, 'triangle');
  }

  land(hard: boolean): void {
    this.burst(hard ? 180 : 320, 0.8, hard ? 0.3 : 0.16, hard ? 0.34 : 0.19, 'lowpass');
    if (hard) this.tone(120, 60, 0.2, 0.1, 'sine');
  }

  slideStart(): void {
    this.burst(1400, 0.9, 0.18, 0.18);
  }

  wallrun(): void {
    this.burst(1100, 1.3, 0.22, 0.2);
    this.tone(420, 620, 0.16, 0.05, 'triangle');
  }

  vault(): void {
    this.burst(760, 1.2, 0.14, 0.17);
  }

  checkpoint(): void {
    this.tone(660, 660, 0.1, 0.09, 'sine');
    window.setTimeout(() => this.tone(990, 990, 0.16, 0.08, 'sine'), 95);
  }

  finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.tone(n, n, 0.4, 0.1, 'triangle'), i * 110);
    });
  }

  respawn(): void {
    this.tone(300, 140, 0.26, 0.09, 'sawtooth');
  }

  setMuted(muted: boolean): void {
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.05);
    }
  }

  dispose(): void {
    try {
      this.windSource?.stop();
      this.slideSource?.stop();
      this.ctx?.close();
    } catch {
      /* already closed */
    }
    this.ctx = null;
    this.started = false;
  }
}
