// Procedural audio using Web Audio. No external samples — every sound is
// synthesized from oscillators and noise buffers at startup.

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  // The context must be created after a user gesture. Start() is invoked
  // from the menu's Start Game click.
  start(): void {
    if (this.ctx) return;
    const Ctor = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor() as AudioContext;
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.6;
    this.master.connect(ctx.destination);

    this.noiseBuffer = this.makeNoiseBuffer(1.2);
    this.prepareWindLoop();
  }

  setMuted(v: boolean): void { this.muted = v; }
  setMasterVolume(v: number): void { if (this.master) this.master.gain.value = v; }

  playFootstep(gain = 0.3): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.makeNoiseBuffer(0.08);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 1400 + Math.random() * 600;
    src.connect(filt).connect(g).connect(this.master);
    src.start(now);
    src.stop(now + 0.1);
  }

  playJump(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(180, now);
    o.frequency.exponentialRampToValueAtTime(90, now + 0.12);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.25, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    o.connect(g).connect(this.master);
    o.start(now);
    o.stop(now + 0.2);

    // Breath puff layer.
    const buf = this.makeNoiseBuffer(0.15);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.0001, now);
    bg.gain.exponentialRampToValueAtTime(0.15, now + 0.02);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    const bpf = this.ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.value = 900;
    bpf.Q.value = 0.8;
    src.connect(bpf).connect(bg).connect(this.master);
    src.start(now);
    src.stop(now + 0.2);
  }

  playLand(intensity: number): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.makeNoiseBuffer(0.25);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    const peak = 0.3 + intensity * 0.4;
    g.gain.setValueAtTime(peak, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 500 + intensity * 400;
    src.connect(lpf).connect(g).connect(this.master);
    src.start(now);
    src.stop(now + 0.35);

    // Thump.
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(55, now);
    o.frequency.exponentialRampToValueAtTime(30, now + 0.15);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.4 * intensity, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    o.connect(og).connect(this.master);
    o.start(now);
    o.stop(now + 0.3);
  }

  playSlideStart(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.makeNoiseBuffer(0.45);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.35, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    const hpf = this.ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 400;
    src.connect(hpf).connect(g).connect(this.master);
    src.start(now);
    src.stop(now + 0.5);
  }

  playWallStart(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(320, now);
    o.frequency.exponentialRampToValueAtTime(220, now + 0.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    o.connect(g).connect(this.master);
    o.start(now);
    o.stop(now + 0.3);
  }

  playWallEnd(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.makeNoiseBuffer(0.1);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.15, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    src.connect(g).connect(this.master);
    src.start(now);
    src.stop(now + 0.15);
  }

  playCheckpoint(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const o = this.ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = i === 0 ? 620 : 930;
      const g = this.ctx.createGain();
      const t0 = now + i * 0.08;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.2, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.connect(g).connect(this.master);
      o.start(t0);
      o.stop(t0 + 0.25);
    }
  }

  playFinish(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const o = this.ctx!.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      const g = this.ctx!.createGain();
      const t0 = now + i * 0.1;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
      o.connect(g).connect(this.master!);
      o.start(t0);
      o.stop(t0 + 0.5);
    });
  }

  setWind(level: number): void {
    if (!this.windGain) return;
    const now = this.ctx!.currentTime;
    this.windGain.gain.setTargetAtTime(this.muted ? 0 : level * 0.18, now, 0.15);
  }

  private prepareWindLoop(): void {
    if (!this.ctx || !this.master) return;
    const buf = this.makeNoiseBuffer(2.0);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 450;
    filt.Q.value = 0.35;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    src.connect(filt).connect(g).connect(this.master);
    src.start();
    this.windSource = src;
    this.windGain = g;
  }

  private makeNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const frames = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }
}
