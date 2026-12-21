import type { MoveEvent, PlayerController } from '../player/PlayerController.ts';

interface Loop { gain: GainNode; filter: BiquadFilterNode }

/** All sound is synthesised: shaped noise for the body, sine tones for cues. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private wind!: Loop;
  private scrape!: Loop;
  private whirr!: Loop;
  private volume = 0.7;

  /** Browsers only allow audio after a gesture, so this runs on Start. */
  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    try {
      this.ctx = new AudioContext();
    } catch {
      return; // no audio device: play silently
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    const limiter = ctx.createDynamicsCompressor();
    this.master.connect(limiter).connect(ctx.destination);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.wind = this.loop('bandpass', 420, 0.6);
    this.scrape = this.loop('bandpass', 1500, 0.8);
    this.whirr = this.loop('bandpass', 2600, 7);
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03);
  }

  suspend(): void { void this.ctx?.suspend(); }

  private loop(type: BiquadFilterType, frequency: number, q: number): Loop {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    return { gain, filter };
  }

  update(p: PlayerController): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const total = p.velocity.length();
    const rush = Math.min(1, Math.max(0, (total - 4) / 14));
    this.wind.gain.gain.setTargetAtTime(0.012 + rush * rush * 0.34, t, 0.12);
    this.wind.filter.frequency.setTargetAtTime(320 + rush * 900, t, 0.15);
    this.scrape.gain.gain.setTargetAtTime(p.mode === 'slide' && p.physics.grounded ? 0.05 + p.speed * 0.011 : 0, t, 0.04);
    this.whirr.gain.gain.setTargetAtTime(p.mode === 'line' ? 0.3 : 0, t, 0.05);
    this.whirr.filter.frequency.setTargetAtTime(1500 + total * 110, t, 0.08);
  }

  quiet(): void {
    if (!this.ctx) return;
    for (const l of [this.wind, this.scrape, this.whirr]) l.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
  }

  play(event: MoveEvent, strength: number): void {
    switch (event) {
      case 'step': this.burst(520 + Math.random() * 260, 0.055, 0.1 + 0.16 * strength); this.thump(88, 0.05, 0.12 * strength); break;
      case 'jump': this.burst(900, 0.1, 0.16); this.thump(130, 0.09, 0.16); break;
      case 'walljump': this.burst(1100, 0.12, 0.24); this.thump(150, 0.1, 0.2); break;
      case 'land': this.burst(420, 0.13, 0.14 + 0.4 * strength); this.thump(64, 0.16, 0.2 + 0.5 * strength); break;
      case 'roll': this.burst(380, 0.34, 0.4); this.thump(58, 0.22, 0.5); break;
      case 'slide': this.burst(1300, 0.2, 0.2); break;
      case 'wall': this.burst(760, 0.09, 0.24); this.thump(110, 0.07, 0.2); break;
      case 'vault': this.burst(620, 0.1, 0.26); this.thump(170, 0.08, 0.22); break;
      case 'mantle': this.burst(480, 0.18, 0.26); this.thump(100, 0.1, 0.25); break;
      case 'line': this.tone(1250, 0, 0.12, 0.08); this.burst(2600, 0.1, 0.25); break;
      case 'lineEnd': this.burst(1700, 0.09, 0.18); break;
    }
  }

  checkpoint(): void { [659, 988].forEach((f, i) => this.tone(f, i * 0.09, 0.4, 0.12)); }
  fall(): void { this.thump(70, 0.35, 0.4); }
  finish(): void { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, i * 0.11, 0.9, 0.12)); }

  private burst(frequency: number, length: number, level: number): void {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(frequency * 1.3, t);
    f.frequency.exponentialRampToValueAtTime(frequency * 0.6, t + length);
    f.Q.value = 0.8;
    this.voice(src, f, t, length, level);
    src.start(t, Math.random() * 1.5, length + 0.05);
  }

  private thump(frequency: number, length: number, level: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(frequency * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(frequency * 0.7, t + length);
    this.voice(o, null, t, length, level);
    o.start(t);
    o.stop(t + length + 0.05);
  }

  private tone(frequency: number, delay: number, length: number, level: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = frequency;
    this.voice(o, null, t, length, level);
    o.start(t);
    o.stop(t + length + 0.05);
  }

  /** Percussive envelope; nodes disconnect themselves once finished. */
  private voice(src: AudioScheduledSourceNode, filter: BiquadFilterNode | null, t: number, length: number, level: number): void {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    if (filter) src.connect(filter).connect(g);
    else src.connect(g);
    g.connect(this.master);
    src.onended = () => { g.disconnect(); filter?.disconnect(); };
  }
}
