/**
 * Lightweight procedural sound built with the Web Audio API. Nothing is downloaded. The
 * context is created on the first user gesture, which browsers require.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;

  init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
    this.master = master;

    // A two-second white-noise buffer, shared by every noise effect.
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = buffer;

    // Continuous wind bed, louder with speed.
    const windSource = ctx.createBufferSource();
    windSource.buffer = buffer;
    windSource.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 500;
    windFilter.Q.value = 0.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSource.connect(windFilter).connect(windGain).connect(master);
    windSource.start();
    this.windFilter = windFilter;
    this.windGain = windGain;

    // Continuous slide scrape, on only while sliding.
    const slideSource = ctx.createBufferSource();
    slideSource.buffer = buffer;
    slideSource.loop = true;
    const slideFilter = ctx.createBiquadFilter();
    slideFilter.type = 'lowpass';
    slideFilter.frequency.value = 900;
    const slideGain = ctx.createGain();
    slideGain.gain.value = 0;
    slideSource.connect(slideFilter).connect(slideGain).connect(master);
    slideSource.start();
    this.slideGain = slideGain;
  }

  setWind(speed: number): void {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const t = this.ctx.currentTime;
    const level = Math.min(1, Math.max(0, (speed - 7) / 9)) * 0.09;
    this.windGain.gain.setTargetAtTime(level, t, 0.2);
    this.windFilter.frequency.setTargetAtTime(400 + speed * 40, t, 0.2);
  }

  setSliding(active: boolean): void {
    if (!this.ctx || !this.slideGain) return;
    this.slideGain.gain.setTargetAtTime(active ? 0.16 : 0, this.ctx.currentTime, 0.05);
  }

  footstep(sprint: boolean): void {
    this.burst(0.05, sprint ? 900 : 650, sprint ? 0.12 : 0.08, 'lowpass');
  }

  jump(): void {
    this.tone(260, 480, 0.14, 0.12, 'sine');
  }

  land(impact: number): void {
    const level = Math.min(1, impact / 18);
    if (level < 0.05) return;
    this.burst(0.12, 420, 0.1 + 0.3 * level, 'lowpass');
    this.tone(110, 55, 0.18, 0.2 * level, 'sine');
  }

  vault(): void {
    this.burst(0.18, 1400, 0.12, 'bandpass');
  }

  wallRun(): void {
    this.burst(0.25, 2200, 0.07, 'bandpass');
  }

  checkpoint(): void {
    this.tone(660, 660, 0.12, 0.14, 'triangle');
    window.setTimeout(() => this.tone(990, 990, 0.16, 0.14, 'triangle'), 120);
  }

  complete(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      window.setTimeout(() => this.tone(f, f, 0.3, 0.16, 'triangle'), i * 140);
    });
  }

  private tone(freqStart: number, freqEnd: number, duration: number, gain: number, type: OscillatorType): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(amp).connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private burst(duration: number, frequency: number, gain: number, filterType: BiquadFilterType): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noise) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    src.connect(filter).connect(amp).connect(this.master);
    src.start(now, Math.random() * 1.5, duration + 0.02);
  }
}
