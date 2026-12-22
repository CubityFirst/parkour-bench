/** Lightweight procedural sound effects built on the Web Audio API (no audio files). */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;

  /** Must be called from a user gesture (the Start button). */
  init(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      const ctx = new Ctor();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(ctx.destination);

      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.noise = buffer;

      // Continuous wind layer, driven by speed.
      this.windFilter = ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 500;
      this.windFilter.Q.value = 0.5;
      this.windGain = ctx.createGain();
      this.windGain.gain.value = 0;
      this.loopNoise().connect(this.windFilter).connect(this.windGain).connect(this.master);

      // Continuous slide scrape, gated on while sliding.
      const slideFilter = ctx.createBiquadFilter();
      slideFilter.type = 'bandpass';
      slideFilter.frequency.value = 1500;
      slideFilter.Q.value = 0.8;
      this.slideGain = ctx.createGain();
      this.slideGain.gain.value = 0;
      this.loopNoise().connect(slideFilter).connect(this.slideGain).connect(this.master);
    } catch {
      this.ctx = null;
    }
  }

  /** speed01: 0 at a jog, 1 at full sprint and beyond. */
  setWind(speed01: number): void {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const t = this.ctx.currentTime;
    const v = Math.min(1, Math.max(0, speed01));
    this.windGain.gain.setTargetAtTime(v * v * 0.16, t, 0.15);
    this.windFilter.frequency.setTargetAtTime(380 + v * 900, t, 0.15);
  }

  setSlide(active: boolean, speed01 = 1): void {
    if (!this.ctx || !this.slideGain) return;
    this.slideGain.gain.setTargetAtTime(active ? 0.05 + 0.13 * Math.min(1, speed01) : 0, this.ctx.currentTime, 0.05);
  }

  silenceLoops(): void {
    this.setWind(0);
    this.setSlide(false);
  }

  footstep(strength = 1): void {
    this.burst(0.07, 420 + Math.random() * 260, 'lowpass', 0.2 * strength);
    this.tone(95 + Math.random() * 20, 55, 0.08, 0.12 * strength, 'sine');
  }

  jump(): void {
    this.tone(190, 330, 0.11, 0.1, 'triangle');
    this.burst(0.12, 1400, 'highpass', 0.05);
  }

  land(impact: number): void {
    const v = Math.min(1, impact / 18);
    this.tone(120, 46, 0.17, 0.16 + 0.3 * v, 'sine');
    this.burst(0.1, 600, 'lowpass', 0.1 + 0.2 * v);
  }

  vault(): void {
    this.burst(0.22, 900, 'bandpass', 0.14);
    this.tone(140, 90, 0.09, 0.12, 'sine');
  }

  wallContact(): void {
    this.burst(0.08, 800, 'lowpass', 0.16);
  }

  checkpoint(): void {
    this.tone(660, 660, 0.18, 0.12, 'sine');
    this.tone(990, 990, 0.32, 0.12, 'sine', 0.11);
  }

  finish(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, f, 0.5, 0.13, 'triangle', i * 0.11));
  }

  respawn(): void {
    this.tone(300, 120, 0.25, 0.1, 'sine');
  }

  private loopNoise(): AudioBufferSourceNode {
    const ctx = this.ctx as AudioContext;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.start();
    return src;
  }

  private tone(from: number, to: number, duration: number, gain: number, type: OscillatorType, delay = 0): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  private burst(duration: number, freq: number, type: BiquadFilterType, gain: number): void {
    if (!this.ctx || !this.master || !this.noise) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t, Math.random() * 1.5, duration + 0.03);
  }
}
