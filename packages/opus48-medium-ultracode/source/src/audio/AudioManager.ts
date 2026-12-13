/**
 * Lightweight procedural sound using the Web Audio API. No external assets.
 * All sounds are synthesised from oscillators and filtered noise. The audio
 * context is created lazily on first user gesture (browser autoplay policy).
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  enabled = true;

  /** Must be called from a user gesture (e.g. Start button). */
  resume(): void {
    if (!this.ctx) this.init();
    void this.ctx?.resume();
  }

  private init(): void {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);

    // Pre-render a short white-noise buffer for reuse.
    const len = Math.floor(this.ctx.sampleRate * 1.0);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;

    // Persistent wind loop (volume driven by speed).
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.6;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    src.connect(filter).connect(this.windGain).connect(this.master);
    src.start();
  }

  private now(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  private noise(duration: number, gain: number, freq: number, type: BiquadFilterType = 'lowpass'): void {
    if (!this.ctx || !this.master || !this.noiseBuffer || !this.enabled) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    const t = this.now();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  private tone(freq: number, duration: number, gain: number, type: OscillatorType = 'sine', slideTo?: number): void {
    if (!this.ctx || !this.master || !this.enabled) return;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    const g = this.ctx.createGain();
    const t = this.now();
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  footstep(): void {
    this.noise(0.08, 0.18, 1200);
  }

  jump(): void {
    this.tone(320, 0.18, 0.18, 'sine', 520);
  }

  land(impact: number): void {
    const g = Math.min(0.35, 0.12 + impact * 0.015);
    this.noise(0.14, g, 420);
    this.tone(120, 0.12, g * 0.6, 'sine', 70);
  }

  slide(): void {
    this.noise(0.5, 0.22, 2600, 'bandpass');
  }

  wall(): void {
    this.noise(0.3, 0.2, 1800, 'bandpass');
  }

  checkpoint(): void {
    this.tone(660, 0.12, 0.2, 'triangle');
    this.tone(990, 0.18, 0.16, 'triangle');
  }

  finish(): void {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const t = this.now() + i * 0.12;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n, t);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(g).connect(this.master!);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  /** Update wind volume from current speed (call each frame). */
  setWind(speed: number, maxSpeed: number): void {
    if (!this.windGain || !this.ctx) return;
    const target = this.enabled ? Math.min(0.25, Math.max(0, (speed - 4) / maxSpeed) * 0.3) : 0;
    this.windGain.gain.setTargetAtTime(target, this.now(), 0.1);
  }

  setMuted(muted: boolean): void {
    this.enabled = !muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }
}
