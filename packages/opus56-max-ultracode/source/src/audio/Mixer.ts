import { createAir, createEcho, createGrit } from './noise';

/** Nothing leaves the mixer above this level (about -3 dBFS), however much happens at once. */
const CEILING = 0.7;
/** Anything quieter than this passes the ceiling untouched. */
const CEILING_START = 0.45;
/** Loudest input the ceiling's curve is drawn for. Beyond it the output simply stays at the ceiling. */
const CEILING_RANGE = 4;
/** Takes back some of the gain the compressor adds of its own accord. */
const COMPRESSOR_TRIM = 0.85;

/** A parameter that glides to wherever it is told. Asking for what it is already doing costs nothing. */
export class Dial {
  private target: number;
  private pace = Infinity;

  constructor(private readonly context: BaseAudioContext, private readonly param: AudioParam) {
    this.target = param.value;
  }

  /** Moves to `value`, getting 95% of the way there in `seconds`. */
  to(value: number, seconds: number): void {
    const unchanged = Math.abs(value - this.target) <= Math.abs(this.target) * 0.01;
    if (unchanged && seconds >= this.pace) return;
    this.target = value;
    this.pace = seconds;
    this.param.setTargetAtTime(value, this.context.currentTime, seconds / 3);
  }
}

/**
 * The audio context and the path every sound takes out of it: a gentle
 * compressor to hold the mix together, a hard ceiling, then the volume control.
 */
export class Mixer {
  readonly air: AudioBuffer;
  readonly grit: AudioBuffer;
  /** Connect here to be heard. */
  readonly input: GainNode;
  /** Connect here as well to be echoed by the surrounding towers. */
  readonly echo: AudioNode;

  private readonly master: Dial;
  private volume = 0;
  private bedtime: number | undefined;

  constructor(readonly context: AudioContext) {
    this.air = createAir(context);
    this.grit = createGrit(context);

    this.input = this.gain(1);
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -20;
    compressor.knee.value = 14;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.18;
    const ceiling = context.createWaveShaper();
    ceiling.curve = createCeiling();
    const master = this.gain(0);
    // Nothing useful lives below 30 Hz, and it would only eat headroom.
    chain(
      this.input, this.filter('highpass', 30), compressor, this.gain(COMPRESSOR_TRIM / CEILING_RANGE), ceiling,
      master, context.destination,
    );
    this.master = this.dial(master.gain);

    const towers = context.createConvolver();
    towers.buffer = createEcho(context);
    this.echo = this.filter('highpass', 190);
    chain(this.echo, towers, this.input);
  }

  /** `volume` runs from 0 to 1. */
  setVolume(volume: number): void {
    // Perceived loudness grows with roughly the 0.6th power of the signal, so this makes half sound like half.
    this.volume = Math.min(1, Math.max(0, volume)) ** (1 / 0.6);
    if (this.bedtime === undefined) this.master.to(this.volume, 0.06);
  }

  /** Starts the clock again if the browser has stopped it, or has not let it start yet. */
  resume(): void {
    if (this.context.state !== 'running') void this.context.resume().catch(() => {});
  }

  /** Fades out, then stops the clock, so a hidden tab is silent and costs nothing. */
  sleep(): void {
    window.clearTimeout(this.bedtime);
    this.master.to(0, 0.08);
    this.bedtime = window.setTimeout(() => void this.context.suspend().catch(() => {}), 150);
  }

  wake(): void {
    window.clearTimeout(this.bedtime);
    this.bedtime = undefined;
    this.resume();
    this.master.to(this.volume, 0.4);
  }

  /** Silences everything for good. */
  close(): void {
    window.clearTimeout(this.bedtime);
    void this.context.close().catch(() => {});
  }

  // --- Parts for building sounds ---------------------------------------------------

  gain(value: number): GainNode {
    const node = this.context.createGain();
    node.gain.value = value;
    return node;
  }

  /** `q` is the sharpness of a bandpass, but for a low- or highpass the bump at its corner in dB, where -3 is flat. */
  filter(type: BiquadFilterType, frequency: number, q = -3): BiquadFilterNode {
    const node = this.context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    return node;
  }

  /** Plays noise without end, from a random place. */
  loop(buffer: AudioBuffer, rate = 1): AudioBufferSourceNode {
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;
    source.start(0, Math.random() * buffer.duration);
    return source;
  }

  oscillator(type: OscillatorType, frequency: number): OscillatorNode {
    const node = this.context.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    node.start();
    return node;
  }

  dial(param: AudioParam): Dial {
    return new Dial(this.context, param);
  }
}

/** Connects nodes one after the other. */
export function chain(...nodes: AudioNode[]): void {
  nodes.reduce((from, to) => from.connect(to));
}

/** A curve that is a straight line for normal levels and bends over to level out at the ceiling. */
function createCeiling(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(4097);
  const middle = (curve.length - 1) / 2;
  const room = CEILING - CEILING_START;
  for (let i = 0; i < curve.length; i++) {
    const input = ((i - middle) / middle) * CEILING_RANGE;
    const level = Math.abs(input);
    curve[i] = level <= CEILING_START
      ? input
      : Math.sign(input) * (CEILING_START + room * Math.tanh((level - CEILING_START) / room));
  }
  return curve;
}
