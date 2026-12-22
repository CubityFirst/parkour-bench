/**
 * Throw-away offline Web Audio stand-in for Node (NOT part of the game).
 *
 * Implements just the subset the audio module uses, strictly:
 *  - argument validation throws like a browser would (non-finite values, negative times,
 *    exponential ramps to 0, start() twice, stop() before start()...);
 *  - questionable-but-legal usage is recorded in `context.violations`;
 *  - the graph is really rendered (48 kHz, 128-frame quanta, spec biquad formulas) so levels
 *    can be measured. The compressor is a pass-through that records what arrives at its input.
 */
export const SAMPLE_RATE = 48000;
export const BLOCK = 128;

type ParamEvent =
  | { type: 'set'; time: number; value: number }
  | { type: 'linear'; time: number; value: number }
  | { type: 'exponential'; time: number; value: number }
  | { type: 'target'; time: number; value: number; timeConstant: number };

function requireFinite(name: string, ...values: number[]): void {
  for (const value of values) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new TypeError(`${name}: non-finite argument (${value})`);
    }
  }
}

export class MockParam {
  readonly events: ParamEvent[] = [];
  /** Total number of automation calls ever made on this param. */
  callCount = 0;
  private cursor = 0;
  private held: number;
  private heldTime = 0;
  private activeTarget: { value: number; timeConstant: number } | null = null;

  constructor(
    private readonly context: MockAudioContext,
    readonly label: string,
    initial: number,
    private readonly min = -Infinity,
    private readonly max = Infinity,
  ) {
    this.held = initial;
  }

  get value(): number {
    return this.peek(this.context.currentTime);
  }

  set value(value: number) {
    requireFinite(`${this.label}.value`, value);
    if (this.events.length > 0) {
      this.context.violations.push(`${this.label}: .value assigned while automation events exist`);
    }
    if (value < this.min || value > this.max) {
      this.context.violations.push(`${this.label}: value ${value} outside nominal range`);
    }
    this.insert({ type: 'set', time: this.context.currentTime, value });
  }

  setValueAtTime(value: number, time: number): this {
    requireFinite(`${this.label}.setValueAtTime`, value, time);
    if (time < 0) throw new RangeError(`${this.label}.setValueAtTime: negative time`);
    this.checkMix('ramp');
    this.insert({ type: 'set', time, value });
    return this;
  }

  linearRampToValueAtTime(value: number, time: number): this {
    requireFinite(`${this.label}.linearRampToValueAtTime`, value, time);
    if (time < 0) throw new RangeError(`${this.label}.linearRampToValueAtTime: negative time`);
    this.checkMix('ramp');
    this.checkRampAnchor('linear');
    this.insert({ type: 'linear', time, value });
    return this;
  }

  exponentialRampToValueAtTime(value: number, time: number): this {
    requireFinite(`${this.label}.exponentialRampToValueAtTime`, value, time);
    if (value === 0) throw new RangeError(`${this.label}.exponentialRampToValueAtTime: target 0`);
    if (time < 0) throw new RangeError(`${this.label}.exponentialRampToValueAtTime: negative time`);
    this.checkMix('ramp');
    this.checkRampAnchor('exponential');
    const previous = this.events[this.events.length - 1];
    if (previous && (previous.value <= 0) !== (value <= 0)) {
      this.context.violations.push(`${this.label}: exponential ramp from ${previous.value} to ${value}`);
    }
    if (previous && previous.value === 0) {
      this.context.violations.push(`${this.label}: exponential ramp starting from 0`);
    }
    this.insert({ type: 'exponential', time, value });
    return this;
  }

  setTargetAtTime(value: number, time: number, timeConstant: number): this {
    requireFinite(`${this.label}.setTargetAtTime`, value, time, timeConstant);
    if (time < 0) throw new RangeError(`${this.label}.setTargetAtTime: negative time`);
    if (timeConstant < 0) throw new RangeError(`${this.label}.setTargetAtTime: negative time constant`);
    this.checkMix('target');
    this.insert({ type: 'target', time, value, timeConstant });
    return this;
  }

  cancelScheduledValues(time: number): this {
    requireFinite(`${this.label}.cancelScheduledValues`, time);
    while (this.events.length > this.cursor && this.events[this.events.length - 1].time >= time) this.events.pop();
    return this;
  }

  /** Mixing ramps and setTarget on one param needs careful re-anchoring; the module avoids it. */
  private checkMix(kind: 'ramp' | 'target'): void {
    const hasTargets = this.sawTarget;
    const hasRamps = this.sawRamp;
    if (kind === 'ramp') this.sawRamp = true;
    else this.sawTarget = true;
    if ((kind === 'ramp' && hasTargets) || (kind === 'target' && hasRamps)) {
      this.context.violations.push(`${this.label}: mixes ramps and setTargetAtTime`);
    }
  }
  private sawTarget = false;
  private sawRamp = false;

  private checkRampAnchor(kind: string): void {
    if (this.events.length === 0) {
      this.context.violations.push(`${this.label}: ${kind} ramp without a preceding event`);
    }
  }

  private insert(event: ParamEvent): void {
    this.callCount += 1;
    if (event.time < this.context.currentTime - 1e-9 && this.context.currentTime > 0) {
      this.context.violations.push(
        `${this.label}: ${event.type} scheduled ${(this.context.currentTime - event.time).toFixed(4)} s in the past`,
      );
    }
    let index = this.events.length;
    while (index > this.cursor && this.events[index - 1].time > event.time) index--;
    if (index !== this.events.length && event.type !== 'set') {
      this.context.violations.push(`${this.label}: ${event.type} inserted before later events`);
    }
    this.events.splice(index, 0, event);
  }

  private currentAt(time: number): number {
    if (!this.activeTarget) return this.held;
    const { value, timeConstant } = this.activeTarget;
    if (timeConstant === 0) return value;
    return value + (this.held - value) * Math.exp(-(time - this.heldTime) / timeConstant);
  }

  /** Consumes events up to `time` (must be called with non-decreasing times) and returns the value. */
  valueAt(time: number): number {
    while (this.cursor < this.events.length) {
      const event = this.events[this.cursor];
      if (event.time > time) {
        if (event.type === 'linear' || event.type === 'exponential') {
          const t0 = this.heldTime;
          const v0 = this.currentAt(t0);
          if (time <= t0 || event.time <= t0) return v0;
          const fraction = (time - t0) / (event.time - t0);
          if (event.type === 'linear') return v0 + (event.value - v0) * fraction;
          if (v0 === 0 || v0 * event.value < 0) return v0;
          return v0 * Math.pow(event.value / v0, fraction);
        }
        break;
      }
      if (event.type === 'target') {
        this.held = this.currentAt(event.time);
        this.heldTime = event.time;
        this.activeTarget = { value: event.value, timeConstant: event.timeConstant };
      } else {
        this.held = event.value;
        this.heldTime = event.time;
        this.activeTarget = null;
      }
      this.cursor += 1;
    }
    return this.currentAt(time);
  }

  /** Non-consuming evaluation (for the `.value` getter). */
  private peek(time: number): number {
    const saved = { cursor: this.cursor, held: this.held, heldTime: this.heldTime, activeTarget: this.activeTarget };
    const value = this.valueAt(time);
    this.cursor = saved.cursor;
    this.held = saved.held;
    this.heldTime = saved.heldTime;
    this.activeTarget = saved.activeTarget;
    return value;
  }

  /** Events not yet reached by the render clock. */
  get pendingEvents(): number {
    return this.events.length - this.cursor;
  }
}

export abstract class MockNode {
  readonly inputs = new Set<MockNode>();
  readonly outputs = new Set<MockNode>();
  protected readonly out = new Float32Array(BLOCK);
  private renderedBlock = -1;

  constructor(readonly context: MockAudioContext) {
    context.nodesCreated += 1;
  }

  connect<T extends MockNode>(destination: T): T {
    if (!(destination instanceof MockNode)) throw new TypeError('connect: destination is not a node');
    if (destination.context !== this.context) throw new Error('connect: different contexts');
    this.outputs.add(destination);
    destination.inputs.add(this);
    return destination;
  }

  disconnect(): void {
    for (const output of this.outputs) output.inputs.delete(this);
    this.outputs.clear();
  }

  pull(block: number): Float32Array {
    if (this.renderedBlock !== block) {
      this.renderedBlock = block;
      this.process(block);
    }
    return this.out;
  }

  protected sumInputs(block: number, into: Float32Array): void {
    into.fill(0);
    for (const input of this.inputs) {
      const data = input.pull(block);
      for (let i = 0; i < BLOCK; i++) into[i] += data[i];
    }
  }

  protected abstract process(block: number): void;
}

class MockDestination extends MockNode {
  protected process(block: number): void {
    this.sumInputs(block, this.out);
  }
}

export class MockGain extends MockNode {
  readonly gain = new MockParam(this.context, 'gain.gain', 1);
  private readonly input = new Float32Array(BLOCK);

  protected process(block: number): void {
    this.sumInputs(block, this.input);
    const t0 = (block * BLOCK) / SAMPLE_RATE;
    for (let i = 0; i < BLOCK; i++) this.out[i] = this.input[i] * this.gain.valueAt(t0 + i / SAMPLE_RATE);
  }
}

export class MockBiquad extends MockNode {
  type: BiquadFilterType = 'lowpass';
  readonly frequency = new MockParam(this.context, 'biquad.frequency', 350, 0, SAMPLE_RATE / 2);
  readonly Q = new MockParam(this.context, 'biquad.Q', 1);
  readonly detune = new MockParam(this.context, 'biquad.detune', 0);
  readonly gain = new MockParam(this.context, 'biquad.gain', 0);
  private readonly input = new Float32Array(BLOCK);
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;

  protected process(block: number): void {
    this.sumInputs(block, this.input);
    const time = (block * BLOCK) / SAMPLE_RATE;
    const frequency = Math.min(SAMPLE_RATE / 2 - 1, Math.max(1, this.frequency.valueAt(time)));
    const q = this.Q.valueAt(time);
    const w0 = (2 * Math.PI * frequency) / SAMPLE_RATE;
    const cos = Math.cos(w0);
    const sin = Math.sin(w0);
    let b0: number;
    let b1: number;
    let b2: number;
    let a0: number;
    let a1: number;
    let a2: number;
    if (this.type === 'bandpass') {
      const alpha = sin / (2 * Math.max(q, 1e-4));
      b0 = alpha;
      b1 = 0;
      b2 = -alpha;
      a0 = 1 + alpha;
      a1 = -2 * cos;
      a2 = 1 - alpha;
    } else if (this.type === 'lowpass' || this.type === 'highpass') {
      const alpha = sin / (2 * Math.pow(10, q / 20));
      if (this.type === 'lowpass') {
        b0 = (1 - cos) / 2;
        b1 = 1 - cos;
        b2 = (1 - cos) / 2;
      } else {
        b0 = (1 + cos) / 2;
        b1 = -(1 + cos);
        b2 = (1 + cos) / 2;
      }
      a0 = 1 + alpha;
      a1 = -2 * cos;
      a2 = 1 - alpha;
    } else {
      throw new Error(`mock biquad: unsupported type ${this.type}`);
    }
    for (let i = 0; i < BLOCK; i++) {
      const x = this.input[i];
      const y = (b0 * x + b1 * this.x1 + b2 * this.x2 - a1 * this.y1 - a2 * this.y2) / a0;
      this.x2 = this.x1;
      this.x1 = x;
      this.y2 = this.y1;
      this.y1 = y;
      this.out[i] = y;
    }
  }
}

/** Pass-through that records what reaches the limiter (the "pre-limiter" measurement point). */
export class MockCompressor extends MockNode {
  readonly threshold = new MockParam(this.context, 'compressor.threshold', -24, -100, 0);
  readonly knee = new MockParam(this.context, 'compressor.knee', 30, 0, 40);
  readonly ratio = new MockParam(this.context, 'compressor.ratio', 12, 1, 20);
  readonly attack = new MockParam(this.context, 'compressor.attack', 0.003, 0, 1);
  readonly release = new MockParam(this.context, 'compressor.release', 0.25, 0, 1);
  readonly reduction = 0;
  /** Recording of the input signal; reset by the test between measurements. */
  recording: number[] = [];
  recordingEnabled = true;

  protected process(block: number): void {
    this.sumInputs(block, this.out);
    if (this.recordingEnabled) for (let i = 0; i < BLOCK; i++) this.recording.push(this.out[i]);
  }
}

abstract class MockScheduledSource extends MockNode {
  onended: (() => void) | null = null;
  protected startTime = Infinity;
  protected stopTime = Infinity;
  private started = false;
  private ended = false;

  start(when = 0, ..._rest: number[]): void {
    requireFinite('start', when);
    if (when < 0) throw new RangeError('start: negative time');
    if (this.started) throw new Error('InvalidStateError: start() called twice');
    this.started = true;
    this.startTime = Math.max(when, this.context.currentTime);
    this.context.scheduled.add(this);
  }

  stop(when = 0): void {
    requireFinite('stop', when);
    if (when < 0) throw new RangeError('stop: negative time');
    if (!this.started) throw new Error('InvalidStateError: stop() before start()');
    this.stopTime = Math.max(when, this.context.currentTime);
  }

  /** Called by the context after each quantum. */
  finishIfDue(time: number): void {
    if (this.ended || time < this.stopTime) return;
    this.ended = true;
    this.context.scheduled.delete(this);
    this.context.endedCount += 1;
    this.onended?.();
  }

  protected isActive(time: number): boolean {
    return time >= this.startTime && time < this.stopTime;
  }
}

export class MockOscillator extends MockScheduledSource {
  type: OscillatorType = 'sine';
  readonly frequency = new MockParam(this.context, 'oscillator.frequency', 440, -SAMPLE_RATE / 2, SAMPLE_RATE / 2);
  readonly detune = new MockParam(this.context, 'oscillator.detune', 0);
  private phase = 0;

  protected process(block: number): void {
    const t0 = (block * BLOCK) / SAMPLE_RATE;
    for (let i = 0; i < BLOCK; i++) {
      const time = t0 + i / SAMPLE_RATE;
      if (!this.isActive(time)) {
        this.out[i] = 0;
        continue;
      }
      const p = this.phase;
      if (this.type === 'sine') this.out[i] = Math.sin(2 * Math.PI * p);
      else if (this.type === 'triangle') this.out[i] = p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4;
      else throw new Error(`mock oscillator: unsupported type ${this.type}`);
      this.phase = (p + this.frequency.valueAt(time) / SAMPLE_RATE) % 1;
    }
  }
}

export class MockBuffer {
  readonly channels: Float32Array[];
  constructor(
    readonly numberOfChannels: number,
    readonly length: number,
    readonly sampleRate: number,
  ) {
    if (!(length > 0) || !(sampleRate > 0)) throw new Error('NotSupportedError: bad buffer size');
    this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  get duration(): number {
    return this.length / this.sampleRate;
  }
  getChannelData(channel: number): Float32Array {
    return this.channels[channel];
  }
}

export class MockBufferSource extends MockScheduledSource {
  buffer: MockBuffer | null = null;
  loop = false;
  readonly playbackRate = new MockParam(this.context, 'bufferSource.playbackRate', 1);
  private position = 0;

  override start(when = 0, offset = 0, duration?: number): void {
    requireFinite('start offset', offset);
    if (offset < 0) throw new RangeError('start: negative offset');
    if (duration !== undefined) requireFinite('start duration', duration);
    if (!this.buffer) this.context.violations.push('bufferSource started without a buffer');
    else if (offset > this.buffer.duration) this.context.violations.push('bufferSource offset beyond the buffer');
    super.start(when);
    this.position = offset * (this.buffer?.sampleRate ?? SAMPLE_RATE);
  }

  protected process(block: number): void {
    const t0 = (block * BLOCK) / SAMPLE_RATE;
    const data = this.buffer?.getChannelData(0);
    const rate = this.playbackRate.valueAt(t0) * ((this.buffer?.sampleRate ?? SAMPLE_RATE) / SAMPLE_RATE);
    for (let i = 0; i < BLOCK; i++) {
      const time = t0 + i / SAMPLE_RATE;
      if (!data || !this.isActive(time)) {
        this.out[i] = 0;
        continue;
      }
      if (this.position >= data.length) {
        if (!this.loop) {
          this.out[i] = 0;
          this.stopTime = Math.min(this.stopTime, time);
          continue;
        }
        this.position %= data.length;
      }
      const index = Math.floor(this.position);
      const fraction = this.position - index;
      const next = index + 1 < data.length ? data[index + 1] : this.loop ? data[0] : 0;
      this.out[i] = data[index] + (next - data[index]) * fraction;
      this.position += rate;
    }
  }
}

export class MockAudioContext {
  static instances: MockAudioContext[] = [];
  /** State new contexts are created in ('suspended' imitates a browser that still wants a gesture). */
  static initialState: 'running' | 'suspended' = 'running';
  /** When true, resume() starts a suspended context (the gesture is accepted). */
  static allowResume = true;

  /** A subclass may report another rate (what the context claims; the mock itself always renders at SAMPLE_RATE). */
  readonly sampleRate: number = SAMPLE_RATE;
  readonly destination: MockDestination;
  readonly violations: string[] = [];
  readonly scheduled = new Set<{ finishIfDue(time: number): void }>();
  readonly compressors: MockCompressor[] = [];
  readonly params: MockParam[] = [];
  state: 'running' | 'suspended' | 'closed' = MockAudioContext.initialState;
  currentTime = 0;
  nodesCreated = 0;
  endedCount = 0;
  resumeCalls = 0;
  private block = 0;

  constructor(readonly options?: unknown) {
    this.destination = new MockDestination(this);
    MockAudioContext.instances.push(this);
  }

  private assertOpen(what: string): void {
    if (this.state === 'closed') throw new Error(`InvalidStateError: ${what} on a closed context`);
  }

  createGain(): MockGain {
    this.assertOpen('createGain');
    return new MockGain(this);
  }
  createBiquadFilter(): MockBiquad {
    this.assertOpen('createBiquadFilter');
    return new MockBiquad(this);
  }
  createOscillator(): MockOscillator {
    this.assertOpen('createOscillator');
    return new MockOscillator(this);
  }
  createBufferSource(): MockBufferSource {
    this.assertOpen('createBufferSource');
    return new MockBufferSource(this);
  }
  createDynamicsCompressor(): MockCompressor {
    this.assertOpen('createDynamicsCompressor');
    const node = new MockCompressor(this);
    this.compressors.push(node);
    return node;
  }
  createBuffer(channels: number, length: number, sampleRate: number): MockBuffer {
    return new MockBuffer(channels, length, sampleRate);
  }

  resume(): Promise<void> {
    this.resumeCalls += 1;
    if (this.state === 'closed') return Promise.reject(new Error('InvalidStateError: closed'));
    if (MockAudioContext.allowResume) this.state = 'running';
    return MockAudioContext.allowResume ? Promise.resolve() : new Promise(() => undefined);
  }

  close(): Promise<void> {
    if (this.state === 'closed') return Promise.reject(new Error('InvalidStateError: already closed'));
    this.state = 'closed';
    return Promise.resolve();
  }

  /** Number of nodes currently reachable (upstream) from the destination. */
  liveNodeCount(): number {
    const seen = new Set<MockNode>();
    const visit = (node: MockNode): void => {
      if (seen.has(node)) return;
      seen.add(node);
      for (const input of node.inputs) visit(input);
    };
    visit(this.destination);
    return seen.size;
  }

  /** Renders `seconds` of audio (rounded to whole quanta) if the context is running. */
  render(seconds: number): void {
    if (this.state !== 'running') return;
    const blocks = Math.max(1, Math.round((seconds * SAMPLE_RATE) / BLOCK));
    for (let n = 0; n < blocks; n++) {
      const out = this.destination.pull(this.block);
      for (let i = 0; i < BLOCK; i++) {
        if (!Number.isFinite(out[i])) {
          this.violations.push(`non-finite output sample at ${this.currentTime.toFixed(3)} s`);
          break;
        }
      }
      this.block += 1;
      this.currentTime = (this.block * BLOCK) / SAMPLE_RATE;
      for (const source of [...this.scheduled]) source.finishIfDue(this.currentTime);
    }
  }
}

export function installMock(): void {
  (globalThis as Record<string, unknown>).AudioContext = MockAudioContext;
}

export function uninstallMock(): void {
  delete (globalThis as Record<string, unknown>).AudioContext;
}

// --- Chrome / Firefox / Safari share this static compressor curve (it defines the make-up gain) ---

const toDb = (linear: number): number => 20 * Math.log10(linear);
const toLinear = (db: number): number => Math.pow(10, db / 20);

export function compressorCurve(thresholdDb: number, kneeDb: number, ratio: number) {
  const linearThreshold = toLinear(thresholdDb);
  const kneeCurve = (x: number, k: number): number =>
    x < linearThreshold ? x : linearThreshold + (1 - Math.exp(-k * (x - linearThreshold))) / k;
  const slopeAt = (x: number, k: number): number => {
    if (x < linearThreshold) return 1;
    const x2 = x * 1.001;
    return (toDb(kneeCurve(x2, k)) - toDb(kneeCurve(x, k))) / (toDb(x2) - toDb(x));
  };
  const desiredSlope = 1 / ratio;
  const kneeEnd = toLinear(thresholdDb + kneeDb);
  let minK = 0.1;
  let maxK = 10000;
  let k = 5;
  for (let i = 0; i < 15; i++) {
    if (slopeAt(kneeEnd, k) < desiredSlope) maxK = k;
    else minK = k;
    k = Math.sqrt(minK * maxK);
  }
  const kneeEndDb = thresholdDb + kneeDb;
  const yKneeEndDb = toDb(kneeCurve(kneeEnd, k));
  const saturate = (x: number): number =>
    x < kneeEnd ? kneeCurve(x, k) : toLinear(yKneeEndDb + (toDb(x) - kneeEndDb) / ratio);
  const makeup = Math.pow(1 / saturate(1), 0.6);
  return { saturate, makeup, k };
}
