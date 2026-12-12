/** Lightweight procedural sound using the Web Audio API — no external assets. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private windGain!: GainNode;
  private windSource!: AudioBufferSourceNode;
  enabled = true;

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.setupWind();
  }

  resume() {
    this.ctx?.resume();
  }

  private setupWind() {
    const ctx = this.ctx!;
    const bufferSize = 2 * ctx.sampleRate;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 500;
    filter.Q.value = 0.6;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    src.connect(filter).connect(this.windGain).connect(this.master);
    src.start();
    this.windSource = src;
  }

  setWind(speed: number) {
    if (!this.ctx || !this.enabled) return;
    const t = Math.max(0, Math.min(1, (speed - 5) / 8));
    this.windGain.gain.setTargetAtTime(t * 0.12, this.ctx.currentTime, 0.1);
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g).connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  private noise(dur: number, gain: number, freq: number) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const size = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filt = ctx.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filt).connect(g).connect(this.master);
    src.start();
  }

  footstep() { this.noise(0.08, 0.15, 900); }
  jump() { this.tone(300, 0.15, "sine", 0.25, 520); }
  land(impact: number) { this.noise(0.12, Math.min(0.4, 0.15 + impact * 0.02), 500); }
  slide() { this.noise(0.5, 0.2, 1600); }
  wallRun() { this.tone(400, 0.2, "triangle", 0.18, 600); }
  vault() { this.noise(0.15, 0.2, 700); this.tone(260, 0.12, "sine", 0.15); }
  checkpoint() { this.tone(523, 0.12, "sine", 0.3); setTimeout(() => this.tone(784, 0.18, "sine", 0.3), 110); }
  finish() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, "sine", 0.3), i * 140));
  }
}
