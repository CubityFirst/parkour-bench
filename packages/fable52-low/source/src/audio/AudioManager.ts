/** All sound is synthesised with the Web Audio API; there are no audio files. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private muted = false;
  private stepFlip = false;

  /** Call from a user gesture (browsers block audio until then). */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
    } catch {
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.6;
    this.master.connect(ctx.destination);

    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Continuous wind and slide layers; their gains are driven every frame.
    const loop = (freq: number, q: number, type: BiquadFilterType) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(this.master!);
      src.start();
      return { filter, gain };
    };
    const wind = loop(500, 0.7, 'bandpass');
    this.windGain = wind.gain;
    this.windFilter = wind.filter;
    this.slideGain = loop(1900, 0.9, 'bandpass').gain;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.6, this.ctx.currentTime, 0.02);
    return this.muted;
  }

  /** Per-frame update of the continuous layers. */
  update(speed: number, sliding: boolean, wallRunning: boolean, active: boolean): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.slideGain) return;
    const t = this.ctx.currentTime;
    const k = active ? Math.min(Math.max((speed - 6) / 7, 0), 1) : 0;
    this.windGain.gain.setTargetAtTime(k * k * 0.3, t, 0.15);
    this.windFilter.frequency.setTargetAtTime(380 + k * 700, t, 0.2);
    const slide = active && sliding ? Math.min(speed / 12, 1) * 0.22 : active && wallRunning ? 0.07 : 0;
    this.slideGain.gain.setTargetAtTime(slide, t, 0.05);
  }

  private burst(freq: number, dur: number, gain: number, type: BiquadFilterType = 'lowpass'): void {
    if (!this.ctx || !this.master || !this.noise) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t, Math.random() * 1.5, dur + 0.05);
  }

  private tone(freq: number, freqEnd: number, dur: number, gain: number, type: OscillatorType = 'sine', delay = 0): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  footstep(intensity: number): void {
    this.stepFlip = !this.stepFlip;
    this.burst(this.stepFlip ? 520 : 440, 0.07, 0.16 + intensity * 0.14);
    this.tone(this.stepFlip ? 92 : 82, 50, 0.07, 0.12 + intensity * 0.08);
  }

  jump(): void {
    this.burst(900, 0.1, 0.16, 'bandpass');
    this.tone(150, 240, 0.11, 0.1);
  }

  land(impact: number): void {
    const k = Math.min(impact / 16, 1);
    this.tone(110, 38, 0.16 + k * 0.1, 0.25 + k * 0.3);
    this.burst(380, 0.14, 0.2 + k * 0.25);
  }

  slideStart(): void {
    this.burst(2400, 0.22, 0.16, 'highpass');
  }

  vault(): void {
    this.burst(700, 0.12, 0.2, 'bandpass');
    this.tone(120, 70, 0.1, 0.18);
  }

  checkpoint(): void {
    this.tone(660, 660, 0.16, 0.14, 'triangle');
    this.tone(990, 990, 0.28, 0.14, 'triangle', 0.1);
  }

  finish(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.5, 0.15, 'triangle', i * 0.11));
  }

  respawn(): void {
    this.tone(300, 120, 0.25, 0.14, 'sine');
  }
}
