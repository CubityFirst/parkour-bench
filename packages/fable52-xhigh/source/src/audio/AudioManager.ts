/**
 * All sound is synthesised with the Web Audio API: filtered noise for cloth,
 * shoes, wind and sliding, and a few sine tones for thumps and chimes.
 * Nothing is downloaded.
 *
 * The context is only created after a user gesture (browsers require that),
 * so every method is safe to call before `unlock`.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wind: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private slide: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private volume = 0.7;
  private foot = 0;

  /** Call from a click or key handler. Creates the context on first use. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        return;
      }
      const ctx = this.ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.volume;
      // A gentle limiter so stacked sounds never clip.
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      this.master.connect(limiter);
      limiter.connect(ctx.destination);

      const length = Math.floor(ctx.sampleRate * 2);
      this.noise = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      let seed = 1337;
      for (let i = 0; i < length; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        data[i] = (seed / 4294967296) * 2 - 1;
      }
      this.wind = this.loop(420, 0.5);
      this.slide = this.loop(900, 0.9);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.03);
  }

  /** Continuous sounds follow the movement state every frame. */
  update(speed: number, sliding: boolean, falling: number, active: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.wind || !this.slide) return;
    const now = ctx.currentTime;
    const rush = active ? Math.min(1, Math.max(0, (speed - 5.5) / 6.5) + Math.min(0.6, falling / 40)) : 0;
    this.wind.gain.gain.setTargetAtTime(rush * rush * 0.34, now, 0.12);
    this.wind.filter.frequency.setTargetAtTime(320 + rush * 950, now, 0.15);
    const scrape = active && sliding ? Math.min(1, speed / 9) : 0;
    this.slide.gain.gain.setTargetAtTime(scrape * 0.3, now, sliding ? 0.03 : 0.08);
    this.slide.filter.frequency.setTargetAtTime(500 + scrape * 900, now, 0.05);
  }

  footstep(speed: number, onWall: boolean): void {
    this.foot = 1 - this.foot;
    const level = Math.min(1, 0.35 + speed / 14);
    const tone = (onWall ? 1500 : 950) + this.foot * 180 + Math.random() * 160;
    this.burst(tone, 1.1, 0.055, 0.2 * level);
    this.thump(onWall ? 150 : 96 + this.foot * 10, 52, 0.07, 0.24 * level);
  }

  jump(): void {
    this.sweep(380, 1350, 0.14, 0.11, 1.4);
    this.thump(130, 80, 0.06, 0.16);
  }

  land(impact: number, hard: boolean): void {
    const level = Math.min(1, 0.25 + impact / 16);
    this.thump(hard ? 120 : 105, 38, 0.2, 0.6 * level);
    this.burst(520, 0.7, 0.11, 0.3 * level);
  }

  slideStart(): void {
    this.sweep(1500, 520, 0.2, 0.16, 0.9);
  }

  wallStart(): void {
    this.burst(1900, 1.4, 0.05, 0.16);
    this.thump(170, 90, 0.06, 0.16);
  }

  vault(): void {
    this.burst(2200, 1.2, 0.035, 0.2);
    this.thump(190, 110, 0.05, 0.2);
    this.sweep(500, 1500, 0.18, 0.1, 1.2);
  }

  mantle(): void {
    this.burst(1700, 1.1, 0.04, 0.2);
    this.sweep(700, 300, 0.26, 0.12, 0.8);
  }

  checkpoint(): void {
    this.chime(880, 0, 0.5, 0.14);
    this.chime(1318.5, 0.09, 0.7, 0.13);
  }

  finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => this.chime(f, i * 0.11, 0.9, 0.12));
    this.chime(1046.5, 0.62, 1.6, 0.1);
    this.chime(1568, 0.62, 1.6, 0.07);
  }

  respawn(): void {
    this.sweep(1800, 260, 0.32, 0.16, 0.7);
  }

  click(): void {
    this.chime(1200, 0, 0.06, 0.06);
  }

  // --- building blocks -------------------------------------------------------

  private loop(frequency: number, q: number): { gain: GainNode; filter: BiquadFilterNode } | null {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noise) return null;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
    return { gain, filter };
  }

  /** Short burst of band-passed noise. */
  private burst(frequency: number, q: number, duration: number, level: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noise) return;
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now, Math.random() * 1.5, duration + 0.02);
  }

  /** Noise whose filter glides between two frequencies: a whoosh. */
  private sweep(from: number, to: number, duration: number, level: number, q: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noise) return;
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, now);
    filter.frequency.exponentialRampToValueAtTime(to, now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.exponentialRampToValueAtTime(level, now + duration * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now, Math.random() * 1.5, duration + 0.02);
  }

  /** Falling sine: the weight of a footfall or landing. */
  private thump(from: number, to: number, duration: number, level: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Soft bell tone. */
  private chime(frequency: number, delay: number, duration: number, level: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const start = ctx.currentTime + delay;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);
    gain.connect(this.master);
    for (const [type, mult, share] of [
      ['sine', 1, 1],
      ['triangle', 2, 0.25],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = frequency * mult;
      const part = ctx.createGain();
      part.gain.value = share;
      osc.connect(part);
      part.connect(gain);
      osc.start(start);
      osc.stop(start + duration + 0.05);
    }
  }
}
