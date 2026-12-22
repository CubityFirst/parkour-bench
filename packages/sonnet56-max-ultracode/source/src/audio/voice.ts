/**
 * One-shot voices: small throwaway graphs (oscillators or noise, filters, envelopes) that disconnect
 * themselves when their last source ends. The kit caps how many can sound at once.
 */
import type { NoiseBank } from './dsp.ts';

export interface VoiceOptions {
  /** -1 (left) .. 1 (right). */
  pan?: number;
  /** Reverb send, 0..1. */
  wet?: number;
  /** Overall level of the sound. */
  level?: number;
}

export interface KitOutputs {
  dry: AudioNode;
  reverb: AudioNode;
}

export class SynthKit {
  readonly ctx: BaseAudioContext;
  readonly noise: NoiseBank;
  readonly random: () => number;
  private readonly outputs: KitOutputs;
  private readonly limit: number;
  private readonly voices: Voice[] = [];

  constructor(ctx: BaseAudioContext, noise: NoiseBank, outputs: KitOutputs, limit = 24, random: () => number = Math.random) {
    this.ctx = ctx;
    this.noise = noise;
    this.outputs = outputs;
    this.limit = limit;
    this.random = random;
  }

  /** Voices still sounding (or queued). */
  get active(): number {
    return this.voices.length;
  }

  /** A random factor in [1 - spread, 1 + spread], so repeated sounds never match exactly. */
  vary(spread: number): number {
    return 1 + (this.random() * 2 - 1) * spread;
  }

  /**
   * Open a voice for a sound that starts at `at`. When the cap is reached the oldest of the least
   * important voices is faded out; returns null if everything playing matters more than this sound.
   */
  voice(priority: number, at: number, options: VoiceOptions = {}): Voice | null {
    this.prune(at);
    if (this.voices.length >= this.limit) {
      let victim = 0;
      for (let i = 1; i < this.voices.length; i++) {
        if (this.voices[i].priority < this.voices[victim].priority) victim = i;
      }
      if (this.voices[victim].priority > priority) return null;
      this.voices[victim].kill(at);
      this.voices.splice(victim, 1);
    }
    const voice = new Voice(this, priority, at, this.outputs, options);
    this.voices.push(voice);
    return voice;
  }

  stopAll(at: number): void {
    for (const voice of this.voices) voice.kill(at);
    this.voices.length = 0;
  }

  forget(voice: Voice): void {
    const index = this.voices.indexOf(voice);
    if (index >= 0) this.voices.splice(index, 1);
  }

  /** Drop voices that are over, even if their `ended` events have not been delivered yet. */
  private prune(at: number): void {
    for (let i = this.voices.length - 1; i >= 0; i--) {
      if (this.voices[i].end < at) this.voices.splice(i, 1);
    }
  }
}

export class Voice {
  readonly kit: SynthKit;
  readonly priority: number;
  /** Everything routes into this node. */
  readonly input: GainNode;
  /** Context time at which the last source stops (the start time until a source is added). */
  end: number;
  private readonly nodes: AudioNode[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];
  private playing = 0;

  constructor(kit: SynthKit, priority: number, at: number, outputs: KitOutputs, options: VoiceOptions) {
    this.kit = kit;
    this.priority = priority;
    this.end = at;
    const ctx = kit.ctx;
    this.input = ctx.createGain();
    this.input.gain.value = options.level ?? 1;
    this.nodes.push(this.input);
    let tail: AudioNode = this.input;
    if (options.pan) {
      const panner = this.pan(options.pan, outputs.dry);
      this.input.connect(panner);
      tail = panner;
    } else {
      this.input.connect(outputs.dry);
    }
    if (options.wet) tail.connect(this.gain(options.wet, outputs.reverb));
  }

  gain(value: number, into: AudioNode = this.input): GainNode {
    const node = this.kit.ctx.createGain();
    node.gain.value = value;
    node.connect(into);
    this.nodes.push(node);
    return node;
  }

  filter(type: BiquadFilterType, frequency: number, q: number, into: AudioNode = this.input): BiquadFilterNode {
    const node = this.kit.ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(into);
    this.nodes.push(node);
    return node;
  }

  pan(value: number, into: AudioNode = this.input): StereoPannerNode {
    const node = this.kit.ctx.createStereoPanner();
    node.pan.value = value;
    node.connect(into);
    this.nodes.push(node);
    return node;
  }

  oscillator(type: OscillatorType, frequency: number, start: number, stop: number, into: AudioNode): OscillatorNode {
    const node = this.kit.ctx.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    node.connect(into);
    node.start(start);
    this.track(node, stop);
    return node;
  }

  /** A slice of a shared noise buffer, starting at a random point. */
  noise(buffer: AudioBuffer, start: number, duration: number, into: AudioNode, rate = 1): AudioBufferSourceNode {
    const node = this.kit.ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.playbackRate.value = rate;
    node.connect(into);
    node.start(start, this.kit.random() * (buffer.duration - 0.05));
    this.track(node, start + duration);
    return node;
  }

  /** Fade out quickly and stop; used when a more important sound needs the slot. */
  kill(at: number): void {
    this.input.gain.cancelScheduledValues(at);
    this.input.gain.setTargetAtTime(0, at, 0.008);
    for (const source of this.sources) source.stop(at + 0.05);
    this.end = Math.min(this.end, at + 0.05);
  }

  private track(source: AudioScheduledSourceNode, stop: number): void {
    source.stop(stop);
    this.end = Math.max(this.end, stop);
    this.sources.push(source);
    this.playing++;
    source.onended = () => {
      if (--this.playing === 0) this.release();
    };
  }

  private release(): void {
    for (const source of this.sources) source.disconnect();
    for (const node of this.nodes) node.disconnect();
    this.kit.forget(this);
  }
}
