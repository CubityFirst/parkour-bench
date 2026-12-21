import { clamp, createRandom, lerp, saturate, smoothstep } from '../core/math.ts';
import type { MoveState, PlayerEvent } from '../player/PlayerController.ts';
import type { Surface } from '../world/CollisionWorld.ts';

type NoiseKind = 'white' | 'soft';

/** A short burst of filtered noise: scuffs, slaps, cloth and air. */
interface Burst {
  noise?: NoiseKind;
  filter: BiquadFilterType;
  /** Filter frequency at the start and end, in hertz. */
  from: number;
  to?: number;
  q?: number;
  gain: number;
  attack?: number;
  decay: number;
  pan?: number;
  delay?: number;
  /** Share sent to the echo off nearby walls. */
  echo?: number;
}

/** A pitched sound that fades out: thumps, rings and chimes. */
interface Tone {
  wave?: OscillatorType;
  from: number;
  to?: number;
  gain: number;
  attack?: number;
  decay: number;
  pan?: number;
  delay?: number;
  echo?: number;
}

/** A sound that never stops, only gets louder and quieter. */
interface Loop {
  gain: GainNode;
  filter: BiquadFilterNode;
}

/** Seconds over which a noise loop fades into its own beginning. */
const SEAM = 0.05;

/** What the continuous sounds follow. */
export interface MotionSound {
  state: MoveState;
  speed: number;
  /** Downward speed while falling. */
  falling: number;
  ziplineSpeed: number;
}

/**
 * All sound is generated here with the Web Audio API; no files are loaded.
 * Nothing is created until the first click or key press, because browsers do
 * not allow sound before that.
 */
export class AudioManager {
  private context: AudioContext | null = null;
  private master!: GainNode;
  private dry!: GainNode;
  private echo!: GainNode;
  private noise!: Record<NoiseKind, AudioBuffer>;
  private windLeft!: Loop;
  private windRight!: Loop;
  private slideLow!: Loop;
  private slideHigh!: Loop;
  private brush!: Loop;
  private cableHiss!: Loop;
  private cableHum!: { gain: GainNode; pitches: OscillatorNode[] };
  private city!: Loop;

  private volume = 0.7;
  private paused = false;
  private suspendTimer = 0;
  private foot = 1;
  private gust = 0;
  private readonly random = createRandom(90210);

  /** Call from a click or key press. Safe to call again and again. */
  unlock(): void {
    if (this.context) {
      if (!this.paused && this.context.state === 'suspended') void this.context.resume();
      return;
    }
    if (typeof AudioContext === 'undefined') return;
    try {
      this.context = new AudioContext({ latencyHint: 'interactive' });
    } catch {
      return;
    }
    this.build(this.context);
    this.setVolume(this.volume);
  }

  setVolume(volume: number): void {
    this.volume = clamp(volume, 0, 1);
    if (!this.context) return;
    // Squared, because loudness is not heard in a straight line.
    const target = this.paused ? 0 : this.volume ** 2 * 1.1;
    this.master.gain.setTargetAtTime(target, this.context.currentTime, 0.03);
  }

  /** Fades everything out while the game is paused, and back in afterwards. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!this.context) return;
    const { context } = this;
    window.clearTimeout(this.suspendTimer);
    if (!paused && context.state === 'suspended') void context.resume();
    this.setVolume(this.volume);
    if (paused) this.suspendTimer = window.setTimeout(() => void context.suspend(), 250);
  }

  // --------------------------------------------------------- one-off sounds

  /** Plays what a movement event sounds like on the given surface. */
  play(event: PlayerEvent, strength: number, surface: Surface): void {
    if (!this.context) return;
    switch (event) {
      case 'step':
        this.footstep(strength, surface);
        break;
      case 'jump':
        this.tone({ from: 150, to: 72, gain: 0.24, decay: 0.09 });
        this.burst({ noise: 'soft', filter: 'bandpass', from: 420, to: 1300, q: 0.9, gain: 0.42, attack: 0.03, decay: 0.16 });
        this.burst({ filter: 'bandpass', from: 1700, q: 0.8, gain: 0.09, decay: 0.05, echo: 0.3 });
        break;
      case 'wallJump':
        this.slap(0.9);
        this.burst({ noise: 'soft', filter: 'bandpass', from: 380, to: 1700, q: 0.8, gain: 0.42, attack: 0.04, decay: 0.24 });
        break;
      case 'land':
        this.landing(strength, surface);
        break;
      case 'slide':
        this.burst({ filter: 'bandpass', from: 2300, to: 700, q: 0.7, gain: 0.26, attack: 0.01, decay: 0.22, echo: 0.3 });
        this.tone({ from: 120, to: 60, gain: 0.2, decay: 0.12 });
        break;
      case 'slideEnd':
        this.burst({ noise: 'soft', filter: 'bandpass', from: 700, to: 1100, q: 0.8, gain: 0.12, attack: 0.03, decay: 0.12 });
        break;
      case 'vault':
        this.slap(0.8);
        this.burst({ noise: 'soft', filter: 'bandpass', from: 500, to: 1500, q: 0.8, gain: 0.34, attack: 0.07, decay: 0.2, delay: 0.05 });
        break;
      case 'mantle':
        this.slap(0.75);
        this.slap(0.5, 0.05);
        this.burst({ filter: 'bandpass', from: 900, to: 1500, q: 0.8, gain: 0.15, attack: 0.08, decay: 0.2, delay: 0.14 });
        break;
      case 'wallRun':
        this.slap(0.5);
        this.footstep(1, surface);
        break;
      case 'bump':
        this.tone({ from: 110, to: 48, gain: 0.35 * strength + 0.1, decay: 0.14 });
        this.burst({ noise: 'soft', filter: 'lowpass', from: 700, gain: 0.4 * strength, decay: 0.1 });
        break;
      case 'zipline':
        this.ring([610, 1015, 1690, 2480], 0.1, 0.42);
        this.burst({ filter: 'highpass', from: 2600, gain: 0.16, decay: 0.09, echo: 0.6 });
        break;
      case 'ziplineEnd':
        this.ring([540, 905, 1480], 0.06, 0.3);
        break;
    }
  }

  private footstep(strength: number, surface: Surface): void {
    this.foot = -this.foot;
    const pan = this.foot * 0.14;
    const vary = lerp(0.88, 1.14, this.random());
    const level = lerp(0.45, 1, strength);
    this.tone({ from: 118 * vary, to: 58, gain: 0.2 * level, decay: 0.065, pan });
    this.burst({ filter: 'bandpass', from: 1250 * vary, to: 800, q: 0.8, gain: 0.17 * level, decay: 0.05, pan, echo: 0.35 });
    this.burst({ filter: 'highpass', from: 3400, gain: 0.035 * level, decay: 0.022, pan });
    if (surface === 'metal') this.ring([296 * vary, 517 * vary, 842 * vary], 0.035 * level, 0.13, pan);
    if (surface === 'glass') this.ring([1180 * vary, 1930 * vary], 0.018 * level, 0.06, pan);
  }

  private landing(strength: number, surface: Surface): void {
    const heavy = strength * strength;
    this.tone({ from: lerp(120, 88, strength), to: 40, gain: 0.22 + 0.5 * heavy, decay: 0.1 + 0.12 * strength });
    this.burst({ noise: 'soft', filter: 'lowpass', from: 1200, to: 400, gain: 0.3 + 0.6 * heavy, decay: 0.09 + 0.08 * strength, echo: 0.4 });
    this.burst({ filter: 'bandpass', from: 1500, q: 0.7, gain: 0.1 + 0.12 * strength, decay: 0.05, echo: 0.4 });
    // The second foot comes down a moment later.
    this.burst({ filter: 'bandpass', from: 1100, q: 0.8, gain: 0.09, decay: 0.05, delay: 0.055, pan: 0.15 });
    if (surface === 'metal') this.ring([236, 418, 702, 1130], 0.05 + 0.06 * strength, 0.22);
    if (surface === 'glass') this.ring([1050, 1720, 2610], 0.03, 0.09);
  }

  /** A palm coming down on something solid. */
  private slap(level: number, delay = 0): void {
    this.burst({ filter: 'bandpass', from: 1900, to: 1200, q: 0.9, gain: 0.42 * level, decay: 0.035, delay, echo: 0.5 });
    this.tone({ from: 210, to: 120, gain: 0.22 * level, decay: 0.05, delay });
  }

  private ring(partials: readonly number[], gain: number, decay: number, pan = 0): void {
    partials.forEach((from, i) => this.tone({ from, gain: gain / (1 + i * 0.7), decay: decay / (1 + i * 0.35), pan, echo: 0.4 }));
  }

  private chime(frequency: number, gain: number, decay: number, delay: number, pan = 0): void {
    this.tone({ from: frequency, gain, attack: 0.004, decay, delay, pan, echo: 0.7 });
    this.tone({ from: frequency * 2.001, gain: gain * 0.3, attack: 0.002, decay: decay * 0.5, delay, pan, echo: 0.7 });
    this.tone({ wave: 'triangle', from: frequency * 0.5, gain: gain * 0.35, attack: 0.01, decay: decay * 0.8, delay, pan });
  }

  checkpoint(): void {
    this.chime(659.26, 0.15, 0.7, 0, -0.15);
    this.chime(987.77, 0.17, 1.1, 0.09, 0.15);
    this.burst({ filter: 'highpass', from: 5200, gain: 0.03, attack: 0.02, decay: 0.3, echo: 0.6 });
  }

  finish(): void {
    const notes = [329.63, 493.88, 659.26, 830.61, 987.77, 1479.98];
    notes.forEach((note, i) => this.chime(note, 0.13, 1.9 - i * 0.12, i * 0.085, (i / 5 - 0.5) * 0.6));
    for (const [note, pan] of [[164.81, 0], [246.94, -0.4], [415.3, 0.4], [659.26, 0.1]] as const) {
      this.tone({ wave: 'triangle', from: note, gain: 0.07, attack: 0.35, decay: 3.2, delay: 0.1, pan, echo: 0.5 });
    }
  }

  respawn(): void {
    this.burst({ noise: 'soft', filter: 'bandpass', from: 320, to: 2100, q: 1.1, gain: 0.5, attack: 0.16, decay: 0.12 });
    this.tone({ from: 392, gain: 0.08, attack: 0.02, decay: 0.3, delay: 0.16, echo: 0.6 });
  }

  /** Feedback for menu buttons. */
  click(): void {
    this.tone({ from: 880, to: 620, gain: 0.07, decay: 0.045 });
    this.burst({ filter: 'highpass', from: 3800, gain: 0.05, decay: 0.018 });
  }

  // ------------------------------------------------------ continuous sounds

  /** Follows the movement. Pass null when nobody is moving. */
  update(dt: number, motion: MotionSound | null): void {
    if (!this.context || this.paused) return;
    const now = this.context.currentTime;
    const set = (param: AudioParam, value: number, time = 0.07): void => {
      param.setTargetAtTime(value, now, time);
    };
    this.gust += dt;
    const gust = 0.5 + 0.3 * Math.sin(this.gust * 0.9) + 0.2 * Math.sin(this.gust * 2.3 + 1);

    const speed = motion ? Math.max(motion.speed, motion.falling * 0.8, motion.ziplineSpeed) : 0;
    const wind = smoothstep(4.5, 19, speed);
    const pitch = lerp(260, 1150, wind) * lerp(0.85, 1.15, gust);
    set(this.windLeft.gain.gain, (wind ** 1.2 * 0.66 + 0.012) * lerp(0.75, 1.15, gust), 0.12);
    set(this.windRight.gain.gain, (wind ** 1.2 * 0.66 + 0.012) * lerp(1.15, 0.75, gust), 0.12);
    set(this.windLeft.filter.frequency, pitch, 0.15);
    set(this.windRight.filter.frequency, pitch * 1.12, 0.15);

    const sliding = motion?.state === 'slide' ? saturate(motion.speed / 11) : 0;
    set(this.slideLow.gain.gain, sliding * 0.34, 0.05);
    set(this.slideHigh.gain.gain, sliding ** 2 * 0.11, 0.05);
    set(this.slideLow.filter.frequency, lerp(280, 760, sliding));
    set(this.slideHigh.filter.frequency, lerp(1800, 3600, sliding));

    const brushing = motion?.state === 'wallrun' ? saturate(motion.speed / 10) : 0;
    set(this.brush.gain.gain, brushing * 0.06, 0.06);

    const riding = motion?.state === 'zipline' ? saturate(motion.ziplineSpeed / 17.5) : 0;
    set(this.cableHiss.gain.gain, riding * 0.13, 0.08);
    set(this.cableHiss.filter.frequency, lerp(1500, 4200, riding), 0.1);
    set(this.cableHum.gain.gain, riding * 0.055, 0.08);
    this.cableHum.pitches.forEach((oscillator, i) => {
      set(oscillator.frequency, lerp(120, 430, riding) * (i === 0 ? 1 : 1.503), 0.1);
    });
    set(this.city.gain.gain, 0.05, 0.5);
  }

  // ------------------------------------------------------------- building

  private build(context: AudioContext): void {
    this.master = context.createGain();
    this.master.gain.value = 0;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.16;
    this.master.connect(limiter).connect(context.destination);
    this.dry = context.createGain();
    this.dry.connect(this.master);

    this.noise = { white: this.createNoise(context, 2, false), soft: this.createNoise(context, 5, true) };

    // A short, dull echo off the buildings around, so nothing sounds boxed in.
    const convolver = context.createConvolver();
    convolver.buffer = this.createEcho(context);
    this.echo = context.createGain();
    this.echo.gain.value = 0.5;
    this.echo.connect(convolver).connect(this.master);

    this.windLeft = this.createLoop(context, 'soft', 'bandpass', 300, 0.7, -0.75, 0);
    this.windRight = this.createLoop(context, 'soft', 'bandpass', 340, 0.7, 0.75, 2.1);
    this.slideLow = this.createLoop(context, 'soft', 'bandpass', 500, 0.8, 0, 1.2);
    this.slideHigh = this.createLoop(context, 'white', 'bandpass', 2600, 0.7, 0, 0.4);
    this.brush = this.createLoop(context, 'white', 'bandpass', 1500, 0.9, 0, 0.9);
    this.cableHiss = this.createLoop(context, 'white', 'bandpass', 2400, 1.6, 0, 0.2);
    this.city = this.createLoop(context, 'soft', 'lowpass', 210, 0.4, 0, 3.3);

    const hum = context.createGain();
    hum.gain.value = 0;
    const soften = context.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 1500;
    soften.connect(hum).connect(this.dry);
    const pitches = [0, 1].map(() => {
      const oscillator = context.createOscillator();
      oscillator.type = 'sawtooth';
      oscillator.frequency.value = 120;
      oscillator.connect(soften);
      oscillator.start();
      return oscillator;
    });
    this.cableHum = { gain: hum, pitches };
  }

  private createLoop(
    context: AudioContext,
    kind: NoiseKind,
    type: BiquadFilterType,
    frequency: number,
    q: number,
    pan: number,
    offset: number,
  ): Loop {
    const source = context.createBufferSource();
    source.buffer = this.noise[kind];
    source.loop = true;
    // The end of the buffer blends into this point, see createNoise.
    source.loopStart = SEAM;
    source.loopEnd = source.buffer.duration;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.value = 0;
    const panner = context.createStereoPanner();
    panner.pan.value = pan;
    source.connect(filter).connect(gain).connect(panner).connect(this.dry);
    source.start(0, offset % source.buffer.duration);
    return { gain, filter };
  }

  /** `soft` noise loses level towards high pitches, like wind and cloth. */
  private createNoise(context: AudioContext, seconds: number, soft: boolean): AudioBuffer {
    const length = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    // Paul Kellet's filter for pink noise, in its short form.
    let [b0, b1, b2] = [0, 0, 0];
    for (let i = 0; i < length; i++) {
      const white = this.random() * 2 - 1;
      if (!soft) {
        data[i] = white;
        continue;
      }
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.22;
    }
    // Blend the end into the start, so the loop has no audible seam.
    const seam = Math.floor(context.sampleRate * SEAM);
    for (let i = 0; i < seam; i++) {
      const t = i / seam;
      const at = length - seam + i;
      data[at] = (data[at] ?? 0) * (1 - t) + (data[i] ?? 0) * t;
    }
    return buffer;
  }

  private createEcho(context: AudioContext): AudioBuffer {
    const length = Math.floor(context.sampleRate * 0.9);
    const buffer = context.createBuffer(2, length, context.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let smooth = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Sound gets duller each time it bounces.
        smooth += (this.random() * 2 - 1 - smooth) * lerp(0.55, 0.12, t);
        data[i] = smooth * Math.exp(-t * 6.5) * (t < 0.012 ? 0 : 1);
      }
    }
    return buffer;
  }

  private burst(spec: Burst): void {
    const { context } = this;
    if (!context || this.paused) return;
    const start = context.currentTime + (spec.delay ?? 0);
    const attack = spec.attack ?? 0.002;
    const end = start + attack + spec.decay * 3;
    const source = context.createBufferSource();
    source.buffer = this.noise[spec.noise ?? 'white'];
    const filter = context.createBiquadFilter();
    filter.type = spec.filter;
    filter.Q.value = spec.q ?? 0.7;
    filter.frequency.setValueAtTime(spec.from, start);
    if (spec.to) filter.frequency.exponentialRampToValueAtTime(spec.to, start + attack + spec.decay);
    source.connect(filter);
    this.shape(context, filter, spec, start, attack);
    source.start(start, this.random() * (source.buffer.duration - 0.6));
    source.stop(end);
  }

  private tone(spec: Tone): void {
    const { context } = this;
    if (!context || this.paused) return;
    const start = context.currentTime + (spec.delay ?? 0);
    const attack = spec.attack ?? 0.002;
    const oscillator = context.createOscillator();
    oscillator.type = spec.wave ?? 'sine';
    oscillator.frequency.setValueAtTime(spec.from, start);
    if (spec.to) oscillator.frequency.exponentialRampToValueAtTime(spec.to, start + attack + spec.decay);
    this.shape(context, oscillator, spec, start, attack);
    oscillator.start(start);
    oscillator.stop(start + attack + spec.decay * 3);
  }

  /** Volume envelope, stereo position and echo, shared by all one-off sounds. */
  private shape(context: AudioContext, input: AudioNode, spec: Burst | Tone, start: number, attack: number): void {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(spec.gain, start + attack);
    gain.gain.setTargetAtTime(0, start + attack, spec.decay * 0.45);
    const panner = context.createStereoPanner();
    panner.pan.value = spec.pan ?? 0;
    input.connect(gain).connect(panner).connect(this.dry);
    if (spec.echo) {
      const send = context.createGain();
      send.gain.value = spec.echo;
      panner.connect(send).connect(this.echo);
    }
  }

  dispose(): void {
    window.clearTimeout(this.suspendTimer);
    void this.context?.close();
    this.context = null;
  }
}
