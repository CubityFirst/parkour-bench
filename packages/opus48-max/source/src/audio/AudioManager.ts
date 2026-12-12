/**
 * Lightweight procedural sound effects via the Web Audio API — no asset
 * downloads. All sounds are synthesised from oscillators and filtered noise.
 * The context is created on the first user gesture (the Start button).
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private windGain: GainNode | null = null;
  private slideGain: GainNode | null = null;

  private enabled = true;
  private volume = 0.7;

  /** Create/resume the audio context (must be called from a user gesture). */
  resume(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? this.volume : 0;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this.makeNoise(1.5);
      this.setupContinuous();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setEnabled(v: boolean): void {
    this.enabled = v;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(v ? this.volume : 0, this.ctx.currentTime, 0.05);
    }
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.master && this.ctx && this.enabled) {
      this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    }
  }

  private makeNoise(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  private loopNoise(): AudioBufferSourceNode {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    return src;
  }

  /** Persistent wind + slide loops whose gain we modulate in real time. */
  private setupContinuous(): void {
    const ctx = this.ctx!;
    // Wind
    const wind = this.loopNoise();
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 650;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    wind.connect(windFilter).connect(this.windGain).connect(this.master!);
    wind.start();

    // Slide
    const slide = this.loopNoise();
    const slideFilter = ctx.createBiquadFilter();
    slideFilter.type = 'bandpass';
    slideFilter.frequency.value = 1400;
    slideFilter.Q.value = 0.8;
    this.slideGain = ctx.createGain();
    this.slideGain.gain.value = 0;
    slide.connect(slideFilter).connect(this.slideGain).connect(this.master!);
    slide.start();
  }

  /** 0..1 wind intensity (tie to speed). */
  setWind(amount: number): void {
    if (!this.windGain || !this.ctx) return;
    this.windGain.gain.setTargetAtTime(Math.min(0.14, amount * 0.14), this.ctx.currentTime, 0.1);
  }

  setSlide(active: boolean, amount: number): void {
    if (!this.slideGain || !this.ctx) return;
    this.slideGain.gain.setTargetAtTime(active ? 0.1 + amount * 0.12 : 0, this.ctx.currentTime, 0.04);
  }

  // --- one-shot effects ------------------------------------------------

  private burst(filterType: BiquadFilterType, freq: number, q: number, gain: number, dur: number): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private tone(freq: number, toFreq: number, type: OscillatorType, gain: number, dur: number, delay = 0): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toFreq), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  footstep(): void {
    this.burst('bandpass', 520 + Math.random() * 180, 1.2, 0.09, 0.07);
  }

  jump(): void {
    this.tone(360, 620, 'triangle', 0.14, 0.14);
  }

  land(impact: number): void {
    const amt = Math.min(1, impact / 12);
    this.burst('lowpass', 220, 0.7, 0.12 + amt * 0.2, 0.12 + amt * 0.1);
    this.tone(150, 70, 'sine', 0.1 + amt * 0.12, 0.14);
  }

  wallJump(): void {
    this.burst('bandpass', 700, 1.0, 0.1, 0.08);
    this.tone(300, 520, 'triangle', 0.12, 0.12);
  }

  checkpoint(): void {
    this.tone(660, 660, 'sine', 0.12, 0.14);
    this.tone(990, 990, 'sine', 0.12, 0.2, 0.1);
  }

  finish(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.tone(n, n, 'triangle', 0.16, 0.3, i * 0.12));
  }
}
