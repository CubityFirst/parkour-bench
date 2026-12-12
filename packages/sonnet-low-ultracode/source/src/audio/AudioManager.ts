/**
 * AudioManager - every sound is synthesised with the Web Audio API (filtered noise + oscillators), so
 * there are no audio assets to download. Continuous layers (wind, slide scrape) are modulated by the
 * player's speed and state each frame.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private windGain!: GainNode;
  private windFilter!: BiquadFilterNode;
  private scrapeGain!: GainNode;
  private scrapeFilter!: BiquadFilterNode;
  muted = false;

  /** Must be called from a user gesture (Start button) to satisfy autoplay policies. */
  ensure(): void {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(ctx.destination);

    // 2 s of white noise reused by every noise-based sound
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // wind: low-passed noise
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 500;
    this.windFilter.Q.value = 0.6;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.loopNoise().connect(this.windFilter).connect(this.windGain).connect(this.master);

    // slide / wall scrape: band-passed noise
    this.scrapeFilter = ctx.createBiquadFilter();
    this.scrapeFilter.type = 'bandpass';
    this.scrapeFilter.frequency.value = 1100;
    this.scrapeFilter.Q.value = 0.9;
    this.scrapeGain = ctx.createGain();
    this.scrapeGain.gain.value = 0;
    this.loopNoise().connect(this.scrapeFilter).connect(this.scrapeGain).connect(this.master);
  }

  private loopNoise(): AudioBufferSourceNode {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.start(0, Math.random());
    return src;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.05);
  }

  /** Per-frame continuous layers. */
  update(speed: number, mode: string, onGround: boolean, active: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const on = active ? 1 : 0;
    const s = Math.max(0, (speed - 4) / 8);
    const air = onGround ? 0.0 : 0.25;
    this.windGain.gain.setTargetAtTime(on * Math.min(0.32, (s * s * 0.22 + air * Math.min(1, speed / 8) * 0.18)), t, 0.12);
    this.windFilter.frequency.setTargetAtTime(350 + speed * 90, t, 0.15);
    const sliding = mode === 'slide' && speed > 2.5;
    const wall = mode === 'wallrun';
    const target = on * (sliding ? Math.min(0.2, speed * 0.02) : wall ? 0.09 : 0);
    this.scrapeGain.gain.setTargetAtTime(target, t, 0.06);
    this.scrapeFilter.frequency.setTargetAtTime(wall ? 2200 : 700 + speed * 60, t, 0.1);
  }

  private burst(opts: { dur: number; freq: number; q?: number; type?: BiquadFilterType; vol: number; sweep?: number; delay?: number }): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = opts.type ?? 'bandpass';
    f.frequency.setValueAtTime(opts.freq, t0);
    if (opts.sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freq * opts.sweep), t0 + opts.dur);
    f.Q.value = opts.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(opts.vol, t0 + Math.min(0.01, opts.dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t0, Math.random());
    src.stop(t0 + opts.dur + 0.05);
  }

  private tone(freq: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0, endFreq?: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  footstep(speed: number): void {
    const v = 0.08 + Math.min(1, speed / 10) * 0.1;
    this.burst({ dur: 0.07, freq: 380 + Math.random() * 160, q: 0.8, type: 'lowpass', vol: v });
    this.tone(95 + Math.random() * 15, 0.08, v * 0.8, 'sine', 0, 55);
  }
  jump(): void {
    this.burst({ dur: 0.18, freq: 500, q: 0.7, vol: 0.1, sweep: 3 });
    this.tone(140, 0.12, 0.08, 'sine', 0, 80);
  }
  land(impact: number): void {
    const k = Math.min(1, impact / 18);
    this.tone(80, 0.18, 0.12 + 0.3 * k, 'sine', 0, 38);
    this.burst({ dur: 0.12 + 0.1 * k, freq: 600, type: 'lowpass', q: 0.7, vol: 0.12 + 0.2 * k });
  }
  slideStart(): void { this.burst({ dur: 0.25, freq: 1500, q: 0.8, vol: 0.1, sweep: 0.35 }); }
  vault(): void { this.burst({ dur: 0.28, freq: 700, q: 0.9, vol: 0.11, sweep: 2.5 }); this.tone(120, 0.1, 0.08, 'sine', 0.2, 70); }
  mantle(): void { this.burst({ dur: 0.2, freq: 500, q: 1, vol: 0.1, sweep: 1.8 }); this.tone(100, 0.12, 0.12, 'sine', 0.3, 60); }
  wallStart(): void { this.burst({ dur: 0.2, freq: 2000, q: 1.2, vol: 0.1, sweep: 0.5 }); }
  wallJump(): void { this.jump(); this.burst({ dur: 0.12, freq: 2500, q: 1, vol: 0.1 }); }
  checkpoint(): void {
    this.tone(660, 0.35, 0.16, 'sine');
    this.tone(990, 0.5, 0.14, 'sine', 0.1);
    this.tone(1320, 0.6, 0.08, 'triangle', 0.2);
  }
  respawn(): void { this.tone(220, 0.3, 0.12, 'sawtooth', 0, 90); this.burst({ dur: 0.25, freq: 300, type: 'lowpass', vol: 0.15 }); }
  finish(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.7, 0.14, 'triangle', i * 0.11));
    this.tone(261.6, 1.2, 0.12, 'sine', 0.35);
  }
  click(): void { this.tone(880, 0.05, 0.06, 'square'); }
}
