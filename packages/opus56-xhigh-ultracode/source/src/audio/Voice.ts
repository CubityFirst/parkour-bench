import type { SoundKit } from './SoundKit';

/** Where a voice goes: the direct path plus, if the bus has one, the echo of the city. */
export interface Bus {
  dry: AudioNode;
  echo: AudioNode | null;
}

export interface VoiceOptions {
  level?: number;
  /** -1 left .. 1 right. */
  pan?: number;
  /** Share sent into the echo. */
  echo?: number;
  /** For loops, chords and the finish bells: not counted in the voice limit and never cut by it. */
  keep?: boolean;
}

export interface FilterSpec {
  type: BiquadFilterType;
  frequency: number;
  q: number;
  /** Optional glide to another frequency, with this time constant. */
  to?: number;
  glide?: number;
}

/** Attack ramps up linearly, decay is an exponential time constant: struck things sound like that. */
interface Envelope {
  /** Seconds after the start of the voice. */
  at?: number;
  attack: number;
  hold?: number;
  decay: number;
  level: number;
}

export interface NoiseLayer extends Envelope {
  buffer: AudioBuffer;
  rate?: number;
  filters?: readonly FilterSpec[];
}

export interface ToneLayer extends Envelope {
  frequency: number;
  /** Pitch the tone falls (or rises) to, with time constant `glide`. */
  to?: number;
  glide?: number;
  detune?: number;
  pan?: number;
  wave?: PeriodicWave;
}

export interface HitLayer {
  buffer: AudioBuffer;
  at?: number;
  rate?: number;
  level: number;
  filters?: readonly FilterSpec[];
}

/** After this many time constants an exponential decay is 87 dB down and can be cut unnoticed. */
const DECAY_LENGTH = 10;

export const band = (frequency: number, q: number, to?: number, glide?: number): FilterSpec => ({
  type: 'bandpass',
  frequency,
  q,
  to,
  glide,
});
export const low = (frequency: number, to?: number, glide?: number): FilterSpec => ({
  type: 'lowpass',
  frequency,
  q: 0.6,
  to,
  glide,
});
export const high = (frequency: number): FilterSpec => ({ type: 'highpass', frequency, q: 0.6 });

/**
 * One sound made of layers that share level, position and echo. Every layer stops by itself; the
 * SoundKit unplugs the voice once `end` has passed.
 */
export class Voice {
  readonly input: GainNode;
  end: number;
  readonly keep: boolean;
  /** Already fading out after `release`. */
  released = false;

  private readonly outputs: AudioNode[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];

  constructor(
    private readonly kit: SoundKit,
    bus: Bus,
    readonly start: number,
    { level = 1, pan = 0, echo = 0, keep = false }: VoiceOptions = {},
  ) {
    const { context } = kit;
    this.keep = keep;
    this.end = start;
    this.input = context.createGain();
    this.input.gain.value = level;
    let output: AudioNode = this.input;
    if (pan !== 0) {
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      // Mono and stereo input are panned with different gain. Layers of both kinds come and go within
      // a voice, so without a fixed channel count the level would jump by 3 dB, audible as a click.
      panner.channelCount = 2;
      panner.channelCountMode = 'explicit';
      output = output.connect(panner);
    }
    output.connect(bus.dry);
    this.outputs.push(output);
    if (bus.echo && echo > 0) {
      const send = context.createGain();
      send.gain.value = echo;
      output.connect(send).connect(bus.echo);
      this.outputs.push(send);
    }
  }

  /** Filtered noise. Starts somewhere random in the buffer, so no two are alike. */
  noise(layer: NoiseLayer): this {
    const source = this.bufferSource(layer.buffer, layer.rate);
    source.loop = true;
    const at = this.start + (layer.at ?? 0);
    const end = this.through(source, layer.filters, at).connect(this.envelope(layer));
    end.connect(this.input);
    source.start(at, this.kit.random() * layer.buffer.duration);
    this.stopAt(source, at + layer.attack + (layer.hold ?? 0) + layer.decay * DECAY_LENGTH);
    return this;
  }

  tone(layer: ToneLayer): this {
    const { context } = this.kit;
    const oscillator = context.createOscillator();
    if (layer.wave) oscillator.setPeriodicWave(layer.wave);
    if (layer.detune) oscillator.detune.value = layer.detune;
    const at = this.start + (layer.at ?? 0);
    oscillator.frequency.setValueAtTime(layer.frequency, at);
    if (layer.to !== undefined) oscillator.frequency.setTargetAtTime(layer.to, at, layer.glide ?? 0.02);
    let output: AudioNode = oscillator.connect(this.envelope(layer));
    if (layer.pan) {
      const panner = context.createStereoPanner();
      panner.pan.value = layer.pan;
      output = output.connect(panner);
    }
    output.connect(this.input);
    oscillator.start(at);
    this.stopAt(oscillator, at + layer.attack + (layer.hold ?? 0) + layer.decay * DECAY_LENGTH);
    return this;
  }

  /** Plays a rendered object (deck, glass, bell) once. */
  hit(layer: HitLayer): this {
    const source = this.bufferSource(layer.buffer, layer.rate);
    const at = this.start + (layer.at ?? 0);
    const gain = this.kit.context.createGain();
    gain.gain.value = layer.level;
    this.through(source, layer.filters, at).connect(gain).connect(this.input);
    source.start(at);
    this.stopAt(source, at + layer.buffer.duration / (layer.rate ?? 1));
    return this;
  }

  /** Endless source for a loop; it runs until `release`. The caller wires it into `input`. */
  loop(buffer: AudioBuffer, rate = 1): AudioBufferSourceNode {
    const source = this.bufferSource(buffer, rate);
    source.loop = true;
    source.start(this.start, this.kit.random() * buffer.duration);
    this.sources.push(source);
    this.end = Infinity;
    return source;
  }

  /** Same for an oscillator. */
  drone(wave: PeriodicWave, frequency: number): OscillatorNode {
    const oscillator = this.kit.context.createOscillator();
    oscillator.setPeriodicWave(wave);
    oscillator.frequency.value = frequency;
    oscillator.start(this.start);
    this.sources.push(oscillator);
    this.end = Infinity;
    return oscillator;
  }

  /** Fades out without a click and stops all layers. */
  release(t: number, decay = 0.01): void {
    const stop = t + decay * DECAY_LENGTH;
    this.released = true;
    if (stop >= this.end) return;
    this.input.gain.setTargetAtTime(0, t, decay);
    for (const source of this.sources) source.stop(stop);
    this.end = stop;
  }

  disconnect(): void {
    for (const output of this.outputs) output.disconnect();
  }

  private bufferSource(buffer: AudioBuffer, rate = 1): AudioBufferSourceNode {
    const source = this.kit.context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    return source;
  }

  private through(node: AudioNode, filters: readonly FilterSpec[] = [], at: number): AudioNode {
    let output = node;
    for (const spec of filters) {
      const filter = this.kit.context.createBiquadFilter();
      filter.type = spec.type;
      filter.Q.value = spec.q;
      filter.frequency.setValueAtTime(spec.frequency, at);
      if (spec.to !== undefined) filter.frequency.setTargetAtTime(spec.to, at, spec.glide ?? 0.05);
      output = output.connect(filter);
    }
    return output;
  }

  private envelope({ at = 0, attack, hold = 0, decay, level }: Envelope): GainNode {
    const gain = this.kit.context.createGain();
    const start = this.start + at;
    gain.gain.value = 0;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + attack);
    gain.gain.setTargetAtTime(0, start + attack + hold, decay);
    return gain;
  }

  private stopAt(source: AudioScheduledSourceNode, end: number): void {
    source.stop(end);
    this.sources.push(source);
    this.end = Math.max(this.end, end);
  }
}
