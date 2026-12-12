/**
 * Lightweight procedural sound effects using the Web Audio API. No audio
 * files are loaded. The context is created on the first user gesture, which
 * browsers require before audio can play.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  /** Call from a click handler. Creates the context on first use. */
  resume(): void {
    if (!this.ctx) {
      if (typeof AudioContext === 'undefined') return;
      const ctx = new AudioContext();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.6;
      this.master.connect(ctx.destination);
      this.noise = createNoiseBuffer(ctx);
      this.startWind();
    }
    void this.ctx.resume();
  }

  /** Wind loop: louder and brighter the faster the player moves. intensity 0..1. */
  setWind(intensity: number): void {
    if (!this.ctx || !this.windGain || !this.windFilter) return;
    const t = this.ctx.currentTime;
    this.windGain.gain.setTargetAtTime(Math.max(0, intensity) * 0.1, t, 0.15);
    this.windFilter.frequency.setTargetAtTime(400 + intensity * 900, t, 0.2);
  }

  jump(): void {
    this.tone(260, 420, 0.12, 'triangle', 0.08);
  }

  land(impact: number): void {
    this.burst(0.14, Math.min(0.3, 0.05 + impact / 70), 220, 0.8);
  }

  slide(): void {
    this.burst(0.45, 0.09, 900, 1.2);
  }

  footstep(): void {
    this.burst(0.05, 0.05, 700, 1.5);
  }

  vault(): void {
    this.tone(340, 220, 0.14, 'sine', 0.06);
  }

  wallRun(): void {
    this.burst(0.5, 0.07, 1400, 0.9);
  }

  checkpoint(): void {
    this.tone(660, 990, 0.25, 'sine', 0.1);
  }

  complete(): void {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.35, 'triangle', 0.09, i * 0.12));
  }

  private startWind(): void {
    if (!this.ctx || !this.master || !this.noise) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 400;
    filter.Q.value = 0.7;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    this.windFilter = filter;
    this.windGain = gain;
  }

  private tone(from: number, to: number, duration: number, type: OscillatorType, volume: number, delay = 0): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private burst(duration: number, volume: number, frequency: number, q: number): void {
    if (!this.ctx || !this.master || !this.noise) return;
    const t = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t, Math.random() * 1.5);
    source.stop(t + duration + 0.02);
  }
}

function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
