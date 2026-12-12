/**
 * All sound is synthesized at runtime with the Web Audio API — no audio
 * assets are loaded, per the project's "no external assets" requirement.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windNode: AudioBufferSourceNode | null = null;
  private slideGain: GainNode | null = null;
  private slideNode: AudioBufferSourceNode | null = null;
  private footstepTimer = 0;
  private noiseBuffer: AudioBuffer | null = null;

  /** Must be called from a user gesture (pointer lock request) to satisfy autoplay policy. */
  ensureStarted() {
    if (this.ctx) return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);
    this.noiseBuffer = this.buildNoiseBuffer();

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.windGain.connect(this.master);
    this.windNode = this.createNoiseLoop(this.windGain, 900);

    this.slideGain = ctx.createGain();
    this.slideGain.gain.value = 0;
    this.slideGain.connect(this.master);
    this.slideNode = this.createNoiseLoop(this.slideGain, 2200);
  }

  private buildNoiseBuffer(): AudioBuffer {
    const ctx = this.ctx!;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private createNoiseLoop(output: GainNode, filterFreq: number): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    src.connect(filter);
    filter.connect(output);
    src.start();
    return src;
  }

  setWindIntensity(t: number) {
    if (!this.windGain || !this.ctx) return;
    const clamped = Math.max(0, Math.min(1, t));
    this.windGain.gain.setTargetAtTime(clamped * 0.22, this.ctx.currentTime, 0.1);
  }

  setSlideIntensity(t: number) {
    if (!this.slideGain || !this.ctx) return;
    const clamped = Math.max(0, Math.min(1, t));
    this.slideGain.gain.setTargetAtTime(clamped * 0.3, this.ctx.currentTime, 0.05);
  }

  /** Call every frame while grounded + moving; internally throttles to footstep cadence. */
  updateFootsteps(dt: number, moving: boolean, sprinting: boolean) {
    if (!moving) {
      this.footstepTimer = 0;
      return;
    }
    this.footstepTimer -= dt;
    if (this.footstepTimer <= 0) {
      this.playFootstep();
      this.footstepTimer = sprinting ? 0.27 : 0.4;
    }
  }

  private playFootstep() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 450 + Math.random() * 150;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + 0.1);
  }

  playJump() {
    this.playTone(420, 620, 0.12, 'sine', 0.28);
  }

  playLand(hard: boolean) {
    this.playTone(hard ? 140 : 180, hard ? 70 : 100, 0.16, 'sine', hard ? 0.4 : 0.22);
  }

  playVault() {
    this.playTone(300, 260, 0.1, 'triangle', 0.2);
  }

  playCheckpoint() {
    if (!this.ctx) return;
    this.playTone(520, 520, 0.08, 'sine', 0.25);
    setTimeout(() => this.playTone(780, 780, 0.12, 'sine', 0.25), 90);
  }

  playFinish() {
    if (!this.ctx) return;
    const notes = [520, 660, 780, 1040];
    notes.forEach((f, i) => {
      setTimeout(() => this.playTone(f, f, 0.18, 'sine', 0.3), i * 110);
    });
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ) {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.linearRampToValueAtTime(freqEnd, now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
}
