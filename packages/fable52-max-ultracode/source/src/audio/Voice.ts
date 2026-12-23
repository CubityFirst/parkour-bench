/**
 * One-shot voices. A voice is the short-lived group of nodes behind one sound: its sources are
 * given their stop times when they are created, and once the last has stopped the pool
 * disconnects every node of the voice. The pool also caps how many voices sound at once.
 *
 * Sounds build themselves only through the factory methods here, so every node a one-shot
 * creates is accounted for and released.
 */

/** Decides what gives way when every voice is busy: a higher priority outlasts a lower one. */
export const VOICE_PRIORITY = { step: 0, move: 1, cue: 2 } as const;
export type VoicePriority = (typeof VOICE_PRIORITY)[keyof typeof VOICE_PRIORITY];

/** Sources run this long past the end of their envelope before they are stopped. */
const STOP_MARGIN = 0.01;
/** A voice that is cut off to make room fades out over this long instead of clicking. */
const CUT_FADE = 0.012;
/**
 * A stereo panner follows an equal-power law, which puts a centred sound 3 dB down in each
 * channel. This gain makes a panned voice as loud at the centre as an unpanned one.
 */
const PAN_CENTRE_MAKEUP = Math.SQRT2;

export class Voice {
  priority: VoicePriority = VOICE_PRIORITY.step;
  /** Time at which every source of the voice has stopped. */
  endTime = 0;
  /** True once the voice has been cut off; it is silent shortly after and cannot be cut again. */
  retiring = false;

  private readonly nodes: AudioNode[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];
  private mix: GainNode | null = null;
  private stereo: StereoPannerNode | null = null;
  private destination: AudioNode | null = null;
  private level = 1;

  constructor(private readonly context: BaseAudioContext) {}

  /** Number of audio nodes this voice currently owns. */
  get nodeCount(): number {
    return this.nodes.length;
  }

  /** Where the parts of the sound connect. */
  get output(): AudioNode {
    if (!this.mix) throw new Error('voice is not in use');
    return this.mix;
  }

  /** Readies the voice for a new sound that feeds `destination`. */
  begin(destination: AudioNode, time: number, priority: VoicePriority): void {
    this.priority = priority;
    this.endTime = time;
    this.retiring = false;
    this.level = 1;
    this.destination = destination;
    this.mix = this.context.createGain();
    this.nodes.push(this.mix);
    this.mix.connect(destination);
  }

  /** Overall level of the sound (1 leaves the parts as authored). */
  setLevel(level: number): void {
    this.level = level;
    this.applyLevel();
  }

  /** Places the whole sound in the stereo field, -1 (left) .. +1 (right). */
  setPan(pan: number): void {
    const mix = this.mix;
    const destination = this.destination;
    if (!mix || !destination) return;
    if (!this.stereo) {
      this.stereo = this.context.createStereoPanner();
      this.nodes.push(this.stereo);
      mix.disconnect();
      mix.connect(this.stereo).connect(destination);
      this.applyLevel();
    }
    this.stereo.pan.value = pan;
  }

  /** A sine or other periodic source that plays from `start` until its envelope closes at `end`. */
  oscillator(type: OscillatorType, frequency: number, start: number, end: number): OscillatorNode {
    const node = this.context.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    node.start(start);
    this.track(node, end + STOP_MARGIN);
    return node;
  }

  /**
   * Looping noise from `buffer`, entered at `offset` (0..1 of its length) so that no two sounds
   * read the same stretch.
   */
  noise(buffer: AudioBuffer, start: number, end: number, offset: number): AudioBufferSourceNode {
    const node = this.context.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.start(start, offset * buffer.duration);
    this.track(node, end + STOP_MARGIN);
    return node;
  }

  /** Plays `buffer` once from its beginning, at `rate` times its natural speed. */
  sample(buffer: AudioBuffer, start: number, rate: number): AudioBufferSourceNode {
    const node = this.context.createBufferSource();
    node.buffer = buffer;
    node.playbackRate.value = rate;
    node.start(start);
    this.track(node, start + buffer.duration / rate + STOP_MARGIN);
    return node;
  }

  gain(value: number): GainNode {
    const node = this.context.createGain();
    node.gain.value = value;
    this.nodes.push(node);
    return node;
  }

  /** `q` is a plain quality factor for a band-pass and a resonance in dB for a low- or high-pass. */
  filter(type: BiquadFilterType, frequency: number, q: number): BiquadFilterNode {
    const node = this.context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    this.nodes.push(node);
    return node;
  }

  /**
   * An input for parts that sit to one side of the rest of the sound, such as one hand of two.
   * It feeds the voice output and is as loud at the centre as a direct connection.
   */
  pannedInput(pan: number): AudioNode {
    const input = this.gain(PAN_CENTRE_MAKEUP);
    const panner = this.context.createStereoPanner();
    panner.pan.value = pan;
    this.nodes.push(panner);
    input.connect(panner).connect(this.output);
    return input;
  }

  /** Fades the voice out now and stops its sources, including any that have not started yet. */
  cutOff(time: number): void {
    const mix = this.mix;
    if (!mix || this.retiring) return;
    this.retiring = true;
    const silent = time + CUT_FADE;
    mix.gain.setValueAtTime(mix.gain.value, time);
    mix.gain.linearRampToValueAtTime(0, silent);
    for (const source of this.sources) source.stop(silent);
    this.endTime = silent + STOP_MARGIN;
  }

  /** Stops and disconnects everything. The voice object itself can be used again. */
  release(): void {
    for (const source of this.sources) source.stop();
    for (const node of this.nodes) node.disconnect();
    this.sources.length = 0;
    this.nodes.length = 0;
    this.mix = null;
    this.stereo = null;
    this.destination = null;
  }

  private applyLevel(): void {
    if (this.mix) this.mix.gain.value = this.level * (this.stereo ? PAN_CENTRE_MAKEUP : 1);
  }

  private track(source: AudioScheduledSourceNode, stopTime: number): void {
    source.stop(stopTime);
    this.sources.push(source);
    this.nodes.push(source);
    if (stopTime > this.endTime) this.endTime = stopTime;
  }
}

export class VoicePool {
  private readonly active: Voice[] = [];
  private readonly spare: Voice[] = [];
  private startedCount = 0;
  private cutCount = 0;
  private refusedCount = 0;

  /** @param capacity most voices allowed to sound at once */
  constructor(private readonly context: BaseAudioContext, private readonly capacity: number) {}

  get activeVoices(): number {
    return this.active.length;
  }

  /** Audio nodes owned by voices that have not been released yet. */
  get activeNodes(): number {
    let count = 0;
    for (const voice of this.active) count += voice.nodeCount;
    return count;
  }

  /** Voices started, cut short to make room, and refused for lack of room since creation. */
  get started(): number {
    return this.startedCount;
  }
  get cut(): number {
    return this.cutCount;
  }
  get refused(): number {
    return this.refusedCount;
  }

  /**
   * A voice for a sound that starts at `time` and feeds `destination`. When every voice is busy
   * the least important one that is closest to its end makes room; null if all of them matter
   * more than this sound.
   */
  acquire(destination: AudioNode, time: number, priority: VoicePriority): Voice | null {
    const now = this.context.currentTime;
    this.reap(now);
    if (!this.hasRoom(now, priority)) {
      this.refusedCount++;
      return null;
    }
    const voice = this.spare.pop() ?? new Voice(this.context);
    voice.begin(destination, time, priority);
    this.active.push(voice);
    this.startedCount++;
    return voice;
  }

  /** Releases every voice whose sources have all stopped by `now`. */
  reap(now: number): void {
    const active = this.active;
    for (let i = active.length - 1; i >= 0; i--) {
      const voice = active[i]!;
      if (voice.endTime > now) continue;
      voice.release();
      active[i] = active[active.length - 1]!;
      active.pop();
      this.spare.push(voice);
    }
  }

  dispose(): void {
    for (const voice of this.active) voice.release();
    this.active.length = 0;
    this.spare.length = 0;
  }

  private hasRoom(now: number, priority: VoicePriority): boolean {
    let sounding = 0;
    let victim: Voice | null = null;
    for (const voice of this.active) {
      if (voice.retiring) continue;
      sounding++;
      const lessImportant = !victim || voice.priority < victim.priority;
      const endsSooner = victim !== null && voice.priority === victim.priority && voice.endTime < victim.endTime;
      if (lessImportant || endsSooner) victim = voice;
    }
    if (sounding < this.capacity) return true;
    // Voices fading out after a cut still hold their nodes for a few milliseconds, so a burst
    // of requests could pile them up; twice the capacity is the hard limit.
    if (!victim || victim.priority > priority || this.active.length >= this.capacity * 2) return false;
    victim.cutOff(now);
    this.cutCount++;
    return true;
  }
}
