export class AudioManager {
  private ctx: AudioContext | null = null;
  private footstepTimer = 0;
  private windGain: GainNode | null = null;
  private windOsc: OscillatorNode | null = null;

  private getCtx(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.startWind();
    }
    return this.ctx;
  }

  private startWind() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 400;
    filter.Q.value = 0.5;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(ctx.destination);
    src.start();
  }

  private playTone(freq: number, duration: number, vol = 0.15, type: OscillatorType = 'sine') {
    try {
      const ctx = this.getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {}
  }

  private playNoise(duration: number, vol = 0.1, freqLow = 100, freqHigh = 300) {
    try {
      const ctx = this.getCtx();
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = (freqLow + freqHigh) / 2;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch {}
  }

  footstep(dt: number, speed: number, grounded: boolean) {
    if (!grounded || speed < 1) return;
    this.footstepTimer -= dt;
    const interval = speed > 7 ? 0.22 : 0.33;
    if (this.footstepTimer <= 0) {
      this.footstepTimer = interval;
      this.playNoise(0.06, 0.08, 150, 400);
    }
  }

  jump() { this.playTone(220, 0.15, 0.1, 'triangle'); }

  land(speed: number) {
    const vol = Math.min(0.2, speed * 0.02);
    this.playNoise(0.1, vol, 100, 500);
  }

  slide() { this.playNoise(0.4, 0.07, 80, 200); }

  checkpoint() {
    this.playTone(880, 0.1, 0.12);
    setTimeout(() => this.playTone(1100, 0.15, 0.1), 120);
  }

  finish() {
    for (let i = 0; i < 4; i++) {
      setTimeout(() => this.playTone(440 * Math.pow(1.25, i), 0.2, 0.15), i * 150);
    }
  }

  wind(speed: number) {
    if (!this.windGain || !this.ctx) return;
    const target = Math.max(0, (speed - 6) / 20) * 0.08;
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.3);
  }
}
