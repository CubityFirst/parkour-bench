/**
 * All sound effects are synthesized at runtime with the Web Audio API --
 * no audio files are loaded. Each method builds a tiny oscillator/noise
 * graph, plays it, and lets it get garbage collected after it finishes.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windSource: { osc: OscillatorNode; gain: GainNode } | null = null;
  private footstepTimer = 0;

  private ensureContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.55;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  /** Must be called from a user gesture (e.g. clicking "Start") to unlock audio. */
  unlock() {
    this.ensureContext();
  }

  private noiseBuffer(duration: number): AudioBuffer {
    const ctx = this.ctx!;
    const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * duration)), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private envGain(peak: number, attack: number, release: number): GainNode {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + attack + release);
    return g;
  }

  footstep(speedRatio: number) {
    this.ensureContext();
    const ctx = this.ctx!;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(0.06);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 500 + speedRatio * 400;
    const gain = this.envGain(0.18 + speedRatio * 0.1, 0.002, 0.07);
    noise.connect(filter).connect(gain).connect(this.masterGain!);
    noise.start();
    noise.stop(ctx.currentTime + 0.1);
  }

  jump() {
    this.ensureContext();
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const gain = this.envGain(0.25, 0.005, 0.12);
    osc.frequency.setValueAtTime(260, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.1);
    osc.connect(gain).connect(this.masterGain!);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  }

  land(hard: boolean) {
    this.ensureContext();
    const ctx = this.ctx!;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(0.12);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = hard ? 900 : 500;
    const gain = this.envGain(hard ? 0.35 : 0.18, 0.002, 0.14);
    noise.connect(filter).connect(gain).connect(this.masterGain!);
    noise.start();
    noise.stop(ctx.currentTime + 0.18);
  }

  slide() {
    this.ensureContext();
    const ctx = this.ctx!;
    const noise = ctx.createBufferSource();
    noise.loop = true;
    noise.buffer = this.noiseBuffer(0.5);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1200;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    noise.connect(filter).connect(gain).connect(this.masterGain!);
    noise.start();
    noise.stop(ctx.currentTime + 0.65);
  }

  vault() {
    this.ensureContext();
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const gain = this.envGain(0.22, 0.01, 0.15);
    osc.frequency.setValueAtTime(180, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(320, ctx.currentTime + 0.18);
    osc.connect(gain).connect(this.masterGain!);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  }

  checkpoint() {
    this.ensureContext();
    const ctx = this.ctx!;
    [0, 0.09].forEach((delay, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const gain = this.envGain(0.2, 0.005, 0.2);
      osc.frequency.value = i === 0 ? 660 : 990;
      osc.connect(gain).connect(this.masterGain!);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.25);
    });
  }

  finish() {
    this.ensureContext();
    const ctx = this.ctx!;
    [0, 0.12, 0.24].forEach((delay, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const gain = this.envGain(0.25, 0.005, 0.3);
      osc.frequency.value = 523 + i * 130;
      osc.connect(gain).connect(this.masterGain!);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.35);
    });
  }

  setWind(active: boolean, intensity: number) {
    this.ensureContext();
    const ctx = this.ctx!;
    if (active && !this.windSource) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 90;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 400;
      osc.connect(filter).connect(gain).connect(this.masterGain!);
      osc.start();
      this.windSource = { osc, gain };
    }
    if (this.windSource) {
      const g = Math.max(0, Math.min(0.12, intensity * 0.12));
      this.windSource.gain.gain.linearRampToValueAtTime(g, ctx.currentTime + 0.1);
    }
    if (!active && this.windSource) {
      this.windSource.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
    }
  }

  /** Call every frame with current grounded/speed state to auto-trigger footsteps. */
  updateFootsteps(dt: number, grounded: boolean, speedRatio: number) {
    if (!grounded || speedRatio < 0.05) {
      this.footstepTimer = 0;
      return;
    }
    this.footstepTimer -= dt;
    if (this.footstepTimer <= 0) {
      this.footstep(speedRatio);
      this.footstepTimer = 0.45 - speedRatio * 0.22;
    }
  }
}
