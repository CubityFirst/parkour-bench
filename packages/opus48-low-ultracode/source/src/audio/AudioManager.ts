/**
 * Lightweight procedural sound via the Web Audio API — no external assets.
 * Each effect is a short synthesized blip; wind is a filtered-noise loop whose
 * volume tracks player speed.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private windGain!: GainNode;
  private enabled = true;
  private footTimer = 0;

  init() {
    if (this.ctx) return;
    const Ctor =
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
        .AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) {
      this.enabled = false;
      return;
    }
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.setupWind();
  }

  resume() {
    this.ctx?.resume();
  }

  private setupWind() {
    if (!this.ctx) return;
    const bufferSize = 2 * this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 650;
    filter.Q.value = 0.7;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    noise.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.master);
    noise.start();
  }

  setWind(speedFrac: number) {
    if (!this.ctx) return;
    const target = Math.min(0.25, Math.max(0, speedFrac - 0.3) * 0.4);
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.2);
  }

  private blip(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur);
  }

  private noiseBurst(dur: number, gain: number, freq: number) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const size = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < size; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / size);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  footstep() {
    this.noiseBurst(0.08, 0.18, 1200);
  }
  footstepTimer(dt: number, speedFrac: number, grounded: boolean, moving: boolean) {
    if (!grounded || !moving) {
      this.footTimer = 0;
      return;
    }
    this.footTimer -= dt;
    if (this.footTimer <= 0) {
      this.footstep();
      this.footTimer = 0.42 - speedFrac * 0.18;
    }
  }

  jump() {
    this.blip(320, 0.18, 'square', 0.12, 520);
  }
  land() {
    this.noiseBurst(0.12, 0.3, 500);
  }
  slide() {
    this.noiseBurst(0.5, 0.2, 2600);
  }
  wallrun() {
    this.blip(260, 0.25, 'sawtooth', 0.08, 380);
  }
  walljump() {
    this.blip(420, 0.2, 'square', 0.12, 640);
  }
  vault() {
    this.noiseBurst(0.18, 0.2, 900);
  }
  mantle() {
    this.noiseBurst(0.2, 0.18, 700);
  }
  checkpoint() {
    this.blip(600, 0.12, 'sine', 0.14, 900);
    setTimeout(() => this.blip(900, 0.18, 'sine', 0.12), 90);
  }
  finish() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => setTimeout(() => this.blip(n, 0.3, 'triangle', 0.14), i * 130));
  }
}
