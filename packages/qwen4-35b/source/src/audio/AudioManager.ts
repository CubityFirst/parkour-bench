/**
 * Lightweight procedural sound design using the Web Audio API.
 * No audio files — everything is synthesized from oscillators and noise.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;

  // Persistent loop nodes
  private windGain: GainNode | null = null;
  private slideGain: GainNode | null = null;
  private wallGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;

  /** Must be called from a user gesture (e.g. the Start button click). */
  public init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);

    // Shared white-noise buffer (2 seconds).
    const len = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.buildLoops();
  }

  // ---------------------------------------------------------------- loops

  private makeNoiseLoop(filterType: BiquadFilterType, freq: number, q = 1): GainNode | null {
    if (!this.ctx || !this.master || !this.noiseBuffer) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    return gain;
  }

  private buildLoops(): void {
    this.windGain = this.makeNoiseLoop('lowpass', 420, 0.6);
    this.slideGain = this.makeNoiseLoop('bandpass', 900, 0.8);
    this.wallGain = this.makeNoiseLoop('bandpass', 1400, 1.2);
  }

  /**
   * Per-frame update of continuous sounds.
   * @param speed    horizontal speed m/s
   * @param opts     player state flags
   */
  public update(
    speed: number,
    opts: { grounded: boolean; sliding: boolean; wallRunning: boolean; playing: boolean }
  ): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const set = (g: GainNode | null, v: number) => {
      if (g) g.gain.setTargetAtTime(v, t, 0.08);
    };
    if (!opts.playing) {
      set(this.windGain, 0);
      set(this.slideGain, 0);
      set(this.wallGain, 0);
      return;
    }
    const windAmt = Math.max(0, (speed - 6.5) / 6);
    set(this.windGain, Math.min(0.16, windAmt * 0.16) + (opts.grounded ? 0 : 0.03));
    set(this.slideGain, opts.sliding ? Math.min(0.12, speed * 0.012) : 0);
    set(this.wallGain, opts.wallRunning ? 0.05 : 0);
  }

  // ------------------------------------------------------------- one-shots

  private playNoise(
    duration: number,
    gainValue: number,
    filterType: BiquadFilterType,
    freq: number,
    freqEnd?: number,
    q = 1
  ): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t);
    if (freqEnd !== undefined) filter.frequency.exponentialRampToValueAtTime(freqEnd, t + duration);
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
    src.stop(t + duration + 0.05);
  }

  private playTone(
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainValue: number,
    delay = 0
  ): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(gainValue, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  public footstep(intensity: number): void {
    const i = Math.min(1, Math.max(0.2, intensity));
    this.playNoise(0.07, 0.10 * i, 'lowpass', 380 + Math.random() * 260);
  }

  public jump(): void {
    this.playNoise(0.14, 0.06, 'bandpass', 700, 1400, 1.4);
    this.playTone('triangle', 240, 170, 0.12, 0.05);
  }

  public land(impact: number): void {
    const i = Math.min(1, impact);
    this.playNoise(0.12, 0.16 * i, 'lowpass', 300, 120);
    this.playTone('sine', 95, 55, 0.14, 0.12 * i);
  }

  public slideStart(): void {
    this.playNoise(0.3, 0.1, 'bandpass', 1100, 600, 0.9);
  }

  public vault(): void {
    this.playNoise(0.22, 0.07, 'bandpass', 500, 950, 1.1);
  }

  public wallRunStart(): void {
    this.playNoise(0.25, 0.07, 'bandpass', 1200, 1800, 1.3);
  }

  public wallRunJump(): void {
    this.playNoise(0.16, 0.07, 'bandpass', 900, 1600, 1.2);
    this.playTone('triangle', 260, 200, 0.1, 0.045);
  }

  public mantle(): void {
    this.playNoise(0.25, 0.06, 'lowpass', 600, 300);
  }

  public checkpoint(): void {
    this.playTone('sine', 660, 660, 0.14, 0.10);
    this.playTone('sine', 990, 990, 0.22, 0.10, 0.11);
  }

  public finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.playTone('sine', f, f, 0.34, 0.11, i * 0.13));
    this.playNoise(0.5, 0.05, 'highpass', 3000, 6000, 0.8);
  }

  public respawn(): void {
    this.playTone('sine', 330, 220, 0.25, 0.07);
  }
}