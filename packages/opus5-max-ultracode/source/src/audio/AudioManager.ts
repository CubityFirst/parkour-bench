/**
 * ROOFTOP FLOW - procedural audio.
 *
 * Every sound is synthesised with the Web Audio API: no files, no decoding,
 * nothing fetched. The mix is one shared white-noise buffer plus a few
 * oscillators, shaped by biquad filters and per-voice gain envelopes.
 *
 * Two rules drive the structure:
 *  1. The AudioContext is created lazily in `resume()`, never in the
 *     constructor, so importing this module cannot throw or make the browser
 *     log an autoplay warning. Every public method is a safe no-op until a user
 *     gesture has brought the context to `running`.
 *  2. A looping voice must never be left running. Slide, wall run and wind each
 *     have an explicit stop path *and* a scheduled safety stop, so even a lost
 *     `slideEnd` event cannot strand a loop hissing in the background.
 *
 * Mix philosophy: movement feedback, not a soundtrack. Short, quiet, and all of
 * it through a compressor so stacked voices never clip.
 */

import type { PlayerEvent } from '../core/Types.ts';
import { clamp, makeRng } from '../core/MathUtils.ts';
import { JUMP_SPEED, MANTLE_DURATION, SLIDE_MAX_TIME, VAULT_DURATION, WALLRUN_MAX_TIME } from '../core/Constants.ts';

/* Mix tuning. Movement numbers come from Constants.ts; these are voice/level
 * values that exist nowhere else. */

/** Headroom trim, so even volume 1.0 stays polite. */
const MASTER_TRIM = 0.55;
/** Schedule a hair ahead of currentTime so nothing lands in the past. */
const LOOKAHEAD = 0.006;
const VOLUME_TAU = 0.05;
/** Shared noise buffer length, seconds. Every voice is far shorter than this. */
const NOISE_SECONDS = 2;
/** Fixed seeds: two runs of the game produce an identical mix. */
const NOISE_SEED = 0x51f3a7;
const JITTER_SEED = 0x2f6b19;
/** Footsteps arrive from the physics step - never voice them faster than this. */
const FOOTSTEP_MIN_INTERVAL = 0.14;
const STEP_CENTRE_WALK = 1450;
const STEP_CENTRE_SPRINT = 2050;
/** Footstep decay band: 60-90 ms. */
const STEP_DECAY_MIN = 0.06;
const STEP_DECAY_MAX = 0.09;
const STEP_GAIN_WALK = 0.13;
const STEP_GAIN_SPRINT = 0.2;
/** Landings slower than this count as a soft step-down. */
const LAND_SOFT_SPEED = 2.5;
const SLIDE_GAIN = 0.17;
const SLIDE_FILTER_START = 1700;
const SLIDE_FILTER_END = 420;
const SLIDE_FADE = 0.09;
const WALL_GAIN = 0.13;
const WALL_FILTER_START = 840;
const WALL_FILTER_END = 560;
const WALL_FADE = 0.13;
/** Below this normalised speed there is no wind at all. */
const WIND_THRESHOLD = 0.32;
const WIND_GAIN = 0.085;
const WIND_CUTOFF_MIN = 240;
const WIND_CUTOFF_MAX = 1700;
const WIND_TAU = 0.35;
const WIND_FADE = 0.3;
/** Margin on a looping voice's scheduled safety stop. */
const SAFETY_TAIL = 1.5;

/** The output chain. Built as one unit, so it is either complete or null. */
interface Bus {
  ctx: AudioContext;
  /** Everything plays into this; setVolume rides its gain. */
  master: GainNode;
  comp: DynamicsCompressorNode;
  /** Shared white noise, reused by every noise voice. */
  noise: AudioBuffer;
}

/** A continuous (looping) voice: slide scrape, wall scrape, wind. */
interface LoopVoice {
  src: AudioBufferSourceNode;
  gain: GainNode;
  filter: BiquadFilterNode;
  /** Every node of the voice, disconnected once the source ends. */
  chain: AudioNode[];
}

/** 2 s of seeded white noise, generated once and shared by every noise voice. */
function buildNoise(ctx: AudioContext): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * NOISE_SECONDS));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const rng = makeRng(NOISE_SEED);
  for (let i = 0; i < length; i++) data[i] = rng() * 2 - 1;
  return buffer;
}

/**
 * Percussive envelope: near-instant attack, exponential decay to silence.
 * Exponential ramps cannot reach zero, so the tail ends just above it and is
 * then pinned to 0 - that is what keeps the release click-free.
 */
function envelope(gain: GainNode, t0: number, peak: number, attack: number, decay: number): void {
  const g = gain.gain;
  const end = t0 + attack + decay;
  g.value = 0.0001; // intrinsic value too, so the node is silent before t0
  g.setValueAtTime(0.0001, t0);
  g.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + attack);
  g.exponentialRampToValueAtTime(0.0001, end);
  g.setValueAtTime(0, end);
}

/** Smooth, click-free move of a continuous parameter towards `value`. */
function rampParam(param: AudioParam, value: number, now: number, tau: number): void {
  // Read the live value *before* cancelling: cancelScheduledValues drops an
  // in-progress ramp, which would otherwise snap the param back to the value of
  // the event before it - audibly, a click.
  const current = param.value;
  param.cancelScheduledValues(now);
  param.setValueAtTime(current, now);
  param.setTargetAtTime(value, now, tau);
}

export class AudioManager {
  private bus: Bus | null = null;
  private wind: LoopVoice | null = null;
  private slide: LoopVoice | null = null;
  private wallrun: LoopVoice | null = null;
  private vol = 0.6;
  /** Context time of the last footstep voice, for the rate guard. */
  private lastStepAt = -1;
  /** Deterministic jitter for step pitch and noise read offsets. */
  private rng: () => number;
  private disposed = false;

  constructor() {
    // Deliberately no AudioContext here: building one before a user gesture
    // warns in the console and starts out suspended. Pure maths only.
    this.rng = makeRng(JITTER_SEED);
  }

  /** Must be called from a user gesture before any sound plays. */
  resume(): void {
    if (this.disposed) return;
    if (this.bus === null) {
      // Hosts without Web Audio (SSR, headless shims) simply stay silent.
      if (typeof AudioContext === 'undefined') return;
      let ctx: AudioContext;
      try {
        ctx = new AudioContext({ latencyHint: 'interactive' });
      } catch {
        return;
      }
      // master -> compressor -> speakers, so stacked voices cannot clip.
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 22;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.18;
      comp.connect(ctx.destination);
      const master = ctx.createGain();
      master.gain.value = this.vol * MASTER_TRIM;
      master.connect(comp);
      this.bus = { ctx, comp, master, noise: buildNoise(ctx) };
    }
    // Autoplay policy may still refuse; then we stay silent until the next try.
    if (this.bus.ctx.state !== 'running') void this.bus.ctx.resume().catch(() => undefined);
  }

  setVolume(v: number): void {
    this.vol = clamp(v, 0, 1);
    const bus = this.live();
    if (bus === null) return;
    rampParam(bus.master.gain, this.vol * MASTER_TRIM, bus.ctx.currentTime + LOOKAHEAD, VOLUME_TAU);
  }

  get volume(): number {
    return this.vol;
  }

  /** React to a player event (footstep, jump, land, slide, wall run, vault). */
  handle(event: PlayerEvent): void {
    // Loop teardown runs even when the context is not live, so pausing or
    // respawning mid-slide can never strand a looping voice.
    if (event.type === 'slideEnd' || event.type === 'respawn') this.endSlide(SLIDE_FADE);
    if (event.type === 'wallrunEnd' || event.type === 'respawn') this.endWallrun(WALL_FADE);

    const bus = this.live();
    if (bus === null) return;
    const t = bus.ctx.currentTime + LOOKAHEAD;
    switch (event.type) {
      case 'footstep': this.footstep(bus, t, event.sprinting); break;
      case 'land': this.land(bus, t, event.impactSpeed); break;
      case 'slideStart': this.beginSlide(bus, t); break;
      case 'wallrunStart': this.beginWallrun(bus, t, event.side); break;
      case 'jump': // quick upward blip plus a little cloth
        this.tone(bus, t, 'triangle', 230, 520, 0.1, 0.006, 0.1);
        this.burst(bus, t, 'bandpass', 2300, 0.9, 0.05, 0.004, 0.05);
        break;
      case 'walljump': // percussive accent: a shove off the wall
        this.tone(bus, t, 'triangle', 320, 135, 0.15, 0.005, 0.15);
        this.burst(bus, t, 'bandpass', 1750, 0.8, 0.12, 0.004, 0.08);
        break;
      case 'vault': // hands on the obstacle, then feet down as the move ends
        this.burst(bus, t, 'bandpass', 1550, 0.7, 0.13, 0.005, 0.12);
        this.tone(bus, t, 'sine', 140, 80, 0.09, 0.005, 0.1);
        this.burst(bus, t + VAULT_DURATION * 0.8, 'lowpass', 900, 0.7, 0.09, 0.004, 0.09);
        break;
      case 'mantle': // scrape up the face, then a foot plant on top of the ledge
        this.burst(bus, t, 'bandpass', 980, 0.6, 0.12, 0.012, 0.2);
        this.burst(bus, t + MANTLE_DURATION * 0.85, 'lowpass', 760, 0.7, 0.1, 0.004, 0.11);
        this.tone(bus, t + MANTLE_DURATION * 0.85, 'sine', 95, 60, 0.08, 0.005, 0.12);
        break;
      case 'respawn': // soft low whoomph - a reset, not an alarm
        this.tone(bus, t, 'sine', 190, 58, 0.11, 0.01, 0.3);
        this.burst(bus, t, 'lowpass', 260, 0.6, 0.08, 0.02, 0.26);
        break;
      case 'slideEnd': case 'wallrunEnd': break; // handled above, before the liveness check
    }
  }

  /** Continuous wind, driven by normalised speed 0..1. */
  setWind(intensity: number): void {
    const bus = this.live();
    if (bus === null) return;
    // Silent until the player is genuinely moving, then opens up quadratically.
    const k = clamp((intensity - WIND_THRESHOLD) / (1 - WIND_THRESHOLD), 0, 1);
    const level = k * k;
    if (level <= 0 && this.wind === null) return; // nothing to do; don't spin up a voice
    const now = bus.ctx.currentTime + LOOKAHEAD;
    const cutoff = WIND_CUTOFF_MIN + level * (WIND_CUTOFF_MAX - WIND_CUTOFF_MIN);
    if (this.wind === null) this.wind = this.startLoop(bus, now, 'lowpass', WIND_CUTOFF_MIN, 0.4, 0, 0);
    // Always setTargetAtTime: an abrupt gain change on a live loop clicks.
    rampParam(this.wind.gain.gain, level * WIND_GAIN, now, WIND_TAU);
    rampParam(this.wind.filter.frequency, cutoff, now, WIND_TAU);
  }

  checkpoint(): void {
    const bus = this.live();
    if (bus === null) return;
    const t = bus.ctx.currentTime + LOOKAHEAD;
    // Clean two-note rising chime: A5 then E6.
    this.tone(bus, t, 'sine', 880, 880, 0.12, 0.012, 0.4);
    this.tone(bus, t + 0.13, 'sine', 1318.51, 1318.51, 0.1, 0.012, 0.55);
  }

  finish(): void {
    const bus = this.live();
    if (bus === null) return;
    const t = bus.ctx.currentTime + LOOKAHEAD;
    // Short C-major arpeggio: C5 E5 G5 C6, the last note left to ring.
    const notes = [523.25, 659.26, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i++) {
      const last = i === notes.length - 1;
      const f = notes[i];
      this.tone(bus, t + i * 0.105, 'sine', f, f, last ? 0.12 : 0.1, 0.01, last ? 0.7 : 0.35);
    }
  }

  uiClick(): void {
    const bus = this.live();
    if (bus === null) return;
    const t = bus.ctx.currentTime + LOOKAHEAD;
    this.tone(bus, t, 'sine', 880, 880, 0.05, 0.003, 0.05);
    this.burst(bus, t, 'highpass', 3200, 0.7, 0.025, 0.002, 0.02);
  }

  /** Stop continuous sources (pause / menu). */
  suspendAmbient(): void {
    this.endSlide(SLIDE_FADE);
    this.endWallrun(WALL_FADE);
    this.stopLoop(this.wind, WIND_FADE);
    this.wind = null;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    // Kill every continuous voice while the context is still usable.
    this.endSlide(0);
    this.endWallrun(0);
    this.stopLoop(this.wind, 0);
    this.wind = null;
    const bus = this.bus;
    this.bus = null;
    if (bus === null) return;
    try {
      bus.master.disconnect();
      bus.comp.disconnect();
    } catch { /* already torn down */ }
    void bus.ctx.close().catch(() => undefined);
  }

  /* ------------------------------ voices ------------------------------ */

  /** The output chain, or null when nothing can be heard right now. */
  private live(): Bus | null {
    const bus = this.bus;
    if (bus === null || this.disposed || bus.ctx.state !== 'running') return null;
    return bus;
  }

  /** One-shot filtered noise burst: footsteps, cloth, scuffs, impacts. */
  private burst(bus: Bus, t0: number, type: BiquadFilterType, freq: number, q: number,
                peak: number, attack: number, decay: number): void {
    const src = bus.ctx.createBufferSource();
    src.buffer = bus.noise;
    const filter = bus.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = bus.ctx.createGain();
    envelope(gain, t0, peak, attack, decay);
    src.connect(filter).connect(gain).connect(bus.master);
    // Read from a deterministic spot in the shared buffer so repeats differ;
    // every burst is far shorter than the buffer, so material always remains.
    src.start(t0, this.rng() * (NOISE_SECONDS - 0.5));
    src.stop(t0 + attack + decay + 0.02);
    src.onended = () => { src.disconnect(); filter.disconnect(); gain.disconnect(); };
  }

  /** One-shot oscillator, with a pitch sweep when `to` differs from `from`. */
  private tone(bus: Bus, t0: number, type: OscillatorType, from: number, to: number,
               peak: number, attack: number, decay: number): void {
    const osc = bus.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t0 + attack + decay * 0.8);
    const gain = bus.ctx.createGain();
    envelope(gain, t0, peak, attack, decay);
    osc.connect(gain).connect(bus.master);
    osc.start(t0);
    osc.stop(t0 + attack + decay + 0.02);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }

  /**
   * Start a looping noise voice, silent - the caller ramps its gain up. `pan`
   * places it left/right (0 = centre); `safety` is a hard stop time after which
   * the loop cannot survive, whatever happens to its matching "end" event.
   */
  private startLoop(bus: Bus, t0: number, type: BiquadFilterType, freq: number, q: number,
                    pan: number, safety: number): LoopVoice {
    const src = bus.ctx.createBufferSource();
    src.buffer = bus.noise;
    src.loop = true;
    const filter = bus.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    filter.Q.value = q;
    const gain = bus.ctx.createGain();
    // Silent as an intrinsic value *and* as a scheduled event: a later
    // cancelScheduledValues falls back to the intrinsic value, and a GainNode
    // defaults to 1.0 - which would blast this loop at full gain.
    gain.gain.value = 0.0001;
    gain.gain.setValueAtTime(0.0001, t0);
    const chain: AudioNode[] = [src, filter, gain];
    src.connect(filter).connect(gain);
    if (pan !== 0) {
      const panner = bus.ctx.createStereoPanner();
      panner.pan.value = clamp(pan, -1, 1);
      gain.connect(panner).connect(bus.master);
      chain.push(panner);
    } else {
      gain.connect(bus.master);
    }
    src.start(t0, this.rng() * (NOISE_SECONDS - 0.1));
    if (safety > 0) src.stop(t0 + safety);
    // However this source ends - fade-out or safety stop - tidy up the graph.
    src.onended = () => { for (let i = 0; i < chain.length; i++) chain[i].disconnect(); };
    return { src, gain, filter, chain };
  }

  /** Fade a looping voice out and stop it. Safe at any context state. */
  private stopLoop(voice: LoopVoice | null, fade: number): void {
    if (voice === null) return;
    const ctx = this.bus === null ? null : this.bus.ctx;
    if (ctx !== null && ctx.state === 'running' && fade > 0) {
      const t = ctx.currentTime + LOOKAHEAD;
      const g = voice.gain.gain;
      const current = g.value; // before cancelling, so a pending fade-in holds
      g.cancelScheduledValues(t);
      g.setValueAtTime(current, t);
      g.linearRampToValueAtTime(0, t + fade);
      voice.src.stop(t + fade + 0.02); // replaces the safety stop
    } else {
      // Suspended or closed context: there is nothing to fade, so cut it now.
      try {
        voice.gain.gain.value = 0;
        voice.src.stop();
      } catch { /* context already closed, or the source already ended */ }
    }
  }

  private footstep(bus: Bus, t: number, sprinting: boolean): void {
    // Footsteps come from the physics step; cap the rate so a very fast runner
    // cannot machine-gun dozens of voices into the mix.
    if (t - this.lastStepAt < FOOTSTEP_MIN_INTERVAL) return;
    this.lastStepAt = t;
    // Centre frequency jitters +-15% per step so consecutive steps never sound
    // mechanically identical. Deterministic, so a replay sounds the same.
    const centre = (sprinting ? STEP_CENTRE_SPRINT : STEP_CENTRE_WALK) * (0.85 + this.rng() * 0.3);
    const decay = STEP_DECAY_MIN + this.rng() * (STEP_DECAY_MAX - STEP_DECAY_MIN);
    const gain = sprinting ? STEP_GAIN_SPRINT : STEP_GAIN_WALK;
    this.burst(bus, t, 'bandpass', centre, 0.9, gain, 0.004, decay);
    // Faint low thump underneath: the weight of the foot on the deck.
    this.tone(bus, t, 'sine', sprinting ? 88 : 74, 52, sprinting ? 0.085 : 0.055, 0.005, 0.07);
  }

  private land(bus: Bus, t: number, impactSpeed: number): void {
    // 0 at a soft step-down, 1 at twice jump speed. Clamped, so a fall from the
    // top of the city is loud but still cannot clip the master bus.
    const span = JUMP_SPEED * 2 - LAND_SOFT_SPEED;
    const k = clamp((Math.abs(impactSpeed) - LAND_SOFT_SPEED) / span, 0, 1);
    this.tone(bus, t, 'sine', 78 - 18 * k, 40, 0.1 + 0.22 * k, 0.005, 0.16 + 0.14 * k);
    // The harder the landing, the more high end gets through the low-pass.
    this.burst(bus, t, 'lowpass', 320 + 1500 * k, 0.7, 0.05 + 0.16 * k, 0.004, 0.09 + 0.1 * k);
  }

  private beginSlide(bus: Bus, t: number): void {
    this.endSlide(0.02); // never stack two slide voices
    const v = this.startLoop(bus, t, 'bandpass', SLIDE_FILTER_START, 0.8, 0, SLIDE_MAX_TIME + SAFETY_TAIL);
    // Band-pass sweeps down as the slide bleeds off speed; the voice thins with it.
    v.gain.gain.linearRampToValueAtTime(SLIDE_GAIN, t + SLIDE_FADE);
    v.gain.gain.linearRampToValueAtTime(SLIDE_GAIN * 0.3, t + SLIDE_MAX_TIME);
    v.filter.frequency.exponentialRampToValueAtTime(SLIDE_FILTER_END, t + SLIDE_MAX_TIME);
    this.slide = v;
    this.burst(bus, t, 'bandpass', 1300, 0.7, 0.11, 0.006, 0.12); // body hits the deck
  }

  /** Stop the slide scrape. Reached from slideEnd, respawn, pause and dispose. */
  private endSlide(fade: number): void {
    this.stopLoop(this.slide, fade);
    this.slide = null;
  }

  private beginWallrun(bus: Bus, t: number, side: -1 | 1): void {
    this.endWallrun(0.02);
    // Panned towards the wall the player is running along.
    const v = this.startLoop(bus, t, 'bandpass', WALL_FILTER_START, 1.4, side * 0.5, WALLRUN_MAX_TIME + SAFETY_TAIL);
    v.gain.gain.linearRampToValueAtTime(WALL_GAIN, t + WALL_FADE);
    v.filter.frequency.exponentialRampToValueAtTime(WALL_FILTER_END, t + WALLRUN_MAX_TIME);
    this.wallrun = v;
    this.burst(bus, t, 'bandpass', 1100, 0.8, 0.12, 0.004, 0.07); // shoe meets the panel
  }

  /** Stop the wall scrape. Reached from wallrunEnd, respawn, pause and dispose. */
  private endWallrun(fade: number): void {
    this.stopLoop(this.wallrun, fade);
    this.wallrun = null;
  }
}
