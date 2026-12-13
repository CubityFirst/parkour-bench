/**
 * Tiny procedural sound engine on the Web Audio API: no audio files at all.
 * Every effect is shaped noise and a few oscillators; wind and sliding are
 * continuous loops whose gain / filter follow the player's speed.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private volume = 0.7;
  private stepFlip = false;

  private wind: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private slideLoop: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private wallLoop: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private slideTarget = 0;
  private wallTarget = 0;

  /** Must be called from a user gesture (the Start button). */
  init(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
    } catch {
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp);
    comp.connect(ctx.destination);

    // One second of white noise, reused by everything.
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    this.wind = this.makeLoop('bandpass', 500, 0.6);
    this.slideLoop = this.makeLoop('bandpass', 1700, 1.1);
    this.wallLoop = this.makeLoop('highpass', 2400, 0.7);
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03);
  }

  private makeLoop(type: BiquadFilterType, freq: number, q: number): { gain: GainNode; filter: BiquadFilterNode } {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    src.start();
    return { gain, filter };
  }

  private burst(opts: { type: BiquadFilterType; freq: number; q?: number; dur: number; gain: number; attack?: number; freqEnd?: number }): void {
    if (!this.ctx || !this.master || !this.noise) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = opts.type;
    f.frequency.setValueAtTime(opts.freq, t);
    if (opts.freqEnd) f.frequency.exponentialRampToValueAtTime(opts.freqEnd, t + opts.dur);
    f.Q.value = opts.q ?? 0.8;
    const g = ctx.createGain();
    const a = opts.attack ?? 0.004;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(opts.gain, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + opts.dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t, Math.random() * 0.5);
    src.stop(t + opts.dur + 0.05);
  }

  private tone(freq: number, freqEnd: number, dur: number, gain: number, type: OscillatorType = 'sine', delay = 0): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (freqEnd !== freq) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // ---- one-shots ---------------------------------------------------------

  step(speed: number): void {
    this.stepFlip = !this.stepFlip;
    const k = Math.min(1, speed / 10.5);
    this.burst({
      type: 'bandpass',
      freq: this.stepFlip ? 900 : 760,
      q: 0.9,
      dur: 0.07,
      gain: 0.1 + 0.12 * k,
      freqEnd: 380,
    });
    this.tone(this.stepFlip ? 110 : 96, 60, 0.07, 0.05 + 0.05 * k);
  }

  jump(): void {
    this.burst({ type: 'highpass', freq: 1100, dur: 0.16, gain: 0.1, attack: 0.03 });
    this.tone(150, 230, 0.1, 0.05);
  }

  land(impact: number): void {
    const k = Math.min(1, Math.max(0.15, impact / 16));
    this.tone(95, 38, 0.2, 0.28 * k);
    this.burst({ type: 'lowpass', freq: 900, dur: 0.14, gain: 0.3 * k });
  }

  vault(): void {
    this.burst({ type: 'bandpass', freq: 1500, q: 0.6, dur: 0.28, gain: 0.14, attack: 0.05, freqEnd: 600 });
    this.tone(120, 80, 0.12, 0.07, 'sine', 0.2);
  }

  wallJump(): void {
    this.jump();
    this.burst({ type: 'bandpass', freq: 2200, dur: 0.1, gain: 0.08 });
  }

  checkpoint(): void {
    this.tone(659, 659, 0.35, 0.12, 'sine');
    this.tone(988, 988, 0.5, 0.11, 'sine', 0.11);
    this.tone(1318, 1318, 0.6, 0.06, 'triangle', 0.22);
  }

  complete(): void {
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((f, i) => {
      this.tone(f, f, 0.7, 0.12, 'sine', i * 0.11);
      this.tone(f * 2, f * 2, 0.5, 0.03, 'triangle', i * 0.11);
    });
    this.burst({ type: 'highpass', freq: 3000, dur: 0.9, gain: 0.05, attack: 0.2 });
  }

  respawn(): void {
    this.burst({ type: 'bandpass', freq: 400, q: 0.5, dur: 0.4, gain: 0.12, freqEnd: 2500, attack: 0.1 });
  }

  click(): void {
    this.tone(520, 520, 0.05, 0.05, 'square');
  }

  // ---- continuous layers -----------------------------------------------------

  setSliding(on: boolean): void {
    this.slideTarget = on ? 1 : 0;
  }

  setWallRunning(on: boolean): void {
    this.wallTarget = on ? 1 : 0;
  }

  /**
   * Update the continuous loops. `airSpeed` is the total speed (m/s); falling
   * fast also whistles. `slideSpeed` drives the slide scrape.
   */
  updateLoops(airSpeed: number, slideSpeed: number, grounded: boolean, active: boolean): void {
    if (!this.ctx || !this.wind || !this.slideLoop || !this.wallLoop) return;
    const t = this.ctx.currentTime;
    const sp = active ? Math.min(1.4, airSpeed / 11) : 0;
    const windGain = (sp * sp) * (grounded ? 0.075 : 0.14);
    this.wind.gain.gain.setTargetAtTime(windGain, t, 0.12);
    this.wind.filter.frequency.setTargetAtTime(350 + sp * 1500, t, 0.15);
    const sl = active ? this.slideTarget * Math.min(1, slideSpeed / 9) : 0;
    this.slideLoop.gain.gain.setTargetAtTime(sl * 0.16, t, 0.05);
    this.slideLoop.filter.frequency.setTargetAtTime(1000 + sl * 1400, t, 0.1);
    const wl = active ? this.wallTarget : 0;
    this.wallLoop.gain.gain.setTargetAtTime(wl * 0.06, t, 0.06);
  }

  /** Silence loops without tearing down the context (menu, pause). */
  silence(): void {
    this.slideTarget = 0;
    this.wallTarget = 0;
    this.updateLoops(0, 0, true, false);
  }

  dispose(): void {
    void this.ctx?.close();
    this.ctx = null;
  }
}
