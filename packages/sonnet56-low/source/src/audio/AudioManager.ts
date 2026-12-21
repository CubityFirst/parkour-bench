/** All sound is synthesised with Web Audio; nothing is downloaded. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private wind!: { gain: GainNode; filter: BiquadFilterNode };
  private slide!: { gain: GainNode; filter: BiquadFilterNode };

  /** Must be called from a user gesture. */
  start(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    try {
      const ctx = new AudioContext();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const loop = (type: BiquadFilterType, freq: number) => {
        const src = ctx.createBufferSource();
        src.buffer = this.noise;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = type;
        filter.frequency.value = freq;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        src.connect(filter).connect(gain).connect(this.master);
        src.start();
        return { gain, filter };
      };
      this.wind = loop('bandpass', 500);
      this.slide = loop('lowpass', 1400);
    } catch {
      this.ctx = null; // Sound is optional.
    }
  }

  ambience(speed: number, sliding: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rush = Math.max(0, Math.min(1, (speed - 5) / 11));
    this.wind.gain.gain.setTargetAtTime(rush * 0.22, t, 0.15);
    this.wind.filter.frequency.setTargetAtTime(350 + rush * 900, t, 0.15);
    this.slide.gain.gain.setTargetAtTime(sliding ? 0.2 : 0, t, 0.05);
  }

  private burst(freq: number, duration: number, volume: number, type: BiquadFilterType = 'lowpass'): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(0, Math.random() * 0.5, duration);
  }

  private tone(freq: number, at: number, duration: number, volume = 0.15): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + duration);
  }

  step(): void { this.burst(500 + Math.random() * 250, 0.09, 0.28); }
  jump(): void { this.burst(1100, 0.14, 0.25, 'bandpass'); }
  land(impact: number): void { this.burst(260, 0.22, Math.min(0.8, 0.2 + impact * 0.04)); }
  move(): void { this.burst(900, 0.2, 0.3, 'bandpass'); }
  checkpoint(): void { this.tone(660, 0, 0.25); this.tone(990, 0.09, 0.35); }
  finish(): void { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.12, 0.7)); }
}
