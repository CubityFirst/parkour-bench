/**
 * Procedural sound effects built with the Web Audio API. Nothing is downloaded:
 * footsteps, jumps and whooshes are short filtered noise bursts and oscillator
 * sweeps, and wind / slide are looping filtered noise.
 *
 * The AudioContext is created lazily on the first user gesture, which browsers require.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wind: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private slide: { gain: GainNode } | null = null;
  private enabled = true;

  /** Call from a click or key handler. Safe to call repeatedly. */
  unlock(): void {
    if (!this.ctx) {
      const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      this.noise = this.makeNoiseBuffer(1.5);
      this.startLoops();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
  }

  /** Wind level 0..1 driven by speed. */
  setWind(level: number): void {
    if (!this.ctx || !this.wind) return;
    const t = this.ctx.currentTime;
    const l = Math.max(0, Math.min(1, level));
    this.wind.gain.gain.setTargetAtTime(this.enabled ? l * l * 0.09 : 0, t, 0.25);
    this.wind.filter.frequency.setTargetAtTime(350 + l * 1100, t, 0.25);
  }

  setSliding(on: boolean): void {
    if (!this.ctx || !this.slide) return;
    this.slide.gain.gain.setTargetAtTime(on && this.enabled ? 0.16 : 0, this.ctx.currentTime, 0.06);
  }

  footstep(intensity: number): void {
    this.burst('bandpass', 700 + Math.random() * 200, 1.2, 0.045, 0.11 * intensity);
  }

  jump(): void {
    this.tone('sine', 230, 470, 0.14, 0.09);
  }

  land(strength: number): void {
    const s = Math.max(0.2, Math.min(1, strength));
    this.tone('sine', 120, 55, 0.18, 0.22 * s);
    this.burst('lowpass', 380, 0.7, 0.12, 0.16 * s);
  }

  slideStart(): void {
    this.burst('bandpass', 900, 0.8, 0.28, 0.14);
  }

  vault(): void {
    this.burst('bandpass', 620, 1.1, 0.2, 0.12);
  }

  wallRun(): void {
    this.burst('highpass', 1600, 0.6, 0.35, 0.1);
  }

  checkpoint(): void {
    [660, 880, 1100].forEach((f, i) => {
      window.setTimeout(() => this.tone('triangle', f, f, 0.18, 0.12), i * 90);
    });
  }

  levelComplete(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      window.setTimeout(() => this.tone('triangle', f, f, 0.6, 0.14), i * 110);
    });
  }

  // ---------------------------------------------------------------------------

  private startLoops(): void {
    if (!this.ctx || !this.master || !this.noise) return;

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.noise;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 350;
    windFilter.Q.value = 0.6;
    const windGain = this.ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter).connect(windGain).connect(this.master);
    windSrc.start();
    this.wind = { gain: windGain, filter: windFilter };

    const slideSrc = this.ctx.createBufferSource();
    slideSrc.buffer = this.noise;
    slideSrc.loop = true;
    const slideFilter = this.ctx.createBiquadFilter();
    slideFilter.type = 'lowpass';
    slideFilter.frequency.value = 900;
    const slideGain = this.ctx.createGain();
    slideGain.gain.value = 0;
    slideSrc.connect(slideFilter).connect(slideGain).connect(this.master);
    slideSrc.start();
    this.slide = { gain: slideGain };
  }

  private burst(type: BiquadFilterType, freq: number, q: number, duration: number, gain: number): void {
    if (!this.ctx || !this.master || !this.noise || !this.enabled) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t, Math.random() * 0.5, duration + 0.05);
    src.stop(t + duration + 0.05);
  }

  private tone(type: OscillatorType, f0: number, f1: number, duration: number, gain: number): void {
    if (!this.ctx || !this.master || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + duration);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private makeNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx as AudioContext;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
}
