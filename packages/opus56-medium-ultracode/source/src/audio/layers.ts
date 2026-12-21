import type { MoveMode } from '../player/PlayerState';
import type { Stage } from './synth';

/** Below this speed the air is still. */
const WIND_FROM = 5;
/** Close to top speed on the cable. */
const WIND_FULL = 17;
/** Extra wind keeps building in a long fall. */
const FALL_FULL = 40;

/** Time constants: a level covers two thirds of the way in this many seconds. */
const FADE_IN = 0.09;
const FADE_OUT = 0.06;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Glides one audio parameter, only scheduling when the target really moved. */
class Glide {
  private target: number;

  constructor(private readonly context: BaseAudioContext, private readonly param: AudioParam) {
    this.target = param.value;
  }

  to(value: number, timeConstant: number): void {
    if (Math.abs(value - this.target) <= Math.abs(this.target) * 0.004) return;
    this.target = value;
    this.param.setTargetAtTime(value, this.context.currentTime, timeConstant);
  }
}

/** Looping noise through one filter, with a level and frequency that glide. */
class NoiseLayer {
  readonly level: Glide;
  readonly frequency: Glide;

  constructor(stage: Stage, type: BiquadFilterType, frequency: number, q: number, pan = 0, playbackRate = 1) {
    const { context, destination, noise } = stage;
    const source = new AudioBufferSourceNode(context, { buffer: noise, loop: true, playbackRate });
    const filter = new BiquadFilterNode(context, { type, frequency, Q: q });
    const gain = new GainNode(context, { gain: 0 });
    source.connect(filter).connect(gain).connect(new StereoPannerNode(context, { pan })).connect(destination);
    // Each layer reads the shared noise from its own place, so none line up.
    source.start(0, Math.random() * noise.duration);
    this.level = new Glide(context, gain.gain);
    this.frequency = new Glide(context, filter.frequency);
  }
}

/**
 * The sounds that never start or stop, only swell and fade: air, distant city,
 * the slide and the cable. They live as long as their audio context.
 */
export class ContinuousLayers {
  private readonly windLeft: NoiseLayer;
  private readonly windRight: NoiseLayer;
  private readonly windEdge: NoiseLayer;
  private readonly cityLeft: NoiseLayer;
  private readonly cityRight: NoiseLayer;
  private readonly slideBody: NoiseLayer;
  private readonly slideGrit: NoiseLayer;
  private readonly cableHiss: NoiseLayer;
  private readonly cableLevel: Glide;
  private readonly cablePitch: Glide;
  private readonly levels: Glide[];
  private time = 0;

  constructor(stage: Stage) {
    // Slightly different speeds keep left and right from ever sounding looped.
    this.windLeft = new NoiseLayer(stage, 'lowpass', 300, 0.6, -0.7, 0.93);
    this.windRight = new NoiseLayer(stage, 'lowpass', 300, 0.6, 0.7, 1.06);
    this.windEdge = new NoiseLayer(stage, 'bandpass', 1500, 2.2);
    this.cityLeft = new NoiseLayer(stage, 'lowpass', 260, 0.5, -0.8, 0.5);
    this.cityRight = new NoiseLayer(stage, 'lowpass', 340, 0.5, 0.8, 0.57);
    this.slideBody = new NoiseLayer(stage, 'lowpass', 500, 0.8);
    this.slideGrit = new NoiseLayer(stage, 'bandpass', 2600, 1.1, 0, 0.81);
    this.cableHiss = new NoiseLayer(stage, 'bandpass', 900, 14);

    // The whine itself: a soft tone an octave under the ringing hiss.
    const { context, destination } = stage;
    const cable = new OscillatorNode(context, { type: 'triangle', frequency: 300 });
    const cableGain = new GainNode(context, { gain: 0 });
    cable.connect(cableGain).connect(destination);
    cable.start();
    this.cableLevel = new Glide(context, cableGain.gain);
    this.cablePitch = new Glide(context, cable.frequency);

    this.levels = [
      this.windLeft, this.windRight, this.windEdge, this.cityLeft, this.cityRight,
      this.slideBody, this.slideGrit, this.cableHiss,
    ].map((layer) => layer.level);
    this.levels.push(this.cableLevel);
  }

  /** `speed` is the full 3D speed, so falling is heard too. */
  update(mode: MoveMode, speed: number, dt: number): void {
    this.time += dt;
    this.updateAir(speed);
    this.updateSlide(mode === 'slide', speed);
    this.updateCable(mode === 'zip', speed);
  }

  silence(): void {
    for (const level of this.levels) level.to(0, FADE_OUT);
  }

  private updateAir(speed: number): void {
    const rush = clamp01((speed - WIND_FROM) / (WIND_FULL - WIND_FROM));
    const fall = clamp01((speed - WIND_FULL) / (FALL_FULL - WIND_FULL));
    const strength = rush ** 1.25 + fall * 0.5;
    // Two slow, unrelated waves make the air wander instead of hiss.
    const swayLeft = 1 + 0.16 * Math.sin(this.time * 1.7) + 0.08 * Math.sin(this.time * 4.3);
    const swayRight = 1 + 0.16 * Math.sin(this.time * 1.3 + 2) + 0.08 * Math.sin(this.time * 3.7);
    const centre = 280 + 520 * rush + 260 * fall;

    this.windLeft.level.to(0.2 * strength * swayLeft, 0.14);
    this.windRight.level.to(0.2 * strength * swayRight, 0.14);
    this.windLeft.frequency.to(centre * swayLeft, 0.14);
    this.windRight.frequency.to(centre * swayRight, 0.14);
    this.windEdge.level.to(0.045 * strength * strength, 0.14);
    this.windEdge.frequency.to(1300 + 900 * strength, 0.14);

    this.cityLeft.level.to(0.03, 0.6);
    this.cityRight.level.to(0.03, 0.6);
  }

  private updateSlide(sliding: boolean, speed: number): void {
    const pace = sliding ? clamp01((speed - 1.5) / 9.5) : 0;
    const fade = sliding ? FADE_IN : FADE_OUT;
    this.slideBody.level.to(0.2 * pace, fade);
    this.slideGrit.level.to(0.07 * pace * pace, fade);
    if (!sliding) return;
    this.slideBody.frequency.to(320 + 620 * pace, FADE_IN);
    this.slideGrit.frequency.to(1700 + 1700 * pace, FADE_IN);
  }

  private updateCable(riding: boolean, speed: number): void {
    const pace = riding ? clamp01(speed / WIND_FULL) : 0;
    const fade = riding ? FADE_IN : FADE_OUT;
    this.cableHiss.level.to(0.42 * pace, fade);
    this.cableLevel.to(0.035 * pace, fade);
    if (!riding) return;
    const pitch = 210 + 330 * pace;
    this.cablePitch.to(pitch, FADE_IN);
    this.cableHiss.frequency.to(pitch * 2, FADE_IN);
  }
}
