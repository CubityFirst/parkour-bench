/**
 * AudioManager - every sound is synthesised with the Web Audio API
 * (filtered noise bursts, sine blips and two looping noise beds), so there are
 * no audio files to download. Must be `resume()`d from a user gesture.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private slideFilter: BiquadFilterNode | null = null;
  private volume = 0.7;
  private stepFlip = false;

  /** Creates the context lazily; call from a click/keypress handler. */
  resume(): void {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  private init(): void {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    this.master.connect(comp).connect(ctx.destination);

    // 2 s of white noise reused by everything
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // looping beds: wind (sprint / falling) and slide scrape
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass'; this.windFilter.frequency.value = 500; this.windFilter.Q.value = 0.6;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
    this.loopNoise().connect(this.windFilter).connect(this.windGain).connect(this.master);

    this.slideFilter = ctx.createBiquadFilter();
    this.slideFilter.type = 'bandpass'; this.slideFilter.frequency.value = 1400; this.slideFilter.Q.value = 1.2;
    this.slideGain = ctx.createGain(); this.slideGain.gain.value = 0;
    this.loopNoise().connect(this.slideFilter).connect(this.slideGain).connect(this.master);
  }

  private loopNoise(): AudioBufferSourceNode {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noise; src.loop = true;
    src.loopStart = Math.random();
    src.start();
    return src;
  }

  /** Continuous sounds; call every frame. */
  updateLoops(speed: number, airborne: boolean, sliding: boolean, wallRun: boolean): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.slideGain || !this.slideFilter) return;
    const t = this.ctx.currentTime;
    const s = Math.min(1, Math.max(0, (speed - 4) / 8));
    const wind = (0.05 + s * 0.32) * (airborne ? 1.25 : 0.8) * (speed > 3 ? 1 : 0.2);
    this.windGain.gain.setTargetAtTime(wind, t, 0.12);
    this.windFilter.frequency.setTargetAtTime(380 + s * 1400, t, 0.15);
    const slide = sliding ? Math.min(1, speed / 9) * 0.3 : wallRun ? 0.08 : 0;
    this.slideGain.gain.setTargetAtTime(slide, t, 0.05);
    this.slideFilter.frequency.setTargetAtTime(sliding ? 900 + speed * 90 : 2600, t, 0.08);
  }

  silenceLoops(): void {
    if (!this.ctx || !this.windGain || !this.slideGain) return;
    this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    this.slideGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }

  // ------------------------------------------------------------ one-shots

  private burst(opts: { dur: number; type: BiquadFilterType; freq: number; q?: number; gain: number; attack?: number; freqEnd?: number; delay?: number }): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.master) return;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = opts.type; f.frequency.setValueAtTime(opts.freq, t0); f.Q.value = opts.q ?? 1;
    if (opts.freqEnd) f.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + opts.dur);
    const g = ctx.createGain();
    const a = opts.attack ?? 0.004;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(opts.gain, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t0, Math.random() * 1.5, opts.dur + 0.05);
  }

  private tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', delay = 0, freqEnd?: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  footstep(sprint: boolean, wall: boolean): void {
    this.stepFlip = !this.stepFlip;
    const base = wall ? 1500 : sprint ? 900 : 700;
    this.burst({ dur: 0.075, type: 'bandpass', freq: base * (this.stepFlip ? 1 : 0.88), q: 0.9, gain: sprint ? 0.32 : 0.2 });
    this.burst({ dur: 0.05, type: 'lowpass', freq: 260, gain: sprint ? 0.2 : 0.13 });
  }

  jump(): void {
    this.burst({ dur: 0.16, type: 'bandpass', freq: 500, freqEnd: 1600, q: 0.8, gain: 0.2 });
    this.burst({ dur: 0.05, type: 'lowpass', freq: 300, gain: 0.14 });
  }

  land(impact: number, hard: boolean): void {
    const g = Math.min(0.7, 0.12 + impact * 0.035);
    this.tone(95, 0.18, g, 'sine', 0, 42);
    this.burst({ dur: 0.1, type: 'lowpass', freq: 700, gain: g * 0.9 });
    if (hard) this.burst({ dur: 0.25, type: 'bandpass', freq: 220, gain: g * 0.6 });
  }

  slideStart(): void {
    this.burst({ dur: 0.22, type: 'bandpass', freq: 2200, freqEnd: 800, q: 0.7, gain: 0.22 });
  }

  vault(): void {
    this.burst({ dur: 0.2, type: 'bandpass', freq: 700, freqEnd: 1200, q: 0.7, gain: 0.18 });
    this.burst({ dur: 0.09, type: 'lowpass', freq: 400, gain: 0.2, delay: 0.14 });
  }

  mantle(): void {
    this.burst({ dur: 0.12, type: 'lowpass', freq: 500, gain: 0.25 });
    this.burst({ dur: 0.12, type: 'bandpass', freq: 800, gain: 0.15, delay: 0.3 });
  }

  wallRunStart(): void {
    this.burst({ dur: 0.12, type: 'bandpass', freq: 1700, q: 1.5, gain: 0.22 });
  }

  wallJump(): void {
    this.burst({ dur: 0.18, type: 'bandpass', freq: 600, freqEnd: 1800, q: 0.8, gain: 0.24 });
  }

  checkpoint(): void {
    this.tone(660, 0.28, 0.2, 'sine');
    this.tone(990, 0.4, 0.17, 'sine', 0.11);
    this.tone(1320, 0.5, 0.09, 'triangle', 0.11);
  }

  complete(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.55, 0.2, 'triangle', i * 0.12);
      this.tone(f * 2, 0.45, 0.06, 'sine', i * 0.12);
    });
    this.tone(1568, 1.0, 0.12, 'sine', 0.5);
  }

  respawn(): void {
    this.tone(320, 0.3, 0.16, 'sine', 0, 120);
    this.burst({ dur: 0.3, type: 'lowpass', freq: 900, freqEnd: 200, gain: 0.2 });
  }

  click(): void {
    this.tone(880, 0.06, 0.08, 'square');
  }

  dispose(): void {
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
  }
}
