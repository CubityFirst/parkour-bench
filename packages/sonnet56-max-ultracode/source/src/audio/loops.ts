/**
 * Continuous layers. Their sources run for the whole session with the gain at zero until wanted, and
 * update() glides gains, filters and pitch toward what the player is doing.
 */
import { clamp01 } from '../core/math.ts';
import type { AudioFrame } from './AudioManager.ts';
import type { NoiseBank } from './dsp.ts';
import type { SynthKit } from './voice.ts';

/** An AudioParam that only gets new automation when its target has moved enough to hear. */
class Glide {
  private readonly param: AudioParam;
  private readonly time: number;
  private value: number;

  constructor(param: AudioParam, initial: number, time: number) {
    this.param = param;
    this.time = time;
    this.value = initial;
    param.value = initial;
  }

  to(target: number, at: number, time = this.time): void {
    // Also false for NaN, which would otherwise poison the parameter.
    if (!(Math.abs(target - this.value) > Math.abs(this.value) * 0.008 + 1e-4)) return;
    this.value = target;
    this.param.setTargetAtTime(target, at, time);
  }
}

/** A node input or a parameter to modulate (`connect` accepts both, one overload each). */
type Target = AudioNode | AudioParam;
const link = (from: AudioNode, to: Target): void => {
  from.connect(to as AudioNode);
};

/** Keeps track of the long-lived nodes of a layer so they can all be stopped and disconnected. */
class Rig {
  readonly ctx: BaseAudioContext;
  private readonly nodes: AudioNode[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx;
  }

  gain(value: number, into: Target): GainNode {
    const node = this.ctx.createGain();
    node.gain.value = value;
    link(node, into);
    this.nodes.push(node);
    return node;
  }

  filter(type: BiquadFilterType, frequency: number, q: number, into: AudioNode): BiquadFilterNode {
    const node = this.ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(into);
    this.nodes.push(node);
    return node;
  }

  pan(value: number, into: AudioNode): StereoPannerNode {
    const node = this.ctx.createStereoPanner();
    node.pan.value = value;
    node.connect(into);
    this.nodes.push(node);
    return node;
  }

  noise(buffer: AudioBuffer, into: Target, offset = 0, rate = 1): AudioBufferSourceNode {
    const node = this.ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.playbackRate.value = rate;
    link(node, into);
    node.start(0, offset % buffer.duration);
    this.sources.push(node);
    return node;
  }

  oscillator(type: OscillatorType, frequency: number, into: Target): OscillatorNode {
    const node = this.ctx.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    link(node, into);
    node.start(0);
    this.sources.push(node);
    return node;
  }

  dispose(): void {
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        /* never started or already stopped */
      }
      source.disconnect();
    }
    for (const node of this.nodes) node.disconnect();
    this.sources.length = 0;
    this.nodes.length = 0;
  }
}

// -----------------------------------------------------------------------------------------------
// Movement: wind, slide, wall run, zipline
// -----------------------------------------------------------------------------------------------

export class MovementLoops {
  private readonly rig: Rig;

  private readonly windLevel: Glide;
  private readonly windCutoff: Glide;
  private readonly whistleLevel: Glide;
  private readonly whistlePitch: Glide;

  private readonly slideLevel: Glide;
  private readonly slideTone: Glide;
  private readonly slideGrain: Glide;

  private readonly wallLevel: Glide;
  private readonly wallTone: Glide;
  private readonly wallPan: StereoPannerNode;
  private wallSide = 1;

  private readonly zipLevel: Glide;
  private readonly zipPitch: Glide;
  private readonly zipOvertone: Glide;
  private readonly zipCutoff: Glide;
  private readonly zipHiss: Glide;
  private readonly zipWheel: Glide;

  constructor(ctx: BaseAudioContext, noise: NoiseBank, out: AudioNode) {
    const rig = new Rig(ctx);
    this.rig = rig;

    // Wind: two decorrelated noise streams, wide in the stereo field, plus a whistle for big falls.
    const windGain = rig.gain(0, out);
    // Gusts: two slow, unrelated wobbles so the rush never sits still.
    const gust = rig.gain(1, windGain);
    rig.oscillator('sine', 0.37, rig.gain(0.16, gust.gain));
    rig.oscillator('sine', 1.13, rig.gain(0.09, gust.gain));
    const windFilter = rig.filter('lowpass', 420, 0.5, gust);
    const windFloor = rig.filter('highpass', 90, 0.5, windFilter);
    rig.noise(noise.pink, rig.pan(-0.55, windFloor), 0.2);
    rig.noise(noise.pink, rig.pan(0.55, windFloor), 1.7, 1.06);
    this.windLevel = new Glide(windGain.gain, 0, 0.12);
    this.windCutoff = new Glide(windFilter.frequency, 420, 0.18);
    const whistleGain = rig.gain(0, out);
    const whistleFilter = rig.filter('bandpass', 1500, 7, whistleGain);
    rig.noise(noise.white, whistleFilter, 0.6);
    this.whistleLevel = new Glide(whistleGain.gain, 0, 0.14);
    this.whistlePitch = new Glide(whistleFilter.frequency, 1500, 0.2);

    // Slide: gritty scrape (noise broken up by a spiky envelope) over a low rumble of the body.
    const slideGain = rig.gain(0, out);
    const chop = rig.gain(0.28, slideGain);
    const scrape = rig.filter('bandpass', 2000, 0.7, chop);
    rig.noise(noise.white, scrape, 0.9);
    this.slideGrain = new Glide(rig.noise(noise.grit, rig.gain(1.35, chop.gain), 0.1).playbackRate, 1, 0.1);
    rig.noise(noise.brown, rig.filter('lowpass', 240, 0.7, rig.gain(0.85, slideGain)), 2.2);
    this.slideLevel = new Glide(slideGain.gain, 0, 0.045);
    this.slideTone = new Glide(scrape.frequency, 2000, 0.08);

    // Wall run: soles and fingertips dragging along the surface, on the side of the wall.
    this.wallPan = rig.pan(0.6, out);
    const wallGain = rig.gain(0, this.wallPan);
    const brush = rig.gain(0.55, wallGain);
    const wall = rig.filter('bandpass', 1000, 0.7, brush);
    rig.noise(noise.pink, wall, 1.1, 1.1);
    rig.noise(noise.grit, rig.gain(0.75, brush.gain), 1.3, 0.8);
    this.wallLevel = new Glide(wallGain.gain, 0, 0.05);
    this.wallTone = new Glide(wall.frequency, 1000, 0.1);

    // Zipline: a motor-like whirr, a wheel rattle and the hiss of the cable; all rise with speed.
    const zipGain = rig.gain(0, out);
    const wheel = rig.gain(0.8, zipGain);
    const zipFilter = rig.filter('lowpass', 1400, 1.2, wheel);
    this.zipPitch = new Glide(rig.oscillator('sawtooth', 200, rig.gain(0.22, zipFilter)).frequency, 200, 0.06);
    this.zipOvertone = new Glide(rig.oscillator('triangle', 402, rig.gain(0.24, zipFilter)).frequency, 402, 0.06);
    this.zipWheel = new Glide(rig.oscillator('sine', 22, rig.gain(0.2, wheel.gain)).frequency, 22, 0.1);
    const cable = rig.filter('bandpass', 3200, 2.6, rig.gain(0.5, zipGain));
    rig.noise(noise.white, cable, 1.4);
    this.zipLevel = new Glide(zipGain.gain, 0, 0.06);
    this.zipCutoff = new Glide(zipFilter.frequency, 1400, 0.08);
    this.zipHiss = new Glide(cable.frequency, 3200, 0.08);
  }

  /** `side` -1: wall on the player's left, 1: on the right. */
  setWallSide(side: -1 | 1, at: number): void {
    if (side === this.wallSide) return;
    this.wallSide = side;
    this.wallPan.pan.setTargetAtTime(side * 0.6, at, 0.02);
  }

  update(frame: AudioFrame, at: number): void {
    const { speed, fallSpeed, state, paused } = frame;
    const on = paused ? 0 : 1;
    const run = clamp01((speed - 4) / 6.5);
    const fast = clamp01((speed - 10.5) / 8.5);
    const drop = clamp01((fallSpeed - 9) / 24);

    // Falling in a zipline or wall run is not a fall: the wind there follows horizontal speed only.
    const falling = state === 'air' ? drop : 0;
    const wind = 0.15 * run ** 1.6 + 0.08 * fast + 0.62 * falling ** 1.15;
    this.windLevel.to(on * wind, at, paused ? 0.05 : 0.12);
    this.windCutoff.to(420 + 850 * run + 700 * fast + 2300 * falling, at);
    this.whistleLevel.to(on * 0.075 * falling * falling, at);
    this.whistlePitch.to(1500 + 1300 * falling, at);

    const sliding = state === 'slide' && speed > 0.6;
    const slide = clamp01(speed / 10);
    this.slideLevel.to(sliding ? on * (0.028 + 0.084 * slide) : 0, at, sliding && !paused ? 0.035 : 0.08);
    this.slideTone.to(950 + 95 * speed, at);
    this.slideGrain.to(0.65 + 0.7 * slide, at);

    const running = state === 'wallrun';
    this.wallLevel.to(running ? on * (0.17 + 0.17 * run) : 0, at, running && !paused ? 0.06 : 0.07);
    this.wallTone.to(800 + 60 * speed, at);

    const zipping = state === 'zipline';
    const zip = clamp01((speed - 8) / 11);
    const pitch = 70 + speed * 17;
    this.zipLevel.to(zipping ? on * (0.105 + 0.072 * zip) : 0, at, zipping && !paused ? 0.07 : 0.08);
    this.zipPitch.to(pitch, at);
    this.zipOvertone.to(pitch * 2.01, at);
    this.zipCutoff.to(700 + speed * 95, at);
    this.zipHiss.to(1600 + speed * 190, at);
    this.zipWheel.to(6 + speed * 1.7, at);
  }

  dispose(): void {
    this.rig.dispose();
  }
}

// -----------------------------------------------------------------------------------------------
// City ambience
// -----------------------------------------------------------------------------------------------

export class Ambience {
  private readonly rig: Rig;
  private readonly kit: SynthKit;
  private nextBird = 4;
  private nextSwell = 11;

  /** `kit` plays the occasional distant sounds and should feed the ambience bus. */
  constructor(ctx: BaseAudioContext, noise: NoiseBank, out: AudioNode, kit: SynthKit) {
    const rig = new Rig(ctx);
    this.rig = rig;
    this.kit = kit;

    // Traffic far below: a soft low roar that slowly swells.
    const traffic = rig.gain(0.058, out);
    const low = rig.filter('lowpass', 360, 0.4, traffic);
    rig.noise(noise.brown, rig.pan(-0.7, low), 0.3);
    rig.noise(noise.brown, rig.pan(0.7, low), 2.6, 0.93);
    rig.oscillator('sine', 0.061, rig.gain(0.018, traffic.gain));

    // Open air around the rooftops.
    const air = rig.gain(0.019, out);
    const band = rig.filter('bandpass', 750, 0.45, air);
    rig.noise(noise.pink, rig.pan(-0.5, band), 0.8, 0.9);
    rig.noise(noise.pink, rig.pan(0.5, band), 2.1, 0.95);
    rig.oscillator('sine', 0.043, rig.gain(0.008, air.gain));
  }

  update(at: number, paused: boolean): void {
    if (at >= this.nextBird) {
      this.nextBird = at + 9 + this.kit.random() * 13;
      if (!paused) this.bird(at + 0.05);
    }
    if (at >= this.nextSwell) {
      this.nextSwell = at + 20 + this.kit.random() * 26;
      if (!paused) this.swell(at + 0.05);
    }
  }

  dispose(): void {
    this.rig.dispose();
  }

  /** A couple of faint chirps from somewhere out over the city. */
  private bird(at: number): void {
    const kit = this.kit;
    const voice = kit.voice(1, at, { pan: kit.random() * 1.6 - 0.8, wet: 0.6 });
    if (!voice) return;
    const count = 2 + Math.floor(kit.random() * 3);
    const pitch = 3100 * kit.vary(0.2);
    for (let i = 0; i < count; i++) {
      const start = at + i * (0.11 + kit.random() * 0.05);
      const envelope = voice.gain(0);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(0.0095, start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);
      const chirp = voice.oscillator('sine', pitch, start, start + 0.09, envelope);
      chirp.frequency.setValueAtTime(pitch, start);
      chirp.frequency.exponentialRampToValueAtTime(pitch * (1.18 + kit.random() * 0.14), start + 0.075);
    }
  }

  /** Something big passing far away: a slow swell of air that drifts across. */
  private swell(at: number): void {
    const kit = this.kit;
    const side = kit.random() < 0.5 ? -1 : 1;
    const voice = kit.voice(0, at, { wet: 0.4 });
    if (!voice) return;
    const length = 5 + kit.random() * 3;
    const pan = voice.pan(side * 0.7);
    pan.pan.setValueAtTime(side * 0.7, at);
    pan.pan.linearRampToValueAtTime(-side * 0.5, at + length);
    const envelope = voice.gain(0, pan);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(0.034, at + length * 0.45);
    envelope.gain.linearRampToValueAtTime(0, at + length);
    const filter = voice.filter('lowpass', 420, 0.6, envelope);
    filter.frequency.setValueAtTime(260, at);
    filter.frequency.linearRampToValueAtTime(640, at + length * 0.5);
    filter.frequency.linearRampToValueAtTime(300, at + length);
    voice.noise(kit.noise.pink, at, length, filter, 0.8);
  }
}
