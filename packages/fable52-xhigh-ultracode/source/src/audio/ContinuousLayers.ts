/**
 * The sounds that never stop: wind that rises with speed, a faint high-altitude bed, the slide
 * scrape and the wall-run scuff. Each layer is a looping noise source behind a filter and a gain.
 * The nodes are created once and live as long as the engine; afterwards only parameters move.
 */
import { PLAYER } from '../player/PlayerConfig';
import type { PlayerState } from '../player/PlayerTypes';
import type { AudioEngine } from './AudioEngine';
import { clamp01, smoothstep } from './audioMath';

// --- wind ---
/** Below this air speed (m/s) the wind is silent; a plain run sits just above it. */
const WIND_SILENT_SPEED = 5;
/** Air speed at which the wind is at full strength (fast falls, full-flow sprints). */
const WIND_FULL_SPEED = 14;
/** Air speed added at a full flow meter: sustained momentum should be heard, not only raw speed. */
const WIND_FLOW_BONUS = 3;
/**
 * Falling counts a little less than running: an ordinary jump only swells the wind slightly,
 * while a long drop still takes it all the way up.
 */
const WIND_FALL_WEIGHT = 0.7;
/**
 * Loudness is heard on a compressed scale, so the gain follows a flatter curve than the
 * intensity: a plain sprint is already clearly windy (2.5 dB under the maximum) instead of
 * everything happening in the last few m/s.
 */
const WIND_LEVEL_CURVE = 0.7;
/**
 * At a full-flow sprint the wind sits in the same band as the grit of the footsteps. This level
 * keeps it about 6 dB under the top of each step, so the rhythm of the run stays on top of it.
 */
const WIND_GAIN = 0.44;
const WIND_LOW_HZ = 260;
const WIND_HIGH_HZ = 1050;
const WIND_Q = 0.9;
/** Rumble below this is cut: it would mask the footsteps and pump the limiter. */
const WIND_RUMBLE_CUT_HZ = 140;
/** How far a gust swings the level and the pitch of the wind (fraction of the current value). */
const GUST_LEVEL_DEPTH = 0.26;
const GUST_PITCH_DEPTH = 0.12;
/** Seconds the gust takes to drift toward each new random strength. */
const GUST_DRIFT_TIME = 0.9;

// --- ambience ---
const AMBIENCE_GAIN = 0.06;
const AMBIENCE_HZ = 320;
const AMBIENCE_Q = 0.35;

// --- slide ---
/** A fast slide lifts the layers about 5 dB over the wind it is heard against. */
const SLIDE_GAIN = 0.32;
const SLIDE_LOW_HZ = 650;
const SLIDE_HIGH_HZ = 2300;
const SLIDE_Q = 0.8;

// --- wall run ---
const WALL_GAIN = 0.22;
const WALL_HZ = 1600;
const WALL_Q = 1.2;

/**
 * Steers one long-lived AudioParam. Only setTargetAtTime is ever used on it, so each new target
 * continues from wherever the value currently is (no cancel / re-anchor needed), and nothing is
 * scheduled while the target is not moving.
 */
class SteeredParam {
  private target: number;

  constructor(
    private readonly param: AudioParam,
    /** Changes smaller than this are not worth a new automation event. */
    private readonly resolution: number,
  ) {
    this.target = param.value;
  }

  steer(target: number, now: number, timeConstant: number): void {
    const settlesToZero = target === 0 && this.target !== 0;
    if (!settlesToZero && Math.abs(target - this.target) < this.resolution) return;
    this.param.setTargetAtTime(target, now, timeConstant);
    this.target = target;
  }
}

export class ContinuousLayers {
  private readonly windGain: SteeredParam;
  private readonly windFrequency: SteeredParam;
  private readonly ambienceGain: SteeredParam;
  private readonly slideGain: SteeredParam;
  private readonly slideFrequency: SteeredParam;
  private readonly wallGain: SteeredParam;

  /** Slowly wandering value in -1..1 that makes the wind breathe. */
  private gust = 0;
  private gustGoal = 0;
  private gustTimer = 0;

  constructor(private readonly engine: AudioEngine) {
    const windSource = engine.createNoiseLoop('pink', 1);
    // A resonance of -3 dB makes the high-pass maximally flat (no bump at the cutoff).
    const windRumbleCut = engine.createFilter('highpass', WIND_RUMBLE_CUT_HZ, -3);
    const windBand = engine.createFilter('bandpass', WIND_LOW_HZ, WIND_Q);
    const windGain = engine.createGain(0);
    windSource.connect(windRumbleCut).connect(windBand).connect(windGain).connect(engine.loopBus);

    // Played slower than the wind so the two pink loops never line up.
    const ambienceSource = engine.createNoiseLoop('pink', 0.71);
    const ambienceBand = engine.createFilter('bandpass', AMBIENCE_HZ, AMBIENCE_Q);
    const ambienceGain = engine.createGain(0);
    ambienceSource.connect(ambienceBand).connect(ambienceGain).connect(engine.loopBus);

    // The slide and the wall run never sound together, so they share one white source.
    const frictionSource = engine.createNoiseLoop('white', 1);
    const slideBand = engine.createFilter('bandpass', SLIDE_LOW_HZ, SLIDE_Q);
    const slideGain = engine.createGain(0);
    frictionSource.connect(slideBand).connect(slideGain).connect(engine.loopBus);
    const wallBand = engine.createFilter('bandpass', WALL_HZ, WALL_Q);
    const wallGain = engine.createGain(0);
    frictionSource.connect(wallBand).connect(wallGain).connect(engine.loopBus);

    this.windGain = new SteeredParam(windGain.gain, 0.003);
    this.windFrequency = new SteeredParam(windBand.frequency, 4);
    this.ambienceGain = new SteeredParam(ambienceGain.gain, 0.002);
    this.slideGain = new SteeredParam(slideGain.gain, 0.003);
    this.slideFrequency = new SteeredParam(slideBand.frequency, 8);
    this.wallGain = new SteeredParam(wallGain.gain, 0.003);
  }

  /** Follows the player. `null` (no run in progress) lets every layer fade out. */
  update(dt: number, state: PlayerState | null): void {
    if (!this.engine.rendering) return;
    this.engine.keepLoopsAlive();
    if (state === null) {
      this.silence();
      return;
    }
    const now = this.engine.now;
    this.advanceGust(dt);

    // Wind follows the air rushing past the ears: running speed combined with the speed of a fall.
    const fallSpeed = Math.max(0, -state.velocity.y);
    const airSpeed = Math.hypot(state.speed, WIND_FALL_WEIGHT * fallSpeed) + WIND_FLOW_BONUS * state.flow;
    const wind = smoothstep(WIND_SILENT_SPEED, WIND_FULL_SPEED, airSpeed);
    const windLevel = WIND_GAIN * Math.pow(wind, WIND_LEVEL_CURVE);
    this.windGain.steer(windLevel * (1 + GUST_LEVEL_DEPTH * this.gust), now, 0.16);
    // Exponential mapping: equal steps of intensity raise the pitch by equal musical intervals.
    const windHz = WIND_LOW_HZ * Math.pow(WIND_HIGH_HZ / WIND_LOW_HZ, wind);
    this.windFrequency.steer(windHz * (1 + GUST_PITCH_DEPTH * this.gust), now, 0.22);

    this.ambienceGain.steer(AMBIENCE_GAIN, now, 0.6);
    this.steerSlide(state.mode === 'slide', state.speed, now);
    this.steerWallRun(state.mode === 'wallrun', state.speed, now);
  }

  /** The scrape starts with the slide event instead of waiting for the next frame. */
  slideStarted(speed: number): void {
    if (this.engine.rendering) this.steerSlide(true, speed, this.engine.now);
  }

  slideEnded(): void {
    if (this.engine.rendering) this.steerSlide(false, 0, this.engine.now);
  }

  wallRunStarted(): void {
    if (this.engine.rendering) this.steerWallRun(true, PLAYER.wallRunSpeed, this.engine.now);
  }

  wallRunEnded(): void {
    if (this.engine.rendering) this.steerWallRun(false, 0, this.engine.now);
  }

  /** Lets every layer fade to nothing; the next `update` with a player state brings them back. */
  silence(): void {
    if (!this.engine.rendering) return;
    const now = this.engine.now;
    this.windGain.steer(0, now, 0.2);
    this.ambienceGain.steer(0, now, 0.3);
    this.slideGain.steer(0, now, 0.06);
    this.wallGain.steer(0, now, 0.06);
  }

  /** Friction on the roof: louder and brighter the faster the slide. */
  private steerSlide(active: boolean, speed: number, now: number): void {
    if (!active) {
      this.slideGain.steer(0, now, 0.06);
      return;
    }
    const drive = clamp01((speed - PLAYER.slideStopSpeed) / (PLAYER.slideMaxSpeed - PLAYER.slideStopSpeed));
    this.slideGain.steer(SLIDE_GAIN * (0.35 + 0.65 * drive), now, 0.035);
    this.slideFrequency.steer(SLIDE_LOW_HZ * Math.pow(SLIDE_HIGH_HZ / SLIDE_LOW_HZ, drive), now, 0.05);
  }

  /** Shoes brushing the wall panel: a lighter, thinner scuff under the wall steps. */
  private steerWallRun(active: boolean, speed: number, now: number): void {
    if (!active) {
      this.wallGain.steer(0, now, 0.07);
      return;
    }
    const drive = clamp01(speed / PLAYER.wallRunSpeed);
    this.wallGain.steer(WALL_GAIN * (0.6 + 0.4 * drive), now, 0.04);
  }

  /**
   * Random walk for the gusts: every second or so a new strength is drawn and the current value
   * drifts toward it, so the wind swells and settles without any audible pattern.
   */
  private advanceGust(dt: number): void {
    this.gustTimer -= dt;
    if (this.gustTimer <= 0) {
      this.gustGoal = Math.random() * 2 - 1;
      this.gustTimer = 0.6 + Math.random() * 1.4;
    }
    this.gust += (this.gustGoal - this.gust) * (1 - Math.exp(-dt / GUST_DRIFT_TIME));
  }
}
