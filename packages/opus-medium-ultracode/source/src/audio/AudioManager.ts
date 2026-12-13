/**
 * Procedural sound effects via the Web Audio API (no audio files).
 * All methods are safe no-ops before init() or when Web Audio is unavailable.
 */

interface Loop {
  src: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  gain: GainNode;
}

type AudioCtor = typeof AudioContext;

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private volume = 1;
  private paused = false;
  private lastStep = 0;

  private wind: Loop | null = null;
  private slide: Loop | null = null;
  private wallRun: Loop | null = null;
  private wallLfo: OscillatorNode | null = null;

  // Requested loop states, kept so pause/resume can restore them.
  private windSpeed = 0;
  private sliding = false;
  private slideSpeed = 0;
  private wallRunning = false;

  constructor() {}

  init(): void {
    try {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
        return;
      }
      const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
      const Ctor = w.AudioContext ?? w.webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      this.ctx = ctx;

      // Master bus: gain -> light compressor -> destination.
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 12;
      comp.ratio.value = 3;
      comp.attack.value = 0.005;
      comp.release.value = 0.2;
      comp.connect(ctx.destination);
      this.master = ctx.createGain();
      this.master.gain.value = 0.6 * this.volume;
      this.master.connect(comp);

      // Shared 2s white noise buffer.
      const len = Math.floor(ctx.sampleRate * 2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noise = buf;

      this.wind = this.makeLoop('lowpass', 400, 0.7);
      this.slide = this.makeLoop('bandpass', 1800, 1.2);
      this.wallRun = this.makeLoop('bandpass', 900, 2);

      // Amplitude LFO on the wall-run loop for a rhythmic shoe-on-wall pulse.
      if (this.wallRun) {
        const lfo = ctx.createOscillator();
        lfo.type = 'triangle';
        lfo.frequency.value = 7;
        const depth = ctx.createGain();
        depth.gain.value = 0.5;
        const pulse = ctx.createGain();
        pulse.gain.value = 0.5; // base; LFO adds +-0.5 => 0..1
        lfo.connect(depth).connect(pulse.gain);
        this.wallRun.filter.disconnect();
        this.wallRun.filter.connect(pulse).connect(this.wallRun.gain);
        lfo.start();
        this.wallLfo = lfo;
      }

      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
      this.applyLoops();
    } catch {
      this.ctx = null;
      this.master = null;
    }
  }

  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 1));
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(0.6 * this.volume, this.ctx.currentTime, 0.05);
    }
  }

  footstep(speed01: number): void {
    const ctx = this.ready();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastStep < 90) return;
    this.lastStep = nowMs;
    const s = clamp01(speed01);
    const t = ctx.currentTime;
    const vol = 0.12 + 0.18 * s;
    // Soft thump: lowpassed noise burst.
    this.noiseBurst(t, 0.09, 'lowpass', rand(260, 420) + 300 * s, 0.8, vol);
    // Tiny click: highpassed short noise.
    this.noiseBurst(t, 0.018, 'highpass', rand(2500, 4000), 0.7, vol * 0.25);
    // Subtle body tone for weight.
    this.tone(t, 0.07, 'sine', rand(70, 95), rand(50, 60), vol * 0.35);
  }

  jump(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.noiseSweep(t, 0.28, 'bandpass', 500, 2200, 1.2, 0.22);
    this.tone(t, 0.12, 'sine', 140, 220, 0.08);
  }

  land(intensity01: number): void {
    const ctx = this.ready();
    if (!ctx) return;
    const k = clamp01(intensity01);
    const t = ctx.currentTime;
    this.noiseBurst(t, 0.12 + 0.12 * k, 'lowpass', 250 + 900 * k, 0.9, 0.18 + 0.4 * k);
    this.tone(t, 0.18 + 0.1 * k, 'sine', 90 + 30 * k, 40, 0.15 + 0.3 * k);
  }

  vault(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Hand slap: sharp bandpassed noise.
    this.noiseBurst(t, 0.04, 'bandpass', rand(1200, 1600), 1.5, 0.35);
    this.noiseSweep(t + 0.03, 0.22, 'bandpass', 700, 2500, 1, 0.18);
  }

  mantle(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Two quick scuffs then a push.
    this.noiseBurst(t, 0.08, 'bandpass', rand(900, 1200), 1.2, 0.2);
    this.noiseBurst(t + 0.11, 0.1, 'bandpass', rand(700, 1000), 1.2, 0.18);
    this.noiseSweep(t + 0.18, 0.2, 'lowpass', 1500, 400, 0.7, 0.12);
  }

  setSliding(active: boolean): void {
    this.sliding = active;
    this.applyLoops();
  }

  setSlideSpeed(speed01: number): void {
    this.slideSpeed = clamp01(speed01);
    if (this.sliding) this.applyLoops();
  }

  setWind(speed01: number): void {
    this.windSpeed = Math.max(0, Number.isFinite(speed01) ? speed01 : 0);
    this.applyLoops();
  }

  setWallRunning(active: boolean): void {
    this.wallRunning = active;
    this.applyLoops();
  }

  checkpoint(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.chime(t, 880, 0.35, 0.14);
    this.chime(t + 0.09, 1318.5, 0.45, 0.12);
  }

  finish(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => this.chime(t + i * 0.08, f, 0.5, 0.12));
    // Shimmer: high bandpassed noise swelling out.
    this.noiseSweep(t + 0.3, 0.9, 'highpass', 5000, 9000, 0.5, 0.06);
  }

  respawn(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    const dur = 0.5;
    // Reverse-ish: gain swells up then cuts quickly, filter sweeps upward.
    const src = this.noiseSrc();
    if (!src) return;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.9;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(2400, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + dur * 0.85);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t, Math.random() * 1.4);
    src.stop(t + dur + 0.05);
  }

  uiClick(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.tone(t, 0.03, 'sine', 1800, 1200, 0.08);
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.applyLoops();
  }

  dispose(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const l of [this.wind, this.slide, this.wallRun]) {
      try {
        l?.src.stop();
      } catch {
        /* already stopped */
      }
    }
    try {
      this.wallLfo?.stop();
    } catch {
      /* already stopped */
    }
    this.wind = this.slide = this.wallRun = null;
    this.wallLfo = null;
    this.master = null;
    this.noise = null;
    this.ctx = null;
    void ctx.close().catch(() => {});
  }

  // ---------- internals ----------

  /** Returns the context only if one-shots may play right now. */
  private ready(): AudioContext | null {
    if (!this.ctx || !this.master || !this.noise) return null;
    return this.ctx;
  }

  private noiseSrc(): AudioBufferSourceNode | null {
    if (!this.ctx || !this.noise) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    return src;
  }

  private makeLoop(type: BiquadFilterType, freq: number, q: number): Loop | null {
    const ctx = this.ctx;
    const src = this.noiseSrc();
    if (!ctx || !src || !this.master) return null;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    // Random offset so different loops don't share the same noise phase.
    src.start(ctx.currentTime, Math.random() * 1.9);
    return { src, filter, gain };
  }

  /** Ramp all continuous loops toward their target state (smooth, click-free). */
  private applyLoops(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const tc = 0.12;

    if (this.wind) {
      // Silent below 0.35, ramps to audible at sprint (1.0), stronger when falling (>1).
      const s = this.windSpeed;
      const amt = Math.max(0, (s - 0.35) / 0.65);
      const gain = this.paused ? 0 : Math.min(0.45, 0.16 * amt * amt + 0.06 * Math.max(0, s - 1));
      const cutoff = 250 + 900 * Math.min(amt, 2.5);
      this.wind.gain.gain.setTargetAtTime(gain, t, 0.25);
      this.wind.filter.frequency.setTargetAtTime(cutoff, t, 0.25);
    }
    if (this.slide) {
      const on = this.sliding && !this.paused;
      const s = this.slideSpeed;
      this.slide.gain.gain.setTargetAtTime(on ? 0.05 + 0.14 * s : 0, t, on ? 0.05 : tc);
      this.slide.filter.frequency.setTargetAtTime(900 + 1800 * s, t, 0.08);
    }
    if (this.wallRun) {
      const on = this.wallRunning && !this.paused;
      this.wallRun.gain.gain.setTargetAtTime(on ? 0.1 : 0, t, on ? 0.06 : tc);
    }
  }

  private noiseBurst(t: number, dur: number, type: BiquadFilterType, freq: number, q: number, vol: number): void {
    const ctx = this.ctx;
    const src = this.noiseSrc();
    if (!ctx || !src || !this.master) return;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.006, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.playbackRate.value = rand(0.85, 1.15);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * 1.7);
    src.stop(t + dur + 0.02);
  }

  private noiseSweep(
    t: number,
    dur: number,
    type: BiquadFilterType,
    f0: number,
    f1: number,
    q: number,
    vol: number,
  ): void {
    const ctx = this.ctx;
    const src = this.noiseSrc();
    if (!ctx || !src || !this.master) return;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * 1.0);
    src.stop(t + dur + 0.02);
  }

  private tone(t: number, dur: number, type: OscillatorType, f0: number, f1: number, vol: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** Bell-like note: sine fundamental + quiet octave partial with exponential decay. */
  private chime(t: number, freq: number, dur: number, vol: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.master);
    const partials: Array<[number, number]> = [
      [1, 1],
      [2, 0.3],
      [3.01, 0.08],
    ];
    for (const [mul, amp] of partials) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * mul;
      const pg = ctx.createGain();
      pg.gain.value = amp;
      o.connect(pg).connect(g);
      o.start(t);
      o.stop(t + dur + 0.02);
    }
  }
}

function clamp01(v: number): number {
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
}

function rand(a: number, b: number): number {
  return a + Math.random() * (b - a);
}
