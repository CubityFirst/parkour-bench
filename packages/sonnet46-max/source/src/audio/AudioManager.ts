export class AudioManager {
  private ctx: AudioContext | null = null;
  private stepInterval = 0;
  private stepTimer = 0;
  private enabled = true;

  private getCtx(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    return this.ctx;
  }

  private playTone(freq: number, type: OscillatorType, duration: number, gain = 0.15, decay = true) {
    if (!this.enabled) return;
    try {
      const ctx = this.getCtx();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gainNode.gain.setValueAtTime(gain, ctx.currentTime);
      if (decay) gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
    } catch {}
  }

  private playNoise(duration: number, gain = 0.08, hipass = 2000) {
    if (!this.enabled) return;
    try {
      const ctx = this.getCtx();
      const bufferSize = ctx.sampleRate * duration;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = hipass;
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(gain, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      source.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start();
    } catch {}
  }

  footstep(running: boolean) {
    this.playNoise(0.06, running ? 0.12 : 0.07, 800);
  }

  jump() {
    this.playTone(220, 'sine', 0.15, 0.2);
    this.playTone(300, 'sine', 0.1, 0.1);
  }

  land(hard: boolean) {
    this.playNoise(0.1, hard ? 0.2 : 0.12, 400);
    if (hard) this.playTone(80, 'sine', 0.15, 0.3);
  }

  slide() {
    this.playNoise(0.3, 0.08, 1500);
  }

  wallRun() {
    this.playNoise(0.2, 0.06, 2000);
  }

  checkpoint() {
    this.playTone(660, 'sine', 0.1, 0.3);
    setTimeout(() => this.playTone(880, 'sine', 0.15, 0.3), 100);
  }

  finish() {
    [0, 100, 200, 350].forEach((delay, i) => {
      const freqs = [440, 550, 660, 880];
      setTimeout(() => this.playTone(freqs[i], 'sine', 0.3, 0.4), delay);
    });
  }

  wind(speed: number) {
    if (speed < 6) return;
    this.playNoise(0.05, Math.min(0.04, (speed - 6) * 0.003), 4000);
  }

  updateFootsteps(dt: number, grounded: boolean, speed: number) {
    if (!grounded || speed < 1) { this.stepTimer = 0; return; }
    const interval = speed > 7 ? 0.28 : 0.42;
    this.stepTimer += dt;
    if (this.stepTimer >= interval) {
      this.stepTimer -= interval;
      this.footstep(speed > 7);
    }
  }
}
