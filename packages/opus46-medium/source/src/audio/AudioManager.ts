export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  init() {
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.3;
    this.masterGain.connect(this.ctx.destination);
  }

  private ensure() {
    if (!this.ctx) this.init();
    if (this.ctx!.state === 'suspended') this.ctx!.resume();
  }

  private noise(duration: number, volume: number, filterFreq: number) {
    this.ensure();
    const ctx = this.ctx!;
    const len = ctx.sampleRate * duration;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter).connect(gain).connect(this.masterGain!);
    src.start();
  }

  private tone(freq: number, duration: number, volume: number, type: OscillatorType = 'sine') {
    this.ensure();
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain).connect(this.masterGain!);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  footstep() { this.noise(0.06, 0.15, 800); }
  jump() { this.tone(220, 0.15, 0.2, 'triangle'); }
  land() { this.noise(0.1, 0.25, 600); }
  slide() { this.noise(0.3, 0.1, 400); }
  wallRun() { this.noise(0.08, 0.1, 1000); }

  wind(speed: number) {
    // called per frame, skip most calls
    if (Math.random() > 0.02 || speed < 8) return;
    this.noise(0.2, Math.min(speed / 30, 0.08), 300);
  }

  checkpoint() {
    this.tone(523, 0.15, 0.25, 'sine');
    setTimeout(() => this.tone(659, 0.15, 0.25, 'sine'), 100);
    setTimeout(() => this.tone(784, 0.2, 0.3, 'sine'), 200);
  }

  finish() {
    this.tone(523, 0.2, 0.3, 'sine');
    setTimeout(() => this.tone(659, 0.2, 0.3, 'sine'), 150);
    setTimeout(() => this.tone(784, 0.2, 0.3, 'sine'), 300);
    setTimeout(() => this.tone(1047, 0.4, 0.35, 'sine'), 450);
  }
}
