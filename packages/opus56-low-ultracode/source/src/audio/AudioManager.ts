import type { PlayerController } from '../player/PlayerController.ts';
import type { PlayerEvent } from '../player/PlayerTypes.ts';

interface Loop { gain: GainNode; filter: BiquadFilterNode }

/** All sound is synthesised from one noise buffer and a few oscillators. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wind: Loop | null = null;
  private scrape: Loop | null = null;
  private zip: Loop | null = null;
  private volume = 0.7;
  private lastStep = 0;

  /** Must be called from a user gesture. Safe to call repeatedly. */
  unlock(): void {
    if (!this.ctx) {
      try { this.ctx = new AudioContext(); } catch { return; }
      const { ctx } = this;
      this.master = ctx.createGain();
      this.master.gain.value = this.volume;
      const limiter = ctx.createDynamicsCompressor();
      this.master.connect(limiter).connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.wind = this.loop('bandpass', 420, 0.6);
      this.scrape = this.loop('bandpass', 1500, 0.8);
      this.zip = this.loop('bandpass', 2600, 5);
    }
    void this.ctx.resume().catch(() => {});
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03);
  }

  private loop(type: BiquadFilterType, frequency: number, q: number): Loop {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = frequency; filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.master!);
    source.start();
    return { gain, filter };
  }

  /** Short filtered noise hit: steps, landings, cloth. */
  private hit(frequency: number, length: number, level: number, type: BiquadFilterType = 'lowpass', sweepTo = frequency): void {
    const { ctx } = this;
    if (!ctx) return;
    const t = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, t);
    filter.frequency.exponentialRampToValueAtTime(sweepTo, t + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(filter).connect(gain).connect(this.master!);
    source.start(t, Math.random() * 1.5, length + 0.05);
  }

  private tone(frequency: number, delay: number, length: number, level: number, type: OscillatorType = 'sine', to = frequency): void {
    const { ctx } = this;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(this.master!);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  onEvent(e: PlayerEvent): void {
    switch (e.type) {
      case 'jump':
        this.hit(900, 0.16, 0.22, 'bandpass', 1900);
        if (e.kind === 'board') { this.tone(120, 0, 0.35, 0.4, 'triangle', 330); this.hit(300, 0.2, 0.5); }
        if (e.kind === 'wall') this.hit(420, 0.1, 0.5);
        break;
      case 'land': {
        const k = Math.min(1, e.impact / 15);
        this.hit(260 + k * 200, 0.12 + k * 0.12, 0.35 + k * 0.6);
        this.tone(95, 0, 0.14, 0.4 * k + 0.05, 'sine', 45);
        break;
      }
      case 'slide': this.hit(1200, 0.2, 0.25, 'bandpass', 600); break;
      case 'wallrun': this.hit(520, 0.1, 0.4); break;
      case 'vault': case 'mantle':
        this.hit(480, 0.09, 0.5);
        this.hit(1300, 0.22, 0.14, 'bandpass', 700);
        break;
      case 'cable': this.tone(1900, 0, 0.25, 0.1, 'triangle', 1300); this.hit(3200, 0.12, 0.3, 'bandpass'); break;
    }
  }

  checkpoint(): void {
    this.tone(659, 0, 0.35, 0.16, 'triangle');
    this.tone(988, 0.09, 0.5, 0.16, 'triangle');
  }

  fall(): void {
    this.hit(700, 0.45, 0.25, 'lowpass', 120);
  }

  complete(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.11, 0.9, 0.15, 'triangle'));
    this.tone(262, 0, 1.4, 0.14, 'sine');
  }

  /** Continuous layers and stride-locked footsteps. */
  update(player: PlayerController, stride: number, playing: boolean): void {
    const { ctx, wind, scrape, zip } = this;
    if (!ctx || !wind || !scrape || !zip) return;
    const t = ctx.currentTime;
    const v = playing ? player.body.vel.length() : 0;
    const rush = Math.min(1, Math.max(0, (v - 4) / 13));
    wind.gain.gain.setTargetAtTime(rush * rush * 0.35, t, 0.15);
    wind.filter.frequency.setTargetAtTime(300 + rush * 800, t, 0.2);
    scrape.gain.gain.setTargetAtTime(playing && player.state === 'slide' ? 0.14 + rush * 0.14 : 0, t, 0.04);
    zip.gain.gain.setTargetAtTime(playing && player.state === 'cable' ? 0.35 : 0, t, 0.05);
    zip.filter.frequency.setTargetAtTime(1200 + v * 110, t, 0.1);

    const step = Math.floor(stride / Math.PI);
    if (step !== this.lastStep) {
      this.lastStep = step;
      const running = player.state === 'ground' || player.state === 'wallrun';
      if (playing && running && v > 1.5) {
        const k = Math.min(1, v / 10);
        this.hit(480 + Math.random() * 260 + k * 200, 0.07, 0.14 + k * 0.2);
      }
    }
  }
}
