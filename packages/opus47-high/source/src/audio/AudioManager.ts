// Lightweight procedural sound effects via Web Audio API.
// No external assets — everything is synthesized.

type Ctx = AudioContext & { resume: () => Promise<void> };

export class AudioManager {
  private ctx: Ctx | null = null;
  private masterGain: GainNode | null = null;
  private slideSource: { osc: OscillatorNode; gain: GainNode; noise: AudioBufferSourceNode } | null = null;
  private windGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private footstepAccum = 0;

  async ensure() {
    if (this.ctx) return this.ctx;
    const AC = (window.AudioContext || (window as any).webkitAudioContext);
    this.ctx = new AC() as Ctx;
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.55;
    this.masterGain.connect(this.ctx.destination);
    await this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private noiseBuffer(dur = 1.0): AudioBuffer {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  async footstep(speed: number) {
    const ctx = await this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(0.1);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 220 + Math.random() * 120;
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    const vol = Math.min(0.12, 0.05 + speed * 0.01);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    noise.connect(bp).connect(g).connect(this.masterGain!);
    noise.start(now);
    noise.stop(now + 0.14);
  }

  async jump() {
    const ctx = await this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g).connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  async land(force: number) {
    const ctx = await this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(0.25);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 180 + force * 20;
    const g = ctx.createGain();
    const vol = Math.min(0.28, 0.1 + force * 0.015);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    noise.connect(lp).connect(g).connect(this.masterGain!);
    noise.start(now);
    noise.stop(now + 0.32);
  }

  async checkpoint() {
    const ctx = await this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 783.99];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freqs[i];
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.18, now + i * 0.08 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.4);
      osc.connect(g).connect(this.masterGain!);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.42);
    }
  }

  async finish() {
    const ctx = await this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freqs[i];
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + i * 0.1);
      g.gain.exponentialRampToValueAtTime(0.22, now + i * 0.1 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.1 + 0.6);
      osc.connect(g).connect(this.masterGain!);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.62);
    }
  }

  async startSliding() {
    const ctx = await this.ensure();
    if (!ctx || this.slideSource) return;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(1.5);
    noise.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1200;
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.1);
    noise.connect(bp).connect(g).connect(this.masterGain!);
    noise.start();
    const osc = ctx.createOscillator();
    osc.frequency.value = 80;
    this.slideSource = { osc, gain: g, noise };
  }

  async stopSliding() {
    if (!this.slideSource || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.slideSource.gain.gain.cancelScheduledValues(now);
    this.slideSource.gain.gain.setValueAtTime(this.slideSource.gain.gain.value, now);
    this.slideSource.gain.gain.linearRampToValueAtTime(0, now + 0.12);
    const src = this.slideSource.noise;
    setTimeout(() => src.stop(), 140);
    this.slideSource = null;
  }

  async setWindLevel(level01: number) {
    const ctx = await this.ensure();
    if (!ctx) return;
    if (!this.windSource || !this.windGain) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer(2.0);
      noise.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.value = 800;
      const g = ctx.createGain();
      g.gain.value = 0;
      noise.connect(bp).connect(g).connect(this.masterGain!);
      noise.start();
      this.windSource = noise;
      this.windGain = g;
    }
    this.windGain.gain.setTargetAtTime(Math.min(0.14, level01 * 0.14), ctx.currentTime, 0.2);
  }

  tickFootsteps(dt: number, speed: number, grounded: boolean) {
    if (!grounded || speed < 2) {
      this.footstepAccum = 0;
      return;
    }
    const period = Math.max(0.28, 0.6 - speed * 0.022);
    this.footstepAccum += dt;
    if (this.footstepAccum >= period) {
      this.footstepAccum = 0;
      this.footstep(speed);
    }
  }
}
