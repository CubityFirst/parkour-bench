/**
 * Lightweight procedural audio using the Web Audio API. No external assets.
 *
 * All sounds are synthesised from oscillators and filtered noise. A looping
 * wind bed scales with the player's speed; everything respects a master volume
 * and can be muted. The AudioContext is created lazily and resumed on the first
 * user gesture (browsers require this).
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private volume = 0.7;
  private enabled = true;

  /** Must be called from a user gesture (e.g. Start button click). */
  init(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);

    this.noiseBuffer = this.makeNoiseBuffer(2.0);
    this.startWind();
  }

  setVolume(v: number): void {
    this.volume = v;
    this.enabled = v > 0.001;
    if (this.master) this.master.gain.value = v;
  }

  private makeNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  private startWind(): void {
    if (!this.ctx || !this.noiseBuffer || !this.master) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    this.windSource = src;
    this.windGain = gain;
  }

  /** Update wind loudness from the player's normalized speed [0,1]. */
  setWind(speedFrac: number): void {
    if (!this.windGain || !this.ctx) return;
    const target = this.enabled ? Math.min(0.18, speedFrac * 0.18) : 0;
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
  }

  private now(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  private noiseBurst(dur: number, freq: number, type: BiquadFilterType, gainValue: number): void {
    if (!this.ctx || !this.noiseBuffer || !this.master || !this.enabled) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    const t = this.now();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private tone(freq: number, dur: number, type: OscillatorType, gainValue: number, slideTo?: number): void {
    if (!this.ctx || !this.master || !this.enabled) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const t = this.now();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(gainValue, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  footstep(): void {
    this.noiseBurst(0.08, 900, 'lowpass', 0.14);
  }

  jump(): void {
    this.tone(260, 0.16, 'sine', 0.18, 520);
  }

  land(impact: number): void {
    const g = Math.min(0.35, 0.12 + impact * 0.015);
    this.noiseBurst(0.18, 220, 'lowpass', g);
    this.tone(120, 0.14, 'sine', g * 0.6, 70);
  }

  slide(): void {
    this.noiseBurst(0.45, 1600, 'bandpass', 0.16);
  }

  wallrun(): void {
    this.noiseBurst(0.3, 1200, 'highpass', 0.12);
    this.tone(330, 0.18, 'triangle', 0.1, 440);
  }

  vault(): void {
    this.noiseBurst(0.12, 700, 'lowpass', 0.12);
    this.tone(300, 0.1, 'sine', 0.1, 400);
  }

  checkpoint(): void {
    this.tone(660, 0.12, 'triangle', 0.16);
    window.setTimeout(() => this.tone(990, 0.16, 'triangle', 0.16), 90);
  }

  finish(): void {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.tone(n, 0.3, 'triangle', 0.2), i * 120);
    });
  }

  dispose(): void {
    try {
      this.windSource?.stop();
    } catch {
      /* already stopped */
    }
    void this.ctx?.close();
    this.ctx = null;
  }
}
