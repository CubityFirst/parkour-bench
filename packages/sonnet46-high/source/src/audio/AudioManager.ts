export class AudioManager {
  private ctx: AudioContext | null = null;
  private footstepTimer = 0;
  private windGain: GainNode | null = null;

  init() {
    try {
      this.ctx = new AudioContext();
      this.createWind();
    } catch { /* audio not available */ }
  }

  private getCtx(): AudioContext | null {
    if (this.ctx?.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  private createWind() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 600;
    filter.Q.value = 0.5;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(ctx.destination);
    src.start();
  }

  setWindLevel(speed: number, maxSpeed: number) {
    if (!this.windGain) return;
    const t = Math.min(speed / maxSpeed, 1);
    const target = t > 0.6 ? (t - 0.6) / 0.4 * 0.08 : 0;
    this.windGain.gain.setTargetAtTime(target, this.windGain.context.currentTime, 0.3);
  }

  footstep(dt: number, isRunning: boolean) {
    this.footstepTimer -= dt;
    if (this.footstepTimer > 0) return;
    this.footstepTimer = isRunning ? 0.28 : 0.42;
    this.playTone(100 + Math.random() * 60, 0.06, 0.02, 0.06);
  }

  jump() { this.playTone(220, 0.12, 0.01, 0.15, 'sawtooth'); }
  land(hard = false) { this.playTone(hard ? 60 : 80, 0.18, 0.01, 0.1); }
  slide() { this.playNoise(0.1, 0.4, 300, 0.4); }
  checkpoint() { this.playChord([523, 659, 784], 0.12); }

  finish() {
    this.playChord([523, 659, 784, 1047], 0.15);
    setTimeout(() => this.playChord([659, 830, 988, 1319], 0.12), 300);
  }

  private playTone(freq: number, vol: number, attack: number, decay: number, type: OscillatorType = 'sine') {
    const ctx = this.getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + attack + decay);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + attack + decay + 0.05);
  }

  private playNoise(vol: number, duration: number, filterFreq: number, Q: number) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const bufSize = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = filterFreq;
    filter.Q.value = Q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  private playChord(freqs: number[], vol: number) {
    freqs.forEach((f, i) => setTimeout(() => this.playTone(f, vol, 0.01, 0.4), i * 20));
  }
}
