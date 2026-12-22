import type { Bus } from './Voice';

/** Perceived loudness grows with roughly this power of the amplitude (Stevens' power law). */
const LOUDNESS_EXPONENT = 0.6;

/**
 * Sound buses, the shared echo of the city, and the master chain:
 *
 *   buses + echo -> rumble filter -> gentle compressor -> limiter -> volume -> speakers
 *
 * Quiet sounds pass at unity gain: the compressor only rounds off stacked moves, and the limiter is
 * a safety net at about -4 dBFS. The volume comes last, so turning it down never changes the balance.
 */
export class Mixer {
  /** Feet, hands, body: everything the runner does. */
  readonly moves: Bus;
  /** Continuous sound: wind, friction, trolley, city, music. */
  readonly beds: Bus;
  /** Chimes and bells. */
  readonly signals: Bus;
  /** Menu ticks: no echo, they belong to the screen, not to the city. */
  readonly ui: Bus;

  private readonly volume: GainNode;

  constructor(context: BaseAudioContext, space: AudioBuffer, destination: AudioNode) {
    const mix = context.createGain();
    mix.gain.value = 1.25;

    const echo = context.createConvolver();
    echo.buffer = space;
    const echoReturn = context.createGain();
    echoReturn.gain.value = 0.9;
    // Open air returns voices and clicks, but never the thump itself.
    const echoInput = context.createBiquadFilter();
    echoInput.type = 'highpass';
    echoInput.frequency.value = 260;
    echoInput.Q.value = 0.6;
    echoInput.connect(echo).connect(echoReturn).connect(mix);

    // Below hearing range there is nothing but wasted headroom.
    const rumbleFilter = context.createBiquadFilter();
    rumbleFilter.type = 'highpass';
    rumbleFilter.frequency.value = 32;
    rumbleFilter.Q.value = 0.7;

    const glue = compressor(context, { threshold: -16, knee: 12, ratio: 2.2, attack: 0.006, release: 0.16, makeUp: 3.2 });
    const limiter = compressor(context, { threshold: -4, knee: 1, ratio: 20, attack: 0.001, release: 0.09, makeUp: 2.1 });

    this.volume = context.createGain();
    this.volume.gain.value = 0;
    mix
      .connect(rumbleFilter)
      .connect(glue.input)
      .connect(glue.output)
      .connect(limiter.input)
      .connect(limiter.output)
      .connect(this.volume)
      .connect(destination);

    const bus = (level: number, withEcho: boolean): Bus => {
      const dry = context.createGain();
      dry.gain.value = level;
      dry.connect(mix);
      if (!withEcho) return { dry, echo: null };
      const send = context.createGain();
      send.gain.value = level;
      send.connect(echoInput);
      return { dry, echo: send };
    };
    this.moves = bus(1, true);
    this.beds = bus(1, true);
    this.signals = bus(1, true);
    this.ui = bus(1, false);
  }

  /** @param volume 0..1 as shown in the settings; the curve makes half the slider sound half as loud */
  setVolume(volume: number, t: number, smoothing = 0.03): void {
    this.volume.gain.setTargetAtTime(Math.pow(volume, 1 / LOUDNESS_EXPONENT), t, smoothing);
  }
}

interface CompressorSettings {
  threshold: number;
  knee: number;
  ratio: number;
  attack: number;
  release: number;
  /** What the node adds to a quiet signal with these settings, in dB (measured offline). */
  makeUp: number;
}

/** DynamicsCompressorNode always applies make-up gain and cannot be told not to; take it back out. */
function compressor(context: BaseAudioContext, settings: CompressorSettings): { input: AudioNode; output: AudioNode } {
  const node = context.createDynamicsCompressor();
  node.threshold.value = settings.threshold;
  node.knee.value = settings.knee;
  node.ratio.value = settings.ratio;
  node.attack.value = settings.attack;
  node.release.value = settings.release;
  const trim = context.createGain();
  trim.gain.value = Math.pow(10, -settings.makeUp / 20);
  return { input: node, output: trim };
}
