/** All sound is synthesised with the Web Audio API; there are no audio files. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private wind!: GainNode;
  private windFilter!: BiquadFilterNode;
  private scrape!: GainNode;
  private zip!: GainNode;
  volume = 0.7;

  /** Must be called from a user gesture. */
  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(ctx.destination);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const loop = (type: BiquadFilterType, freq: number, q: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(this.master);
      src.start();
      return { gain, filter };
    };
    const wind = loop('bandpass', 500, 0.6);
    this.wind = wind.gain;
    this.windFilter = wind.filter;
    this.scrape = loop('bandpass', 1400, 0.9).gain;
    this.zip = loop('bandpass', 2600, 7).gain;
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.ctx) this.master.gain.value = v;
  }

  update(speed: number, sliding: boolean, zipping: boolean, active: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rush = active ? Math.min(1, Math.max(0, (speed - 6) / 11)) : 0;
    this.wind.gain.setTargetAtTime(rush * 0.28, t, 0.15);
    this.windFilter.frequency.setTargetAtTime(350 + speed * 45, t, 0.2);
    this.scrape.gain.setTargetAtTime(active && sliding ? 0.18 : 0, t, 0.05);
    this.zip.gain.setTargetAtTime(active && zipping ? 0.22 : 0, t, 0.06);
  }

  private burst(freq: number, type: BiquadFilterType, gain: number, length: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
    src.connect(filter).connect(g).connect(this.master);
    src.start(0, Math.random(), length);
  }

  private tone(from: number, to: number, gain: number, length: number, delay = 0, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  footstep(): void { this.burst(600 + Math.random() * 300, 'lowpass', 0.3, 0.09); }
  jump(): void { this.burst(1100, 'bandpass', 0.22, 0.16); this.tone(160, 250, 0.08, 0.12); }
  land(speed: number): void {
    const k = Math.min(1, speed / 16);
    this.burst(380, 'lowpass', 0.3 + k * 0.6, 0.2);
    this.tone(120, 50, 0.1 + k * 0.25, 0.18);
  }
  move(): void { this.burst(800, 'bandpass', 0.35, 0.22); }
  spring(): void { this.tone(140, 520, 0.22, 0.28, 0, 'triangle'); this.burst(900, 'bandpass', 0.3, 0.3); }
  checkpoint(): void { this.tone(660, 660, 0.14, 0.18); this.tone(990, 990, 0.12, 0.35, 0.1); }
  fall(): void { this.tone(420, 90, 0.16, 0.45, 0, 'triangle'); }
  finish(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.16, 0.7, i * 0.11, 'triangle'));
  }
}
