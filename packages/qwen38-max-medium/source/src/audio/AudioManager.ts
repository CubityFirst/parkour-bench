/**
 * Procedural sound effects via Web Audio — no external assets.
 * Everything is synthesized from noise bursts and short oscillator envelopes.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private windGain: GainNode | null = null;
  private slideGain: GainNode | null = null;

  /** Must be called from a user gesture (Start button). */
  ensure(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);

    // shared 1s white-noise buffer
    const len = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // sprint wind loop
    const wind = this.ctx.createBufferSource();
    wind.buffer = this.noiseBuffer;
    wind.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 500;
    windFilter.Q.value = 0.6;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    wind.connect(windFilter).connect(this.windGain).connect(this.master);
    wind.start();

    // slide loop
    const slide = this.ctx.createBufferSource();
    slide.buffer = this.noiseBuffer;
    slide.loop = true;
    const slideFilter = this.ctx.createBiquadFilter();
    slideFilter.type = 'lowpass';
    slideFilter.frequency.value = 900;
    this.slideGain = this.ctx.createGain();
    this.slideGain.gain.value = 0;
    slide.connect(slideFilter).connect(this.slideGain).connect(this.master);
    slide.start();
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setWind(amount: number): void {
    if (!this.ctx || !this.windGain) return;
    this.windGain.gain.setTargetAtTime(amount * 0.16, this.ctx.currentTime, 0.15);
  }

  setSliding(on: boolean): void {
    if (!this.ctx || !this.slideGain) return;
    this.slideGain.gain.setTargetAtTime(on ? 0.22 : 0, this.ctx.currentTime, on ? 0.05 : 0.12);
  }

  footstep(intensity: number): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420 + Math.random() * 220;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16 * intensity, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t, Math.random() * 0.5, 0.1);
  }

  jump(): void {
    this.tone(300, 520, 0.12, 0.1, 'sine');
    this.noiseBurst(0.08, 1400, 0.05, 'highpass');
  }

  land(impact: number): void {
    const i = Math.min(1, impact / 14);
    this.noiseBurst(0.12, 260, 0.22 * i + 0.05, 'lowpass');
    this.tone(110, 60, 0.14, 0.16 * i + 0.04, 'sine');
  }

  vault(): void {
    this.noiseSweep(0.24, 350, 1100, 0.1);
  }

  wallRun(): void {
    this.noiseBurst(0.16, 700, 0.09, 'bandpass');
  }

  checkpoint(): void {
    this.tone(660, 660, 0.1, 0.12, 'sine', 0);
    this.tone(990, 990, 0.16, 0.12, 'sine', 0.09);
  }

  finish(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => this.tone(f, f, 0.22, 0.12, 'triangle', i * 0.11));
  }

  respawn(): void {
    this.tone(420, 180, 0.2, 0.1, 'sine');
  }

  private tone(from: number, to: number, dur: number, vol: number, type: OscillatorType, delay = 0): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noiseBurst(dur: number, freq: number, vol: number, type: BiquadFilterType): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t, Math.random() * 0.4, dur + 0.02);
  }

  private noiseSweep(dur: number, from: number, to: number, vol: number): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t, Math.random() * 0.4, dur + 0.02);
  }
}
