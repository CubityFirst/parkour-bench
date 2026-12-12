export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private footstepTimer = 0;
  private windGain: GainNode | null = null;
  private windOsc: OscillatorNode | null = null;

  init() {
    try {
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.4;
      this.masterGain.connect(this.ctx.destination);
    } catch {
      // Audio not available
    }
  }

  private get audioCtx(): AudioContext | null {
    if (this.ctx?.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gain = 0.3, detune = 0) {
    const ctx = this.audioCtx;
    if (!ctx || !this.masterGain) return;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  private playNoise(duration: number, freq: number, q: number, gain = 0.2) {
    const ctx = this.audioCtx;
    if (!ctx || !this.masterGain) return;

    const bufSize = ctx.sampleRate * duration;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start();
    src.stop(ctx.currentTime + duration);
  }

  playFootstep(isSprinting: boolean) {
    // Thud noise for footstep
    this.playNoise(0.08, isSprinting ? 220 : 180, 1.5, 0.15);
    this.playTone(isSprinting ? 100 : 80, 0.06, 'sine', 0.08);
  }

  updateFootsteps(dt: number, speed: number, isGrounded: boolean) {
    if (!isGrounded || speed < 1) {
      this.footstepTimer = 0;
      return;
    }
    const interval = speed > 7 ? 0.28 : 0.42;
    this.footstepTimer += dt;
    if (this.footstepTimer >= interval) {
      this.footstepTimer -= interval;
      this.playFootstep(speed > 7);
    }
  }

  playJump() {
    this.playTone(200, 0.15, 'sine', 0.1);
    this.playNoise(0.1, 400, 2, 0.08);
  }

  playLand(impactSpeed: number) {
    const gain = Math.min(0.3, Math.abs(impactSpeed) * 0.015);
    this.playNoise(0.12, 160, 1.2, gain);
    this.playTone(60, 0.1, 'sine', gain * 0.5);
  }

  playSlide() {
    this.playNoise(0.3, 350, 3, 0.12);
  }

  startWind() {
    const ctx = this.audioCtx;
    if (!ctx || !this.masterGain || this.windOsc) return;

    this.windOsc = ctx.createOscillator();
    this.windGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 600;
    filter.Q.value = 0.5;

    this.windOsc.type = 'sawtooth';
    this.windOsc.frequency.value = 80;
    this.windGain.gain.value = 0;
    this.windOsc.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    this.windOsc.start();
  }

  updateWind(speed: number) {
    if (!this.windGain || !this.audioCtx) return;
    const targetGain = speed > 6 ? Math.min(0.15, (speed - 6) * 0.03) : 0;
    this.windGain.gain.setTargetAtTime(targetGain, this.audioCtx.currentTime, 0.3);
  }

  stopWind() {
    if (!this.windOsc) return;
    this.windOsc.stop();
    this.windOsc = null;
    this.windGain = null;
  }

  playCheckpoint() {
    this.playTone(660, 0.1, 'sine', 0.15);
    setTimeout(() => this.playTone(880, 0.15, 'sine', 0.12), 80);
    setTimeout(() => this.playTone(1100, 0.2, 'sine', 0.1), 160);
  }

  playFinish() {
    this.playTone(660, 0.12, 'sine', 0.15);
    setTimeout(() => this.playTone(880, 0.12, 'sine', 0.15), 100);
    setTimeout(() => this.playTone(1100, 0.12, 'sine', 0.15), 200);
    setTimeout(() => this.playTone(1320, 0.4, 'sine', 0.2), 300);
  }

  playWallRun() {
    this.playNoise(0.15, 500, 2, 0.1);
  }

  playVault() {
    this.playTone(300, 0.1, 'sine', 0.08);
    this.playNoise(0.08, 300, 1.5, 0.08);
  }
}
