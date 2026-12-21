import type { PlayerEvent, PlayerState } from '../player/PlayerState';

/** All sound is synthesised: filtered noise for contact and air, short tones for progress. */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private wind!: { gain: GainNode; filter: BiquadFilterNode };
  private scrape!: { gain: GainNode; filter: BiquadFilterNode };
  private whirr!: { gain: GainNode; osc: OscillatorNode };
  private volume = 0.7;
  private foot = 1;

  /** Must be called from a user gesture. */
  start(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const ctx = (this.ctx = new AudioContext());
    const limiter = ctx.createDynamicsCompressor();
    limiter.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(limiter);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.wind = this.loop('bandpass', 420, 0.6);
    this.scrape = this.loop('bandpass', 1500, 0.9);
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 900;
    osc.connect(soften).connect(gain).connect(this.master);
    osc.start();
    this.whirr = { gain, osc };
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03);
  }

  /** Continuous layers follow the player's state. */
  update(s: PlayerState, running: boolean): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const speed = running ? s.vel.length() : 0;
    const k = Math.min(1, Math.max(0, (speed - 4) / 14));
    this.wind.gain.gain.setTargetAtTime(0.015 + k * k * 0.34 + (running ? 0.012 : 0), t, 0.12);
    this.wind.filter.frequency.setTargetAtTime(300 + k * 900, t, 0.12);
    const sliding = running && s.mode === 'slide';
    this.scrape.gain.gain.setTargetAtTime(sliding ? 0.05 + s.speed * 0.012 : 0, t, sliding ? 0.02 : 0.06);
    this.scrape.filter.frequency.setTargetAtTime(500 + s.speed * 110, t, 0.05);
    const zip = running && s.mode === 'zip';
    this.whirr.gain.gain.setTargetAtTime(zip ? 0.06 : 0, t, 0.05);
    this.whirr.osc.frequency.setTargetAtTime(70 + speed * 11, t, 0.05);
  }

  onEvent(e: PlayerEvent): void {
    switch (e.type) {
      case 'step': {
        this.foot = -this.foot;
        const k = Math.min(1, e.speed / 10);
        this.burst(0.07, 260 + k * 160 + Math.random() * 60, 0.16 + k * 0.2, 'lowpass', this.foot * 0.2);
        this.burst(0.03, 2600 + Math.random() * 500, 0.035 * k, 'bandpass', this.foot * 0.2);
        break;
      }
      case 'jump': this.burst(0.13, 700, 0.2, 'bandpass'); this.tone(150, 230, 0.1, 0.07); break;
      case 'wallJump': this.burst(0.1, 420, 0.45, 'lowpass'); this.burst(0.18, 1100, 0.18, 'bandpass'); break;
      case 'wall': this.burst(0.09, 500, 0.4, 'lowpass'); break;
      case 'vault': this.burst(0.06, 900, 0.35, 'bandpass'); this.burst(0.28, 1300, 0.14, 'bandpass'); break;
      case 'mantle': this.burst(0.08, 600, 0.4, 'lowpass'); this.burst(0.3, 900, 0.12, 'bandpass'); break;
      case 'slide': this.burst(0.12, 1700, 0.25, 'bandpass'); break;
      case 'zip': this.tone(1250, 900, 0.16, 0.09, 'triangle'); this.burst(0.08, 3000, 0.25, 'bandpass'); break;
      case 'zipEnd': this.burst(0.09, 1800, 0.18, 'bandpass'); break;
      case 'land': {
        const k = Math.min(1, e.impact / 18);
        this.burst(0.1 + k * 0.12, 170 + k * 60, 0.25 + k * 0.65, 'lowpass');
        this.tone(95, 48, 0.12, 0.1 + k * 0.25);
        break;
      }
    }
  }

  checkpoint(): void {
    this.tone(587, 587, 0.16, 0.1, 'triangle');
    this.tone(880, 880, 0.3, 0.1, 'triangle', 0.09);
  }

  fall(): void {
    this.tone(220, 70, 0.4, 0.14, 'triangle');
  }

  finish(): void {
    [440, 554, 659, 880, 1109].forEach((f, i) => this.tone(f, f, 0.9 - i * 0.08, 0.1, 'triangle', i * 0.1));
    this.tone(110, 110, 1.4, 0.14, 'sine');
  }

  click(): void {
    this.burst(0.02, 2400, 0.12, 'bandpass');
  }

  private loop(type: BiquadFilterType, frequency: number, q: number): { gain: GainNode; filter: BiquadFilterNode } {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    return { gain, filter };
  }

  private burst(length: number, frequency: number, level: number, type: BiquadFilterType, pan = 0): void {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + length);
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    src.connect(filter).connect(gain).connect(panner).connect(this.master);
    src.start(t, Math.random() * 1.5, length + 0.02);
  }

  private tone(from: number, to: number, length: number, level: number, type: OscillatorType = 'sine', delay = 0): void {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0005, t + length);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }
}
