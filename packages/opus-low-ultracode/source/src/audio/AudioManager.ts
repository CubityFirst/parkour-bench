/** Tiny Web Audio synth for movement feedback. No assets. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noiseBuf!: AudioBuffer;
  private wind: { src: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode } | null = null;
  private slide: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  volume = 0.7;

  /** Must be called from a user gesture. */
  init(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // Continuous wind bed, volume driven by speed.
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 500; filter.Q.value = 0.6;
    const gain = this.ctx.createGain(); gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    this.wind = { src, gain, filter };
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.ctx) this.master.gain.value = v;
  }

  suspend(): void { void this.ctx?.suspend(); }
  resume(): void { void this.ctx?.resume(); }

  private noiseBurst(dur: number, freq: number, q: number, vol: number, type: BiquadFilterType = 'bandpass', freqEnd?: number): void {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.05);
  }

  private tone(freq: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0, freqEnd?: number): void {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  footstep(speed: number): void {
    this.noiseBurst(0.07, 900 + Math.random() * 400, 1.2, 0.12 + Math.min(speed, 12) * 0.012, 'lowpass');
    this.tone(90 + Math.random() * 20, 0.06, 0.08, 'sine');
  }
  jump(): void { this.noiseBurst(0.18, 600, 0.8, 0.12, 'bandpass', 1800); }
  land(impact: number): void {
    const k = Math.min(1, impact / 18);
    this.noiseBurst(0.12 + k * 0.15, 400, 0.9, 0.15 + k * 0.3, 'lowpass', 120);
    this.tone(70, 0.15, 0.1 + k * 0.2, 'sine', 0, 40);
  }
  vault(): void { this.noiseBurst(0.22, 1400, 1.4, 0.14, 'bandpass', 500); this.tone(180, 0.08, 0.06, 'triangle'); }
  wallRun(): void { this.noiseBurst(0.3, 2400, 2, 0.1, 'bandpass', 900); }

  slideStart(): void {
    const c = this.ctx; if (!c || this.slide) return;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1200;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.16, c.currentTime + 0.05);
    src.connect(f).connect(g).connect(this.master);
    src.start();
    this.slide = { src, gain: g };
  }
  slideEnd(): void {
    const c = this.ctx; if (!c || !this.slide) return;
    const s = this.slide; this.slide = null;
    s.gain.gain.cancelScheduledValues(c.currentTime);
    s.gain.gain.setValueAtTime(s.gain.gain.value, c.currentTime);
    s.gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.15);
    s.src.stop(c.currentTime + 0.2);
  }

  checkpoint(): void { this.tone(660, 0.18, 0.15, 'triangle'); this.tone(990, 0.3, 0.12, 'triangle', 0.1); }
  finish(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.5, 0.14, 'triangle', i * 0.11));
  }
  respawn(): void { this.tone(300, 0.25, 0.1, 'sine', 0, 120); }

  /** Wind intensity follows speed (called every frame). */
  updateWind(speed: number, airborne: boolean): void {
    if (!this.ctx || !this.wind) return;
    const k = Math.max(0, (speed - 5) / 9);
    const target = Math.min(0.25, k * k * 0.2 + (airborne ? 0.03 : 0));
    const t = this.ctx.currentTime;
    this.wind.gain.gain.setTargetAtTime(target, t, 0.15);
    this.wind.filter.frequency.setTargetAtTime(350 + k * 900, t, 0.2);
  }
}
