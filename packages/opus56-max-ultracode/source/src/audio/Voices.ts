import { chain, type Mixer } from './Mixer';

/** One-shot sounds allowed to ring at the same time. The busiest moments of a run need about ten. */
const MAX_VOICES = 24;
/** Seconds between asking for a sound and hearing it, so that its first instant is never already past. */
const LEAD = 0.004;

interface Layer {
  /** Seconds after the start of the sound. */
  at?: number;
  peak: number;
  /** Seconds to swell to the peak, to stay there, and to fall to a hundredth of it. */
  attack?: number;
  hold?: number;
  decay: number;
  /** Pitch, or centre of the filter, in Hz: where it starts, where it slides to, and how long that takes. */
  from: number;
  to?: number;
  glide?: number;
}

export interface ToneLayer extends Layer {
  wave?: OscillatorType;
}

export interface NoiseLayer extends Layer {
  source?: 'air' | 'grit';
  /** Playback speed of the noise: lower is coarser and duller. */
  rate?: number;
  filter?: BiquadFilterType;
  /** Sharpness of the filter, see `Mixer.filter`. */
  q?: number;
}

export interface VoiceOptions {
  level: number;
  /** -1 (left) to 1 (right). */
  pan?: number;
  /** How much of it the towers send back. */
  echo?: number;
}

/**
 * One short sound made of a few layers. Every layer swells from silence and
 * dies away to silence, so nothing can click, and the whole sound takes itself
 * apart once its last layer has finished.
 */
export class Voice {
  private readonly start: number;
  private readonly output: GainNode;
  private readonly nodes: AudioNode[] = [];
  private playing = 0;

  constructor(
    private readonly mixer: Mixer, { level, pan = 0, echo = 0.1 }: VoiceOptions, private readonly onEnd: () => void,
  ) {
    const { context } = mixer;
    this.start = context.currentTime + LEAD;
    this.output = this.keep(mixer.gain(level));
    let placed: AudioNode = this.output;
    // Older versions of Safari cannot pan; there the sound stays in the middle.
    if (pan !== 0 && typeof context.createStereoPanner === 'function') {
      const panner = this.keep(context.createStereoPanner());
      panner.pan.value = Math.min(1, Math.max(-1, pan));
      placed = this.output.connect(panner);
    }
    placed.connect(mixer.input);
    if (echo > 0) chain(placed, this.keep(mixer.gain(echo)), mixer.echo);
  }

  tone(layer: ToneLayer): void {
    const source = this.keep(this.mixer.context.createOscillator());
    source.type = layer.wave ?? 'sine';
    this.slide(source.frequency, layer);
    source.start(this.start + (layer.at ?? 0));
    this.shape(source, source, layer);
  }

  noise(layer: NoiseLayer): void {
    const { mixer } = this;
    const buffer = mixer[layer.source ?? 'air'];
    const source = this.keep(mixer.context.createBufferSource());
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = layer.rate ?? 1;
    const filter = this.keep(mixer.filter(layer.filter ?? 'bandpass', layer.from, layer.q));
    this.slide(filter.frequency, layer);
    source.connect(filter);
    source.start(this.start + (layer.at ?? 0), Math.random() * buffer.duration);
    this.shape(source, filter, layer);
  }

  private slide(param: AudioParam, { at = 0, from, to, glide, attack = 0, hold = 0, decay }: Layer): void {
    if (to === undefined) {
      param.value = from;
      return;
    }
    const begin = this.start + at;
    param.setValueAtTime(from, begin);
    param.exponentialRampToValueAtTime(to, begin + (glide ?? attack + hold + decay));
  }

  /** Gives `sound` the layer's envelope and arranges for its source to stop once that has run out. */
  private shape(
    source: AudioScheduledSourceNode, sound: AudioNode, { at = 0, peak, attack = 0.002, hold = 0, decay }: Layer,
  ): void {
    const begin = this.start + at;
    const fall = begin + attack + hold;
    const envelope = this.keep(this.mixer.gain(0));
    envelope.gain.setValueAtTime(0, begin);
    envelope.gain.linearRampToValueAtTime(peak, begin + attack);
    envelope.gain.setTargetAtTime(0, fall, decay / 4.6);
    chain(sound, envelope, this.output);
    source.stop(fall + decay * 1.5);
    this.playing++;
    source.onended = () => {
      if (--this.playing === 0) this.release();
    };
  }

  private keep<T extends AudioNode>(node: T): T {
    this.nodes.push(node);
    return node;
  }

  private release(): void {
    for (const node of this.nodes) node.disconnect();
    this.nodes.length = 0;
    this.onEnd();
  }
}

/** Starts one-shot sounds and keeps count of the ones still ringing. */
export class Voices {
  private ringing = 0;

  constructor(private readonly mixer: Mixer) {}

  /** Plays a sound made of whatever layers `build` adds, unless too many are ringing already. */
  play(options: VoiceOptions, build: (voice: Voice) => void): void {
    if (this.ringing >= MAX_VOICES) return;
    this.ringing++;
    build(new Voice(this.mixer, options, () => this.ringing--));
  }
}
