// Lightweight WebAudio synthesis — no asset downloads.
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private wind: { osc: OscillatorNode; filter: BiquadFilterNode; gain: GainNode } | null = null;

  init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
  }

  private env(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.3) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  footstep() {
    if (!this.ctx) return;
    // noise burst, filtered
    const t = this.ctx.currentTime;
    const buf = this.ctx.createBuffer(1, 1024, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 800 + Math.random() * 400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + 0.15);
  }
  jump() { this.env(260, 0.12, 'triangle', 0.25); }
  land() { this.env(140, 0.18, 'sine', 0.3); }
  slide() { this.env(180, 0.3, 'sawtooth', 0.12); }
  checkpoint() { this.env(660, 0.12, 'triangle', 0.35); setTimeout(() => this.env(880, 0.16, 'triangle', 0.3), 80); }
  finish() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.env(f, 0.25, 'triangle', 0.3), i * 120)); }

  setWind(amount: number) {
    if (!this.ctx) return;
    if (amount <= 0.01) {
      if (this.wind) { this.wind.gain.gain.cancelScheduledValues(this.ctx.currentTime); this.wind.gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.1); }
      return;
    }
    if (!this.wind) {
      const bufLen = 2 * this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
      const src = this.ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.9;
      const g = this.ctx.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start();
      this.wind = { osc: src as any, filter: f, gain: g };
    }
    this.wind.gain.gain.linearRampToValueAtTime(Math.min(0.2, amount * 0.2), this.ctx.currentTime + 0.1);
  }
}
