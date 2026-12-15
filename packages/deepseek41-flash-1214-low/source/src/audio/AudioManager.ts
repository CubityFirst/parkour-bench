export interface AudioFrameState {
  active: boolean;
  speed: number;
  onGround: boolean;
  sliding: boolean;
  sprinting: boolean;
  wallRunActive: boolean;
}

const MASTER_VOLUME = 0.55;

/**
 * All sound is synthesized at runtime with Web Audio: filtered noise for wind,
 * sliding and impacts, plus a handful of short pitched blips for feedback.
 * No external audio files are loaded.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private slideFilter: BiquadFilterNode | null = null;
  private wallGain: GainNode | null = null;
  private wallFilter: BiquadFilterNode | null = null;
  private muted = false;
  private available = true;
  private stepToggle = false;

  constructor() {
    this.muted = false;
  }

  /** Call from a user gesture (Start button etc.) to unlock audio. */
  resume(): void {
    if (!this.available) return;
    try {
      if (!this.ctx) this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
    } catch {
      this.available = false;
    }
  }

  private init(): void {
    const AudioCtor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) {
      this.available = false;
      return;
    }
    const ctx = new AudioCtor();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : MASTER_VOLUME;
    master.connect(ctx.destination);
    this.master = master;

    // Two seconds of loopable noise for all filtered effects.
    const length = Math.floor(ctx.sampleRate * 2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Light pink-ish smoothing keeps the noise from sounding harsh.
      last = last * 0.35 + white * 0.65;
      data[i] = last;
    }
    this.noiseBuffer = buffer;

    // Continuous wind layer.
    const wind = this.createLoop('bandpass', 360, 0.65);
    this.windGain = wind.gain;
    this.windFilter = wind.filter;

    // Continuous slide hiss.
    const slide = this.createLoop('bandpass', 1150, 0.9);
    this.slideGain = slide.gain;
    this.slideFilter = slide.filter;

    // Continuous wall-run scrape/hum.
    const wall = this.createLoop('bandpass', 520, 1.4);
    this.wallGain = wall.gain;
    this.wallFilter = wall.filter;
  }

  private createLoop(
    type: BiquadFilterType,
    frequency: number,
    q: number,
  ): { gain: GainNode; filter: BiquadFilterNode } {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master!);
    source.start();
    return { gain, filter };
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : MASTER_VOLUME, this.ctx.currentTime, 0.05);
    }
  }

  // ---------------------------------------------------------------------------
  // One-shot voices
  // ---------------------------------------------------------------------------

  private tone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainValue: number,
    delay = 0,
  ): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || this.muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, startFreq), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainValue, t + Math.min(0.012, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  private noise(
    duration: number,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    q: number,
    gainValue: number,
    delay = 0,
  ): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || !this.noiseBuffer || this.muted) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(20, startFreq), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(gainValue, t + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t, Math.random() * 1.5);
    src.stop(t + duration + 0.04);
  }

  footstep(sprint: boolean): void {
    this.stepToggle = !this.stepToggle;
    const pitch = this.stepToggle ? 1 : 0.9;
    const level = sprint ? 0.14 : 0.085;
    this.noise(0.075, 'bandpass', (sprint ? 980 : 760) * pitch, 520, 1.1, level);
    this.tone(110 * pitch, 62, 0.075, 'sine', sprint ? 0.15 : 0.1);
  }

  jump(): void {
    this.tone(170, 330, 0.14, 'triangle', 0.13);
    this.noise(0.11, 'highpass', 900, 1500, 0.7, 0.055);
  }

  land(impact: number): void {
    const strength = Math.max(0.25, Math.min(1, impact / 22));
    this.tone(105, 46, 0.17, 'sine', 0.4 * strength);
    this.noise(0.12, 'lowpass', 420, 180, 0.7, 0.22 * strength);
  }

  slideStart(): void {
    this.noise(0.28, 'bandpass', 1300, 520, 0.9, 0.2);
    this.tone(160, 92, 0.16, 'sawtooth', 0.045);
  }

  vaultStart(): void {
    this.noise(0.26, 'bandpass', 480, 1600, 0.8, 0.21);
    this.tone(140, 220, 0.2, 'triangle', 0.11);
  }

  vaultEnd(): void {
    this.noise(0.09, 'lowpass', 320, 190, 0.7, 0.16);
    this.tone(92, 58, 0.11, 'sine', 0.2);
  }

  mantleStart(): void {
    this.noise(0.24, 'bandpass', 380, 980, 1.0, 0.17);
    this.tone(125, 185, 0.2, 'triangle', 0.08);
  }

  wallRunStart(): void {
    this.noise(0.16, 'bandpass', 420, 260, 1.5, 0.18);
    this.tone(190, 130, 0.16, 'triangle', 0.12);
  }

  wallJump(): void {
    this.tone(200, 400, 0.16, 'triangle', 0.15);
    this.noise(0.2, 'bandpass', 700, 1700, 0.8, 0.13);
  }

  checkpoint(): void {
    this.tone(740, 740, 0.22, 'sine', 0.16);
    this.tone(1110, 1110, 0.3, 'sine', 0.14, 0.09);
    this.tone(1480, 1480, 0.35, 'triangle', 0.07, 0.18);
    this.noise(0.4, 'highpass', 3200, 5200, 0.6, 0.045, 0.02);
  }

  finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      this.tone(freq, freq, 0.55, 'triangle', 0.16, i * 0.105);
      this.tone(freq * 2, freq * 2, 0.35, 'sine', 0.06, i * 0.105);
    });
    this.noise(0.9, 'highpass', 2600, 4800, 0.6, 0.055, 0.02);
  }

  respawn(): void {
    this.tone(320, 120, 0.32, 'sine', 0.12);
    this.noise(0.25, 'bandpass', 700, 250, 0.9, 0.09);
  }

  uiClick(): void {
    this.tone(620, 880, 0.06, 'triangle', 0.08);
  }

  // ---------------------------------------------------------------------------
  // Continuous mix
  // ---------------------------------------------------------------------------

  update(state: AudioFrameState): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;

    let windTarget = 0;
    if (state.active) {
      const speedT = Math.max(0, Math.min(1, (state.speed - 4.5) / 5.0));
      windTarget = speedT * (state.sprinting ? 0.085 : 0.045);
      if (!state.onGround) windTarget += 0.025;
    }
    if (this.windGain && this.windFilter) {
      this.windGain.gain.setTargetAtTime(windTarget, t, 0.18);
      this.windFilter.frequency.setTargetAtTime(320 + Math.min(state.speed, 12) * 42, t, 0.2);
    }

    const slideTarget = state.active && state.sliding ? 0.2 : 0;
    if (this.slideGain && this.slideFilter) {
      this.slideGain.gain.setTargetAtTime(slideTarget, t, 0.06);
      this.slideFilter.frequency.setTargetAtTime(900 + Math.min(state.speed, 12) * 38, t, 0.1);
    }

    const wallTarget = state.active && state.wallRunActive ? 0.145 : 0;
    if (this.wallGain && this.wallFilter) {
      this.wallGain.gain.setTargetAtTime(wallTarget, t, 0.07);
      this.wallFilter.frequency.setTargetAtTime(state.wallRunActive ? 560 : 400, t, 0.15);
    }
  }

  dispose(): void {
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}
