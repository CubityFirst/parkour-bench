/**
 * Procedural sound effects via the Web Audio API. No audio files are loaded.
 * Every sound is created on demand and is short, so there is nothing to dispose.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private wind: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private noiseBuf: AudioBuffer | null = null;
  muted = false;
  private lastStep = 0;

  /** Must be called from a user gesture (the Start button). */
  unlock(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.6;
    this.master.connect(this.ctx.destination);
    // One second of white noise, reused by all noise-based effects.
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.startWind();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.6;
    return this.muted;
  }

  private startWind(): void {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    this.wind = { src, gain };
  }

  /** Wind volume follows speed. Call every frame. */
  setWind(speedRatio: number): void {
    if (!this.wind || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.wind.gain.gain.setTargetAtTime(Math.max(0, speedRatio - 0.4) * 0.35, t, 0.1);
  }

  /** Footstep click; alternates pitch slightly so running sounds less repetitive. */
  footstep(now: number, speedRatio: number): void {
    if (now - this.lastStep < 0.28 - speedRatio * 0.08) return;
    this.lastStep = now;
    this.tone({ type: 'triangle', f0: 140, f1: 90, dur: 0.07, vol: 0.12 * (0.6 + speedRatio * 0.4) });
  }

  jump(): void { this.tone({ type: 'sine', f0: 320, f1: 620, dur: 0.14, vol: 0.12 }); }
  wallJump(): void { this.tone({ type: 'sine', f0: 400, f1: 760, dur: 0.16, vol: 0.14 }); }
  land(impact: number): void {
    if (impact < 0.05) return;
    this.noise({ dur: 0.12, vol: 0.2 * impact, freq: 380 });
  }
  slide(): void { this.noise({ dur: 0.5, vol: 0.16, freq: 900, sweepTo: 350 }); }
  vault(): void { this.noise({ dur: 0.18, vol: 0.12, freq: 1200 }); }
  wallRun(): void { this.noise({ dur: 0.25, vol: 0.08, freq: 1600 }); }
  checkpoint(): void {
    this.tone({ type: 'sine', f0: 660, f1: 660, dur: 0.12, vol: 0.14 });
    setTimeout(() => this.tone({ type: 'sine', f0: 880, f1: 880, dur: 0.18, vol: 0.14 }), 110);
  }
  complete(): void {
    [523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => this.tone({ type: 'triangle', f0: f, f1: f, dur: 0.3, vol: 0.16 }), i * 120));
  }

  private tone(o: { type: OscillatorType; f0: number; f1: number; dur: number; vol: number }): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = o.type;
    osc.frequency.setValueAtTime(o.f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + o.dur);
    g.gain.setValueAtTime(o.vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + o.dur + 0.02);
  }

  private noise(o: { dur: number; vol: number; freq: number; sweepTo?: number }): void {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(o.freq, t);
    if (o.sweepTo) filter.frequency.exponentialRampToValueAtTime(o.sweepTo, t + o.dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(o.vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t, Math.random() * 0.5, o.dur + 0.05);
    src.stop(t + o.dur + 0.05);
  }
}
