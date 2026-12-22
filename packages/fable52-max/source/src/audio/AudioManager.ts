/**
 * All sound is synthesised with the Web Audio API - no audio files.
 *
 * One-shots (footsteps, jumps, landings, chimes) are built from short noise bursts and
 * pitched oscillators. Three loops (wind, slide scrape, zip-line trolley) run all the
 * time and are simply faded in and out by the game state.
 *
 * The context is created on the first user gesture, as browsers require.
 */
import type { PlayerController, PlayerEvent, Surface } from '../player/PlayerController.ts';
import { clamp01, smoothstep } from '../core/math.ts';

interface Loop {
  gain: GainNode;
  filter: BiquadFilterNode;
}

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfx: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wind: Loop | null = null;
  private slide: Loop | null = null;
  private zip: Loop | null = null;
  private zipOsc: OscillatorNode[] = [];
  private volume = 0.7;
  private stepSide = 1;
  private muted = false;

  /** Call from a user gesture (click / key press). Safe to call repeatedly. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        return;
      }
      this.build(this.ctx);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
  }

  setVolume(volume: number): void {
    this.volume = clamp01(volume);
    this.applyVolume();
  }

  /** Silences everything (pause, hidden tab) without tearing the graph down. */
  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyVolume();
  }

  private applyVolume(): void {
    if (!this.ctx || !this.master) return;
    const target = this.muted ? 0 : this.volume * this.volume * 0.9;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
  }

  // --------------------------------------------------------------------------- graph

  private build(ctx: AudioContext): void {
    // A gentle compressor keeps stacked one-shots from clipping.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    comp.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(comp);
    this.sfx = ctx.createGain();
    this.sfx.connect(this.master);

    // Two seconds of white noise, shared by everything.
    const length = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    let seed = 22222;
    for (let i = 0; i < length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 4294967296) * 2 - 1;
    }

    this.wind = this.makeNoiseLoop(ctx, 'bandpass', 420, 0.45, 0.83);
    this.slide = this.makeNoiseLoop(ctx, 'bandpass', 900, 0.9, 1.21);
    this.zip = this.makeNoiseLoop(ctx, 'bandpass', 2400, 3.5, 1.07);

    // The zip trolley also hums: two detuned saws through the same filter chain.
    const hum = ctx.createBiquadFilter();
    hum.type = 'lowpass';
    hum.frequency.value = 700;
    hum.connect(this.zip.gain);
    for (const detune of [0, 9]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 80;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = 0.35;
      osc.connect(g).connect(hum);
      osc.start();
      this.zipOsc.push(osc);
    }
    this.applyVolume();
  }

  private makeNoiseLoop(ctx: AudioContext, type: BiquadFilterType, frequency: number, q: number, rate: number): Loop {
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.playbackRate.value = rate;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master!);
    src.start();
    return { gain, filter };
  }

  // ----------------------------------------------------------------------- one-shots

  /** Filtered noise burst with an exponential decay. */
  private burst(
    type: BiquadFilterType,
    frequency: number,
    q: number,
    gain: number,
    duration: number,
    options: { delay?: number; sweepTo?: number; pan?: number; attack?: number } = {},
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise || !this.sfx || ctx.state !== 'running') return;
    const t = ctx.currentTime + (options.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(frequency, t);
    if (options.sweepTo) filter.frequency.exponentialRampToValueAtTime(options.sweepTo, t + duration);
    const g = ctx.createGain();
    const attack = options.attack ?? 0.004;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + duration);
    let out: AudioNode = src.connect(filter).connect(g);
    if (options.pan && typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = options.pan;
      out = out.connect(p);
    }
    out.connect(this.sfx);
    src.start(t, Math.random() * 1.5);
    src.stop(t + attack + duration + 0.05);
  }

  /** Pitched tone with a decay; optional glide. */
  private tone(
    type: OscillatorType,
    from: number,
    to: number,
    gain: number,
    duration: number,
    options: { delay?: number; attack?: number; pan?: number } = {},
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfx || ctx.state !== 'running') return;
    const t = ctx.currentTime + (options.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    const g = ctx.createGain();
    const attack = options.attack ?? 0.003;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + duration);
    let out: AudioNode = osc.connect(g);
    if (options.pan && typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = options.pan;
      out = out.connect(p);
    }
    out.connect(this.sfx);
    osc.start(t);
    osc.stop(t + attack + duration + 0.05);
  }

  private footstep(surface: Surface, wall: boolean, speed: number): void {
    this.stepSide = -this.stepSide;
    const pan = this.stepSide * 0.16;
    const level = 0.55 + 0.45 * clamp01(speed / 10);
    const vary = 0.9 + Math.random() * 0.2;
    if (wall) {
      this.burst('bandpass', 1900 * vary, 1.2, 0.2 * level, 0.07, { pan });
      this.tone('sine', 150 * vary, 90, 0.12 * level, 0.05, { pan });
      return;
    }
    if (surface === 'metal') {
      this.tone('sine', 128 * vary, 70, 0.26 * level, 0.07, { pan });
      this.burst('bandpass', 2300 * vary, 9, 0.2 * level, 0.16, { pan });
      this.tone('triangle', 410 * vary, 395 * vary, 0.05 * level, 0.18, { pan });
    } else if (surface === 'glass') {
      this.tone('sine', 150 * vary, 95, 0.2 * level, 0.05, { pan });
      this.burst('bandpass', 3400 * vary, 4, 0.13 * level, 0.06, { pan });
    } else {
      this.tone('sine', 112 * vary, 62, 0.3 * level, 0.075, { pan });
      this.burst('bandpass', 1150 * vary, 0.9, 0.17 * level, 0.065, { pan });
    }
  }

  handleEvent(e: PlayerEvent): void {
    if (!this.ctx) return;
    switch (e.type) {
      case 'footstep':
        this.footstep(e.surface, e.wall, e.speed);
        break;
      case 'jump':
        this.tone('sine', 150, 85, 0.22, 0.07);
        this.burst('bandpass', 500, 0.8, 0.12, 0.2, { sweepTo: 1500, attack: 0.02 });
        break;
      case 'land': {
        const k = clamp01(e.speed / 20);
        this.tone('sine', 125, 44, 0.3 + 0.45 * k, 0.12 + 0.12 * k);
        this.burst('lowpass', 900, 0.6, 0.18 + 0.3 * k, 0.1 + 0.1 * k);
        if (e.hard) {
          this.tone('sine', 70, 32, 0.5, 0.28);
          this.burst('lowpass', 420, 0.6, 0.3, 0.3, { delay: 0.02 });
        }
        break;
      }
      case 'slideStart':
        this.burst('bandpass', 1500, 0.8, 0.2, 0.16, { sweepTo: 700 });
        this.tone('sine', 110, 60, 0.2, 0.08);
        break;
      case 'wallRunStart':
        this.burst('bandpass', 1700, 1, 0.16, 0.09);
        break;
      case 'wallJump':
        this.tone('sine', 170, 90, 0.26, 0.07);
        this.burst('bandpass', 700, 0.8, 0.16, 0.22, { sweepTo: 2000, attack: 0.015 });
        break;
      case 'vault':
        this.burst('highpass', 1300, 0.7, 0.22, 0.045);
        this.tone('sine', 140, 80, 0.18, 0.06);
        this.burst('bandpass', 600, 0.7, 0.1, e.duration * 0.9, { sweepTo: 1400, attack: 0.05, delay: 0.03 });
        break;
      case 'mantle':
        this.burst('highpass', 1100, 0.7, 0.24, 0.05);
        this.tone('sine', 120, 70, 0.2, 0.07);
        this.burst('bandpass', 800, 0.9, 0.09, 0.25, { delay: 0.06, attack: 0.04 });
        break;
      case 'zipStart':
        this.burst('bandpass', 2600, 12, 0.3, 0.22);
        this.tone('triangle', 620, 600, 0.1, 0.25);
        this.tone('sine', 120, 60, 0.3, 0.09);
        break;
      case 'zipEnd':
        this.burst('bandpass', 2100, 10, 0.2, 0.14);
        this.burst('bandpass', 600, 0.8, 0.12, 0.2, { sweepTo: 1200 });
        break;
      case 'bonk':
        this.tone('sine', 95, 48, 0.4, 0.1);
        this.burst('lowpass', 500, 0.6, 0.25, 0.09);
        break;
      default:
        break;
    }
  }

  checkpoint(): void {
    this.tone('triangle', 659.25, 659.25, 0.13, 0.28);
    this.tone('sine', 1318.5, 1318.5, 0.05, 0.3);
    this.tone('triangle', 987.77, 987.77, 0.14, 0.5, { delay: 0.11 });
    this.tone('sine', 1975.5, 1975.5, 0.05, 0.5, { delay: 0.11 });
  }

  finish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.tone('triangle', f, f, 0.14, 0.5, { delay: i * 0.1 });
      this.tone('sine', f * 2, f * 2, 0.04, 0.5, { delay: i * 0.1 });
    });
    for (const f of [523.25, 783.99, 1046.5, 1318.5]) this.tone('sine', f, f, 0.08, 1.9, { delay: 0.45, attack: 0.03 });
  }

  /** Falling off the course. */
  fall(): void {
    this.burst('bandpass', 1800, 0.9, 0.3, 0.5, { sweepTo: 180, attack: 0.03 });
    this.tone('sine', 260, 60, 0.16, 0.45);
  }

  respawn(): void {
    this.burst('bandpass', 300, 0.9, 0.16, 0.3, { sweepTo: 1600, attack: 0.05 });
  }

  /** Runs `play` now, or as soon as the context has finished waking up. */
  private soon(play: () => void): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state === 'running') play();
    else void ctx.resume().then(play, () => undefined);
  }

  click(): void {
    this.soon(() => this.tone('sine', 880, 880, 0.07, 0.05));
  }

  start(): void {
    this.soon(() => {
      this.tone('triangle', 392, 392, 0.1, 0.22);
      this.tone('triangle', 587.33, 587.33, 0.12, 0.4, { delay: 0.09 });
    });
  }

  // --------------------------------------------------------------------------- loops

  /** Per-frame update of the continuous sounds. `active` is false in menus. */
  update(player: PlayerController | null, active: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.wind || !this.slide || !this.zip) return;
    const t = ctx.currentTime;
    let wind = 0.022;
    let windFreq = 380;
    let slide = 0;
    let slideFreq = 900;
    let zip = 0;
    let zipFreq = 80;
    if (player && active) {
      const b = player.body;
      const v = Math.hypot(b.vx, b.vy, b.vz);
      const k = smoothstep(3, 22, v);
      wind = 0.022 + 0.3 * k * k + 0.05 * smoothstep(4, 10, v);
      windFreq = 360 + 900 * k;
      if (player.sliding) {
        slide = 0.05 + 0.2 * clamp01(player.speed / 12);
        slideFreq = 600 + player.speed * 70;
      } else if (player.wallRunning) {
        slide = 0.045;
        slideFreq = 1700;
      }
      if (player.zip) {
        const zk = clamp01(player.zipSpeed / 17.5);
        zip = 0.06 + 0.09 * zk;
        zipFreq = 62 + 70 * zk;
        wind += 0.06;
      }
    }
    this.wind.gain.gain.setTargetAtTime(wind, t, 0.12);
    this.wind.filter.frequency.setTargetAtTime(windFreq, t, 0.15);
    this.slide.gain.gain.setTargetAtTime(slide, t, 0.035);
    this.slide.filter.frequency.setTargetAtTime(slideFreq, t, 0.05);
    this.zip.gain.gain.setTargetAtTime(zip, t, 0.05);
    this.zip.filter.frequency.setTargetAtTime(1500 + zipFreq * 14, t, 0.08);
    for (const osc of this.zipOsc) osc.frequency.setTargetAtTime(zipFreq, t, 0.08);
  }
}
