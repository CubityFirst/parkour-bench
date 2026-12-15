function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * All game audio is synthesized live with the Web Audio API: no audio files are loaded.
 * Context creation is deferred until the first user gesture (pressing Start).
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private scrapeGain: GainNode | null = null;
  private loopsStarted = false;

  unlock(): void {
    if (!this.ctx) {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      this.createNoiseBuffer();
      this.createLoops();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const length = Math.floor(this.ctx.sampleRate * 2);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
  }

  private createLoops(): void {
    if (!this.ctx || !this.master || !this.noiseBuffer || this.loopsStarted) return;
    const ctx = this.ctx;

    // Wind rush while sprinting
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 480;
    this.windFilter.Q.value = 0.6;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(this.windFilter).connect(this.windGain).connect(this.master);
    windSrc.start();

    // Sliding friction hiss
    const slideSrc = ctx.createBufferSource();
    slideSrc.buffer = this.noiseBuffer;
    slideSrc.loop = true;
    const slideFilter = ctx.createBiquadFilter();
    slideFilter.type = 'bandpass';
    slideFilter.frequency.value = 850;
    slideFilter.Q.value = 0.85;
    this.slideGain = ctx.createGain();
    this.slideGain.gain.value = 0;
    slideSrc.connect(slideFilter).connect(this.slideGain).connect(this.master);
    slideSrc.start();

    // Wall-run scrape
    const scrapeSrc = ctx.createBufferSource();
    scrapeSrc.buffer = this.noiseBuffer;
    scrapeSrc.loop = true;
    const scrapeFilter = ctx.createBiquadFilter();
    scrapeFilter.type = 'bandpass';
    scrapeFilter.frequency.value = 1500;
    scrapeFilter.Q.value = 2.2;
    this.scrapeGain = ctx.createGain();
    this.scrapeGain.gain.value = 0;
    scrapeSrc.connect(scrapeFilter).connect(this.scrapeGain).connect(this.master);
    scrapeSrc.start();

    this.loopsStarted = true;
  }

  /**
   * Updates the continuous wind/slide/scrape beds. Call every frame while playing.
   */
  updateMovement(speedNorm: number, sliding: boolean, wallRunning: boolean, playing: boolean): void {
    if (!this.ctx || !this.windGain || !this.slideGain || !this.scrapeGain || !this.windFilter) return;
    const t = this.ctx.currentTime;
    const windTarget = playing ? clamp((speedNorm - 0.42) / 0.58, 0, 1) * 0.27 + (wallRunning ? 0.06 : 0) : 0;
    this.windGain.gain.setTargetAtTime(windTarget, t, 0.1);
    this.windFilter.frequency.setTargetAtTime(420 + speedNorm * 560 + (wallRunning ? 220 : 0), t, 0.16);
    this.slideGain.gain.setTargetAtTime(playing && sliding ? 0.3 : 0, t, 0.055);
    this.scrapeGain.gain.setTargetAtTime(playing && wallRunning ? 0.24 : 0, t, 0.06);
  }

  stopLoops(): void {
    if (!this.ctx || !this.windGain || !this.slideGain || !this.scrapeGain) return;
    const t = this.ctx.currentTime;
    this.windGain.gain.setTargetAtTime(0, t, 0.04);
    this.slideGain.gain.setTargetAtTime(0, t, 0.03);
    this.scrapeGain.gain.setTargetAtTime(0, t, 0.03);
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    gainLevel: number,
    type: OscillatorType = 'sine',
    delay = 0,
    attack = 0.006,
  ): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainLevel, t0 + Math.min(attack, duration * 0.5));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  private noise(
    duration: number,
    gainLevel: number,
    filterType: BiquadFilterType,
    freq: number,
    endFreq = freq,
    q = 0.8,
    delay = 0,
    attack = 0.008,
  ): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(30, freq), t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + duration);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainLevel, t0 + Math.min(attack, duration * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0, Math.random() * 1.2);
    src.stop(t0 + duration + 0.03);
  }

  playFootstep(intensity: number): void {
    const i = clamp(intensity, 0, 1.2);
    const pitch = 700 + Math.random() * 260 + i * 220;
    this.noise(0.05 + i * 0.02, 0.1 + i * 0.1, 'bandpass', pitch, pitch * 0.75, 0.9);
    this.tone(82 + Math.random() * 12, 48, 0.07, 0.11 + i * 0.07, 'sine', 0, 0.004);
  }

  playJump(): void {
    this.noise(0.13, 0.13, 'highpass', 520, 900, 0.7);
    this.tone(210, 460, 0.14, 0.11, 'triangle');
  }

  playLand(impact: number): void {
    const s = clamp(impact / 15, 0, 1.2);
    this.tone(105, 46, 0.17, 0.18 + s * 0.16, 'sine', 0, 0.004);
    this.noise(0.14 + s * 0.06, 0.12 + s * 0.15, 'lowpass', 420, 180, 0.7);
  }

  playWallJump(): void {
    this.tone(280, 600, 0.15, 0.13, 'triangle');
    this.noise(0.16, 0.16, 'bandpass', 1200, 1700, 0.9);
  }

  playWallRunStart(): void {
    this.noise(0.16, 0.18, 'bandpass', 1700, 1200, 1.2);
    this.tone(150, 210, 0.1, 0.06, 'triangle');
  }

  playVault(): void {
    this.noise(0.22, 0.16, 'bandpass', 650, 1250, 0.8);
    this.tone(150, 235, 0.12, 0.07, 'sine');
  }

  playMantle(): void {
    this.noise(0.17, 0.11, 'bandpass', 520, 760, 0.8);
    this.tone(170, 260, 0.11, 0.06, 'triangle');
  }

  playSlideStart(): void {
    this.noise(0.32, 0.24, 'bandpass', 980, 520, 0.85);
    this.tone(110, 66, 0.22, 0.12, 'sine', 0, 0.004);
  }

  playCheckpoint(): void {
    const notes = [659.25, 880, 1318.5];
    notes.forEach((freq, i) => {
      this.tone(freq, freq * 1.01, 0.42, 0.15, 'sine', i * 0.085, 0.01);
      this.tone(freq * 2, freq * 2, 0.22, 0.035, 'triangle', i * 0.085, 0.01);
    });
    this.noise(0.35, 0.05, 'highpass', 3200, 4200, 0.8, 0.05, 0.08);
  }

  playRespawn(): void {
    this.noise(0.35, 0.12, 'bandpass', 760, 280, 0.7);
    this.tone(340, 165, 0.3, 0.08, 'sine');
  }

  playFinish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const delay = [0, 0.11, 0.22, 0.34, 0.52][i];
      const dur = i === notes.length - 1 ? 0.9 : 0.45;
      this.tone(freq, freq, dur, 0.15, 'triangle', delay, 0.008);
      this.tone(freq / 2, freq / 2, dur, 0.06, 'sine', delay, 0.01);
    });
    // Warm sustained chord underneath
    for (const freq of [261.63, 392.0, 523.25]) {
      this.tone(freq, freq, 1.5, 0.06, 'sine', 0.25, 0.25);
    }
    this.noise(0.8, 0.055, 'highpass', 3600, 5200, 0.8, 0.4, 0.2);
  }

  playUiClick(): void {
    this.tone(720, 920, 0.055, 0.055, 'triangle', 0, 0.003);
  }
}
