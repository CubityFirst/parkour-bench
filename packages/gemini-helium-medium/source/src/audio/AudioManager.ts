/**
 * Lightweight procedural Web Audio synthesizer for movement feedback:
 * footsteps, jump, landing thud, slide friction noise, sprint wind,
 * checkpoint chime, and finish fanfare.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private slideGain: GainNode | null = null;
  private slideFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.setupContinuousLoops(this.ctx);
    } catch {
      this.ctx = null;
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.5;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private setupContinuousLoops(ctx: AudioContext): void {
    if (!this.noiseBuffer) return;

    // Slide loop
    const slideSrc = ctx.createBufferSource();
    slideSrc.buffer = this.noiseBuffer;
    slideSrc.loop = true;
    const slideFilter = ctx.createBiquadFilter();
    slideFilter.type = 'bandpass';
    slideFilter.frequency.value = 950;
    slideFilter.Q.value = 1.4;
    const slideGain = ctx.createGain();
    slideGain.gain.value = 0;
    slideSrc.connect(slideFilter).connect(slideGain).connect(ctx.destination);
    slideSrc.start();
    this.slideFilter = slideFilter;
    this.slideGain = slideGain;

    // Sprint wind loop
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 420;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter).connect(windGain).connect(ctx.destination);
    windSrc.start();
    this.windFilter = windFilter;
    this.windGain = windGain;
  }

  playFootstep(intensity: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 260 + Math.random() * 140;
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    const peak = 0.045 * Math.min(1.2, Math.max(0.35, intensity));
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now, Math.random() * 0.5, 0.08);
  }

  playJump(pitch = 1.0): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(320 * pitch, now + 0.11);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playLanding(intensity: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    // Low thump
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.11 * intensity, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(oscGain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);

    // Concrete scuff
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.07 * intensity, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter).connect(nGain).connect(ctx.destination);
    src.start(now, Math.random() * 0.4, 0.1);
  }

  updateSlide(active: boolean): void {
    if (!this.ctx || !this.slideGain || !this.slideFilter) return;
    const target = active && this.ctx.state === 'running' ? 0.065 : 0;
    this.slideGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    if (active) {
      this.slideFilter.frequency.setTargetAtTime(880 + Math.random() * 180, this.ctx.currentTime, 0.05);
    }
  }

  updateWind(speed: number, sprintSpeed: number): void {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const ratio = Math.max(0, Math.min(1.2, (speed - 5.5) / sprintSpeed));
    const target = this.ctx.state === 'running' ? ratio * 0.05 : 0;
    this.windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    this.windFilter.frequency.setTargetAtTime(340 + ratio * 620, this.ctx.currentTime, 0.08);
  }

  playCheckpoint(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.08, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.34);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.36);
    });
  }

  playFinish(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + i * 0.09);
      gain.gain.linearRampToValueAtTime(0.085, now + i * 0.09 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.65);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.68);
    });
  }

  dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
