/**
 * The small synthesis toolkit behind every sound. It only needs a
 * BaseAudioContext, so the same code can be rendered and measured offline.
 */

/** Where a sound is played: a context, a place to connect to, shared noise. */
export interface Stage {
  readonly context: BaseAudioContext;
  readonly destination: AudioNode;
  readonly noise: AudioBuffer;
}

interface Envelope {
  /** Peak gain. */
  level: number;
  /** Seconds from silence to the peak. */
  attack?: number;
  /** Seconds from the peak back to silence. */
  decay: number;
  /** Seconds after the start of the voice. */
  delay?: number;
  /** Rise exponentially, like a recorded decay played backwards. */
  reversed?: boolean;
}

export interface NoiseHit extends Envelope {
  filter: BiquadFilterType;
  /** Filter frequency at the start and, if it moves, at the end. */
  from: number;
  to?: number;
  q?: number;
}

export interface ToneHit extends Envelope {
  wave?: OscillatorType;
  /** Pitch at the start and, if it moves, at the end. */
  from: number;
  to?: number;
}

const NOISE_SECONDS = 4;
/** Exponential ramps cannot reach zero, so -66 dB counts as silence. */
const SILENCE = 0.0005;
const DEFAULT_ATTACK = 0.002;

export function createNoise(context: BaseAudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * NOISE_SECONDS), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Volume, then a gentle compressor so stacked sounds stay controlled. */
export function createMaster(context: BaseAudioContext, destination: AudioNode, gain: number): GainNode {
  const master = new GainNode(context, { gain });
  // Removes the inaudible rumble that would only push the compressor around.
  const rumbleCut = new BiquadFilterNode(context, { type: 'highpass', frequency: 32, Q: 0.7 });
  const compressor = new DynamicsCompressorNode(context, {
    threshold: -16,
    knee: 14,
    ratio: 3,
    attack: 0.003,
    release: 0.18,
  });
  master.connect(rumbleCut).connect(compressor).connect(destination);
  return master;
}

/** A random factor around 1, so repeated sounds never match exactly. */
export function vary(amount: number): number {
  return 1 + (Math.random() * 2 - 1) * amount;
}

/** One short sound made of layered hits. Releases its nodes once they end. */
export class Voice {
  onEnded: (() => void) | null = null;
  private readonly output: StereoPannerNode;
  private readonly start: number;
  private playing = 0;

  constructor(private readonly stage: Stage, pan = 0) {
    this.start = stage.context.currentTime;
    this.output = new StereoPannerNode(stage.context, { pan });
    this.output.connect(stage.destination);
  }

  noise(hit: NoiseHit): this {
    const { context, noise } = this.stage;
    const source = new AudioBufferSourceNode(context, { buffer: noise, loop: true });
    const filter = new BiquadFilterNode(context, { type: hit.filter, frequency: hit.from, Q: hit.q ?? 0.8 });
    source.connect(filter);
    this.play(source, filter, filter.frequency, hit, Math.random() * NOISE_SECONDS);
    return this;
  }

  tone(hit: ToneHit): this {
    const source = new OscillatorNode(this.stage.context, { type: hit.wave ?? 'sine', frequency: hit.from });
    this.play(source, source, source.frequency, hit);
    return this;
  }

  /** Applies the envelope and sweep, then schedules the source. */
  private play(
    source: AudioBufferSourceNode | OscillatorNode,
    tail: AudioNode,
    sweep: AudioParam,
    hit: NoiseHit | ToneHit,
    offset = 0,
  ): void {
    const begin = this.start + (hit.delay ?? 0);
    const peak = begin + (hit.attack ?? DEFAULT_ATTACK);
    const end = peak + hit.decay;

    const envelope = new GainNode(this.stage.context, { gain: 0 });
    const { gain } = envelope;
    if (hit.reversed) {
      gain.setValueAtTime(hit.level * SILENCE, begin);
      gain.exponentialRampToValueAtTime(hit.level, peak);
    } else {
      gain.setValueAtTime(0, begin);
      gain.linearRampToValueAtTime(hit.level, peak);
    }
    gain.exponentialRampToValueAtTime(hit.level * SILENCE, end);

    if (hit.to !== undefined) {
      sweep.setValueAtTime(hit.from, begin);
      sweep.exponentialRampToValueAtTime(hit.to, end);
    }

    tail.connect(envelope).connect(this.output);
    this.playing++;
    source.onended = () => {
      envelope.disconnect();
      if (--this.playing > 0) return;
      this.output.disconnect();
      this.onEnded?.();
    };
    if (source instanceof AudioBufferSourceNode) source.start(begin, offset);
    else source.start(begin);
    source.stop(end);
  }
}
