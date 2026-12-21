/** All sound is synthesised: filtered noise for contact and wind, sines for cues. */
export class AudioManager {
  private context: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private wind!: { gain: GainNode; filter: BiquadFilterNode };
  private scrape!: { gain: GainNode; filter: BiquadFilterNode };
  private whir!: { gain: GainNode; osc: OscillatorNode };
  private level = 0.7;

  /** Must be called from a user gesture. */
  unlock(): void {
    if (this.context) {
      void this.context.resume();
      return;
    }
    if (typeof AudioContext === 'undefined') return;
    const ctx = (this.context = new AudioContext());
    this.master = ctx.createGain();
    this.master.gain.value = this.level;
    const limiter = ctx.createDynamicsCompressor();
    this.master.connect(limiter).connect(ctx.destination);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this.wind = this.loop('bandpass', 420, 0.6);
    this.scrape = this.loop('bandpass', 1500, 0.8);
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 900;
    osc.connect(soften).connect(gain).connect(this.master);
    osc.start();
    this.whir = { gain, osc };
  }

  set volume(value: number) {
    this.level = value;
    if (this.context) this.master.gain.setTargetAtTime(value, this.context.currentTime, 0.02);
  }

  suspend(): void {
    void this.context?.suspend();
  }

  /** Continuous layers, updated every frame. */
  ambience(speed: number, airborne: boolean, sliding: boolean, onCable: boolean): void {
    const ctx = this.context;
    if (!ctx) return;
    const t = ctx.currentTime;
    const rush = Math.min(1.4, Math.max(0, speed - 3) / 9);
    this.wind.gain.gain.setTargetAtTime(0.018 + rush * rush * (airborne ? 0.2 : 0.13), t, 0.18);
    this.wind.filter.frequency.setTargetAtTime(320 + rush * 620, t, 0.2);
    this.scrape.gain.gain.setTargetAtTime(sliding ? Math.min(0.16, speed * 0.016) : 0, t, 0.04);
    this.scrape.filter.frequency.setTargetAtTime(700 + speed * 110, t, 0.05);
    this.whir.gain.gain.setTargetAtTime(onCable ? 0.045 : 0, t, 0.06);
    this.whir.osc.frequency.setTargetAtTime(70 + speed * 13, t, 0.08);
  }

  step(speed: number, onWall: boolean): void {
    const force = Math.min(1, speed / 10);
    const vary = 0.88 + Math.random() * 0.24;
    this.burst((onWall ? 900 : 480) * vary, 0.07, 0.1 + force * 0.17, 'lowpass');
    this.burst((onWall ? 2600 : 2100) * vary, 0.025, 0.03 + force * 0.03, 'bandpass');
  }

  jump(): void {
    this.burst(700, 0.11, 0.16, 'bandpass');
    this.tone(150, 230, 0.1, 0.05);
  }

  land(impact: number): void {
    const force = Math.min(1, impact / 18);
    this.tone(120 - force * 40, 44, 0.12 + force * 0.12, 0.16 + force * 0.4);
    this.burst(520, 0.1 + force * 0.08, 0.14 + force * 0.3, 'lowpass');
  }

  grab(): void {
    this.burst(1100, 0.06, 0.18, 'bandpass');
    this.tone(180, 90, 0.08, 0.14);
  }

  checkpoint(): void {
    [587.3, 880].forEach((f, i) => this.chime(f, i * 0.09, 0.11, 0.7));
  }

  finish(): void {
    [440, 554.4, 659.3, 880, 1108.7].forEach((f, i) => this.chime(f, i * 0.11, 0.12, 1.6));
  }

  respawn(): void {
    this.tone(330, 160, 0.3, 0.08);
  }

  private loop(type: BiquadFilterType, frequency: number, q: number): { gain: GainNode; filter: BiquadFilterNode } {
    const ctx = this.context!;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    return { gain, filter };
  }

  private burst(frequency: number, duration: number, volume: number, type: BiquadFilterType): void {
    const ctx = this.context;
    if (!ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    source.connect(filter).connect(this.envelope(volume, duration, 0));
    source.start(ctx.currentTime, Math.random() * 1.5, duration + 0.05);
  }

  private tone(from: number, to: number, duration: number, volume: number): void {
    const ctx = this.context;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(from, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + duration);
    osc.connect(this.envelope(volume, duration, 0));
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.05);
  }

  private chime(frequency: number, delay: number, volume: number, duration: number): void {
    const ctx = this.context;
    if (!ctx) return;
    const out = this.envelope(volume, duration, delay);
    for (const [ratio, level] of [[1, 1], [2.01, 0.25]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = level;
      osc.frequency.value = frequency * ratio;
      osc.connect(gain).connect(out);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration + 0.05);
    }
  }

  private envelope(volume: number, duration: number, delay: number): GainNode {
    const ctx = this.context!;
    const gain = ctx.createGain();
    const t = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    gain.connect(this.master);
    return gain;
  }

  dispose(): void {
    void this.context?.close();
  }
}
