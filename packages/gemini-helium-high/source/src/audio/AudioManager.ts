/**
 * Lightweight Web Audio API procedural sound effects synthesizer.
 * Zero external audio downloads required!
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  private slideGain: GainNode | null = null;
  private slideFilter: BiquadFilterNode | null = null;

  private zipGain: GainNode | null = null;
  private zipOsc: OscillatorNode | null = null;

  private volume = 0.65;
  private unlocked = false;

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Shared white noise buffer for wind, footsteps, slide
      const sampleRate = this.ctx.sampleRate;
      const len = sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Continuous sprint wind loop
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 320;
      this.windFilter.Q.value = 0.85;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSrc.start();

      // Continuous concrete slide scrape loop
      const slideSrc = this.ctx.createBufferSource();
      slideSrc.buffer = this.noiseBuffer;
      slideSrc.loop = true;
      this.slideFilter = this.ctx.createBiquadFilter();
      this.slideFilter.type = 'bandpass';
      this.slideFilter.frequency.value = 880;
      this.slideFilter.Q.value = 1.6;
      this.slideGain = this.ctx.createGain();
      this.slideGain.gain.value = 0;
      slideSrc.connect(this.slideFilter);
      this.slideFilter.connect(this.slideGain);
      this.slideGain.connect(this.masterGain);
      slideSrc.start();

      // Continuous zipline metallic pulley hum
      this.zipOsc = this.ctx.createOscillator();
      this.zipOsc.type = 'sawtooth';
      this.zipOsc.frequency.value = 140;
      const zipFilter = this.ctx.createBiquadFilter();
      zipFilter.type = 'bandpass';
      zipFilter.frequency.value = 540;
      zipFilter.Q.value = 2.4;
      this.zipGain = this.ctx.createGain();
      this.zipGain.gain.value = 0;
      this.zipOsc.connect(zipFilter);
      zipFilter.connect(this.zipGain);
      this.zipGain.connect(this.masterGain);
      this.zipOsc.start();

      this.unlocked = true;
    } catch {
      // Audio unavailable (e.g., strict autoplay or headless)
    }
  }

  public playFootstep(sprinting: boolean, isWall = false): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = (isWall ? 520 : 280) + Math.random() * 140;
    filter.Q.value = isWall ? 1.8 : 1.1;

    const gain = this.ctx.createGain();
    const peak = sprinting ? 0.14 : 0.085;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.2, 0.09);
  }

  public playJump(wallJump = false): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    const startF = wallJump ? 185 : 130;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(startF * 1.9, now + 0.09);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playLand(impactSpeed: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const strength = Math.min(1, impactSpeed / 14);

    // Low concrete thud
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95 + strength * 25, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24 * strength + 0.05, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);

    // Grit scuff
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = 600 + strength * 400;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.09 * strength, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now, Math.random(), 0.1);
  }

  public playSlideStart(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.12);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playVault(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(420, now);
    f.frequency.exponentialRampToValueAtTime(1100, now + 0.12);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    src.start(now, 0.2, 0.18);
  }

  public playCheckpoint(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      const t = now + i * 0.065;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  public playFinish(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      const t = now + i * 0.08;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  public updateWind(speed: number): void {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const t = Math.max(0, Math.min(1, (speed - 5.5) / 14.0));
    this.windGain.gain.setTargetAtTime(t * 0.14, this.ctx.currentTime, 0.08);
    this.windFilter.frequency.setTargetAtTime(280 + t * 880, this.ctx.currentTime, 0.08);
  }

  public updateSlide(active: boolean, speed: number): void {
    if (!this.ctx || !this.slideGain || !this.slideFilter) return;
    const vol = active ? Math.min(0.2, 0.04 + (speed / 14) * 0.16) : 0;
    this.slideGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.04);
    this.slideFilter.frequency.setTargetAtTime(650 + speed * 45, this.ctx.currentTime, 0.05);
  }

  public updateZipline(active: boolean, speed: number): void {
    if (!this.ctx || !this.zipGain || !this.zipOsc) return;
    this.zipGain.gain.setTargetAtTime(active ? 0.11 : 0, this.ctx.currentTime, 0.05);
    this.zipOsc.frequency.setTargetAtTime(110 + speed * 9, this.ctx.currentTime, 0.06);
  }

  public silenceLoops(): void {
    if (!this.ctx) return;
    if (this.windGain) this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    if (this.slideGain) this.slideGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    if (this.zipGain) this.zipGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
