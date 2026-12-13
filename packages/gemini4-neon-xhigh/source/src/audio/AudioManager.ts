/**
 * Zero-asset procedural Web Audio synthesizer for crisp Mirror's Edge-inspired
 * movement foley: footsteps, jumps, landings, slide scrapes, sprint wind,
 * vaults, zipline hum, checkpoint chimes, and finish fanfare.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Continuous modulated nodes (sprint wind, slide friction, zipline hum)
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private slideFilter: BiquadFilterNode | null = null;
  private zipGain: GainNode | null = null;
  private zipOsc: OscillatorNode | null = null;

  private muted = false;
  private initialized = false;

  constructor(muted = false) {
    this.muted = muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.03);
    }
  }

  /**
   * Unlocks/initializes Web Audio cleanly after a user gesture.
   */
  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.initialized) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.72;
        this.masterGain.connect(this.ctx.destination);

        this.noiseBuffer = this.createNoiseBuffer(this.ctx, 2.0);
        this.setupContinuousLoops(this.ctx);
        this.initialized = true;
      } catch {
        this.ctx = null;
        return;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay rejection in non-gesture environments.
      });
    }
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private setupContinuousLoops(ctx: AudioContext): void {
    if (!this.noiseBuffer || !this.masterGain) return;

    // 1. High-altitude sprint wind loop
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 380;
    this.windFilter.Q.value = 0.85;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSrc.start();

    // 2. Concrete slide friction scrape loop
    const slideSrc = ctx.createBufferSource();
    slideSrc.buffer = this.noiseBuffer;
    slideSrc.loop = true;
    this.slideFilter = ctx.createBiquadFilter();
    this.slideFilter.type = 'bandpass';
    this.slideFilter.frequency.value = 1150;
    this.slideFilter.Q.value = 1.4;
    this.slideGain = ctx.createGain();
    this.slideGain.gain.value = 0;
    slideSrc.connect(this.slideFilter);
    this.slideFilter.connect(this.slideGain);
    this.slideGain.connect(this.masterGain);
    slideSrc.start();

    // 3. Zipline metallic cable trolley hum
    this.zipOsc = ctx.createOscillator();
    this.zipOsc.type = 'triangle';
    this.zipOsc.frequency.value = 340;
    const zipFilter = ctx.createBiquadFilter();
    zipFilter.type = 'bandpass';
    zipFilter.frequency.value = 680;
    zipFilter.Q.value = 2.5;
    this.zipGain = ctx.createGain();
    this.zipGain.gain.value = 0;
    this.zipOsc.connect(zipFilter);
    zipFilter.connect(this.zipGain);
    this.zipGain.connect(this.masterGain);
    this.zipOsc.start();
  }

  /**
   * Modulates continuous wind, slide friction, and zipline sounds smoothly every frame.
   */
  public updateContinuous(
    speed: number,
    isSliding: boolean,
    isZiplining: boolean,
    active: boolean
  ): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.slideGain || !this.slideFilter || !this.zipGain || !this.zipOsc) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active) {
      this.windGain.gain.setTargetAtTime(0, now, 0.06);
      this.slideGain.gain.setTargetAtTime(0, now, 0.05);
      this.zipGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    // Wind swells gently once sprinting above 6.5 m/s or ziplining
    const windRatio = Math.max(0, Math.min(1, (speed - 6.2) / 11.0));
    const targetWind = isZiplining ? 0.24 : windRatio * 0.16;
    this.windGain.gain.setTargetAtTime(targetWind, now, 0.08);
    this.windFilter.frequency.setTargetAtTime(300 + windRatio * 720, now, 0.08);

    // Concrete slide scrape modulated by horizontal speed
    const slideRatio = isSliding ? Math.max(0, Math.min(1, speed / 10.0)) : 0;
    this.slideGain.gain.setTargetAtTime(slideRatio * 0.18, now, 0.04);
    this.slideFilter.frequency.setTargetAtTime(850 + slideRatio * 900, now, 0.05);

    // Zipline trolley hum
    this.zipGain.gain.setTargetAtTime(isZiplining ? 0.09 : 0, now, 0.04);
    this.zipOsc.frequency.setTargetAtTime(isZiplining ? 390 + speed * 8 : 300, now, 0.06);
  }

  public playFootstep(speed: number, isWallRun: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const pitchVar = 0.92 + Math.random() * 0.16;
    const intensity = Math.min(1, Math.max(0.35, speed / 11.0));

    // Short concrete sneaker tap (filtered noise)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = (isWallRun ? 1350 : 950) * pitchVar;
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14 * intensity, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.4, 0.08);

    // Subtle low concrete heel thump
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime((isWallRun ? 145 : 112) * pitchVar, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.055);
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.11 * intensity, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playJump(isBoosted = false): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    // Crisp upward sneaker push-off + cloth air lift
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isBoosted ? 550 : 420, now);
    filter.frequency.exponentialRampToValueAtTime(isBoosted ? 1600 : 1150, now + 0.14);
    filter.Q.value = 1.1;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(isBoosted ? 0.2 : 0.13, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random(), 0.18);

    if (isBoosted) {
      // Springboard flex resonance
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.12);
      const og = this.ctx.createGain();
      og.gain.setValueAtTime(0.12, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(og);
      og.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  }

  public playLand(fallSpeed: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const severity = Math.min(1.0, Math.max(0.25, (fallSpeed - 3.0) / 13.0));

    // Low rooftop concrete impact
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115 + severity * 30, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.11);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.26 * severity, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);

    // Subtle shoe scuff burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.16 * severity, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(this.masterGain);
    src.start(now, Math.random(), 0.11);
  }

  public playVaultOrMantle(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    // Glove palm plant slap + athletic swing whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.16);
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random(), 0.2);
  }

  public playCheckpoint(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 987.77]; // Crisp E5 -> B5 futuristic chime
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + idx * 0.085;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  public playRespawn(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.18);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playLevelComplete(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Clean Mirror's Edge minimalist synth chord arpeggio (C5 - E5 - G5 - B5 - C6)
    const freqs = [523.25, 659.25, 783.99, 987.77, 1046.5];
    freqs.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.08;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.14, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.75);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.initialized = false;
  }
}
