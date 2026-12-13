import { TUNING } from '../config';
import type { IAudioManager, PlayerEvent, PlayerState } from '../types';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Deterministic 0..1 value for an integer index (stable per-step variation). */
function hash01(n: number): number {
  const s = Math.sin(n * 12.9898 + 4.1414) * 43758.5453;
  return s - Math.floor(s);
}

interface Layer {
  filter: BiquadFilterNode;
  gain: GainNode;
}

/**
 * All sound is synthesised with the Web Audio API; there are no assets.
 * Every public method is a silent no-op until unlock() has created the context.
 *
 * Graph:  one-shots ─► sfxBus ─┐
 *         loops ─► layerBus ───┴► master ─► compressor ─► destination
 */
export class AudioManager implements IAudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private layerBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private wind: Layer | null = null;
  private slide: Layer | null = null;
  private wall: Layer | null = null;

  private volume = 0.8;
  private suspended = false;
  private stepIndex = 0;
  private wallStepTimer = 0;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
      return;
    }
    try {
      const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
      const Ctor = w.AudioContext ?? w.webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.18;
      compressor.connect(ctx.destination);

      const master = ctx.createGain();
      master.gain.value = this.volume;
      master.connect(compressor);

      const sfxBus = ctx.createGain();
      sfxBus.connect(master);
      const layerBus = ctx.createGain();
      layerBus.gain.value = this.suspended ? 0 : 1;
      layerBus.connect(master);

      // Two seconds of white noise from a fixed-seed generator.
      const length = Math.floor(ctx.sampleRate * 2);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let seed = 0x2f6e2b1;
      for (let i = 0; i < length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
        data[i] = (seed >>> 8) / 8388608 - 1;
      }

      this.ctx = ctx;
      this.master = master;
      this.sfxBus = sfxBus;
      this.layerBus = layerBus;
      this.noiseBuffer = buffer;

      this.wind = this.createLayer('bandpass', 400, 0.6, 0);
      this.slide = this.createLayer('bandpass', 950, 0.9, 0.6);
      this.wall = this.createLayer('bandpass', 2100, 1.2, 1.2);

      if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    } catch {
      this.ctx = null;
    }
  }

  setVolume(volume: number): void {
    this.volume = clamp01(volume);
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  handleEvents(events: readonly PlayerEvent[], state: PlayerState): void {
    if (!this.ctx) return;
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'footstep':
          // Wall-run steps are generated in update() at a faster cadence.
          if (state.mode !== 'wallrun') this.footstep(ev.sprint ? 1 : 0.65, 1);
          break;
        case 'jump':
          this.jump(1);
          break;
        case 'wallJump':
          this.jump(1.25);
          break;
        case 'land':
          this.land(ev.impact);
          break;
        case 'slideStart':
          this.noise(0, 0.16, 'bandpass', 1500, 600, 0.8, 0.07, 0.02);
          break;
        case 'wallRunStart':
          this.wallStepTimer = 0.06;
          this.noise(0, 0.05, 'bandpass', 1500, 1100, 1, 0.1, 0.004);
          break;
        case 'vault':
        case 'mantle':
          this.swishAndSlap(ev.type === 'mantle');
          break;
        case 'respawn':
          this.tone(0, 'sine', 520, 180, 0.28, 0.13, 0.01);
          this.tone(0.02, 'triangle', 780, 270, 0.22, 0.04, 0.01);
          break;
        default:
          break;
      }
    }
  }

  update(dt: number, state: PlayerState, active: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.wind || !this.slide || !this.wall) return;
    const now = ctx.currentTime;
    const on = active && !this.suspended;

    // Wind: grows from jog pace, strongest above sprint speed and when falling.
    const speedDrive = clamp01((state.speed - 4) / (TUNING.sprintSpeed * 1.15 - 4));
    const fallDrive = clamp01(-state.velocity.y / 24);
    const drive = clamp01(speedDrive * speedDrive * 0.85 + fallDrive * 0.8);
    this.wind.gain.gain.setTargetAtTime(on ? 0.012 + drive * 0.15 : 0, now, 0.18);
    this.wind.filter.frequency.setTargetAtTime(320 + drive * 1150, now, 0.2);

    const sliding = on && state.mode === 'slide';
    const slideLevel = sliding ? 0.05 + 0.11 * clamp01(state.speed / TUNING.slideMaxSpeed) : 0;
    this.slide.gain.gain.setTargetAtTime(slideLevel, now, sliding ? 0.03 : 0.07);
    this.slide.filter.frequency.setTargetAtTime(600 + 70 * state.speed, now, 0.08);

    const wallRunning = on && state.mode === 'wallrun';
    this.wall.gain.gain.setTargetAtTime(wallRunning ? 0.035 : 0, now, wallRunning ? 0.04 : 0.06);

    // Quick, light steps along the wall.
    if (wallRunning) {
      this.wallStepTimer -= dt;
      if (this.wallStepTimer <= 0) {
        this.wallStepTimer += 0.19;
        if (this.wallStepTimer < 0) this.wallStepTimer = 0.19;
        this.footstep(0.75, 1.35);
      }
    }
  }

  playCheckpoint(): void {
    // Clean rising fifth.
    this.chime(0, 783.99, 0.38, 0.13);
    this.chime(0.11, 1174.66, 0.55, 0.13);
  }

  playFinish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    for (let i = 0; i < notes.length; i++) {
      const last = i === notes.length - 1;
      this.chime(i * 0.09, notes[i], last ? 0.9 : 0.4, last ? 0.14 : 0.11);
    }
    this.tone(0.36, 'sine', 261.63, 261.63, 0.9, 0.08, 0.03);
  }

  playUiClick(): void {
    this.tone(0, 'sine', 700, 520, 0.06, 0.09, 0.003);
    this.noise(0, 0.015, 'highpass', 3000, 3000, 0.7, 0.03, 0.001);
  }

  suspend(): void {
    this.suspended = true;
    if (this.ctx && this.layerBus) {
      this.layerBus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
  }

  resume(): void {
    this.suspended = false;
    if (this.ctx && this.layerBus) {
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
      this.layerBus.gain.setTargetAtTime(1, this.ctx.currentTime, 0.12);
    }
  }

  // ------------------------------------------------------------ sound recipes

  private footstep(level: number, pitch: number): void {
    const n = this.stepIndex++;
    const a = hash01(n);
    const b = hash01(n + 57.3);
    const vol = level * (0.85 + 0.3 * b);
    const tune = pitch * (0.9 + 0.2 * a);
    // Soft body thump, sole thud and a small gritty click.
    this.tone(0, 'sine', 95 * tune, 55 * tune, 0.075, 0.13 * vol, 0.004);
    this.noise(0, 0.085, 'lowpass', 420 * tune, 260 * tune, 0.7, 0.2 * vol, 0.004);
    this.noise(0.004, 0.028, 'bandpass', 2300 + 900 * b, 2000, 1.4, 0.055 * vol, 0.002);
  }

  private jump(pitch: number): void {
    this.noise(0, 0.24, 'bandpass', 520 * pitch, 1500 * pitch, 0.9, 0.085, 0.05);
    this.tone(0, 'sine', 115 * pitch, 62 * pitch, 0.11, 0.17, 0.005);
  }

  private land(impact: number): void {
    const k = clamp01((impact - 2) / 14);
    if (impact < 1.5) return;
    this.tone(0, 'sine', 120 - 30 * k, 46, 0.12 + 0.12 * k, 0.18 + 0.32 * k, 0.004);
    this.noise(0, 0.1 + 0.1 * k, 'lowpass', 600 - 150 * k, 180, 0.7, 0.14 + 0.24 * k, 0.003);
    this.noise(0.003, 0.03, 'bandpass', 2400, 1800, 1.2, 0.04 + 0.05 * k, 0.002);
    if (impact > 11) {
      // Heavy landing: extra low body.
      this.tone(0.01, 'sine', 62, 32, 0.36, 0.36, 0.01);
    }
  }

  private swishAndSlap(mantle: boolean): void {
    // Cloth swish, then the hands hitting the surface.
    this.noise(0, mantle ? 0.3 : 0.2, 'bandpass', 1900, 650, 0.8, 0.065, 0.05);
    const t = mantle ? 0.03 : 0.07;
    this.noise(t, 0.045, 'bandpass', 1400, 900, 1, 0.15, 0.002);
    this.tone(t, 'sine', 185, 115, 0.055, 0.08, 0.003);
  }

  private chime(delay: number, freq: number, duration: number, level: number): void {
    this.tone(delay, 'sine', freq, freq, duration, level, 0.006);
    this.tone(delay, 'triangle', freq * 2, freq * 2, duration * 0.6, level * 0.22, 0.006);
  }

  // --------------------------------------------------------------- primitives

  private createLayer(type: BiquadFilterType, freq: number, q: number, offset: number): Layer | null {
    const ctx = this.ctx;
    if (!ctx || !this.layerBus || !this.noiseBuffer) return null;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.layerBus);
    src.start(0, offset);
    return { filter, gain };
  }

  /** Enveloped oscillator with an optional exponential pitch glide. */
  private tone(
    delay: number, type: OscillatorType, freqStart: number, freqEnd: number,
    duration: number, level: number, attack: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus || ctx.state !== 'running') return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(level, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  /** Enveloped, filtered noise burst with an optional cutoff sweep. */
  private noise(
    delay: number, duration: number, type: BiquadFilterType, freqStart: number, freqEnd: number,
    q: number, level: number, attack: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus || !this.noiseBuffer || ctx.state !== 'running') return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) filter.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(level, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus);
    // Deterministic start offset so successive bursts are not identical.
    src.start(t0, hash01(this.stepIndex * 3.7 + duration * 91) * 1.5);
    src.stop(t0 + duration + 0.02);
  }
}
