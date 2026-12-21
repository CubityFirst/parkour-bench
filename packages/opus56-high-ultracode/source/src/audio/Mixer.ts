import { dbToGain } from './Dsp.ts';
import type { SoundBank, SoundName } from './SoundBank.ts';

export interface PlayOptions {
  /** Level in dB relative to the shared loudness of all baked sounds. */
  level: number;
  rate?: number;
  pan?: number;
  /** Low-pass cutoff in Hz; lower makes a sound softer and further away. */
  cutoff?: number;
  bus?: 'foley' | 'cue';
  /** Decides who gives way when every voice is busy. */
  priority?: 0 | 1 | 2;
}

interface Voice {
  input: BiquadFilterNode;
  gain: GainNode;
  pan: StereoPannerNode;
  source: AudioBufferSourceNode | null;
  endsAt: number;
  priority: number;
}

/** The buses have their own voices, so a burst of footsteps can never cut off a checkpoint chime. */
const FOLEY_VOICES = 10;
const CUE_VOICES = 5;
/** The highest level the output can reach, whatever is played. */
const CEILING = 0.94;
/**
 * The two compressors below add 7 dB of automatic make-up gain. Taking 3 dB back leaves the loudest
 * limited peaks just under the bend of the safety curve.
 */
const MAKE_UP_TRIM = 0.7;

/**
 * Signal flow:
 *   foley voices, loops -> world bus -+-> compressor -> limiter -> safety curve -> volume -> output
 *   city ambience, pad  -> ambience --+
 *   cues, interface     -> cue bus ---+
 * The volume comes last, so turning the game down never changes how it is mixed.
 */
export class Mixer {
  readonly world: GainNode;
  readonly ambience: GainNode;
  readonly cues: GainNode;
  private readonly foley: GainNode;
  private readonly volume: GainNode;
  private readonly voices: { foley: Voice[]; cue: Voice[] };
  private readonly lastVariant = new Map<SoundName, number>();
  private readonly context: BaseAudioContext;
  private readonly bank: SoundBank;

  constructor(context: BaseAudioContext, bank: SoundBank) {
    this.context = context;
    this.bank = bank;

    const compressor = new DynamicsCompressorNode(context, { threshold: -20, knee: 14, ratio: 2.5, attack: 0.006, release: 0.16 });
    const limiter = new DynamicsCompressorNode(context, { threshold: -5, knee: 2, ratio: 20, attack: 0.001, release: 0.09 });
    const trim = new GainNode(context, { gain: MAKE_UP_TRIM });
    const safety = new WaveShaperNode(context, { curve: safetyCurve() });
    this.volume = new GainNode(context, { gain: 0 });
    compressor.connect(limiter).connect(trim).connect(safety).connect(this.volume).connect(context.destination);

    this.world = new GainNode(context);
    this.ambience = new GainNode(context);
    this.cues = new GainNode(context);
    this.foley = new GainNode(context);
    this.foley.connect(this.world);
    for (const bus of [this.world, this.ambience, this.cues]) bus.connect(compressor);

    this.addReverb('roofReflections', 0.2, this.foley, this.world);
    this.addReverb('hall', 0.3, this.cues, compressor);

    this.voices = {
      foley: Array.from({ length: FOLEY_VOICES }, () => this.createVoice(this.foley)),
      cue: Array.from({ length: CUE_VOICES }, () => this.createVoice(this.cues)),
    };
  }

  setVolume(volume: number): void {
    // Squared, so the middle of the slider sounds like half as loud.
    this.volume.gain.setTargetAtTime(volume * volume, this.context.currentTime, 0.03);
  }

  /** Plays one variant of a sound, never the same one twice in a row. */
  play(name: SoundName, options: PlayOptions): void {
    const variants = this.bank.get(name);
    if (!variants) return;
    const priority = options.priority ?? 0;
    const now = this.context.currentTime;
    const voice = claimVoice(this.voices[options.bus ?? 'foley'], priority, now);
    if (!voice) return;

    const stolen = voice.source !== null && voice.endsAt > now;
    // A voice that is still sounding gets 12 ms to fade before it is reused.
    const start = stolen ? now + 0.012 : now;
    const { gain } = voice.gain;
    gain.cancelScheduledValues(now);
    if (stolen) {
      gain.setTargetAtTime(0, now, 0.0025);
      voice.source?.stop(start);
    }
    gain.setValueAtTime(dbToGain(options.level), start);
    voice.input.frequency.setValueAtTime(options.cutoff ?? 20000, start);
    voice.pan.pan.setValueAtTime(options.pan ?? 0, start);

    const buffer = variants[this.pickVariant(name, variants.length)];
    const rate = options.rate ?? 1;
    const source = new AudioBufferSourceNode(this.context, { buffer, playbackRate: rate });
    source.connect(voice.input);
    source.start(start);
    voice.source = source;
    voice.priority = priority;
    voice.endsAt = start + buffer.duration / rate;
  }

  loop(name: SoundName): AudioBufferSourceNode {
    const source = new AudioBufferSourceNode(this.context, { buffer: this.bank.get(name)?.[0] ?? null, loop: true });
    source.start();
    return source;
  }

  private addReverb(name: SoundName, amount: number, from: AudioNode, to: AudioNode): void {
    const convolver = new ConvolverNode(this.context, { buffer: this.bank.get(name)?.[0] ?? null, disableNormalization: true });
    from.connect(convolver).connect(new GainNode(this.context, { gain: amount })).connect(to);
  }

  private createVoice(bus: AudioNode): Voice {
    const input = new BiquadFilterNode(this.context, { type: 'lowpass', frequency: 20000, Q: -3 });
    const gain = new GainNode(this.context, { gain: 0 });
    const pan = new StereoPannerNode(this.context);
    input.connect(gain).connect(pan).connect(bus);
    return { input, gain, pan, source: null, endsAt: 0, priority: 0 };
  }

  private pickVariant(name: SoundName, count: number): number {
    if (count === 1) return 0;
    const last = this.lastVariant.get(name) ?? -1;
    let index = Math.floor(Math.random() * (last < 0 ? count : count - 1));
    if (last >= 0 && index >= last) index++;
    this.lastVariant.set(name, index);
    return index;
  }
}

/** A silent voice if there is one, otherwise the least important, soonest finished one that may be interrupted. */
function claimVoice(voices: readonly Voice[], priority: number, now: number): Voice | null {
  let best: Voice | null = null;
  for (const voice of voices) {
    if (voice.endsAt <= now) return voice;
    if (voice.priority > priority) continue;
    if (!best || voice.priority < best.priority || (voice.priority === best.priority && voice.endsAt < best.endsAt)) best = voice;
  }
  return best;
}

/** Straight up to 70 %, then bends smoothly towards the ceiling: a last resort the limiter should make unnecessary. */
function safetyCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(4097);
  const knee = 0.7;
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    const size = Math.abs(x);
    const bent = size <= knee ? size : knee + (CEILING - knee) * Math.tanh((size - knee) / (CEILING - knee));
    curve[i] = Math.sign(x) * bent;
  }
  return curve;
}
