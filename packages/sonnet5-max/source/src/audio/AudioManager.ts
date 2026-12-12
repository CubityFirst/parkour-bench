/** Procedural Web Audio sound effects — no audio assets are loaded from disk. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private strideDistance = 0;

  ensureContext(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);
    this.noiseBuffer = this.createNoiseBuffer();
    this.setupWind();
  }

  private createNoiseBuffer(): AudioBuffer {
    const ctx = this.ctx!;
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private setupWind(): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer!;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.5;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master!);
    src.start();
    this.windGain = gain;
  }

  /** Continuous per-frame audio: footstep cadence and sprint wind, driven by movement state. */
  updateMovementAudio(dt: number, grounded: boolean, speed: number, state: string): void {
    if (!this.ctx) return;

    const windTarget = Math.max(0, Math.min(1, (speed - 7) / 6)) * 0.16;
    this.windGain?.gain.setTargetAtTime(windTarget, this.ctx.currentTime, 0.15);

    if (grounded && speed > 1 && state !== 'slide') {
      this.strideDistance += speed * dt;
      const strideLength = 2.3;
      if (this.strideDistance >= strideLength) {
        this.strideDistance -= strideLength;
        this.playFootstep();
      }
    } else {
      this.strideDistance = 0;
    }
  }

  playJump(): void {
    this.blip(480, 820, 0.1, 'sine', 0.2);
  }

  playLand(): void {
    this.thud();
  }

  playCheckpoint(): void {
    this.chime([660, 880, 1100], 0.08);
  }

  playFinish(): void {
    this.chime([523, 659, 784, 1046], 0.13);
  }

  playFootstep(): void {
    this.noiseBurst(0.045, 1700, 0.1);
  }

  playSlideStart(): void {
    this.noiseBurst(0.3, 2000, 0.14);
  }

  playVault(): void {
    this.blip(300, 420, 0.12, 'triangle', 0.16);
  }

  private blip(freqStart: number, freqEnd: number, duration: number, type: OscillatorType, volume: number): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), ctx.currentTime + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain).connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  private thud(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.12);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain).connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  }

  private chime(freqs: number[], gapSeconds: number): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const master = this.master;
    freqs.forEach((f, i) => {
      const start = ctx.currentTime + i * gapSeconds;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.22, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);
      osc.connect(gain).connect(master);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  private noiseBurst(duration: number, filterFreq: number, volume: number): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    src.stop(ctx.currentTime + duration + 0.02);
  }

  dispose(): void {
    this.ctx?.close();
  }
}
