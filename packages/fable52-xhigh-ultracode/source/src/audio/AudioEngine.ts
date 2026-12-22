/**
 * The Web Audio graph every sound plays through, and the two building blocks all one-shots
 * are made of: an enveloped burst of filtered noise and an enveloped tone.
 *
 *   one-shots --> movement bus --------------+
 *   one-shots --> cue bus -------------------+--> master (volume) --> limiter --> trim --> output
 *   loops ------> loop bus --> loop gate ----+
 *
 * Automation rules that keep the output free of clicks:
 *  - every one-shot owns a fresh gain node whose envelope is scheduled exactly once, starting and
 *    ending at SILENCE (exponential ramps cannot reach 0);
 *  - long-lived params (volume, loop bus, loop gate, the continuous layers) are only ever moved
 *    with setTargetAtTime, which always continues from the value the param has at that moment,
 *    so no ramp ever has to be cancelled or re-anchored.
 */
import { createNoiseBuffers, NOISE_SECONDS, type NoiseBuffers, type NoiseColor, type NoiseSamples } from './NoiseBuffers';

export type BusName = 'movement' | 'cue';

/** Level over time of a one-shot: silence -> `peak` (linear) -> optional hold -> silence (exponential). */
export interface Envelope {
  /** Seconds after "now" at which the sound begins (default 0). */
  delay?: number;
  /** Seconds from silence up to `peak`. */
  attack: number;
  /** Seconds spent at `peak` before the decay (default 0). */
  hold?: number;
  /** Seconds of decay back to silence. */
  decay: number;
  /** Linear gain at the top of the envelope. */
  peak: number;
}

export interface NoiseBurst extends Envelope {
  color: NoiseColor;
  filter: 'bandpass' | 'lowpass' | 'highpass';
  /** Filter frequency in Hz at the start of the burst. */
  frequency: number;
  /** When set, the filter frequency glides to this value over the length of the burst. */
  frequencyEnd?: number;
  /** Band-pass: centre frequency / bandwidth. Low- and high-pass: resonance in dB. */
  q: number;
}

export interface Tone extends Envelope {
  wave: 'sine' | 'triangle';
  /** Pitch in Hz at the start of the tone. */
  frequency: number;
  /** When set, the pitch glides to this value. */
  frequencyEnd?: number;
  /** Seconds the pitch glide takes (default: the whole length of the tone). */
  glide?: number;
}

/**
 * Simultaneous one-shot sources. A sound that would exceed the pool is skipped rather than queued.
 * Only the game's own signals (checkpoint, finish, respawn, start) may go over it: they must
 * never be lost, and all four together add no more than 15 voices.
 */
const MAX_VOICES = 16;
/** The same sound never restarts faster than this (seconds). */
const MIN_REPEAT_INTERVAL = 0.04;
/** One-shots start this far in the future so the audio thread never joins an attack part-way. */
const SCHEDULE_AHEAD = 0.006;
/** Stand-in for zero in envelopes (-80 dB). */
const SILENCE = 0.0001;
/** Sources stop this long after their envelope has reached silence. */
const STOP_MARGIN = 0.02;

const VOLUME_SMOOTHING = 0.03;
/** Time constants of the loop-bus fades: after 150 ms a pause has dropped the layers by 43 dB. */
const PAUSE_FADE = 0.03;
const RESUME_FADE = 0.06;
/** The loop gate is re-armed this often (seconds) and closes KEEP_ALIVE_HOLD after the last time. */
const KEEP_ALIVE_INTERVAL = 0.2;
const KEEP_ALIVE_HOLD = 0.7;
const KEEP_ALIVE_FADE_IN = 0.05;
const KEEP_ALIVE_FADE_OUT = 0.15;
/** How long after creation a context that has not started yet still accepts one-shots. */
const START_GRACE_MS = 400;

/**
 * Balance between the three categories (the recipes set the balance within each of them).
 * The cues are set so that the finish chord, which plays into silence, is not much quieter
 * than the run it ends.
 */
const BUS_LEVEL: Record<BusName | 'loop', number> = { movement: 1.15, cue: 1.3, loop: 1.3 };

/**
 * The limiter leaves everything below -8 dBFS alone, so at the default volume it only works on
 * heavy landings and pile-ups; above that it bends the level over so that even a full-scale
 * input leaves at about -4.6 dBFS. Browsers add a fixed make-up gain derived from these
 * settings (+2.8 dB here); LIMITER_TRIM takes it back out, which keeps quiet signals at unity.
 */
const LIMITER = { threshold: -8, knee: 8, ratio: 12, attack: 0.003, release: 0.25 };
const LIMITER_TRIM = 0.727;

export class AudioEngine {
  /** Continuous layers connect here; `setLoopsMuted` fades this bus for pauses and menus. */
  readonly loopBus: GainNode;

  private readonly context: AudioContext;
  private readonly noiseBuffers: NoiseBuffers;
  private readonly master: GainNode;
  private readonly buses: Record<BusName, GainNode>;
  private readonly loopGate: GainNode;
  private keptAliveAt = -Infinity;
  private readonly loops: AudioBufferSourceNode[] = [];
  private readonly lastPlayed = new Map<string, number>();
  private readonly startDeadline = performance.now() + START_GRACE_MS;
  private activeVoices = 0;

  static isSupported(): boolean {
    return typeof globalThis.AudioContext === 'function';
  }

  /**
   * Must run inside a user gesture, otherwise the browser keeps the context suspended.
   * `preparedNoise` are noise samples generated ahead of time (see NoiseBuffers).
   */
  constructor(volume: number, loopsMuted: boolean, preparedNoise: NoiseSamples | null = null) {
    const context = new AudioContext({ latencyHint: 'interactive' });
    this.context = context;
    try {
      this.noiseBuffers = createNoiseBuffers(context, preparedNoise);

      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = LIMITER.threshold;
      limiter.knee.value = LIMITER.knee;
      limiter.ratio.value = LIMITER.ratio;
      limiter.attack.value = LIMITER.attack;
      limiter.release.value = LIMITER.release;
      this.master = this.createGain(volume);
      this.master.connect(limiter).connect(this.createGain(LIMITER_TRIM)).connect(context.destination);

      this.buses = {
        movement: this.createBus(BUS_LEVEL.movement),
        cue: this.createBus(BUS_LEVEL.cue),
      };
      // Closed until the first `keepLoopsAlive` call.
      this.loopGate = this.createBus(0);
      this.loopBus = this.createGain(loopsMuted ? 0 : BUS_LEVEL.loop);
      this.loopBus.connect(this.loopGate);
    } catch (error) {
      void context.close().catch(() => undefined);
      throw error;
    }
  }

  /** Context clock in seconds: the time base of everything that is scheduled. */
  get now(): number {
    return this.context.currentTime;
  }

  /** True while the context is actually producing sound. */
  get rendering(): boolean {
    return this.context.state === 'running';
  }

  /** Asks a suspended context to start; only succeeds when called from a user gesture. */
  resume(): void {
    const state = this.context.state;
    if (state === 'running' || state === 'closed') return;
    // A rejection only means the browser still wants a gesture: the next unlock() tries again.
    void this.context.resume().catch(() => undefined);
  }

  setVolume(volume: number): void {
    this.master.gain.setTargetAtTime(volume, this.context.currentTime, VOLUME_SMOOTHING);
  }

  setLoopsMuted(muted: boolean): void {
    this.loopBus.gain.setTargetAtTime(
      muted ? 0 : BUS_LEVEL.loop,
      this.context.currentTime,
      muted ? PAUSE_FADE : RESUME_FADE,
    );
  }

  /**
   * Dead-man's switch for the continuous layers. Their levels are only refreshed by the game's
   * frame loop, so if that loop stops (a hidden tab, a frame that threw) the last wind level
   * would drone on. Every call - one per frame - keeps the gate open a little longer; once the
   * calls stop, the fade-out that is already on the timeline runs by itself.
   */
  keepLoopsAlive(): void {
    const now = this.context.currentTime;
    if (now - this.keptAliveAt < KEEP_ALIVE_INTERVAL) return;
    this.keptAliveAt = now;
    const gate = this.loopGate.gain;
    // Removes the fade-out armed by the previous call (it still lies in the future), then arms
    // the next one. Nothing else touches this param, so the timeline never holds more than this.
    gate.cancelScheduledValues(now);
    gate.setTargetAtTime(1, now, KEEP_ALIVE_FADE_IN);
    gate.setTargetAtTime(0, now + KEEP_ALIVE_HOLD, KEEP_ALIVE_FADE_OUT);
  }

  /**
   * Gate every one-shot passes before it creates nodes. Refuses when the context is not playing,
   * when the same sound started less than `minInterval` seconds ago, or when the voice pool
   * cannot take `voices` more sources (`essential` sounds are exempt from the pool limit).
   */
  tryBegin(key: string, voices: number, minInterval = MIN_REPEAT_INTERVAL, essential = false): boolean {
    if (!this.acceptsOneShots()) return false;
    const now = this.context.currentTime;
    const last = this.lastPlayed.get(key);
    if (last !== undefined && now - last < Math.max(minInterval, MIN_REPEAT_INTERVAL)) return false;
    if (!essential && this.activeVoices + voices > MAX_VOICES) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  /** Plays one enveloped burst of filtered noise. Call `tryBegin` first. */
  noise(bus: BusName, burst: NoiseBurst): void {
    const context = this.context;
    const start = context.currentTime + SCHEDULE_AHEAD + (burst.delay ?? 0);

    const gain = this.createGain(SILENCE);
    const end = this.scheduleEnvelope(gain.gain, burst, start);

    const filter = this.createFilter(burst.filter, burst.frequency, burst.q);
    if (burst.frequencyEnd !== undefined) {
      filter.frequency.setValueAtTime(burst.frequency, start);
      filter.frequency.exponentialRampToValueAtTime(burst.frequencyEnd, end);
    }

    const source = context.createBufferSource();
    source.buffer = this.noiseBuffers[burst.color];
    source.loop = true;
    source.connect(filter).connect(gain).connect(this.buses[bus]);
    // A random read position makes every burst a slightly different piece of noise.
    source.start(start, Math.random() * NOISE_SECONDS);
    source.stop(end + STOP_MARGIN);
    this.releaseWhenEnded(source, filter, gain);
  }

  /** Plays one enveloped tone. Call `tryBegin` first. */
  tone(bus: BusName, tone: Tone): void {
    const context = this.context;
    const start = context.currentTime + SCHEDULE_AHEAD + (tone.delay ?? 0);

    const gain = this.createGain(SILENCE);
    const end = this.scheduleEnvelope(gain.gain, tone, start);

    const oscillator = context.createOscillator();
    oscillator.type = tone.wave;
    oscillator.frequency.value = tone.frequency;
    if (tone.frequencyEnd !== undefined) {
      oscillator.frequency.setValueAtTime(tone.frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(tone.frequencyEnd, start + (tone.glide ?? (end - start)));
    }
    oscillator.connect(gain).connect(this.buses[bus]);
    // Oscillators start at phase zero, so even a fast attack begins on a zero crossing.
    oscillator.start(start);
    oscillator.stop(end + STOP_MARGIN);
    this.releaseWhenEnded(oscillator, gain);
  }

  /** A noise source for a continuous layer. It runs until the engine is disposed. */
  createNoiseLoop(color: NoiseColor, playbackRate: number): AudioBufferSourceNode {
    const source = this.context.createBufferSource();
    source.buffer = this.noiseBuffers[color];
    source.loop = true;
    source.playbackRate.value = playbackRate;
    // Different read positions keep layers that share a buffer from sounding correlated.
    source.start(0, Math.random() * NOISE_SECONDS);
    this.loops.push(source);
    return source;
  }

  createFilter(type: BiquadFilterType, frequency: number, q: number): BiquadFilterNode {
    const filter = this.context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    return filter;
  }

  createGain(level: number): GainNode {
    const gain = this.context.createGain();
    gain.gain.value = level;
    return gain;
  }

  /** Cuts all output, stops the loops and closes the context. The engine must not be used afterwards. */
  dispose(): void {
    try {
      this.master.disconnect();
      for (const loop of this.loops) loop.stop();
    } finally {
      void this.context.close().catch(() => undefined);
    }
  }

  /**
   * A freshly created context reports 'suspended' for a few milliseconds in some browsers before
   * it starts. Sounds requested in that window are still scheduled - they play the moment
   * rendering begins - so the click that unlocked audio is not lost. A context that stays
   * suspended (no user gesture yet) accepts nothing, which keeps stale sounds from piling up.
   */
  private acceptsOneShots(): boolean {
    const state = this.context.state;
    if (state === 'running') return true;
    return state === 'suspended' && this.context.currentTime === 0 && performance.now() < this.startDeadline;
  }

  private createBus(level: number): GainNode {
    const bus = this.createGain(level);
    bus.connect(this.master);
    return bus;
  }

  /**
   * Schedules the whole envelope on the gain param of a fresh node that was created at SILENCE
   * (so nothing leaks through before `start`) and returns the time the envelope ends.
   */
  private scheduleEnvelope(param: AudioParam, envelope: Envelope, start: number): number {
    // Exponential ramps need a strictly positive starting value.
    const peak = Math.max(envelope.peak, 2 * SILENCE);
    const peakTime = start + envelope.attack;
    const decayStart = peakTime + (envelope.hold ?? 0);
    const end = decayStart + envelope.decay;
    param.setValueAtTime(SILENCE, start);
    param.linearRampToValueAtTime(peak, peakTime);
    if (decayStart > peakTime) param.setValueAtTime(peak, decayStart);
    param.exponentialRampToValueAtTime(SILENCE, end);
    return end;
  }

  /** Counts the source as a live voice and tears its node chain down once it has finished. */
  private releaseWhenEnded(source: AudioScheduledSourceNode, ...chain: AudioNode[]): void {
    this.activeVoices += 1;
    source.onended = () => {
      source.onended = null;
      this.activeVoices -= 1;
      source.disconnect();
      for (const node of chain) node.disconnect();
    };
  }
}
