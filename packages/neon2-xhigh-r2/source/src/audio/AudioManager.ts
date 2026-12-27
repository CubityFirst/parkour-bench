import { SurfaceType } from '../world/CollisionWorld';

/**
 * Lightweight procedural Web Audio synthesizer for crisp movement & environment feedback.
 * Zero external audio assets required; gracefully handles autoplay policies.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Continuous loop nodes (wind rush, slide friction, zipline hum)
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private slideFilter: BiquadFilterNode | null = null;
  private zipGain: GainNode | null = null;
  private zipOsc: OscillatorNode | null = null;

  private muted = false;
  private volume = 0.75;
  private initialized = false;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Generate 2 seconds of reusable white/pink-ish noise buffer
      const length = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.22) * 0.75;
      }

      this.setupContinuousLoops();
      this.initialized = true;
    } catch {
      // Audio unavailable (e.g., strict sandboxed environment)
    }
  }

  private setupContinuousLoops(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    // 1. Sprint wind loop
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 520;
    this.windFilter.Q.value = 0.8;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSrc.start();

    // 2. Slide scrape loop
    const slideSrc = this.ctx.createBufferSource();
    slideSrc.buffer = this.noiseBuffer;
    slideSrc.loop = true;
    this.slideFilter = this.ctx.createBiquadFilter();
    this.slideFilter.type = 'bandpass';
    this.slideFilter.frequency.value = 1250;
    this.slideFilter.Q.value = 1.4;
    this.slideGain = this.ctx.createGain();
    this.slideGain.gain.value = 0;
    slideSrc.connect(this.slideFilter);
    this.slideFilter.connect(this.slideGain);
    this.slideGain.connect(this.masterGain);
    slideSrc.start();

    // 3. Zipline metallic pulley whine
    this.zipOsc = this.ctx.createOscillator();
    this.zipOsc.type = 'triangle';
    this.zipOsc.frequency.value = 340;
    const zipFilter = this.ctx.createBiquadFilter();
    zipFilter.type = 'bandpass';
    zipFilter.frequency.value = 920;
    zipFilter.Q.value = 2.0;
    this.zipGain = this.ctx.createGain();
    this.zipGain.gain.value = 0;
    this.zipOsc.connect(zipFilter);
    zipFilter.connect(this.zipGain);
    this.zipGain.connect(this.masterGain);
    this.zipOsc.start();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public updateContinuous(
    speed: number,
    isSliding: boolean,
    isZiplining: boolean,
    isActive: boolean
  ): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.slideGain || !this.zipGain || !this.zipOsc) {
      return;
    }
    const now = this.ctx.currentTime;

    if (!isActive) {
      this.windGain.gain.setTargetAtTime(0, now, 0.06);
      this.slideGain.gain.setTargetAtTime(0, now, 0.05);
      this.zipGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    // Smooth sprint/air wind rushing past ears above 9 m/s
    const windNorm = Math.max(0, Math.min(1, (speed - 8.5) / 11.0));
    this.windGain.gain.setTargetAtTime(windNorm * 0.14, now, 0.1);
    this.windFilter.frequency.setTargetAtTime(380 + windNorm * 900, now, 0.1);

    // Slide friction
    const slideLevel = isSliding ? Math.min(0.22, (speed / 12) * 0.2) : 0;
    this.slideGain.gain.setTargetAtTime(slideLevel, now, 0.04);
    if (this.slideFilter) {
      this.slideFilter.frequency.setTargetAtTime(900 + speed * 75, now, 0.05);
    }

    // Zipline trolley hum
    const zipLevel = isZiplining ? 0.12 : 0;
    this.zipGain.gain.setTargetAtTime(zipLevel, now, 0.04);
    this.zipOsc.frequency.setTargetAtTime(280 + speed * 14, now, 0.06);
  }

  public playFootstep(surface: SurfaceType, sprinting: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const pitchVar = 0.92 + Math.random() * 0.16;

    // Short filtered noise scuff
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = surface === 'metal' || surface === 'grate' ? 1650 : surface === 'red' ? 1200 : 880;
    filter.frequency.value = baseFreq * pitchVar;
    filter.Q.value = surface === 'metal' ? 2.4 : 1.1;

    const gain = this.ctx.createGain();
    const vol = sprinting ? 0.16 : 0.1;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.4, 0.09);

    // Subtle shoe-heel thud
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime((surface === 'metal' ? 170 : 125) * pitchVar, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.055);
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(sprinting ? 0.11 : 0.07, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playJump(isWallJump = false, isLaunchBoost = false): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isLaunchBoost ? 520 : 420, now);
    filter.frequency.exponentialRampToValueAtTime(isLaunchBoost ? 2200 : 1350, now + 0.16);
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(isLaunchBoost ? 0.24 : 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random(), 0.2);

    // Push-off thump
    const osc = this.ctx.createOscillator();
    osc.type = isLaunchBoost ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isWallJump ? 190 : isLaunchBoost ? 160 : 135, now);
    osc.frequency.exponentialRampToValueAtTime(isLaunchBoost ? 310 : 62, now + 0.11);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(isLaunchBoost ? 0.2 : 0.13, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playLand(impactSpeed: number, surface: SurfaceType): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const norm = Math.min(1, Math.max(0.15, (impactSpeed - 2.0) / 14.0));

    // Low sneaker/concrete impact thud
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115 - norm * 25, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.11);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.28 * norm, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);

    // Crisp scuff burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = surface === 'metal' ? 2400 : 1350;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.22 * norm, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(this.masterGain);
    src.start(now, Math.random(), 0.12);
  }

  public playVault(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Quick palm-plant & upward cloth swoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.exponentialRampToValueAtTime(1850, now + 0.14);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random(), 0.18);
  }

  public playCheckpoint(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880.0]; // Crisp D5 -> A5 architectural chime
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      const t = now + idx * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      const gain = this.ctx!.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playFinish(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Bright Cmaj9 celebratory chord cascade
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      const t = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      const gain = this.ctx!.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.78);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
