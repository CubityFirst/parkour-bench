// Lightweight procedural sound effects using Web Audio API.
export class AudioManager {
  ctx: AudioContext | null = null;
  enabled = true;
  masterGain!: GainNode;
  wind!: { gain: GainNode; source: AudioBufferSourceNode } | null;

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.35;
      this.masterGain.connect(this.ctx.destination);
      this.initWind();
    } catch {
      this.enabled = false;
    }
  }

  private noiseBuffer(duration: number) {
    const sr = this.ctx!.sampleRate;
    const len = Math.floor(sr * duration);
    const buf = this.ctx!.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  private initWind() {
    if (!this.ctx) return;
    const buf = this.noiseBuffer(2);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 500;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    src.connect(filt).connect(g).connect(this.masterGain);
    src.start();
    this.wind = { gain: g, source: src };
  }

  setWindIntensity(v: number) {
    if (!this.ctx || !this.wind) return;
    this.wind.gain.gain.setTargetAtTime(Math.max(0, Math.min(0.5, v * 0.5)), this.ctx.currentTime, 0.1);
  }

  private tone(freq: number, dur: number, type: OscillatorType = 'sine', volume = 0.2) {
    if (!this.ctx || !this.enabled) return;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.connect(g).connect(this.masterGain);
    o.start();
    o.stop(this.ctx.currentTime + dur);
  }

  private burst(dur: number, filterFreq: number, volume = 0.3) {
    if (!this.ctx || !this.enabled) return;
    const buf = this.noiseBuffer(dur);
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = filterFreq;
    filt.Q.value = 1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    s.connect(filt).connect(g).connect(this.masterGain);
    s.start();
    s.stop(this.ctx.currentTime + dur);
  }

  private lastFoot = 0;
  footstep(now: number, speed01: number) {
    const interval = 0.42 - speed01 * 0.22;
    if (now - this.lastFoot < interval) return;
    this.lastFoot = now;
    this.burst(0.09, 400 + Math.random() * 200, 0.12 + speed01 * 0.08);
  }

  jump() { this.burst(0.08, 1200, 0.18); }
  land(impact: number) {
    const v = Math.min(0.4, 0.15 + impact * 0.02);
    this.burst(0.16, 180, v);
  }
  slide() { this.burst(0.5, 900, 0.18); }
  checkpoint() {
    this.tone(880, 0.12, 'triangle', 0.22);
    setTimeout(() => this.tone(1320, 0.18, 'triangle', 0.22), 90);
  }
  finish() {
    [660, 880, 1100, 1320].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.25, 'triangle', 0.24), i * 100);
    });
  }
}
