/**
 * All sound, synthesised with the Web Audio API. Movement sounds are one-shot voices built
 * from filtered noise and short tones; wind, city air, sliding, wall running and the cable
 * are looping layers whose level and pitch follow the player.
 *
 * Signal path: voices and loops -> compressor -> pause gate -> volume -> speakers.
 */
import type { MoveMode, PlayerEvent } from '../player/types';

type ContextFactory = () => BaseAudioContext | null;

/** Trim after the compressor (which adds make-up gain of its own) to keep headroom. */
const OUTPUT_TRIM = 0.8;
const MAX_VOICES = 48;

interface Graph {
  ctx: BaseAudioContext;
  bus: DynamicsCompressorNode;
  gate: GainNode;
  volume: GainNode;
  white: AudioBuffer;
  brown: AudioBuffer;
}

/** A continuous layer. `gain` is its level; `filter` and `pitched` are what follows the player. */
interface Loop {
  gain: GainNode;
  filter: BiquadFilterNode;
  pitched: OscillatorNode[];
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
}

interface Shot {
  /** Seconds from now. */
  delay?: number;
  duration: number;
  level: number;
  attack?: number;
  /** Start frequency: the filter for noise, the oscillator for tones. */
  freq: number;
  freqEnd?: number;
  pan?: number;
  out?: AudioNode;
}

interface NoiseShot extends Shot {
  type?: BiquadFilterType;
  q?: number;
}

interface ToneShot extends Shot {
  wave?: OscillatorType;
}

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));
const between = (min: number, max: number): number => min + Math.random() * (max - min);

function browserContext(): BaseAudioContext | null {
  try {
    const Context =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    return Context ? new Context({ latencyHint: 'interactive' }) : null;
  } catch {
    return null;
  }
}

/** Real output contexts can be suspended and closed; offline ones (used to measure levels) can't. */
function isLive(ctx: BaseAudioContext): ctx is AudioContext {
  return typeof AudioContext !== 'undefined' && ctx instanceof AudioContext;
}

export class AudioManager {
  private graph: Graph | null = null;
  private volume = 0.7;
  private paused = false;
  private suspendTimer: ReturnType<typeof setTimeout> | undefined;
  private voices = 0;
  private readonly lastPlayed = new Map<string, number>();
  private readonly levels = new Map<AudioParam, number>();

  private wind: Loop | null = null;
  private whistle: Loop | null = null;
  private air: Loop | null = null;
  private slide: Loop | null = null;
  private wall: Loop | null = null;
  private zip: Loop | null = null;
  private fanfare: GainNode | null = null;
  private airTime = 0;
  private foot = 1;

  constructor(private readonly createContext: ContextFactory = browserContext) {}

  /** Must first be called from a user gesture; safe to call again. */
  unlock(): void {
    try {
      this.graph ??= this.build();
      const ctx = this.graph?.ctx;
      if (ctx && isLive(ctx) && ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch (error) {
      console.warn('Audio unavailable', error);
      this.graph = null;
    }
  }

  setVolume(volume: number): void {
    this.volume = clamp01(volume);
    if (this.graph) this.glide(this.graph.volume.gain, this.outputLevel(), 0.03);
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) this.fadeFanfare();
    const graph = this.graph;
    if (!graph) return;
    clearTimeout(this.suspendTimer);
    const { ctx, gate } = graph;
    gate.gain.cancelScheduledValues(ctx.currentTime);
    gate.gain.setTargetAtTime(paused ? 0 : 1, ctx.currentTime, 0.03);
    if (!isLive(ctx)) return;
    // Suspend once the fade is out, so loops pick up where they left off.
    if (paused) this.suspendTimer = setTimeout(() => ctx.suspend().catch(() => {}), 220);
    else ctx.resume().catch(() => {});
  }

  handle(event: PlayerEvent): void {
    if (!this.graph) return;
    switch (event.type) {
      case 'footstep':
        this.footstep(event.speed, event.onWall);
        break;
      case 'jump':
        this.jump();
        break;
      case 'land':
        this.land(event.impact, event.hard);
        break;
      case 'roll':
        this.roll();
        break;
      case 'slideStart':
        this.startSlide();
        break;
      case 'slideEnd':
        this.slide = this.stopLoop(this.slide, 0.07);
        break;
      case 'wallrunStart':
        this.startWallRun(event.side);
        break;
      case 'wallrunEnd':
        this.wall = this.stopLoop(this.wall, 0.08);
        break;
      case 'walljump':
        this.wall = this.stopLoop(this.wall, 0.05);
        this.wallJump();
        break;
      case 'vault':
        this.scramble(0.34);
        break;
      case 'mantle':
        this.scramble(0.5);
        break;
      case 'pad':
        this.boing();
        break;
      case 'zipStart':
        this.startZip();
        break;
      case 'zipEnd':
        this.zip = this.stopLoop(this.zip, 0.08);
        this.release();
        break;
    }
  }

  /** Called every rendered frame while playing. */
  update(dt: number, speed: number, mode: MoveMode): void {
    if (!this.graph) return;
    // Belt and braces: a loop must never outlive its move, even if its end event was lost.
    if (mode !== 'slide') this.slide = this.stopLoop(this.slide, 0.07);
    if (mode !== 'wallrun') this.wall = this.stopLoop(this.wall, 0.08);
    if (mode !== 'zipline') this.zip = this.stopLoop(this.zip, 0.08);

    const airborne = mode === 'air' || mode === 'zipline';
    this.airTime = airborne ? this.airTime + dt : 0;
    const rush = clamp01((speed - 3) / 12);
    let level = 0.012 + rush ** 1.5 * 0.13;
    if (airborne) level += 0.04 + Math.min(1.4, this.airTime) * 0.065;
    if (mode === 'zipline') level += 0.05;
    if (mode === 'wallrun') level += 0.03;

    if (this.wind) {
      this.glide(this.wind.gain.gain, level, airborne ? 0.12 : 0.25);
      this.glide(this.wind.filter.frequency, 380 + rush * 1500 + (airborne ? 650 : 0), 0.2);
    }
    if (this.whistle) {
      this.glide(this.whistle.gain.gain, Math.max(0, level - 0.08) * 0.22, 0.2);
      this.glide(this.whistle.filter.frequency, 700 + rush * 900, 0.3);
    }
    if (this.slide) {
      const pace = clamp01((speed - 1) / 10);
      // Silent when crouched and still.
      this.glide(this.slide.gain.gain, speed < 0.5 ? 0 : 0.02 + pace * 0.2, 0.06);
      this.glide(this.slide.filter.frequency, 700 + pace * 1900, 0.08);
    }
    if (this.zip) {
      const pace = clamp01(speed / 17);
      this.glide(this.zip.gain.gain, 0.04 + pace * 0.07, 0.1);
      this.glide(this.zip.pitched[0].frequency, 150 + pace * 260, 0.1);
      this.glide(this.zip.pitched[1].frequency, (150 + pace * 260) * 1.503, 0.1);
      this.glide(this.zip.filter.frequency, 900 + pace * 1800, 0.1);
    }
  }

  checkpoint(): void {
    if (!this.graph || !this.ready('checkpoint', 0.3)) return;
    this.bell(659.25, 0, 0.16, 0.7);
    this.bell(987.77, 0.11, 0.15, 1.0);
  }

  finish(): void {
    const graph = this.graph;
    if (!graph) return;
    this.stopMovement();
    this.fadeFanfare();
    const out = graph.ctx.createGain();
    out.connect(graph.bus);
    this.fanfare = out;
    // A rising D major figure that settles into a held chord.
    const rise = [293.66, 369.99, 440, 587.33];
    rise.forEach((freq, i) => this.bell(freq, i * 0.13, 0.14, 0.6, out));
    for (const freq of [293.66, 440, 587.33, 739.99]) {
      this.tone({ wave: 'triangle', freq, delay: 0.54, attack: 0.09, duration: 2.1, level: 0.07, out });
    }
    this.tone({ freq: 146.83, delay: 0.54, attack: 0.05, duration: 2.2, level: 0.16, out });
    this.bell(1174.66, 0.62, 0.07, 1.6, out);
    this.noise({ type: 'highpass', freq: 5000, delay: 0.54, attack: 0.2, duration: 1.6, level: 0.025, out });
  }

  respawn(): void {
    if (!this.graph || !this.ready('respawn', 0.25)) return;
    this.stopMovement();
    this.noise({ type: 'bandpass', freq: 2600, freqEnd: 260, q: 1.2, attack: 0.04, duration: 0.34, level: 0.3 });
    this.noise({ type: 'bandpass', freq: 300, freqEnd: 1500, q: 1.4, delay: 0.24, attack: 0.16, duration: 0.36, level: 0.16 });
    this.tone({ freq: 220, freqEnd: 90, duration: 0.3, level: 0.12 });
  }

  dispose(): void {
    clearTimeout(this.suspendTimer);
    const graph = this.graph;
    if (!graph) return;
    this.stopMovement();
    this.air = this.stopLoop(this.air, 0.01);
    this.wind = this.stopLoop(this.wind, 0.01);
    this.whistle = this.stopLoop(this.whistle, 0.01);
    if (isLive(graph.ctx)) graph.ctx.close().catch(() => {});
    this.graph = null;
    this.levels.clear();
    this.lastPlayed.clear();
  }

  // ---------------------------------------------------------------- movement sounds

  private footstep(speed: number, onWall: boolean): void {
    if (!this.ready('footstep', 0.11)) return;
    this.foot = -this.foot;
    const effort = clamp01((speed - 4) / 6);
    const level = 0.6 + effort * 0.4;
    const pan = this.foot * 0.18;
    if (onWall) {
      // Higher and hollow: soles slapping a panel rather than a roof.
      this.noise({ type: 'bandpass', freq: between(1500, 2100), q: 4, duration: 0.07, level: 0.3, pan });
      this.tone({ freq: between(190, 230), freqEnd: 130, duration: 0.09, level: 0.11, pan });
      return;
    }
    this.tone({ freq: between(105, 135), freqEnd: 55, duration: 0.09, level: 0.17 * level, pan });
    this.noise({
      type: 'bandpass',
      freq: between(700, 1000) + effort * 1100,
      q: between(0.9, 1.6),
      duration: between(0.05, 0.08),
      level: 0.2 * level,
      pan,
    });
    this.noise({ type: 'highpass', freq: 3800, delay: 0.012, duration: 0.03, level: 0.03 + effort * 0.04, pan });
  }

  private jump(): void {
    if (!this.ready('jump', 0.12)) return;
    this.tone({ freq: 140, freqEnd: 70, duration: 0.11, level: 0.18 });
    this.noise({ type: 'bandpass', freq: 420, freqEnd: 1500, q: 1.1, attack: 0.03, duration: 0.22, level: 0.2 });
    // A short breath of effort.
    this.noise({ type: 'bandpass', freq: between(820, 960), q: 6, delay: 0.015, attack: 0.025, duration: 0.14, level: 0.11 });
  }

  private land(impact: number, hard: boolean): void {
    if (!this.ready('land', 0.1)) return;
    const weight = clamp01((impact - 3) / 16);
    // A roll spreads the blow, so the thud under it stays soft.
    const rolled = this.graph!.ctx.currentTime - (this.lastPlayed.get('roll') ?? -Infinity) < 0.05;
    const heavy = hard && !rolled;
    this.tone({ freq: 120 - weight * 30, freqEnd: 40, duration: 0.14 + weight * 0.22, level: 0.2 + weight * 0.32 });
    this.noise({ type: 'lowpass', freq: 700 + weight * 1100, duration: 0.09 + weight * 0.16, level: 0.16 + weight * 0.26 });
    if (heavy) {
      this.tone({ freq: 68, freqEnd: 34, duration: 0.45, level: 0.3 });
      this.noise({ type: 'bandpass', freq: 2200, q: 0.8, delay: 0.025, duration: 0.24, level: 0.12 });
      this.noise({ type: 'bandpass', freq: 640, freqEnd: 430, q: 7, delay: 0.09, attack: 0.03, duration: 0.3, level: 0.15 });
    }
  }

  private roll(): void {
    if (!this.graph || !this.ready('roll', 0.3)) return;
    [0, 0.13, 0.29].forEach((delay, i) => {
      this.tone({ freq: 105 - i * 12, freqEnd: 45, delay, duration: 0.13, level: 0.2 - i * 0.04 });
      this.noise({ type: 'lowpass', freq: 1300 - i * 200, delay, duration: 0.12, level: 0.17 - i * 0.03 });
    });
    this.noise({ type: 'bandpass', freq: 500, freqEnd: 1700, q: 0.9, attack: 0.18, duration: 0.5, level: 0.17 });
  }

  private wallJump(): void {
    if (!this.ready('walljump', 0.15)) return;
    this.noise({ type: 'bandpass', freq: 1700, q: 3, duration: 0.07, level: 0.3 });
    this.tone({ freq: 190, freqEnd: 80, duration: 0.12, level: 0.2 });
    this.noise({ type: 'bandpass', freq: 500, freqEnd: 2100, q: 1.1, attack: 0.04, duration: 0.3, level: 0.26 });
  }

  /** Vaults and climbs: a hand slaps the edge, then clothes rustle as the body goes over. */
  private scramble(duration: number): void {
    if (!this.ready('scramble', 0.2)) return;
    this.noise({ type: 'bandpass', freq: 1200, q: 1.4, duration: 0.05, level: 0.26 });
    this.tone({ freq: 160, freqEnd: 80, duration: 0.08, level: 0.15 });
    for (let i = 0; i < 4; i++) {
      this.noise({
        type: 'bandpass',
        freq: between(1800, 3400),
        q: 0.8,
        delay: 0.04 + (i * duration) / 5 + between(0, 0.025),
        attack: 0.025,
        duration: between(0.08, 0.14),
        level: 0.09,
        pan: i % 2 ? 0.2 : -0.2,
      });
    }
    this.noise({ type: 'bandpass', freq: 450, freqEnd: 1100, q: 1, attack: duration * 0.5, duration, level: 0.13 });
  }

  private boing(): void {
    if (!this.ready('pad', 0.3)) return;
    this.tone({ freq: 110, freqEnd: 440, attack: 0.006, duration: 0.42, level: 0.24 });
    this.tone({ wave: 'triangle', freq: 220, freqEnd: 660, delay: 0.02, duration: 0.3, level: 0.09 });
    this.tone({ freq: 70, freqEnd: 45, duration: 0.2, level: 0.22 });
    this.noise({ type: 'bandpass', freq: 600, freqEnd: 2600, q: 1.2, attack: 0.1, duration: 0.45, level: 0.16 });
  }

  private release(): void {
    if (!this.ready('release', 0.2)) return;
    this.noise({ type: 'bandpass', freq: 2400, q: 5, duration: 0.04, level: 0.22 });
    this.noise({ type: 'bandpass', freq: 1500, freqEnd: 400, q: 1, attack: 0.03, duration: 0.3, level: 0.18 });
  }

  // ---------------------------------------------------------------- looping layers

  private startSlide(): void {
    if (!this.graph || this.slide) return;
    this.noise({ type: 'bandpass', freq: 1900, freqEnd: 700, q: 0.8, duration: 0.2, level: 0.18 });
    this.tone({ freq: 115, freqEnd: 60, duration: 0.14, level: 0.17 });
    const loop = this.noiseLoop(this.graph.white, 'bandpass', 1900, 0.7);
    this.slide = loop;
    this.glide(loop.gain.gain, 0.18, 0.04);
  }

  private startWallRun(side: -1 | 1): void {
    if (!this.graph) return;
    this.noise({ type: 'bandpass', freq: 1500, q: 2.5, duration: 0.09, level: 0.22, pan: side * 0.4 });
    if (this.wall) return;
    const loop = this.noiseLoop(this.graph.white, 'bandpass', 2600, 1.3, side * 0.45);
    this.wall = loop;
    this.glide(loop.gain.gain, 0.055, 0.08);
  }

  private startZip(): void {
    const graph = this.graph;
    if (!graph || this.zip) return;
    this.noise({ type: 'bandpass', freq: 3000, q: 8, duration: 0.09, level: 0.3 });
    this.tone({ wave: 'triangle', freq: 880, freqEnd: 620, duration: 0.18, level: 0.1 });
    const { ctx } = graph;
    const loop = this.noiseLoop(graph.white, 'bandpass', 1200, 2.2);
    const motor = ctx.createGain();
    motor.gain.value = 0.35;
    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 1100;
    motor.connect(soften).connect(loop.gain);
    loop.nodes.push(motor, soften);
    for (const [wave, freq] of [['triangle', 190], ['sawtooth', 286]] as const) {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.value = freq;
      osc.connect(motor);
      osc.start();
      loop.pitched.push(osc);
      loop.sources.push(osc);
    }
    // Pulley chatter: a fast wobble on the motor level.
    this.wobble(loop, motor.gain, 23, 0.14);
    this.zip = loop;
    this.glide(loop.gain.gain, 0.09, 0.08);
  }

  private stopMovement(): void {
    this.slide = this.stopLoop(this.slide, 0.05);
    this.wall = this.stopLoop(this.wall, 0.05);
    this.zip = this.stopLoop(this.zip, 0.05);
    this.airTime = 0;
    if (this.wind) this.glide(this.wind.gain.gain, 0.012, 0.15);
    if (this.whistle) this.glide(this.whistle.gain.gain, 0, 0.15);
  }

  // ---------------------------------------------------------------- building blocks

  private outputLevel(): number {
    // Perceived loudness is far from linear in gain.
    return OUTPUT_TRIM * this.volume ** 1.6;
  }

  private build(): Graph | null {
    const ctx = this.createContext();
    if (!ctx) return null;
    const bus = ctx.createDynamicsCompressor();
    bus.threshold.value = -16;
    bus.knee.value = 10;
    bus.ratio.value = 12;
    bus.attack.value = 0.003;
    bus.release.value = 0.2;
    const gate = ctx.createGain();
    gate.gain.value = this.paused ? 0 : 1;
    const volume = ctx.createGain();
    volume.gain.value = this.outputLevel();
    bus.connect(gate).connect(volume).connect(ctx.destination);

    const graph: Graph = { ctx, bus, gate, volume, white: whiteNoise(ctx), brown: brownNoise(ctx) };
    this.graph = graph;

    this.wind = this.noiseLoop(graph.white, 'lowpass', 400, 0.6);
    this.wobble(this.wind, this.wind.filter.frequency, 0.37, 120);
    this.wind.gain.gain.value = 0.012;
    this.whistle = this.noiseLoop(graph.white, 'bandpass', 800, 7);
    this.wobble(this.whistle, this.whistle.filter.frequency, 0.23, 90);
    // Distant city: a low, slowly breathing rumble.
    this.air = this.noiseLoop(graph.brown, 'lowpass', 520, 0.5);
    this.air.gain.gain.value = 0.034;
    this.wobble(this.air, this.air.gain.gain, 0.09, 0.01);
    return graph;
  }

  private noiseLoop(buffer: AudioBuffer, type: BiquadFilterType, freq: number, q: number, pan = 0): Loop {
    const { ctx, bus } = this.graph!;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain);
    const tail = this.panned(gain, pan);
    tail.connect(bus);
    source.start(0, Math.random() * buffer.duration);
    return { gain, filter, pitched: [], sources: [source], nodes: [source, filter, gain, tail] };
  }

  /** Adds a slow oscillation to a parameter for as long as the loop lives. */
  private wobble(loop: Loop, param: AudioParam, rate: number, depth: number): void {
    const { ctx } = this.graph!;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rate;
    const amount = ctx.createGain();
    amount.gain.value = depth;
    lfo.connect(amount).connect(param);
    lfo.start();
    loop.sources.push(lfo);
    loop.nodes.push(lfo, amount);
  }

  /** Fades a loop out and frees it. Always returns null, for `this.x = this.stopLoop(this.x)`. */
  private stopLoop(loop: Loop | null, fade: number): null {
    if (!loop || !this.graph) return null;
    const now = this.graph.ctx.currentTime;
    const { gain } = loop.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0, now, fade / 3);
    for (const param of [gain, loop.filter.frequency, ...loop.pitched.map((osc) => osc.frequency)]) {
      this.levels.delete(param);
    }
    loop.sources[0].onended = () => loop.nodes.forEach((node) => node.disconnect());
    for (const source of loop.sources) source.stop(now + fade * 2);
    return null;
  }

  /** Eases a parameter toward a target, without queueing an event when nothing has changed. */
  private glide(param: AudioParam, target: number, timeConstant: number): void {
    const previous = this.levels.get(param);
    if (previous !== undefined && Math.abs(previous - target) <= Math.abs(target) * 0.02) return;
    this.levels.set(param, target);
    param.setTargetAtTime(target, this.graph!.ctx.currentTime, timeConstant);
  }

  /** Rate limit, so a burst of simulation steps can't stack copies of one sound. */
  private ready(name: string, gap: number): boolean {
    const now = this.graph!.ctx.currentTime;
    if (now - (this.lastPlayed.get(name) ?? -Infinity) < gap) return false;
    this.lastPlayed.set(name, now);
    return true;
  }

  private panned(node: AudioNode, pan: number): AudioNode {
    const ctx = this.graph!.ctx;
    if (!pan || !ctx.createStereoPanner) return node;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    node.connect(panner);
    return panner;
  }

  private noise(shot: NoiseShot): void {
    const graph = this.graph;
    if (!graph || this.voices >= MAX_VOICES) return;
    const { ctx, white } = graph;
    const start = ctx.currentTime + (shot.delay ?? 0);
    const source = ctx.createBufferSource();
    source.buffer = white;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = shot.type ?? 'bandpass';
    filter.Q.value = shot.q ?? 0.7;
    sweep(filter.frequency, shot.freq, shot.freqEnd, start, shot.duration);
    source.connect(filter);
    this.play(source, filter, shot, start, Math.random() * white.duration);
  }

  private tone(shot: ToneShot): void {
    const graph = this.graph;
    if (!graph || this.voices >= MAX_VOICES) return;
    const start = graph.ctx.currentTime + (shot.delay ?? 0);
    const osc = graph.ctx.createOscillator();
    osc.type = shot.wave ?? 'sine';
    sweep(osc.frequency, shot.freq, shot.freqEnd, start, shot.duration);
    this.play(osc, osc, shot, start);
  }

  /** A soft struck note: a fundamental with two quieter, faster-dying partials. */
  private bell(freq: number, delay: number, level: number, duration: number, out?: AudioNode): void {
    this.tone({ freq, delay, duration, level, out });
    this.tone({ freq: freq * 2, delay, duration: duration * 0.55, level: level * 0.3, out });
    this.tone({ freq: freq * 3.01, delay, duration: duration * 0.25, level: level * 0.12, out });
  }

  /** Gives a source an attack/decay envelope, starts it and cleans up when it ends. */
  private play(
    source: AudioScheduledSourceNode,
    tail: AudioNode,
    shot: Shot,
    start: number,
    offset?: number,
  ): void {
    const { ctx, bus } = this.graph!;
    const envelope = ctx.createGain();
    const attack = Math.min(shot.attack ?? 0.004, shot.duration * 0.8);
    envelope.gain.setValueAtTime(0, ctx.currentTime);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(shot.level, start + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0005, start + shot.duration);
    tail.connect(envelope);
    const end = this.panned(envelope, shot.pan ?? 0);
    end.connect(shot.out ?? bus);

    this.voices++;
    source.onended = () => {
      this.voices--;
      source.disconnect();
      tail.disconnect();
      envelope.disconnect();
      end.disconnect();
    };
    if (offset === undefined) source.start(start);
    else (source as AudioBufferSourceNode).start(start, offset);
    source.stop(start + shot.duration + 0.02);
  }

  private fadeFanfare(): void {
    const fanfare = this.fanfare;
    if (!fanfare || !this.graph) return;
    this.fanfare = null;
    const now = this.graph.ctx.currentTime;
    fanfare.gain.setTargetAtTime(0, now, 0.08);
  }
}

function sweep(param: AudioParam, from: number, to: number | undefined, start: number, duration: number): void {
  param.setValueAtTime(from, start);
  if (to !== undefined) param.exponentialRampToValueAtTime(to, start + duration);
}

function whiteNoise(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Noise weighted toward low frequencies, with its ends matched so it loops without a click. */
function brownNoise(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let value = 0;
  for (let i = 0; i < data.length; i++) {
    value = (value + (Math.random() * 2 - 1) * 0.02) / 1.02;
    data[i] = value * 3.5;
  }
  const drift = data[data.length - 1] - data[0];
  for (let i = 0; i < data.length; i++) data[i] -= (drift * i) / (data.length - 1);
  return buffer;
}
