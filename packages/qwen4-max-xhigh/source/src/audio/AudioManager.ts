/**
 * Procedural sound: everything is synthesised with the Web Audio API from a
 * shared white-noise buffer and oscillators — no audio assets to download.
 */
export class AudioManager {
  enabled = true;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private slideGain: GainNode | null = null;

  /** Must be called from a user gesture (start button / resume). */
  resume(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);

      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      // Looping wind bed, gain driven by speed each frame.
      const wind = this.ctx.createBufferSource();
      wind.buffer = this.noise;
      wind.loop = true;
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 420;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      wind.connect(windFilter).connect(this.windGain).connect(this.master);
      wind.start();

      // Looping slide scrape.
      const slide = this.ctx.createBufferSource();
      slide.buffer = this.noise;
      slide.loop = true;
      const slideFilter = this.ctx.createBiquadFilter();
      slideFilter.type = 'bandpass';
      slideFilter.frequency.value = 950;
      slideFilter.Q.value = 0.8;
      this.slideGain = this.ctx.createGain();
      this.slideGain.gain.value = 0;
      slide.connect(slideFilter).connect(this.slideGain).connect(this.master);
      slide.start();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? 0.5 : 0;
  }

  /** speed01: 0..1 fraction of sprint speed. */
  setWind(speed01: number): void {
    if (!this.ctx || !this.windGain) return;
    const target = this.enabled ? speed01 * speed01 * 0.16 : 0;
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
  }

  setSliding(on: boolean): void {
    if (!this.ctx || !this.slideGain) return;
    this.slideGain.gain.setTargetAtTime(on && this.enabled ? 0.09 : 0, this.ctx.currentTime, 0.06);
  }

  private burst(freq: number, dur: number, gain: number, type: BiquadFilterType = 'bandpass'): void {
    if (!this.ctx || !this.master || !this.noise || !this.enabled) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private tone(freq: number, dur: number, gain: number, delay = 0, type: OscillatorType = 'sine'): void {
    if (!this.ctx || !this.master || !this.enabled) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  step(sprint: boolean): void {
    this.burst(sprint ? 420 : 300, 0.07, sprint ? 0.16 : 0.1);
  }

  jump(): void {
    this.burst(1400, 0.14, 0.1, 'highpass');
    this.tone(320, 0.12, 0.05, 0, 'triangle');
  }

  land(impact: number): void {
    const g = Math.min(0.3, 0.08 + impact * 0.014);
    this.burst(220, 0.12, g, 'lowpass');
    this.tone(85, 0.14, g * 0.8);
  }

  vault(): void {
    this.burst(700, 0.1, 0.12);
    this.tone(240, 0.1, 0.05, 0, 'triangle');
  }

  wallRun(): void {
    this.burst(600, 0.2, 0.1);
  }

  checkpoint(): void {
    this.tone(660, 0.16, 0.12);
    this.tone(990, 0.22, 0.12, 0.09);
  }

  finish(): void {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.35, 0.13, i * 0.11, 'triangle'));
  }

  respawn(): void {
    this.tone(180, 0.2, 0.08, 0, 'sawtooth');
  }
}
