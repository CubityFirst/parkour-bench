/**
 * AudioManager - all sound effects are synthesised with the Web Audio API.
 *
 * A single shared white-noise buffer feeds every effect through different
 * filters and envelopes: footsteps, jump, landing, slide, wind, wall run,
 * checkpoints and the finish fanfare. No audio files are downloaded.
 */

import { MOVE } from '../player/PlayerController.ts';
import type { JumpKind, PlayerController } from '../player/PlayerController.ts';

interface Loop {
  source: AudioBufferSourceNode;
  gain: GainNode;
  filter: BiquadFilterNode;
  target: number;
}

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wind: Loop | null = null;
  private slide: Loop | null = null;
  private wall: Loop | null = null;
  private volume = 0.8;
  private wallTapTimer = 0;

  /** Must be called from a user gesture (the Start button) before anything can play. */
  unlock(): void {
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.volume;
        this.master.connect(this.ctx.destination);
        this.noise = this.makeNoise();
        this.wind = this.makeLoop('lowpass', 300, 0);
        this.slide = this.makeLoop('lowpass', 650, 0);
        this.wall = this.makeLoop('bandpass', 1700, 0);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, v));
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
  }

  private makeNoise(): AudioBuffer {
    const ctx = this.ctx!;
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private makeLoop(type: BiquadFilterType, frequency: number, gain: number): Loop {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = type === 'bandpass' ? 1.8 : 0.7;
    const g = ctx.createGain();
    g.gain.value = gain;
    source.connect(filter).connect(g).connect(this.master!);
    source.start();
    return { source, gain: g, filter, target: gain };
  }

  private burst(opts: { type: BiquadFilterType; freq: number; freqEnd?: number; q?: number; duration: number; volume: number; delay?: number }): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.master) return;
    const t = ctx.currentTime + (opts.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const filter = ctx.createBiquadFilter();
    filter.type = opts.type;
    filter.frequency.setValueAtTime(opts.freq, t);
    if (opts.freqEnd) filter.frequency.exponentialRampToValueAtTime(opts.freqEnd, t + opts.duration);
    filter.Q.value = opts.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(opts.volume, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + opts.duration);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t, Math.random() * 1.5);
    src.stop(t + opts.duration + 0.05);
  }

  private tone(freq: number, duration: number, volume: number, delay = 0, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  footstep(speed: number): void {
    this.burst({ type: 'bandpass', freq: 420 + speed * 35, q: 0.9, duration: 0.085, volume: 0.22 + Math.min(0.15, speed * 0.012) });
  }

  jump(kind: JumpKind): void {
    if (kind === 'wall') this.burst({ type: 'bandpass', freq: 900, freqEnd: 2600, duration: 0.18, volume: 0.25 });
    else this.burst({ type: 'lowpass', freq: 1500, freqEnd: 350, duration: 0.16, volume: 0.22 });
  }

  land(impact: number): void {
    const k = Math.min(1, impact / 14);
    this.tone(95 - k * 25, 0.14 + k * 0.08, 0.25 + k * 0.4);
    this.burst({ type: 'lowpass', freq: 700, duration: 0.1 + k * 0.08, volume: 0.15 + k * 0.3 });
  }

  vault(): void {
    this.burst({ type: 'lowpass', freq: 1800, freqEnd: 500, duration: 0.2, volume: 0.25 });
    this.tone(120, 0.1, 0.2, 0.12);
  }

  mantle(): void {
    this.burst({ type: 'lowpass', freq: 1400, freqEnd: 400, duration: 0.3, volume: 0.22 });
    this.tone(110, 0.12, 0.3, 0.2);
  }

  checkpoint(): void {
    this.tone(659, 0.18, 0.25);
    this.tone(988, 0.32, 0.25, 0.11);
  }

  finish(): void {
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((n, i) => this.tone(n, 0.5, 0.22, i * 0.09));
    this.tone(523, 1.2, 0.18, 0.45, 'triangle');
  }

  respawn(): void {
    this.tone(330, 0.25, 0.18, 0, 'triangle');
    this.tone(247, 0.3, 0.18, 0.12, 'triangle');
  }

  /** Adjusts the continuous loops (wind, slide, wall run) from the player state. Call every frame. */
  update(player: PlayerController, dt: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.wind || !this.slide || !this.wall) return;
    const t = ctx.currentTime;
    const speed = player.speed;
    const airborne = !player.physics.grounded;

    const windK = Math.max(0, (speed - MOVE.WALK_SPEED) / (MOVE.SLIDE_MAX_SPEED - MOVE.WALK_SPEED));
    const windTarget = windK * windK * 0.4 + (airborne ? 0.12 : 0);
    this.wind.gain.gain.setTargetAtTime(windTarget, t, 0.12);
    this.wind.filter.frequency.setTargetAtTime(220 + speed * 55, t, 0.15);

    const sliding = player.state === 'slide';
    this.slide.gain.gain.setTargetAtTime(sliding ? 0.22 * Math.min(1, speed / 8) : 0, t, 0.05);
    this.slide.filter.frequency.setTargetAtTime(500 + speed * 40, t, 0.1);

    const wallRunning = player.state === 'wallrun';
    this.wall.gain.gain.setTargetAtTime(wallRunning ? 0.14 : 0, t, 0.05);
    if (wallRunning) {
      this.wallTapTimer -= dt;
      if (this.wallTapTimer <= 0) {
        this.wallTapTimer = 0.28;
        this.burst({ type: 'bandpass', freq: 1300, q: 2, duration: 0.06, volume: 0.12 });
      }
    } else {
      this.wallTapTimer = 0;
    }
  }

  dispose(): void {
    try {
      void this.ctx?.close();
    } catch {
      /* ignore */
    }
    this.ctx = null;
  }
}
