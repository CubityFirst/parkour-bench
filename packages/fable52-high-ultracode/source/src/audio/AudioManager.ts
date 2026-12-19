/**
 * All game sound, synthesized at runtime with the Web Audio API (no audio files).
 *
 * Two classes live here:
 *
 *  - `SoundEngine` builds the whole node graph on ANY `BaseAudioContext`, so the
 *    exact same code can be rendered through an `OfflineAudioContext` to measure
 *    loudness / clipping in tests.
 *  - `AudioManager` is what the game uses. It owns the real `AudioContext`
 *    (created lazily in `unlock()` because of the browser autoplay policy) and
 *    turns every call into a safe no-op until sound is actually available.
 *
 * Signal flow:
 *
 *   one-shots (steps, jumps, landings...) -> sfxBus  --+
 *   loops (wind, bed, slide, wall brush)  -> loopBus --+--> master volume
 *   chimes + UI ticks                     -> uiBus   --+        |
 *                                                               v
 *                    destination <- soft clip <- trim <- gentle compressor
 *
 * Sound character: soft, short, dry and slightly airy - trainers on concrete
 * and wind high above a city. Nothing here is meant to draw attention to itself.
 */

import { DEFAULT_SETTINGS } from '../core/constants';
import type { PlayerEvent, PlayerSnapshot } from '../core/types';
import { TUNING } from '../player/Tuning';

// ---------------------------------------------------------------------------
// Small math helpers
// ---------------------------------------------------------------------------

const clamp = (value: number, min: number, max: number): number =>
  value < min ? min : value > max ? max : value;
const clamp01 = (value: number): number => clamp(value, 0, 1);
const lerp = (from: number, to: number, t: number): number => from + (to - from) * t;
const randomBetween = (min: number, max: number): number => min + Math.random() * (max - min);
const finiteOr = (value: number, fallback: number): number => (Number.isFinite(value) ? value : fallback);

// ---------------------------------------------------------------------------
// Mix constants
// ---------------------------------------------------------------------------

/**
 * Bus trims. The individual sounds are balanced against each other inside each
 * bus; these set the balance between the buses and the overall loudness. They
 * were tuned by rendering the graph offline and measuring peak / RMS levels.
 */
const SFX_BUS_GAIN = 1.7;
const LOOP_BUS_GAIN = 1.25;
const UI_BUS_GAIN = 1.4;

/**
 * The DynamicsCompressor applies an automatic make-up gain that depends on its
 * threshold / knee / ratio (about +2.9 dB with the settings below, measured
 * through an OfflineAudioContext). This trim cancels it so quiet material
 * passes at unity and only loud stacks are turned down.
 */
const COMPRESSOR_MAKEUP_TRIM = 0.72;

/** The soft clipper is transparent below this level and can never exceed SOFT_CLIP_CEILING. */
const SOFT_CLIP_KNEE = 0.6;
const SOFT_CLIP_CEILING = 0.92;

/** Time constant (s) of master volume changes. */
const VOLUME_SMOOTHING = 0.04;
/** Time constants (s) for fading the continuous layers when pausing / resuming. */
const PAUSE_FADE_OUT = 0.07;
const PAUSE_FADE_IN = 0.22;

/**
 * One-shot envelopes decay exponentially with time constant `decay / DECAY_TIME_CONSTANTS`
 * and the voice is stopped after `decay * ENVELOPE_TAIL`, where it is about 58 dB down.
 */
const DECAY_TIME_CONSTANTS = 4.5;
const ENVELOPE_TAIL = 1.5;

/** Hard cap on simultaneously sounding one-shot voices (a runaway guard, never reached in play). */
const MAX_ONE_SHOT_VOICES = 72;

/**
 * Dead-man's switch for the movement loops: every `update()` re-arms a fade-out
 * this far in the future. If updates stop (tab hidden, game frozen) the slide /
 * wind layers fade away on their own instead of droning forever.
 */
const LOOP_FAILSAFE_DELAY = 0.3;
const LOOP_FAILSAFE_RELEASE = 0.12;

/** Level of the constant high-altitude ambience bed. */
const AMBIENCE_BED_LEVEL = 0.08;

/** Foot 0 is the left foot, foot 1 the right one. */
const FOOT_PAN = 0.16;

/** Two respawn swooshes closer together than this are merged (event + explicit call). */
const RESPAWN_DEBOUNCE = 0.2;
const UI_HOVER_DEBOUNCE = 0.035;

// ---------------------------------------------------------------------------
// Noise buffers (generated once, reused by every voice)
// ---------------------------------------------------------------------------

function createWhiteNoiseBuffer(context: BaseAudioContext, seconds: number, channels: number): AudioBuffer {
  const length = Math.max(1, Math.floor(seconds * context.sampleRate));
  const buffer = context.createBuffer(channels, length, context.sampleRate);
  for (let channel = 0; channel < channels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Pink (1/f) noise: much softer and more "air-like" than white noise, used for
 * the wind and ambience layers. The filter is run over the same white samples
 * twice and only the second pass is kept, so the filter state at the end of
 * the buffer matches the state at its start and the loop point is seamless.
 */
function createPinkNoiseBuffer(context: BaseAudioContext, seconds: number, channels: number): AudioBuffer {
  const length = Math.max(1, Math.floor(seconds * context.sampleRate));
  const buffer = context.createBuffer(channels, length, context.sampleRate);
  const white = new Float32Array(length);
  for (let channel = 0; channel < channels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) white[i] = Math.random() * 2 - 1;
    // Paul Kellet's economy pink filter.
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let peak = 0;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < length; i++) {
        const sample = white[i]!;
        b0 = 0.99765 * b0 + sample * 0.099046;
        b1 = 0.963 * b1 + sample * 0.2965164;
        b2 = 0.57 * b2 + sample * 1.0526913;
        const pink = b0 + b1 + b2 + sample * 0.1848;
        if (pass === 1) {
          data[i] = pink;
          const magnitude = Math.abs(pink);
          if (magnitude > peak) peak = magnitude;
        }
      }
    }
    const normalize = peak > 0 ? 0.95 / peak : 1;
    for (let i = 0; i < length; i++) data[i] = data[i]! * normalize;
  }
  return buffer;
}

/**
 * A slow, smooth random signal (noise low-passed to a few tens of Hz, peak 1)
 * used to modulate the level of the scrape layers. Seamless for the same
 * reason as the pink noise: only the second filter pass is kept.
 */
function createGritBuffer(context: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.max(1, Math.floor(seconds * context.sampleRate));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  const white = new Float32Array(length);
  for (let i = 0; i < length; i++) white[i] = Math.random() * 2 - 1;
  const roughnessHz = 28;
  const coefficient = 1 - Math.exp((-2 * Math.PI * roughnessHz) / context.sampleRate);
  let stage1 = 0;
  let stage2 = 0;
  let peak = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < length; i++) {
      stage1 += (white[i]! - stage1) * coefficient;
      stage2 += (stage1 - stage2) * coefficient;
      if (pass === 1) {
        data[i] = stage2;
        const magnitude = Math.abs(stage2);
        if (magnitude > peak) peak = magnitude;
      }
    }
  }
  const normalize = peak > 0 ? 1 / peak : 1;
  for (let i = 0; i < length; i++) data[i] = data[i]! * normalize;
  return buffer;
}

/** Transfer curve that is linear up to the knee and then bends smoothly towards the ceiling. */
function createSoftClipCurve(): Float32Array<ArrayBuffer> {
  const samples = 2049;
  const curve = new Float32Array(samples);
  const headroom = SOFT_CLIP_CEILING - SOFT_CLIP_KNEE;
  for (let i = 0; i < samples; i++) {
    const x = (i / (samples - 1)) * 2 - 1;
    const magnitude = Math.abs(x);
    const shaped =
      magnitude <= SOFT_CLIP_KNEE
        ? magnitude
        : SOFT_CLIP_KNEE + headroom * Math.tanh((magnitude - SOFT_CLIP_KNEE) / headroom);
    curve[i] = Math.sign(x) * shaped;
  }
  return curve;
}

// ---------------------------------------------------------------------------
// One-shot voice descriptions
// ---------------------------------------------------------------------------

/** A short burst of filtered noise (taps, scuffs, whooshes). */
interface NoiseBurstSpec {
  /** Seconds after "now" at which the burst starts. */
  delay?: number;
  filter: BiquadFilterType;
  /** Filter frequency at the start of the burst (Hz). */
  frequency: number;
  /** When set, the filter sweeps exponentially to this frequency over `sweepTime`. */
  frequencyEnd?: number;
  sweepTime?: number;
  q?: number;
  /**
   * Optional extra low-pass (Hz) after the main filter. A single band-pass has
   * gentle slopes and lets a lot of hiss through; this turns a "tsk" into a dull "pat".
   */
  damping?: number;
  /** Peak gain of the envelope. */
  peak: number;
  /** Linear attack time (s). */
  attack: number;
  /** Time (s) for the exponential decay to fall about 40 dB. */
  decay: number;
  /** -1 (left) .. +1 (right). */
  pan?: number;
  bus?: AudioNode;
}

/** A short pitched voice (thumps, chime partials, ticks). */
interface ToneSpec {
  delay?: number;
  wave?: OscillatorType;
  frequency: number;
  /** When set, the pitch glides exponentially to this frequency over `glideTime`. */
  frequencyEnd?: number;
  glideTime?: number;
  peak: number;
  attack: number;
  decay: number;
  pan?: number;
  bus?: AudioNode;
}

// ---------------------------------------------------------------------------
// SoundEngine
// ---------------------------------------------------------------------------

/**
 * The complete sound graph and every sound of the game, built on any
 * `BaseAudioContext`. All scheduling is relative to `context.currentTime`.
 */
export class SoundEngine {
  readonly context: BaseAudioContext;

  // Master chain.
  private readonly masterGain: GainNode;
  private readonly compressor: DynamicsCompressorNode;
  private readonly makeupTrim: GainNode;
  private readonly softClip: WaveShaperNode;

  // Buses.
  private readonly sfxBus: GainNode;
  private readonly loopBus: GainNode;
  private readonly uiBus: GainNode;
  /** Fades every continuous layer for pause / menus. */
  private readonly loopFade: GainNode;

  // Shared noise.
  private readonly burstNoise: AudioBuffer;

  // Continuous layers (created once, driven from update()).
  private readonly loopSources: AudioBufferSourceNode[] = [];
  private readonly loopNodes: AudioNode[] = [];
  private readonly bedGain: GainNode;
  private readonly windLowpass: BiquadFilterNode;
  private readonly windGain: GainNode;
  private readonly windAirBandpass: BiquadFilterNode;
  private readonly windAirGain: GainNode;
  private readonly slideBandpass: BiquadFilterNode;
  private readonly slideLowpass: BiquadFilterNode;
  private readonly slideGain: GainNode;
  private readonly slideRumbleGain: GainNode;
  private readonly brushGain: GainNode;
  private readonly brushPanner: StereoPannerNode | null;

  /** Sources of one-shots that are still sounding. */
  private readonly activeVoices = new Set<AudioScheduledSourceNode>();

  private paused = false;
  private disposed = false;
  /** Smoothed 0..1 wind intensity (about 0.6 at sprint speed, 1 in a long fall). */
  private windIntensity = 0;
  /** Side of the most recent wall run, used to place the wall-jump push-off. */
  private lastWallSide: -1 | 1 = 1;
  private lastRespawnTime = -Infinity;
  private lastHoverTime = -Infinity;

  constructor(context: BaseAudioContext, destination: AudioNode = context.destination, volume: number = 1) {
    this.context = context;

    // --- Master chain: volume -> gentle compressor -> trim -> soft clip -> out
    this.masterGain = context.createGain();
    this.masterGain.gain.value = clamp01(finiteOr(volume, 1));

    this.compressor = context.createDynamicsCompressor();
    this.compressor.threshold.value = -12;
    this.compressor.knee.value = 10;
    this.compressor.ratio.value = 3;
    this.compressor.attack.value = 0.005;
    this.compressor.release.value = 0.18;

    this.makeupTrim = context.createGain();
    this.makeupTrim.gain.value = COMPRESSOR_MAKEUP_TRIM;

    // Final safety net: whatever happens upstream, the output stays below SOFT_CLIP_CEILING.
    // No oversampling on purpose - its resampling filters could overshoot the ceiling.
    this.softClip = context.createWaveShaper();
    this.softClip.curve = createSoftClipCurve();
    this.softClip.oversample = 'none';

    this.masterGain.connect(this.compressor);
    this.compressor.connect(this.makeupTrim);
    this.makeupTrim.connect(this.softClip);
    this.softClip.connect(destination);

    // --- Buses
    this.sfxBus = context.createGain();
    this.sfxBus.gain.value = SFX_BUS_GAIN;
    this.sfxBus.connect(this.masterGain);

    this.uiBus = context.createGain();
    this.uiBus.gain.value = UI_BUS_GAIN;
    this.uiBus.connect(this.masterGain);

    this.loopFade = context.createGain();
    this.loopFade.gain.value = 0; // faded in below so the bed never starts abruptly
    this.loopFade.connect(this.masterGain);

    this.loopBus = context.createGain();
    this.loopBus.gain.value = LOOP_BUS_GAIN;
    this.loopBus.connect(this.loopFade);

    // --- Noise, generated once
    this.burstNoise = createWhiteNoiseBuffer(context, 1.5, 1);
    const whiteLoop = createWhiteNoiseBuffer(context, 2, 2);
    const pinkLoop = createPinkNoiseBuffer(context, 3.5, 2);

    // --- Ambience bed: a faint, constant, dark wash of high-altitude air.
    const bedSource = this.startLoop(pinkLoop, 0.82);
    const bedLowpass = this.createFilter('lowpass', 850, 0.5);
    const bedHighpass = this.createFilter('highpass', 110, 0.5);
    this.bedGain = context.createGain();
    this.bedGain.gain.value = AMBIENCE_BED_LEVEL;
    bedSource.connect(bedLowpass);
    bedLowpass.connect(bedHighpass);
    bedHighpass.connect(this.bedGain);
    this.bedGain.connect(this.loopBus);

    // --- Wind body: pink noise through a low-pass that opens with speed. The
    // high-pass removes the sub rumble so the layer stays airy instead of boomy.
    const windSource = this.startLoop(pinkLoop, 1.0);
    const windHighpass = this.createFilter('highpass', 170, 0.5);
    this.windLowpass = this.createFilter('lowpass', 250, 0.6);
    this.windGain = context.createGain();
    this.windGain.gain.value = 0;
    windSource.connect(windHighpass);
    windHighpass.connect(this.windLowpass);
    this.windLowpass.connect(this.windGain);
    this.windGain.connect(this.loopBus);

    // --- Wind air: a band of soft "fff" that only appears at real speed. The
    // fixed low-pass keeps it from turning into a sharp hiss.
    const airSource = this.startLoop(whiteLoop, 1.0);
    this.windAirBandpass = this.createFilter('bandpass', 1400, 0.7);
    const airLowpass = this.createFilter('lowpass', 5200, 0.5);
    this.windAirGain = context.createGain();
    this.windAirGain.gain.value = 0;
    airSource.connect(this.windAirBandpass);
    this.windAirBandpass.connect(airLowpass);
    airLowpass.connect(this.windAirGain);
    this.windAirGain.connect(this.loopBus);

    // --- Grit: a slow random signal that modulates the level of the scrape
    // layers, so they sound like an irregular surface instead of a steady hiss.
    const gritSource = this.startLoop(createGritBuffer(context, 3), 1.0);
    const gritDepth = context.createGain();
    gritDepth.gain.value = 0.55;
    gritSource.connect(gritDepth);
    this.loopNodes.push(gritDepth);

    // --- Slide: band-passed scrape (level + brightness follow speed) over a soft low rumble.
    const scrapeSource = this.startLoop(whiteLoop, 0.93);
    const slideHighpass = this.createFilter('highpass', 320, 0.5);
    this.slideBandpass = this.createFilter('bandpass', 1200, 0.8);
    this.slideLowpass = this.createFilter('lowpass', 2800, 0.5);
    const slideGrit = context.createGain();
    slideGrit.gain.value = 0.7;
    gritDepth.connect(slideGrit.gain);
    this.slideGain = context.createGain();
    this.slideGain.gain.value = 0;
    scrapeSource.connect(slideHighpass);
    slideHighpass.connect(this.slideBandpass);
    this.slideBandpass.connect(this.slideLowpass);
    this.slideLowpass.connect(slideGrit);
    slideGrit.connect(this.slideGain);
    this.slideGain.connect(this.loopBus);

    const slideRumbleLowpass = this.createFilter('lowpass', 240, 0.6);
    this.slideRumbleGain = context.createGain();
    this.slideRumbleGain.gain.value = 0;
    windSource.connect(slideRumbleLowpass);
    slideRumbleLowpass.connect(this.slideRumbleGain);
    this.slideRumbleGain.connect(this.loopBus);

    // --- Wall-run brush: a light, high, sustained brush of hand / shoulder on the wall.
    const brushBandpass = this.createFilter('bandpass', 2200, 0.7);
    const brushHighpass = this.createFilter('highpass', 900, 0.5);
    const brushLowpass = this.createFilter('lowpass', 5200, 0.5);
    const brushGrit = context.createGain();
    brushGrit.gain.value = 0.8;
    gritDepth.connect(brushGrit.gain);
    this.brushGain = context.createGain();
    this.brushGain.gain.value = 0;
    scrapeSource.connect(brushBandpass);
    brushBandpass.connect(brushHighpass);
    brushHighpass.connect(brushLowpass);
    brushLowpass.connect(brushGrit);
    brushGrit.connect(this.brushGain);
    if (typeof context.createStereoPanner === 'function') {
      this.brushPanner = context.createStereoPanner();
      this.brushGain.connect(this.brushPanner);
      this.brushPanner.connect(this.loopBus);
    } else {
      this.brushPanner = null;
      this.brushGain.connect(this.loopBus);
    }

    this.loopNodes.push(
      this.bedGain,
      this.windGain,
      this.windAirGain,
      slideGrit,
      this.slideGain,
      this.slideRumbleGain,
      brushGrit,
      this.brushGain,
    );
    if (this.brushPanner) this.loopNodes.push(this.brushPanner);

    this.loopFade.gain.setTargetAtTime(1, context.currentTime, PAUSE_FADE_IN);
  }

  /** Number of one-shot voices that are currently sounding (for tests / leak checks). */
  get activeVoiceCount(): number {
    return this.activeVoices.size;
  }

  // -------------------------------------------------------------------------
  // Global controls
  // -------------------------------------------------------------------------

  /** Master gain 0..1, smoothed. */
  setVolume(volume: number): void {
    if (this.disposed) return;
    const target = clamp01(finiteOr(volume, 0));
    this.steer(this.masterGain.gain, target, VOLUME_SMOOTHING, this.context.currentTime);
  }

  /** Fades every continuous layer out (paused / menus) or back in. One-shots are unaffected. */
  setPaused(paused: boolean): void {
    if (this.disposed || paused === this.paused) return;
    this.paused = paused;
    this.steer(this.loopFade.gain, paused ? 0 : 1, paused ? PAUSE_FADE_OUT : PAUSE_FADE_IN, this.context.currentTime);
  }

  // -------------------------------------------------------------------------
  // Continuous layers
  // -------------------------------------------------------------------------

  /** Drives wind, slide scrape and wall-run brush from the player snapshot. Call once per rendered frame. */
  update(dt: number, snap: PlayerSnapshot): void {
    if (this.disposed || this.paused) return;
    const now = this.context.currentTime;
    const frameTime = clamp(finiteOr(dt, 0), 0, 0.1);

    // ---- Wind: follows TOTAL velocity, so a long fall is louder than a sprint.
    const totalSpeed = finiteOr(Math.hypot(snap.velocity.x, snap.velocity.y, snap.velocity.z), 0);
    const runAmount = clamp01((totalSpeed - 1.2) / (TUNING.sprintSpeed - 1.2));
    const fallAmount = clamp01((totalSpeed - TUNING.sprintSpeed) / 22);
    const intensityTarget = 0.6 * Math.pow(runAmount, 1.7) + 0.4 * Math.pow(fallAmount, 0.8);

    // Asymmetric smoothing (rises in ~0.3 s, falls in ~0.55 s) on top of the
    // AudioParam smoothing below, so short spikes such as a jump take-off only
    // swell the wind gently and it never pumps.
    const smoothingTime = intensityTarget > this.windIntensity ? 0.3 : 0.55;
    this.windIntensity += (intensityTarget - this.windIntensity) * (1 - Math.exp(-frameTime / smoothingTime));
    const intensity = this.windIntensity;

    // Slow gusts keep the air alive without any audible rhythm.
    const gust = 1 + 0.09 * Math.sin(now * 0.83) + 0.06 * Math.sin(now * 2.17 + 1.7) + 0.05 * Math.sin(now * 0.31 + 0.6);

    const windLevel = (0.008 + 0.5 * Math.pow(intensity, 1.25)) * gust;
    const windCutoff = 320 + 2400 * intensity;
    this.steerWithFailSafe(this.windGain.gain, windLevel, 0.09, now);
    this.steer(this.windLowpass.frequency, windCutoff, 0.09, now);

    const airAmount = clamp01((intensity - 0.2) / 0.8);
    const airLevel = 0.2 * Math.pow(airAmount, 1.4) * gust;
    this.steerWithFailSafe(this.windAirGain.gain, airLevel, 0.09, now);
    this.steer(this.windAirBandpass.frequency, 1300 + 1900 * intensity, 0.12, now);

    this.steer(this.bedGain.gain, AMBIENCE_BED_LEVEL * (0.7 + 0.3 * gust), 0.4, now);

    // ---- Slide scrape: level and brightness follow the horizontal speed.
    const horizontalSpeed = Math.max(0, finiteOr(snap.speed, 0));
    const sliding = snap.state === 'slide';
    const slideAmount = clamp01(horizontalSpeed / TUNING.slideMaxSpeed);
    const slideLevel = sliding ? 0.055 + 0.27 * Math.pow(slideAmount, 1.3) : 0;
    const slideTimeConstant = sliding ? 0.035 : 0.05;
    this.steerWithFailSafe(this.slideGain.gain, slideLevel, slideTimeConstant, now);
    this.steerWithFailSafe(this.slideRumbleGain.gain, slideLevel * 0.25, slideTimeConstant, now);
    if (sliding) {
      // A fast slide is a bright hiss of fabric and rubber; a slow one a dull drag.
      const scrapeCenter = 750 + 1500 * slideAmount;
      this.steer(this.slideBandpass.frequency, scrapeCenter, 0.06, now);
      this.steer(this.slideLowpass.frequency, scrapeCenter * 2.4, 0.06, now);
    }

    // ---- Wall-run brush, placed on the side of the wall.
    const wallRunning = snap.state === 'wallrun';
    const brushLevel = wallRunning ? 0.04 + 0.065 * clamp01(horizontalSpeed / TUNING.wallRunSpeed) : 0;
    this.steerWithFailSafe(this.brushGain.gain, brushLevel, wallRunning ? 0.05 : 0.07, now);
    if (wallRunning && snap.wallSide !== 0) {
      this.lastWallSide = snap.wallSide;
      // Only steer the pan while attached, so the brush releases where it was.
      if (this.brushPanner) this.steer(this.brushPanner.pan, snap.wallSide * 0.45, 0.04, now);
    }
  }

  // -------------------------------------------------------------------------
  // Player events
  // -------------------------------------------------------------------------

  handlePlayerEvent(event: PlayerEvent, snap: PlayerSnapshot): void {
    if (this.disposed) return;
    switch (event.type) {
      case 'footstep':
        this.playFootstep(event.surface, event.foot, snap);
        break;
      case 'jump':
        this.playJump(event.kind, snap);
        break;
      case 'land':
        this.playLand(event.impactSpeed);
        break;
      case 'slideStart':
        this.playSlideOnset();
        break;
      case 'slideEnd':
        this.releaseSlide();
        break;
      case 'wallrunStart':
        this.lastWallSide = event.side;
        this.playWallContact(event.side);
        break;
      case 'wallrunEnd':
        // The brush layer releases by itself in update(); a wall jump has its own sound.
        break;
      case 'vaultStart':
        this.playVault();
        break;
      case 'vaultEnd':
        // Feet come back down behind the obstacle: a light plant, only if there is ground.
        if (snap.grounded) this.playFootTap(0.3, 0.7, 0);
        break;
      case 'mantleStart':
        this.playMantle(event.height);
        break;
      case 'mantleEnd':
        // Standing up on the ledge.
        this.playFootTap(0.25, 0.7, 0);
        break;
      case 'respawn':
        // The fall is over: let the wind drop quickly instead of trailing off.
        this.windIntensity *= 0.25;
        this.playRespawn();
        break;
    }
  }

  // -------------------------------------------------------------------------
  // Footsteps
  // -------------------------------------------------------------------------

  private playFootstep(surface: 'ground' | 'wall', foot: 0 | 1, snap: PlayerSnapshot): void {
    const footPan = foot === 0 ? -FOOT_PAN : FOOT_PAN;

    if (surface === 'wall') {
      this.playWallStep(footPan);
      return;
    }

    // Effort: about 0.33 at walking speed, 1 at a full sprint.
    const speed = Math.max(0, finiteOr(snap.speed, 0));
    let effort = clamp01((speed - 3.5) / (TUNING.sprintSpeed - 3.5));
    if (snap.sprinting) effort = Math.max(effort, 0.7);
    let level = 1;
    if (snap.state === 'crouch') {
      effort = 0;
      level = 0.6;
    }
    this.playFootTap(effort, level, footPan);
  }

  /**
   * One trainer-on-concrete step: a low heel thump, a filtered-noise tap and a
   * short gritty sole scuff. `effort` (0..1) makes it louder and brighter.
   */
  private playFootTap(effort: number, level: number, pan: number): void {
    // Per-step variation so a run never sounds like a loop.
    const stepLevel = level * randomBetween(0.82, 1.1);
    const pitch = randomBetween(0.9, 1.1);

    // Heel: short sine drop.
    this.tone({
      frequency: lerp(92, 112, effort) * pitch,
      frequencyEnd: lerp(52, 60, effort) * pitch,
      glideTime: 0.06,
      peak: lerp(0.055, 0.12, effort) * stepLevel,
      attack: 0.004,
      decay: lerp(0.06, 0.075, effort),
      pan: pan * 0.5,
    });
    // Tap: the body of the step, brighter when running hard.
    this.noiseBurst({
      filter: 'bandpass',
      frequency: lerp(800, 1500, effort) * pitch,
      q: 0.8,
      damping: lerp(1700, 3600, effort) * pitch,
      peak: lerp(0.36, 0.58, effort) * stepLevel,
      attack: 0.002,
      decay: lerp(0.06, 0.05, effort),
      pan,
    });
    // Sole scuff: a little high grit just after contact.
    this.noiseBurst({
      delay: lerp(0.022, 0.012, effort),
      filter: 'highpass',
      frequency: lerp(2600, 3400, effort) * pitch,
      q: 0.5,
      peak: lerp(0.03, 0.1, effort) * stepLevel,
      attack: 0.004,
      decay: 0.07,
      pan,
    });
  }

  /** Lighter, scrapier step for wall running: no heel weight, a short downward scrape. */
  private playWallStep(footPan: number): void {
    const pitch = randomBetween(0.88, 1.12);
    const stepLevel = randomBetween(0.8, 1.1);
    const pan = clamp(this.lastWallSide * 0.3 + footPan * 0.5, -1, 1);
    this.noiseBurst({
      filter: 'bandpass',
      frequency: 2500 * pitch,
      frequencyEnd: 1500 * pitch,
      sweepTime: 0.07,
      q: 1.1,
      peak: 0.3 * stepLevel,
      attack: 0.003,
      decay: 0.075,
      pan,
    });
    this.tone({
      frequency: 175 * pitch,
      frequencyEnd: 120 * pitch,
      glideTime: 0.04,
      peak: 0.05 * stepLevel,
      attack: 0.003,
      decay: 0.045,
      pan,
    });
  }

  // -------------------------------------------------------------------------
  // Jump / land
  // -------------------------------------------------------------------------

  private playJump(kind: 'ground' | 'slide' | 'wall', snap: PlayerSnapshot): void {
    const pitch = randomBetween(0.94, 1.06);

    if (kind === 'wall') {
      const side = snap.wallSide !== 0 ? snap.wallSide : this.lastWallSide;
      // Scrapy kick off the wall, on the wall's side...
      this.noiseBurst({
        filter: 'bandpass',
        frequency: 2100 * pitch,
        frequencyEnd: 1100 * pitch,
        sweepTime: 0.08,
        q: 1.0,
        peak: 0.36,
        attack: 0.003,
        decay: 0.09,
        pan: side * 0.35,
      });
      this.tone({ frequency: 150 * pitch, frequencyEnd: 85, glideTime: 0.06, peak: 0.1, attack: 0.004, decay: 0.07, pan: side * 0.2 });
      // ...and a brighter whoosh moving away from it.
      this.noiseBurst({
        delay: 0.015,
        filter: 'bandpass',
        frequency: 800 * pitch,
        frequencyEnd: 2100 * pitch,
        sweepTime: 0.2,
        q: 0.9,
        peak: 0.28,
        attack: 0.05,
        decay: 0.2,
        pan: -side * 0.2,
      });
      return;
    }

    if (kind === 'slide') {
      // Feet catch and push out of the scrape: a rougher, lower push-off and a longer whoosh.
      this.noiseBurst({
        filter: 'bandpass',
        frequency: 1500 * pitch,
        frequencyEnd: 700 * pitch,
        sweepTime: 0.09,
        q: 0.8,
        peak: 0.3,
        attack: 0.004,
        decay: 0.1,
      });
      this.tone({ frequency: 115 * pitch, frequencyEnd: 65, glideTime: 0.07, peak: 0.1, attack: 0.005, decay: 0.075 });
      this.noiseBurst({
        delay: 0.02,
        filter: 'bandpass',
        frequency: 420 * pitch,
        frequencyEnd: 1500 * pitch,
        sweepTime: 0.26,
        q: 0.9,
        peak: 0.3,
        attack: 0.07,
        decay: 0.22,
      });
      return;
    }

    // Ground jump: soft push-off plus a quick rising whoosh.
    this.noiseBurst({
      filter: 'bandpass',
      frequency: 620 * pitch,
      q: 0.7,
      damping: 1800,
      peak: 0.4,
      attack: 0.003,
      decay: 0.07,
    });
    this.tone({ frequency: 135 * pitch, frequencyEnd: 78, glideTime: 0.06, peak: 0.1, attack: 0.004, decay: 0.07 });
    this.noiseBurst({
      delay: 0.01,
      filter: 'bandpass',
      frequency: 520 * pitch,
      frequencyEnd: 1400 * pitch,
      sweepTime: 0.2,
      q: 0.9,
      peak: 0.3,
      attack: 0.045,
      decay: 0.18,
    });
  }

  /** Low thump scaled by impact speed (very soft for small hops, a solid thud for long drops) plus a scuff. */
  private playLand(impactSpeed: number): void {
    // A flat-ground jump lands at roughly 9 m/s; anything near 20 m/s is a long drop.
    const impact = clamp01((finiteOr(impactSpeed, 0) - 1.5) / 18);
    const weight = Math.pow(impact, 1.15);
    const pitch = randomBetween(0.94, 1.06);

    // Thump: lower, longer and louder with weight.
    this.tone({
      frequency: lerp(108, 84, weight) * pitch,
      frequencyEnd: lerp(62, 38, weight),
      glideTime: lerp(0.06, 0.11, weight),
      peak: lerp(0.05, 0.62, weight),
      attack: 0.004,
      decay: lerp(0.07, 0.21, weight),
    });
    // Body: dull low noise that gives the thump some mass.
    this.noiseBurst({
      filter: 'lowpass',
      frequency: lerp(300, 520, weight),
      q: 0.5,
      peak: lerp(0.05, 0.5, weight),
      attack: 0.003,
      decay: lerp(0.05, 0.13, weight),
    });
    // Scuff: soles gripping the roof.
    this.noiseBurst({
      delay: 0.012,
      filter: 'bandpass',
      frequency: lerp(1000, 1650, weight) * pitch,
      q: 0.7,
      damping: 5000,
      peak: lerp(0.1, 0.5, weight),
      attack: 0.004,
      decay: lerp(0.05, 0.11, weight),
    });
    // Heavy landings get a second, softer scuff as the other foot catches up.
    if (weight > 0.5) {
      this.noiseBurst({
        delay: 0.07,
        filter: 'bandpass',
        frequency: 1250 * pitch,
        q: 0.7,
        peak: 0.18 * weight,
        attack: 0.005,
        decay: 0.08,
        pan: randomBetween(-0.2, 0.2),
      });
    }
  }

  // -------------------------------------------------------------------------
  // Slide / wall run / vault / mantle one-shots
  // -------------------------------------------------------------------------

  /** Short onset when the body drops into a slide; the sustained scrape comes from update(). */
  private playSlideOnset(): void {
    const pitch = randomBetween(0.94, 1.06);
    this.noiseBurst({
      filter: 'bandpass',
      frequency: 2300 * pitch,
      frequencyEnd: 1000 * pitch,
      sweepTime: 0.14,
      q: 0.8,
      peak: 0.34,
      attack: 0.008,
      decay: 0.16,
    });
    this.tone({ frequency: 96 * pitch, frequencyEnd: 55, glideTime: 0.08, peak: 0.15, attack: 0.005, decay: 0.09 });
    this.noiseBurst({ filter: 'lowpass', frequency: 320, q: 0.5, peak: 0.16, attack: 0.004, decay: 0.08 });
  }

  /** Clean release of the scrape the moment the slide ends (update() keeps it at zero afterwards). */
  private releaseSlide(): void {
    const now = this.context.currentTime;
    this.steer(this.slideGain.gain, 0, 0.045, now);
    this.steer(this.slideRumbleGain.gain, 0, 0.045, now);
  }

  /** First hand / foot contact when a wall run begins. */
  private playWallContact(side: -1 | 1): void {
    const pitch = randomBetween(0.92, 1.08);
    this.noiseBurst({
      filter: 'bandpass',
      frequency: 1900 * pitch,
      q: 1.0,
      peak: 0.26,
      attack: 0.003,
      decay: 0.06,
      pan: side * 0.35,
    });
    this.tone({ frequency: 150 * pitch, frequencyEnd: 100, glideTime: 0.04, peak: 0.06, attack: 0.003, decay: 0.05, pan: side * 0.3 });
  }

  /** Hand slap on the obstacle plus a quick cloth whoosh. */
  private playVault(): void {
    const pitch = randomBetween(0.93, 1.07);
    this.playHandSlap(0, 0.42, pitch, randomBetween(-0.1, 0.1));
    this.noiseBurst({
      delay: 0.02,
      filter: 'bandpass',
      frequency: 600 * pitch,
      frequencyEnd: 1500 * pitch,
      sweepTime: 0.18,
      q: 0.9,
      peak: 0.19,
      attack: 0.05,
      decay: 0.18,
    });
  }

  /** Two hands on the ledge, then a pull-up whoosh that lasts longer for higher ledges. */
  private playMantle(height: number): void {
    const reach = clamp01(
      (finiteOr(height, 1) - TUNING.mantleMinHeight) / (TUNING.mantleMaxHeight - TUNING.mantleMinHeight),
    );
    const pitch = randomBetween(0.93, 1.07);
    this.playHandSlap(0, lerp(0.3, 0.4, reach), pitch, -0.25);
    this.playHandSlap(randomBetween(0.03, 0.05), lerp(0.26, 0.36, reach), pitch * 1.06, 0.25);
    // Cloth / effort whoosh rising with the body.
    this.noiseBurst({
      delay: 0.04,
      filter: 'bandpass',
      frequency: 480 * pitch,
      frequencyEnd: 1150 * pitch,
      sweepTime: lerp(0.18, 0.34, reach),
      q: 0.9,
      peak: lerp(0.13, 0.19, reach),
      attack: lerp(0.06, 0.1, reach),
      decay: lerp(0.16, 0.3, reach),
    });
    // High ledges: the shoes scrape the wall on the way up.
    if (reach > 0.35) {
      this.noiseBurst({
        delay: 0.1,
        filter: 'bandpass',
        frequency: 2300 * pitch,
        frequencyEnd: 1400 * pitch,
        sweepTime: 0.09,
        q: 1.0,
        peak: 0.17 * reach,
        attack: 0.006,
        decay: 0.09,
      });
    }
  }

  private playHandSlap(delay: number, level: number, pitch: number, pan: number): void {
    this.noiseBurst({
      delay,
      filter: 'bandpass',
      frequency: 1550 * pitch,
      q: 0.9,
      damping: 4200,
      peak: level,
      attack: 0.002,
      decay: 0.045,
      pan,
    });
    this.tone({
      delay,
      frequency: 185 * pitch,
      frequencyEnd: 120 * pitch,
      glideTime: 0.04,
      peak: level * 0.22,
      attack: 0.003,
      decay: 0.05,
      pan,
    });
  }

  // -------------------------------------------------------------------------
  // Chimes and UI
  // -------------------------------------------------------------------------

  /** Pleasant two-note rising chime (a fifth: E5 -> B5). */
  playCheckpoint(): void {
    if (this.disposed) return;
    this.chimeNote(659.26, 0, 0.17, 0.5, -0.12);
    this.chimeNote(987.77, 0.12, 0.19, 0.85, 0.12);
  }

  /**
   * Level complete: a rising D major arpeggio that opens into a soft sustained
   * chord, about 1.9 s in total.
   */
  playFinish(): void {
    if (this.disposed) return;
    const arpeggio = [587.33, 739.99, 880.0, 1174.66]; // D5 F#5 A5 D6
    const spacing = 0.085;
    arpeggio.forEach((frequency, index) => {
      this.chimeNote(frequency, index * spacing, 0.13, 0.75, index % 2 === 0 ? -0.2 : 0.2);
    });
    // The top note lands a beat later and rings the longest.
    const resolveTime = arpeggio.length * spacing + 0.05;
    this.chimeNote(1479.98, resolveTime, 0.14, 1.2, 0); // F#6

    // Warm chord underneath: D4 A4 F#5, swelling in under the arpeggio.
    const chord = [293.66, 440.0, 739.99];
    chord.forEach((frequency, index) => {
      this.tone({
        delay: 0.06,
        wave: 'triangle',
        frequency,
        peak: 0.075,
        attack: 0.32,
        decay: 1.0,
        pan: (index - 1) * 0.3,
        bus: this.uiBus,
      });
    });
    // A low D gives the ending some weight.
    this.tone({ delay: resolveTime, frequency: 146.83, peak: 0.1, attack: 0.03, decay: 0.9, bus: this.uiBus });
  }

  /** Soft downward swoosh back to the checkpoint. */
  playRespawn(): void {
    if (this.disposed) return;
    const now = this.context.currentTime;
    if (now - this.lastRespawnTime < RESPAWN_DEBOUNCE) return;
    this.lastRespawnTime = now;
    this.noiseBurst({
      filter: 'bandpass',
      frequency: 2400,
      frequencyEnd: 340,
      sweepTime: 0.42,
      q: 1.1,
      peak: 0.3,
      attack: 0.07,
      decay: 0.4,
      bus: this.uiBus,
    });
    this.tone({
      frequency: 470,
      frequencyEnd: 170,
      glideTime: 0.36,
      peak: 0.05,
      attack: 0.04,
      decay: 0.32,
      bus: this.uiBus,
    });
  }

  /** Tiny interface ticks. */
  playUi(kind: 'hover' | 'click'): void {
    if (this.disposed) return;
    const now = this.context.currentTime;
    if (kind === 'hover') {
      if (now - this.lastHoverTime < UI_HOVER_DEBOUNCE) return;
      this.lastHoverTime = now;
      this.tone({ frequency: 2050, peak: 0.055, attack: 0.002, decay: 0.03, bus: this.uiBus });
      return;
    }
    this.tone({ frequency: 1250, frequencyEnd: 880, glideTime: 0.04, peak: 0.08, attack: 0.002, decay: 0.055, bus: this.uiBus });
    this.noiseBurst({ filter: 'highpass', frequency: 3200, q: 0.5, peak: 0.05, attack: 0.001, decay: 0.018, bus: this.uiBus });
  }

  /** One bell-like note: a sine fundamental with two quieter, faster-decaying partials. */
  private chimeNote(frequency: number, delay: number, peak: number, decay: number, pan: number): void {
    this.tone({ delay, frequency, peak, attack: 0.006, decay, pan, bus: this.uiBus });
    this.tone({ delay, frequency: frequency * 2, peak: peak * 0.26, attack: 0.004, decay: decay * 0.55, pan, bus: this.uiBus });
    this.tone({ delay, frequency: frequency * 3.01, peak: peak * 0.07, attack: 0.003, decay: decay * 0.3, pan, bus: this.uiBus });
  }

  // -------------------------------------------------------------------------
  // Voice building blocks
  // -------------------------------------------------------------------------

  /** Plays a burst of filtered noise. Its nodes are released as soon as it has ended. */
  private noiseBurst(spec: NoiseBurstSpec): void {
    if (this.activeVoices.size >= MAX_ONE_SHOT_VOICES) return;
    const context = this.context;
    const start = context.currentTime + (spec.delay ?? 0);
    const duration = spec.attack + spec.decay * ENVELOPE_TAIL;

    const source = context.createBufferSource();
    source.buffer = this.burstNoise;
    source.loop = true;

    const filter = context.createBiquadFilter();
    filter.type = spec.filter;
    filter.Q.value = spec.q ?? 0.8;
    filter.frequency.value = spec.frequency;
    if (spec.frequencyEnd !== undefined) {
      filter.frequency.setValueAtTime(spec.frequency, start);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(20, spec.frequencyEnd),
        start + (spec.sweepTime ?? duration),
      );
    }

    const envelope = context.createGain();
    this.shapeEnvelope(envelope.gain, start, spec.peak, spec.attack, spec.decay);

    const chain: AudioNode[] = [filter, envelope];
    source.connect(filter);
    if (spec.damping !== undefined) {
      const damper = context.createBiquadFilter();
      damper.type = 'lowpass';
      damper.Q.value = 0.6;
      damper.frequency.value = spec.damping;
      filter.connect(damper);
      damper.connect(envelope);
      chain.push(damper);
    } else {
      filter.connect(envelope);
    }
    const panner = this.connectToBus(envelope, spec.bus ?? this.sfxBus, spec.pan ?? 0);
    if (panner) chain.push(panner);

    // A random offset into the shared buffer makes every burst a different piece of noise.
    source.start(start, Math.random() * (this.burstNoise.duration - 0.05));
    source.stop(start + duration);
    this.trackVoice(source, chain);
  }

  /** Plays a short pitched voice. Its nodes are released as soon as it has ended. */
  private tone(spec: ToneSpec): void {
    if (this.activeVoices.size >= MAX_ONE_SHOT_VOICES) return;
    const context = this.context;
    const start = context.currentTime + (spec.delay ?? 0);
    const duration = spec.attack + spec.decay * ENVELOPE_TAIL;

    const oscillator = context.createOscillator();
    oscillator.type = spec.wave ?? 'sine';
    oscillator.frequency.value = spec.frequency;
    if (spec.frequencyEnd !== undefined) {
      oscillator.frequency.setValueAtTime(spec.frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(20, spec.frequencyEnd),
        start + (spec.glideTime ?? duration),
      );
    }

    const envelope = context.createGain();
    this.shapeEnvelope(envelope.gain, start, spec.peak, spec.attack, spec.decay);

    oscillator.connect(envelope);
    const panner = this.connectToBus(envelope, spec.bus ?? this.sfxBus, spec.pan ?? 0);

    oscillator.start(start);
    oscillator.stop(start + duration);
    this.trackVoice(oscillator, panner ? [envelope, panner] : [envelope]);
  }

  /** Click-free envelope: linear attack to `peak`, then an exponential decay towards silence. */
  private shapeEnvelope(gain: AudioParam, start: number, peak: number, attack: number, decay: number): void {
    gain.value = 0;
    gain.setValueAtTime(0, start);
    gain.linearRampToValueAtTime(peak, start + attack);
    gain.setTargetAtTime(0, start + attack, decay / DECAY_TIME_CONSTANTS);
  }

  /** Connects a voice to its bus, through a stereo panner when it is placed off-center. */
  private connectToBus(node: AudioNode, bus: AudioNode, pan: number): StereoPannerNode | null {
    if (pan !== 0 && typeof this.context.createStereoPanner === 'function') {
      const panner = this.context.createStereoPanner();
      panner.pan.value = clamp(pan, -1, 1);
      node.connect(panner);
      panner.connect(bus);
      return panner;
    }
    node.connect(bus);
    return null;
  }

  /** Disconnects a one-shot's whole chain when its source ends, so nothing accumulates. */
  private trackVoice(source: AudioScheduledSourceNode, chain: AudioNode[]): void {
    this.activeVoices.add(source);
    source.onended = () => {
      source.onended = null;
      this.activeVoices.delete(source);
      source.disconnect();
      for (const node of chain) node.disconnect();
    };
  }

  // -------------------------------------------------------------------------
  // Graph helpers
  // -------------------------------------------------------------------------

  private createFilter(type: BiquadFilterType, frequency: number, q: number): BiquadFilterNode {
    const filter = this.context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    this.loopNodes.push(filter);
    return filter;
  }

  /** Starts an endlessly looping noise source at a random phase. */
  private startLoop(buffer: AudioBuffer, playbackRate: number): AudioBufferSourceNode {
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = playbackRate;
    source.start(0, Math.random() * buffer.duration * 0.9);
    this.loopSources.push(source);
    return source;
  }

  /** Smoothly steers a parameter towards `target`, replacing whatever was scheduled from now on. */
  private steer(param: AudioParam, target: number, timeConstant: number, now: number): void {
    param.cancelScheduledValues(now);
    param.setTargetAtTime(target, now, timeConstant);
  }

  /** Like `steer`, but also arms a fade to silence that only happens if nobody steers again soon. */
  private steerWithFailSafe(param: AudioParam, target: number, timeConstant: number, now: number): void {
    this.steer(param, target, timeConstant, now);
    param.setTargetAtTime(0, now + LOOP_FAILSAFE_DELAY, LOOP_FAILSAFE_RELEASE);
  }

  // -------------------------------------------------------------------------
  // Teardown
  // -------------------------------------------------------------------------

  /** Stops every source and disconnects the whole graph. The engine is unusable afterwards. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    for (const voice of this.activeVoices) {
      voice.onended = null;
      try {
        voice.stop();
      } catch {
        // Already stopped.
      }
      voice.disconnect();
    }
    this.activeVoices.clear();

    for (const source of this.loopSources) {
      try {
        source.stop();
      } catch {
        // Already stopped.
      }
      source.disconnect();
    }
    this.loopSources.length = 0;
    for (const node of this.loopNodes) node.disconnect();
    this.loopNodes.length = 0;

    for (const node of [
      this.sfxBus,
      this.uiBus,
      this.loopBus,
      this.loopFade,
      this.masterGain,
      this.compressor,
      this.makeupTrim,
      this.softClip,
    ]) {
      node.disconnect();
    }
  }
}

// ---------------------------------------------------------------------------
// AudioManager
// ---------------------------------------------------------------------------

type AudioContextConstructor = new (options?: AudioContextOptions) => AudioContext;

function findAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null;
  const scope = window as unknown as {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  return scope.AudioContext ?? scope.webkitAudioContext ?? null;
}

/**
 * Calls a context method that returns a promise (resume / close) and swallows
 * both a synchronous throw and a rejection: neither should ever reach the game.
 */
function settleQuietly(action: () => Promise<void> | undefined): void {
  try {
    const pending = action();
    if (pending && typeof pending.catch === 'function') pending.catch(() => undefined);
  } catch {
    // Nothing to do: sound simply stays off.
  }
}

/**
 * Slider position (0..1) to gain. A mild power curve makes the lower half of
 * the slider useful, because loudness perception is not linear in gain.
 */
function volumeToGain(volume: number): number {
  return Math.pow(clamp01(finiteOr(volume, 0)), 1.5);
}

/**
 * The game's sound front end. Construct it at any time; nothing audio-related
 * happens until `unlock()` is called from a user gesture. Every method is a
 * safe no-op before that, after `dispose()`, and when Web Audio is unavailable.
 */
export class AudioManager {
  private context: AudioContext | null = null;
  private engine: SoundEngine | null = null;
  /** Set when creating the context or the graph failed: sound stays off for good. */
  private unavailable = false;
  private disposed = false;
  // Remembered so they can be applied when the engine is created in unlock().
  private volume: number = DEFAULT_SETTINGS.volume;
  private paused = false;

  constructor() {
    // Intentionally empty: an AudioContext may only be started from a user gesture.
  }

  /** Call from a user gesture: creates the context on first use and resumes it if it is suspended. */
  unlock(): void {
    if (this.disposed || this.unavailable) return;

    if (!this.context) {
      const Constructor = findAudioContextConstructor();
      if (!Constructor) {
        this.unavailable = true;
        return;
      }
      let context: AudioContext | null = null;
      try {
        context = new Constructor({ latencyHint: 'interactive' });
        const engine = new SoundEngine(context, context.destination, volumeToGain(this.volume));
        engine.setPaused(this.paused);
        this.context = context;
        this.engine = engine;
      } catch {
        this.unavailable = true;
        const failedContext = context;
        if (failedContext) settleQuietly(() => failedContext.close());
        return;
      }
    }

    const context = this.context;
    if (context.state !== 'running' && context.state !== 'closed') {
      // Stays pending / rejects outside a user gesture; the next unlock() simply tries again.
      settleQuietly(() => context.resume());
    }
  }

  /** Master volume 0..1 (smoothed, no clicks). */
  setVolume(volume: number): void {
    this.volume = clamp01(finiteOr(volume, this.volume));
    this.engine?.setVolume(volumeToGain(this.volume));
  }

  /** Fades the continuous layers (wind, slide, wall run, ambience) out while paused / in menus, and back in. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    this.engine?.setPaused(paused);
  }

  handlePlayerEvent(event: PlayerEvent, snap: PlayerSnapshot): void {
    this.runningEngine()?.handlePlayerEvent(event, snap);
  }

  /** Once per rendered frame: drives wind, slide and wall-run layers from the snapshot. */
  update(dt: number, snap: PlayerSnapshot): void {
    this.runningEngine()?.update(dt, snap);
  }

  playCheckpoint(): void {
    this.runningEngine()?.playCheckpoint();
  }

  playFinish(): void {
    this.runningEngine()?.playFinish();
  }

  playRespawn(): void {
    this.runningEngine()?.playRespawn();
  }

  playUi(kind: 'hover' | 'click'): void {
    this.runningEngine()?.playUi(kind);
  }

  /** Stops all sound and releases the AudioContext. The manager stays silent afterwards. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.engine?.dispose();
    this.engine = null;
    const context = this.context;
    if (context && context.state !== 'closed') settleQuietly(() => context.close());
    this.context = null;
  }

  /**
   * The engine, but only while the context is really running. While it is
   * suspended `currentTime` stands still, so anything scheduled then would
   * pile up and burst out all at once on resume - better to drop it.
   */
  private runningEngine(): SoundEngine | null {
    if (!this.engine || !this.context || this.context.state !== 'running') return null;
    return this.engine;
  }
}
