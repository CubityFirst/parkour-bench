/**
 * Lightweight procedural sound. Everything is synthesised with the Web Audio API
 * (oscillators + filtered noise) — no downloads. The AudioContext is created
 * lazily and only starts after resume() is called from a user gesture.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private windGain: GainNode | null = null;
  private slideGain: GainNode | null = null;

  private enabled = true;
  private volume = 0.8;

  /** Create (first call) and resume the context. Call from a click/keydown. */
  resume(): void {
    if (!this.ctx) this.init();
    this.ctx?.resume().catch(() => {});
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(on ? this.volume : 0, this.ctx.currentTime, 0.02);
    }
  }
  setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, v));
    if (this.master && this.ctx && this.enabled) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  private init(): void {
    const Ctor =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? this.volume : 0;
    this.master.connect(ctx.destination);

    // Shared white-noise buffer.
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;

    // Persistent wind bed (airflow while moving fast / airborne).
    const wind = ctx.createBufferSource();
    wind.buffer = buf;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 650;
    windFilter.Q.value = 0.7;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    wind.connect(windFilter).connect(this.windGain).connect(this.master);
    wind.start();

    // Persistent slide bed (gated by slideStart/Stop).
    const slide = ctx.createBufferSource();
    slide.buffer = buf;
    slide.loop = true;
    const slideFilter = ctx.createBiquadFilter();
    slideFilter.type = 'lowpass';
    slideFilter.frequency.value = 900;
    this.slideGain = ctx.createGain();
    this.slideGain.gain.value = 0;
    slide.connect(slideFilter).connect(this.slideGain).connect(this.master);
    slide.start();
  }

  // ---- one-shot helpers ------------------------------------------------------

  private noiseBurst(dur: number, freq: number, peak: number, type: BiquadFilterType = 'lowpass'): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noiseBuffer) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private tone(freq: number, dur: number, peak: number, type: OscillatorType, toFreq?: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (toFreq !== undefined) osc.frequency.exponentialRampToValueAtTime(toFreq, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // ---- public SFX ------------------------------------------------------------

  footstep(speed01: number): void {
    if (!this.ready) return;
    this.noiseBurst(0.09, 300 + speed01 * 250, 0.09 + speed01 * 0.08, 'lowpass');
  }
  jump(): void {
    if (!this.ready) return;
    this.tone(220, 0.14, 0.12, 'triangle', 420);
    this.noiseBurst(0.12, 1200, 0.05, 'highpass');
  }
  land(intensity01: number): void {
    if (!this.ready) return;
    this.noiseBurst(0.14, 240, 0.1 + intensity01 * 0.16, 'lowpass');
    this.tone(90, 0.16, 0.08 + intensity01 * 0.12, 'sine', 60);
  }
  slideStart(): void {
    if (!this.ready || !this.ctx || !this.slideGain) return;
    this.slideGain.gain.setTargetAtTime(0.14, this.ctx.currentTime, 0.04);
    this.noiseBurst(0.2, 1600, 0.08, 'bandpass');
  }
  slideStop(): void {
    if (!this.ctx || !this.slideGain) return;
    this.slideGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
  }
  wallrun(): void {
    if (!this.ready) return;
    this.noiseBurst(0.3, 500, 0.1, 'bandpass');
  }
  walljump(): void {
    if (!this.ready) return;
    this.tone(300, 0.16, 0.13, 'square', 520);
    this.noiseBurst(0.12, 900, 0.06, 'bandpass');
  }
  vault(): void {
    if (!this.ready) return;
    this.noiseBurst(0.16, 700, 0.09, 'bandpass');
  }
  checkpoint(): void {
    if (!this.ready) return;
    this.tone(660, 0.14, 0.12, 'sine');
    this.tone(880, 0.22, 0.1, 'sine');
  }
  finish(): void {
    if (!this.ready || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.tone(n, 0.4, 0.14, 'triangle'), i * 110);
    });
  }

  setWind(level01: number): void {
    if (!this.ctx || !this.windGain) return;
    this.windGain.gain.setTargetAtTime(Math.min(1, Math.max(0, level01)) * 0.09, this.ctx.currentTime, 0.1);
  }

  private get ready(): boolean {
    return !!this.ctx && this.enabled && this.ctx.state === 'running';
  }

  dispose(): void {
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}
