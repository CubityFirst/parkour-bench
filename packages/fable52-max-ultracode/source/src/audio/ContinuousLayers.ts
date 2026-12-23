/**
 * The sounds that last: wind, the slide scrape, wall-run friction and the bed of air at altitude.
 * Their nodes are built once and run for the life of the engine; from then on only gains and
 * filter frequencies are automated.
 *
 *   pink (stereo) -> high-pass x2 -> low-pass(speed) x2 -> level ------------> gate -> ambience   WIND
 *   pink -> band-pass -> trim \
 *   pink -> band-pass -> trim  }----------------------------------------------> gate -> ambience   BED
 *   two low sines     -> trim /
 *   white -> band-pass(speed) -> low-pass(speed) -\
 *   white -> low-pass -> trim ---------------------}-> texture -> level -------> gate -> effects    SLIDE
 *   white -> band-pass(speed) -> low-pass(speed) -> texture -> level -> pan --> gate -> effects    WALL RUN
 *   pink -> low-pass (a slow random wobble) -> depth -> both texture gains                          GRIT
 *
 * Each layer ends in a gate that is faded with ramps on the audio clock. A gate that has been
 * told to close closes even if no further frame is rendered, which is what happens when the tab
 * is hidden.
 */
import { damp, lerp, unlerp } from '../core/math';
import type { PlayerState } from '../player/PlayerTypes';
import { TUNING } from '../player/Tuning';
import { Fader, ParamFollower } from './Automation';
import type { NoiseBank } from './NoiseBank';
import { FLAT } from './Parts';

// ---------------------------------------------------------------------- wind
/** Air speed below which there is no wind at all, and at which it counts as strong (m/s). */
const WIND_START_SPEED = 4.6;
const WIND_STRONG_SPEED = 10;
/** Shape of the rise between those two speeds: a little above 1, so the first of it comes in gently. */
const WIND_CURVE = 1.25;
/** Beyond the strong speed (long falls) the wind keeps growing toward 1 + this, ever more slowly. */
const WIND_EXTRA = 0.55;
const WIND_EXTRA_SPEED_SCALE = 9;
/** Share of the falling speed that counts as air speed. Below 1 so an ordinary jump only breathes. */
const WIND_FALL_WEIGHT = 0.6;
/** How fast the wind follows the air speed, per second. It dies away more slowly than it rises. */
const WIND_RISE_RATE = 4;
const WIND_FALL_RATE = 2.6;
/** Level of the wind at the strong speed. */
const WIND_GAIN = 0.28;
/**
 * The wind is a band with steep sides (two filters each). Under its floor lives the thump of a
 * footstep and over its top the scuff, and the wind is kept out of both so it never masks a step.
 */
const WIND_FLOOR_HZ = 210;
/** The top of the wind band slides up with speed; that movement is what reads as going faster. */
const WIND_CUTOFF_STILL_HZ = 340;
const WIND_CUTOFF_OCTAVES = 1.3;
const WIND_RESONANCE_DB = 3;
const WIND_FADE_IN = 0.2;

// ---------------------------------------------------------------------- bed
const BED_AIR_HZ = 430;
const BED_AIR_Q = 0.45;
const BED_AIR_GAIN = 0.02;
/** The city far below: a low band, kept clear of the infrasound a plain low-pass would let through. */
const BED_RUMBLE_HZ = 70;
const BED_RUMBLE_Q = 0.7;
const BED_RUMBLE_GAIN = 0.03;
/** Two sines a fraction of a hertz apart: a hum that breathes instead of droning. */
const BED_HUM_HZ = [96, 96.6] as const;
const BED_HUM_GAIN = 0.0009;
const BED_FADE_IN = 1.2;

// ---------------------------------------------------------------------- slide
const SLIDE_SPEED_SLOW = 3;
const SLIDE_SPEED_FAST = TUNING.SLIDE_BOOST_MAX_SPEED;
const SLIDE_HZ_SLOW = 620;
const SLIDE_OCTAVES = 1.6;
const SLIDE_Q = 0.8;
const SLIDE_LEVEL_SLOW = 0.7;
const SLIDE_GAIN = 0.245;
/** The body dragging under the scrape. */
const SLIDE_BODY_HZ = 240;
const SLIDE_BODY_GAIN = 0.5;
const SLIDE_GRIT_DEPTH = 2;
const SLIDE_FADE_IN = 0.03;
const SLIDE_FADE_OUT = 0.1;

// ---------------------------------------------------------------------- wall run
const WALL_SPEED_SLOW = TUNING.WALLRUN_MIN_SPEED;
const WALL_SPEED_FAST = 10.6;
const WALL_HZ_SLOW = 1700;
const WALL_OCTAVES = 0.6;
const WALL_Q = 1.3;
const WALL_LEVEL_SLOW = 0.5;
const WALL_GAIN = 0.14;
const WALL_GRIT_DEPTH = 1.2;
const WALL_PAN = 0.4;
const WALL_FADE_IN = 0.05;
const WALL_FADE_OUT = 0.1;

// ---------------------------------------------------------------------- shared
/** Upper edge of the random wobble that roughens the two friction layers. */
const GRIT_HZ = 60;
/**
 * Each friction band is closed an octave above its centre. A band-pass alone lets the top of the
 * white noise through, and that reads as hiss, not as something rubbing.
 */
const FRICTION_TOP_CENTS = 1200;
/**
 * Every layer is silent this long after the game stops being live. The limit is 0.3 s at the
 * speakers, and the frame that reports the pause and the output latency come out of the same budget.
 */
const INACTIVE_FADE = 0.2;
/** A followed value has to move by this much before it is sent to the audio thread again. */
const GAIN_TOLERANCE = 1e-4;
const HZ_TOLERANCE = 1;
const PAN_TOLERANCE = 0.01;

/** 0 (still air) .. 1 (strong) and a little beyond, for an air speed in m/s. */
function windAmount(airSpeed: number): number {
  if (airSpeed <= WIND_START_SPEED) return 0;
  if (airSpeed <= WIND_STRONG_SPEED) {
    return Math.pow((airSpeed - WIND_START_SPEED) / (WIND_STRONG_SPEED - WIND_START_SPEED), WIND_CURVE);
  }
  return 1 + WIND_EXTRA * (1 - Math.exp(-(airSpeed - WIND_STRONG_SPEED) / WIND_EXTRA_SPEED_SCALE));
}

/** Centre of the slide scrape at a given speed. Landings that roll into a slide match it. */
export function slideScrapeHz(speed: number): number {
  return SLIDE_HZ_SLOW * Math.pow(2, SLIDE_OCTAVES * unlerp(SLIDE_SPEED_SLOW, SLIDE_SPEED_FAST, speed));
}

function slideLevel(speed: number): number {
  return SLIDE_GAIN * lerp(SLIDE_LEVEL_SLOW, 1, unlerp(SLIDE_SPEED_SLOW, SLIDE_SPEED_FAST, speed));
}

/** Points where a single layer can be metered, after its gate. */
export interface LayerTaps {
  readonly wind: AudioNode;
  readonly bed: AudioNode;
  readonly slide: AudioNode;
  readonly wallRun: AudioNode;
}

export class ContinuousLayers {
  readonly taps: LayerTaps;

  private readonly nodes: AudioNode[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];

  private readonly windLevel: ParamFollower;
  private readonly windCutoff: ParamFollower;
  private readonly windGate: Fader;
  private readonly bedGate: Fader;
  private readonly slideTone: ParamFollower;
  private readonly slideLevel: ParamFollower;
  private readonly slideGate: Fader;
  private readonly wallTone: ParamFollower;
  private readonly wallLevel: ParamFollower;
  private readonly wallPan: ParamFollower;
  private readonly wallGate: Fader;

  /** Smoothed wind amount, 0 .. about 1.5. */
  private wind = 0;
  private sliding = false;
  private wallRunning = false;
  /** The player's tick count at the last update; it starts again from zero at a respawn. */
  private lastTick = 0;

  constructor(
    private readonly context: BaseAudioContext,
    noise: NoiseBank,
    effects: AudioNode,
    ambience: AudioNode,
  ) {
    const pink = this.loop(noise.pinkStereo);
    const white = this.loop(noise.white);

    // Wind
    const windBody = this.filter('lowpass', WIND_CUTOFF_STILL_HZ, WIND_RESONANCE_DB);
    const windTop = this.filter('lowpass', WIND_CUTOFF_STILL_HZ, FLAT);
    const windLevel = this.gain(0);
    const windGate = this.gain(0);
    pink
      .connect(this.filter('highpass', WIND_FLOOR_HZ, FLAT))
      .connect(this.filter('highpass', WIND_FLOOR_HZ, FLAT))
      .connect(windBody)
      .connect(windTop)
      .connect(windLevel)
      .connect(windGate)
      .connect(ambience);
    this.windCutoff = new ParamFollower([windBody.frequency, windTop.frequency], WIND_CUTOFF_STILL_HZ, HZ_TOLERANCE);
    this.windLevel = new ParamFollower([windLevel.gain], 0, GAIN_TOLERANCE);
    this.windGate = new Fader(windGate.gain, 0);

    // Bed
    const bedGate = this.gain(0);
    pink.connect(this.filter('bandpass', BED_AIR_HZ, BED_AIR_Q)).connect(this.gain(BED_AIR_GAIN)).connect(bedGate);
    pink.connect(this.filter('bandpass', BED_RUMBLE_HZ, BED_RUMBLE_Q)).connect(this.gain(BED_RUMBLE_GAIN)).connect(bedGate);
    const hum = this.gain(BED_HUM_GAIN);
    for (const hz of BED_HUM_HZ) this.oscillator(hz).connect(hum);
    hum.connect(bedGate).connect(ambience);
    this.bedGate = new Fader(bedGate.gain, 0);

    // Grit: a slow random wobble added to the gain of both friction layers, so they rasp.
    const grit = this.filter('lowpass', GRIT_HZ, FLAT);
    pink.connect(grit);

    // Slide
    const scrape = this.filter('bandpass', SLIDE_HZ_SLOW, SLIDE_Q);
    const scrapeTop = this.filter('lowpass', SLIDE_HZ_SLOW, FLAT);
    scrapeTop.detune.value = FRICTION_TOP_CENTS;
    const slideTexture = this.gain(1);
    const slideLevelGain = this.gain(0);
    const slideGate = this.gain(0);
    white.connect(scrape).connect(scrapeTop).connect(slideTexture);
    white.connect(this.filter('lowpass', SLIDE_BODY_HZ, FLAT)).connect(this.gain(SLIDE_BODY_GAIN)).connect(slideTexture);
    grit.connect(this.gain(SLIDE_GRIT_DEPTH)).connect(slideTexture.gain);
    slideTexture.connect(slideLevelGain).connect(slideGate).connect(effects);
    this.slideTone = new ParamFollower([scrape.frequency, scrapeTop.frequency], SLIDE_HZ_SLOW, HZ_TOLERANCE);
    this.slideLevel = new ParamFollower([slideLevelGain.gain], 0, GAIN_TOLERANCE);
    this.slideGate = new Fader(slideGate.gain, 0);

    // Wall run
    const rub = this.filter('bandpass', WALL_HZ_SLOW, WALL_Q);
    const rubTop = this.filter('lowpass', WALL_HZ_SLOW, FLAT);
    rubTop.detune.value = FRICTION_TOP_CENTS;
    const wallTexture = this.gain(1);
    const wallLevelGain = this.gain(0);
    const wallPanner = context.createStereoPanner();
    this.nodes.push(wallPanner);
    const wallGate = this.gain(0);
    white.connect(rub).connect(rubTop).connect(wallTexture).connect(wallLevelGain).connect(wallPanner).connect(wallGate).connect(effects);
    grit.connect(this.gain(WALL_GRIT_DEPTH)).connect(wallTexture.gain);
    this.wallTone = new ParamFollower([rub.frequency, rubTop.frequency], WALL_HZ_SLOW, HZ_TOLERANCE);
    this.wallLevel = new ParamFollower([wallLevelGain.gain], 0, GAIN_TOLERANCE);
    this.wallPan = new ParamFollower([wallPanner.pan], 0, PAN_TOLERANCE);
    this.wallGate = new Fader(wallGate.gain, 0);

    this.taps = { wind: windGate, bed: bedGate, slide: slideGate, wallRun: wallGate };
  }

  /** Number of audio nodes the layers own. Constant for the life of the object. */
  get nodeCount(): number {
    return this.nodes.length;
  }

  /** A slide began at `speed`: the scrape opens at once, already at the right level and tone. */
  slideStarted(speed: number, time: number): void {
    this.sliding = true;
    this.slideTone.snap(slideScrapeHz(speed), time);
    this.slideLevel.snap(slideLevel(speed), time);
    this.slideGate.fadeTo(1, time, SLIDE_FADE_IN);
  }

  slideEnded(time: number): void {
    this.sliding = false;
    this.slideGate.fadeTo(0, time, SLIDE_FADE_OUT);
  }

  /**
   * Called every rendered frame, with the audio clock at that frame as `now`. `live` is false in
   * menus and while paused; every layer is then faded out, whatever the player state says.
   */
  update(state: Readonly<PlayerState>, dt: number, live: boolean, now: number): void {
    // Wind follows the speed through the air: across the roofs, or down past them. The length is
    // written out because Math.hypot is a call that leaves three boxed numbers behind every frame.
    const weightedFall = state.vel.y < 0 ? -state.vel.y * WIND_FALL_WEIGHT : 0;
    const target = windAmount(Math.sqrt(state.speed * state.speed + weightedFall * weightedFall));
    // A respawn puts the player back on a deck in still air. Left alone, the rush of the fall that
    // led there would take a second to die away around someone who is standing still.
    if (state.tick < this.lastTick && target < this.wind) this.wind = target;
    this.lastTick = state.tick;
    this.wind = damp(this.wind, target, target > this.wind ? WIND_RISE_RATE : WIND_FALL_RATE, dt);
    if (Math.abs(target - this.wind) < GAIN_TOLERANCE) this.wind = target;
    this.windLevel.follow(this.wind * WIND_GAIN, now);
    this.windCutoff.follow(WIND_CUTOFF_STILL_HZ * Math.pow(2, WIND_CUTOFF_OCTAVES * this.wind), now);
    this.windGate.fadeTo(live ? 1 : 0, now, live ? WIND_FADE_IN : INACTIVE_FADE);
    this.bedGate.fadeTo(live ? 1 : 0, now, live ? BED_FADE_IN : INACTIVE_FADE);

    // The slide is opened and closed by its events. A respawn discards events, so the state has
    // the last word: no scrape is left hanging and none is missed.
    const sliding = state.mode === 'slide';
    if (sliding && !this.sliding) this.slideStarted(state.speed, now);
    else if (!sliding && this.sliding) this.slideEnded(now);
    if (sliding) {
      this.slideTone.follow(slideScrapeHz(state.speed), now);
      this.slideLevel.follow(slideLevel(state.speed), now);
    }
    if (live && sliding) this.slideGate.fadeTo(1, now, SLIDE_FADE_IN);
    else this.slideGate.fadeTo(0, now, SLIDE_FADE_OUT);

    const wallRunning = state.mode === 'wallrun';
    if (wallRunning) {
      const pace = unlerp(WALL_SPEED_SLOW, WALL_SPEED_FAST, state.speed);
      const pan = state.wallSide * WALL_PAN;
      // The layer is silent when a run begins, so it can start on the wall's side without a sweep.
      if (this.wallRunning) this.wallPan.follow(pan, now);
      else this.wallPan.snap(pan, now);
      this.wallTone.follow(WALL_HZ_SLOW * Math.pow(2, WALL_OCTAVES * pace), now);
      this.wallLevel.follow(WALL_GAIN * lerp(WALL_LEVEL_SLOW, 1, pace), now);
    }
    this.wallRunning = wallRunning;
    if (live && wallRunning) this.wallGate.fadeTo(1, now, WALL_FADE_IN);
    else this.wallGate.fadeTo(0, now, WALL_FADE_OUT);
  }

  /** Fades every layer out now, without waiting for another frame. */
  silence(): void {
    const now = this.context.currentTime;
    this.windGate.fadeTo(0, now, INACTIVE_FADE);
    this.bedGate.fadeTo(0, now, INACTIVE_FADE);
    this.slideGate.fadeTo(0, now, SLIDE_FADE_OUT);
    this.wallGate.fadeTo(0, now, WALL_FADE_OUT);
  }

  dispose(): void {
    for (const source of this.sources) source.stop();
    for (const node of this.nodes) node.disconnect();
    this.sources.length = 0;
    this.nodes.length = 0;
  }

  private loop(buffer: AudioBuffer): AudioBufferSourceNode {
    const node = this.context.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.start();
    this.sources.push(node);
    this.nodes.push(node);
    return node;
  }

  private oscillator(hz: number): OscillatorNode {
    const node = this.context.createOscillator();
    node.frequency.value = hz;
    node.start();
    this.sources.push(node);
    this.nodes.push(node);
    return node;
  }

  private gain(value: number): GainNode {
    const node = this.context.createGain();
    node.gain.value = value;
    this.nodes.push(node);
    return node;
  }

  private filter(type: BiquadFilterType, hz: number, q: number): BiquadFilterNode {
    const node = this.context.createBiquadFilter();
    node.type = type;
    node.frequency.value = hz;
    node.Q.value = q;
    this.nodes.push(node);
    return node;
  }
}
