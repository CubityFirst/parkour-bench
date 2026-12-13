/**
 * Lightweight procedural Web Audio synthesizer for movement feedback and UI cues.
 * Requires zero external audio downloads.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private enabled = true;
  private stepToggle = false;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled && this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    if (!enabled && this.slideGain && this.ctx) {
      this.slideGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public unlock(): void {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.noiseBuffer = this.createNoiseBuffer(this.ctx);
        this.setupContinuousLoops(this.ctx);
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private setupContinuousLoops(ctx: AudioContext): void {
    if (!this.noiseBuffer) return;

    // Sprint wind loop
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.4;

    const windGain = ctx.createGain();
    windGain.gain.value = 0;

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ctx.destination);
    windSrc.start();

    this.windFilter = windFilter;
    this.windGain = windGain;

    // Concrete slide friction loop
    const slideSrc = ctx.createBufferSource();
    slideSrc.buffer = this.noiseBuffer;
    slideSrc.loop = true;

    const slideFilter = ctx.createBiquadFilter();
    slideFilter.type = 'bandpass';
    slideFilter.frequency.value = 1150;
    slideFilter.Q.value = 0.85;

    const slideGain = ctx.createGain();
    slideGain.gain.value = 0;

    slideSrc.connect(slideFilter);
    slideFilter.connect(slideGain);
    slideGain.connect(ctx.destination);
    slideSrc.start();

    this.slideGain = slideGain;
  }

  public updateContinuous(speed: number, isSliding: boolean, isPlaying: boolean): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.slideGain) return;
    const now = this.ctx.currentTime;

    if (!this.enabled || !isPlaying) {
      this.windGain.gain.setTargetAtTime(0, now, 0.08);
      this.slideGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    // Wind rises smoothly above 7.5 m/s
    const windRatio = Math.max(0, Math.min(1, (speed - 7.0) / 7.0));
    this.windGain.gain.setTargetAtTime(windRatio * 0.075, now, 0.12);
    this.windFilter.frequency.setTargetAtTime(280 + windRatio * 620, now, 0.12);

    // Slide concrete scrape
    const targetSlideGain = isSliding ? Math.min(0.11, (speed / 12) * 0.11) : 0;
    this.slideGain.gain.setTargetAtTime(targetSlideGain, now, 0.04);
  }

  public playFootstep(isWallRun = false): void {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    this.stepToggle = !this.stepToggle;

    // Crisp sneaker tap
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = (isWallRun ? 950 : 620) + (this.stepToggle ? 90 : -70);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(isWallRun ? 0.09 : 0.075, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.07);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, Math.random() * 1.5, 0.08);

    // Subtle low concrete thump
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isWallRun ? 155 : 115, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.055);
    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.055, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playJump(isWallJump = false): void {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(isWallJump ? 650 : 420, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.12);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, Math.random(), 0.15);

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isWallJump ? 190 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(isWallJump ? 340 : 240, now + 0.09);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.045, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(og);
    og.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playLanding(impactSpeed: number): void {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const intensity = Math.max(0.25, Math.min(1.0, impactSpeed / 14));

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(105 + intensity * 35, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.11);

    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.14 * intensity, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(og);
    og.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 780;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.09 * intensity, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(this.ctx.destination);
    src.start(now, Math.random(), 0.11);
  }

  public playVault(): void {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.16);
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, Math.random(), 0.2);
  }

  public playCheckpoint(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880.0]; // D5 -> A5 crisp glass chime

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.085;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.085, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.32);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  }

  public playFinish(): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6 uplifting finish chord

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.08;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.72);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.75);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
