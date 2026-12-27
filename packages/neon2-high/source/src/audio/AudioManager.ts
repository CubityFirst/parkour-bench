import { SurfaceMaterial } from '../world/CollisionWorld';

/**
 * Lightweight procedural Web Audio synthesizer for movement feedback.
 * Requires zero external audio assets and gracefully no-ops if muted or blocked.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;

  // Continuous sound nodes (wind, slide scrape, zipline whirr)
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private zipGain: GainNode | null = null;
  private zipOsc: OscillatorNode | null = null;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled && this.ctx) {
      const now = this.ctx.currentTime;
      this.windGain?.gain.setTargetAtTime(0, now, 0.05);
      this.slideGain?.gain.setTargetAtTime(0, now, 0.04);
      this.zipGain?.gain.setTargetAtTime(0, now, 0.04);
    }
  }

  public unlock(): void {
    if (!this.enabled) return;
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.noiseBuffer = this.createNoiseBuffer(this.ctx, 2.0);
        this.setupContinuousLoops(this.ctx);
      } catch {
        this.ctx = null;
        return;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private setupContinuousLoops(ctx: AudioContext): void {
    if (!this.noiseBuffer) return;

    // 1. Dynamic speed wind rush
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 0.8;

    const windGain = ctx.createGain();
    windGain.gain.value = 0;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ctx.destination);
    windSrc.start();

    this.windFilter = windFilter;
    this.windGain = windGain;

    // 2. Slide friction scrape
    const slideSrc = ctx.createBufferSource();
    slideSrc.buffer = this.noiseBuffer;
    slideSrc.loop = true;

    const slideFilter = ctx.createBiquadFilter();
    slideFilter.type = 'bandpass';
    slideFilter.frequency.value = 920;
    slideFilter.Q.value = 1.2;

    const slideGain = ctx.createGain();
    slideGain.gain.value = 0;

    slideSrc.connect(slideFilter);
    slideFilter.connect(slideGain);
    slideGain.connect(ctx.destination);
    slideSrc.start();

    this.slideGain = slideGain;

    // 3. Zipline metallic pulley whirr
    const zipOsc = ctx.createOscillator();
    zipOsc.type = 'sawtooth';
    zipOsc.frequency.value = 180;

    const zipFilter = ctx.createBiquadFilter();
    zipFilter.type = 'bandpass';
    zipFilter.frequency.value = 1100;
    zipFilter.Q.value = 3.5;

    const zipGain = ctx.createGain();
    zipGain.gain.value = 0;

    zipOsc.connect(zipFilter);
    zipFilter.connect(zipGain);
    zipGain.connect(ctx.destination);
    zipOsc.start();

    this.zipOsc = zipOsc;
    this.zipGain = zipGain;
  }

  public updateContinuous(speed: number, isSliding: boolean, isZiplining: boolean): void {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Wind rises smoothly with speed
    const windNorm = Math.max(0, Math.min(1, (speed - 6.5) / 14.0));
    const targetWindGain = windNorm * windNorm * 0.14;
    const targetWindFreq = 260 + windNorm * 900;
    this.windGain?.gain.setTargetAtTime(targetWindGain, now, 0.08);
    this.windFilter?.frequency.setTargetAtTime(targetWindFreq, now, 0.08);

    // Slide scrape
    const slideTarget = isSliding ? Math.min(0.16, (speed / 12.0) * 0.16) : 0;
    this.slideGain?.gain.setTargetAtTime(slideTarget, now, 0.04);

    // Zipline trolley whirr
    if (isZiplining) {
      this.zipGain?.gain.setTargetAtTime(0.065, now, 0.05);
      this.zipOsc?.frequency.setTargetAtTime(160 + speed * 8.5, now, 0.08);
    } else {
      this.zipGain?.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  public silenceContinuous(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.windGain?.gain.setTargetAtTime(0, now, 0.04);
    this.slideGain?.gain.setTargetAtTime(0, now, 0.04);
    this.zipGain?.gain.setTargetAtTime(0, now, 0.04);
  }

  public playFootstep(surface: SurfaceMaterial, sprinting: boolean, wallRun: boolean): void {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Crisp noise tap
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = surface === 'metal' ? 1450 : wallRun ? 980 : 620;
    filter.frequency.value = baseFreq * (0.9 + Math.random() * 0.2);
    filter.Q.value = surface === 'metal' ? 3.2 : 1.4;

    const gain = this.ctx.createGain();
    const vol = (sprinting ? 0.12 : 0.075) * (wallRun ? 1.1 : 1.0);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, Math.random() * 1.5, 0.07);

    // Subtle low heel thump
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(surface === 'metal' ? 160 : 105, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.05);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(sprinting ? 0.09 : 0.05, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playJump(wallJump: boolean, rampBoost: boolean): void {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    const startFreq = wallJump ? 190 : rampBoost ? 220 : 140;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 2.1, now + 0.11);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);

    // Quick air push
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 500;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.06, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    src.start(now, Math.random(), 0.1);
  }

  public playLand(impact: number, surface: SurfaceMaterial): void {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const strength = Math.max(0.25, Math.min(1, impact));

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(surface === 'metal' ? 145 : 92, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.2 * strength, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = surface === 'metal' ? 1800 : 850;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.12 * strength, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    src.start(now, Math.random(), 0.12);
  }

  public playVault(): void {
    if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Glove palm slap + lift whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.14);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, Math.random(), 0.18);
  }

  public playMantle(): void {
    if (!this.ctx || !this.enabled) return;
    this.playVault();
  }

  public playCheckpoint(): void {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880.0]; // D5 -> A5 crisp architectural chime
    notes.forEach((freq, i) => {
      const t = now + i * 0.085;
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const gain = this.ctx!.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playFinish(): void {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const t = now + i * 0.09;
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const gain = this.ctx!.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
