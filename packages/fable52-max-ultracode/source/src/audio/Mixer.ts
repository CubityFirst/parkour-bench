/**
 * The mix: three buses into the master volume into a soft limiter.
 *
 *   effects   (movement)  \
 *   ambience  (wind, bed)  }-> master -> limiter -> output
 *   interface (cues)      /
 */
import { Fader } from './Automation';

/** Balance between the buses. Individual sounds are levelled where they are defined. */
const EFFECTS_TRIM = 1;
const AMBIENCE_TRIM = 1;
const INTERFACE_TRIM = 1;

/**
 * The limiter is a fixed transfer curve, not a compressor: the identity up to the knee, then
 * bending toward a ceiling it never reaches. Without attack or release times it cannot pump (a
 * landing never ducks the wind), it leaves everything below the knee untouched, and the ceiling
 * is a guarantee: a full-scale input comes out at 0.679, which is -3.4 dBFS.
 *
 * The knee sits at -6 dBFS, just above the loudest moments of ordinary play (a wall jump in the
 * wind peaks near -6.8 dBFS). Only medium and hard landings reach it: the medium ones graze it,
 * the hard ones have the tip of their impact rounded off.
 */
export const LIMITER_KNEE = 0.5;
const LIMITER_CEILING = 0.68;
/** Odd, so that silence sits exactly on a point of the curve. */
const LIMITER_CURVE_POINTS = 4097;

/** Slider position 0..1 to gain. Squaring gives even-feeling steps and makes 0 true silence. */
function volumeToGain(volume: number): number {
  const clamped = Math.min(1, Math.max(0, volume));
  return clamped * clamped;
}

function createLimiterCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(LIMITER_CURVE_POINTS);
  const centre = (LIMITER_CURVE_POINTS - 1) / 2;
  const bend = LIMITER_CEILING - LIMITER_KNEE;
  for (let i = 0; i < LIMITER_CURVE_POINTS; i++) {
    const input = (i - centre) / centre;
    const magnitude = Math.abs(input);
    const limited =
      magnitude <= LIMITER_KNEE ? magnitude : LIMITER_KNEE + bend * Math.tanh((magnitude - LIMITER_KNEE) / bend);
    curve[i] = Math.sign(input) * limited;
  }
  return curve;
}

export class Mixer {
  readonly effectsBus: GainNode;
  readonly ambienceBus: GainNode;
  readonly interfaceBus: GainNode;
  /** The finished mix, after the limiter. */
  readonly output: AudioNode;
  /** The mix as it enters the limiter: a meter here and one on `output` show how hard the limiter works. */
  readonly unlimited: AudioNode;

  private readonly nodes: AudioNode[] = [];
  private readonly volume: Fader;

  /** @param destination where the finished mix goes: the speakers, or a meter */
  constructor(private readonly context: BaseAudioContext, destination: AudioNode) {
    const master = this.stereoGain(0);
    const limiter = context.createWaveShaper();
    limiter.curve = createLimiterCurve();
    this.nodes.push(limiter);
    master.connect(limiter).connect(destination);
    this.output = limiter;
    this.unlimited = master;
    this.volume = new Fader(master.gain, 0);

    this.effectsBus = this.stereoGain(EFFECTS_TRIM);
    this.ambienceBus = this.stereoGain(AMBIENCE_TRIM);
    this.interfaceBus = this.stereoGain(INTERFACE_TRIM);
    this.effectsBus.connect(master);
    this.ambienceBus.connect(master);
    this.interfaceBus.connect(master);
  }

  /** Number of audio nodes the mixer owns. */
  get nodeCount(): number {
    return this.nodes.length;
  }

  /** Moves the master volume to a slider position (0..1) over `seconds`. */
  setVolume(volume: number, seconds: number): void {
    this.volume.fadeTo(volumeToGain(volume), this.context.currentTime, seconds);
  }

  dispose(): void {
    for (const node of this.nodes) node.disconnect();
    this.nodes.length = 0;
  }

  /**
   * A gain that always carries two channels. Mono voices and stereo layers come and go on the
   * buses; a fixed layout keeps the channel count of the mix from switching underneath them.
   */
  private stereoGain(value: number): GainNode {
    const node = this.context.createGain();
    node.gain.value = value;
    node.channelCount = 2;
    node.channelCountMode = 'explicit';
    this.nodes.push(node);
    return node;
  }
}
