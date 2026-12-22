import { damp, lerp, remap01, saturate, smoothstep } from '../util/math';
import type { SurfaceKind } from '../world/types';
import type { SoundKit } from './SoundKit';
import { band, high, low, type Bus, type FilterSpec, type Voice } from './Voice';

/**
 * Follows a per-frame value without clicks. Changes too small to hear are skipped, so a steady
 * value costs nothing and the automation list stays short.
 */
class SmoothParam {
  private target: number;

  constructor(
    private readonly param: AudioParam,
    initial: number,
    private readonly smoothing: number,
  ) {
    this.target = initial;
    param.value = initial;
  }

  set(value: number, t: number, smoothing = this.smoothing): void {
    if (Math.abs(value - this.target) <= Math.abs(this.target) * 0.012 + 1e-5) return;
    this.target = value;
    this.param.setTargetAtTime(value, t, smoothing);
  }
}

/** Source -> filters -> gain, with the gain and the first filter's frequency under control. */
interface Layer {
  gain: SmoothParam;
  frequency: SmoothParam;
}

function addLayer(
  kit: SoundKit,
  voice: Voice,
  source: AudioNode,
  filters: readonly [FilterSpec, ...FilterSpec[]],
  { pan = 0, smoothing = 0.09 }: { pan?: number; smoothing?: number } = {},
): Layer {
  const { context } = kit;
  let output = source;
  let frequency: SmoothParam | undefined;
  for (const spec of filters) {
    const filter = context.createBiquadFilter();
    filter.type = spec.type;
    filter.Q.value = spec.q;
    filter.frequency.value = spec.frequency;
    frequency ??= new SmoothParam(filter.frequency, spec.frequency, smoothing);
    output = output.connect(filter);
  }
  const gain = context.createGain();
  output = output.connect(gain);
  if (pan !== 0) {
    const panner = context.createStereoPanner();
    panner.pan.value = pan;
    output = output.connect(panner);
  }
  output.connect(voice.input);
  return { gain: new SmoothParam(gain.gain, 0, smoothing), frequency: frequency! };
}

// ---------------------------------------------------------------------- wind

/** Air in the runner's ears. Follows the airspeed: a hint at a jog, a rush on the zip line, a howl in free fall. */
export class WindLoop {
  private readonly body: Layer;
  private readonly rush: Layer;
  private readonly edge: Layer;
  private readonly howlLeft: Layer;
  private readonly howlRight: Layer;
  private time = 0;
  private airspeed = 0;
  private sinking = 0;

  constructor(kit: SoundKit, bus: Bus, t: number) {
    const { air, rumble, white } = kit.buffers;
    const voice = kit.voice(bus, t, { keep: true });
    this.body = addLayer(kit, voice, voice.loop(rumble, 0.93), [low(190), high(45)]);
    this.rush = addLayer(kit, voice, voice.loop(air), [band(480, 0.55)]);
    this.edge = addLayer(kit, voice, voice.loop(air, 1.17), [band(1700, 0.5), low(5200)]);
    const whistle = voice.loop(white, 0.9);
    this.howlLeft = addLayer(kit, voice, whistle, [band(520, 11)], { pan: -0.45, smoothing: 0.16 });
    this.howlRight = addLayer(kit, voice, whistle, [band(610, 13)], { pan: 0.45, smoothing: 0.16 });
  }

  /** @param verticalSpeed negative while falling */
  update(dt: number, t: number, active: boolean, speed: number, verticalSpeed: number): void {
    this.time += dt;
    // Rising is part of a jump; falling is where the air really starts to pull.
    const airspeed = active ? Math.hypot(speed, verticalSpeed < 0 ? verticalSpeed : verticalSpeed * 0.4) : 0;
    // Wind follows the runner closely but calms down gently when the run is over or paused.
    this.airspeed = damp(this.airspeed, airspeed, active ? 14 : 3.5, dt);
    this.sinking = damp(this.sinking, active ? Math.max(0, -verticalSpeed) : 0, active ? 14 : 5, dt);
    const strength = remap01(this.airspeed, 4, 30);
    // Two slow, unrelated waves are enough to keep the wind from standing still.
    const gust = 0.5 + 0.3 * Math.sin(this.time * 0.83) + 0.2 * Math.sin(this.time * 2.17 + 1.3);
    const level = 0.52 * Math.pow(strength, 1.1) * lerp(0.75, 1.15, gust);

    this.body.gain.set(level * 0.6, t);
    this.rush.gain.set(level * 1.2, t);
    this.rush.frequency.set(lerp(340, 860, strength) * lerp(0.9, 1.12, gust), t);
    this.edge.gain.set(level * lerp(0.35, 0.95, strength), t);
    this.edge.frequency.set(lerp(1300, 2500, strength), t);

    const howl = Math.max(remap01(this.sinking, 13, 32), 0.22 * remap01(this.airspeed, 12, 18));
    this.howlLeft.gain.set(howl * lerp(0.7, 1.3, gust) * 4.2, t);
    this.howlRight.gain.set(howl * lerp(1.3, 0.7, gust) * 3.6, t);
    this.howlLeft.frequency.set(lerp(400, 720, howl) * lerp(0.94, 1.06, gust), t);
    this.howlRight.frequency.set(lerp(520, 930, howl) * lerp(1.05, 0.95, gust), t);
  }
}

// ------------------------------------------------------------------ friction

interface Friction {
  voice: Voice;
  drag: Layer;
  hiss: Layer;
  grain: Layer;
}

/** Cloth and rubber dragging over the roof while sliding. Built when a slide starts, gone after it. */
export class SlideLoop {
  private friction: Friction | null = null;

  constructor(
    private readonly kit: SoundKit,
    private readonly bus: Bus,
  ) {}

  update(t: number, active: boolean, speed: number, surface: SurfaceKind): void {
    if (!active) {
      this.friction?.voice.release(t, 0.045);
      this.friction = null;
      return;
    }
    this.friction ??= this.start(t, surface);
    const { drag, hiss, grain } = this.friction;
    const pace = saturate(speed / 11);
    const level = 0.42 * Math.pow(pace, 1.1);
    drag.gain.set(level * 0.8, t);
    drag.frequency.set(lerp(190, 420, pace), t);
    hiss.gain.set(level * 0.42, t);
    hiss.frequency.set(lerp(700, 1500, pace), t);
    grain.gain.set(level * 0.85, t);
    grain.frequency.set(lerp(1500, 3000, pace), t);
  }

  private start(t: number, surface: SurfaceKind): Friction {
    const { kit } = this;
    const { air, rumble, grit } = kit.buffers;
    const voice = kit.voice(this.bus, t, { echo: 0.08, keep: true });
    const ring = surface === 'metal' ? 2.6 : 0.6;
    return {
      voice,
      drag: addLayer(kit, voice, voice.loop(rumble, 1.3), [band(320, 0.7)]),
      hiss: addLayer(kit, voice, voice.loop(air, kit.between(0.95, 1.1)), [band(1100, ring), low(4200)]),
      grain: addLayer(kit, voice, voice.loop(grit, kit.between(0.8, 1)), [band(2400, 0.7), low(5600)]),
    };
  }
}

// ------------------------------------------------------------------- trolley

interface Trolley {
  voice: Voice;
  whine: Layer;
  overtone: Layer;
  rattle: Layer;
  humPitch: SmoothParam;
  humGain: SmoothParam;
}

/**
 * The trolley on the zip line. Its wheels pass the twisted strands of the cable, so the pitch is
 * strictly proportional to the speed; it is mostly narrow noise with only a thread of real tone.
 */
export class TrolleyLoop {
  private trolley: Trolley | null = null;

  constructor(
    private readonly kit: SoundKit,
    private readonly bus: Bus,
  ) {}

  update(t: number, active: boolean, speed: number): void {
    if (!active) {
      this.trolley?.voice.release(t, 0.04);
      this.trolley = null;
      return;
    }
    this.trolley ??= this.start(t);
    const { whine, overtone, rattle, humPitch, humGain } = this.trolley;
    const pitch = Math.max(5, speed) * 41;
    const pace = remap01(speed, 3, 18);
    whine.frequency.set(pitch, t);
    whine.gain.set(lerp(1.3, 2.4, pace), t);
    overtone.frequency.set(pitch * 2.63, t);
    overtone.gain.set(lerp(0.34, 0.9, pace), t);
    rattle.gain.set(lerp(0.34, 0.6, pace), t);
    rattle.frequency.set(lerp(1700, 2700, pace), t);
    humPitch.set(pitch * 0.5, t);
    humGain.set(lerp(0.004, 0.009, pace), t);
  }

  private start(t: number): Trolley {
    const { kit } = this;
    const { white, grit } = kit.buffers;
    const voice = kit.voice(this.bus, t, { level: 0.72, echo: 0.14, pan: 0.04, keep: true });
    const noise = voice.loop(white);
    const hum = voice.drone(kit.warmWave, 200);
    const humGain = kit.context.createGain();
    hum.connect(humGain).connect(voice.input);
    // The strands are not perfectly even: noise wobbles the pitch and keeps it from sounding electric.
    const wobble = kit.context.createBiquadFilter();
    wobble.type = 'lowpass';
    wobble.frequency.value = 24;
    const wobbleDepth = kit.context.createGain();
    wobbleDepth.gain.value = 3200;
    noise.connect(wobble).connect(wobbleDepth).connect(hum.detune);
    return {
      voice,
      whine: addLayer(kit, voice, noise, [band(360, 9)]),
      overtone: addLayer(kit, voice, noise, [band(950, 14)]),
      rattle: addLayer(kit, voice, voice.loop(grit, 0.72), [band(2100, 1.6)]),
      humPitch: new SmoothParam(hum.frequency, 200, 0.06),
      humGain: new SmoothParam(humGain.gain, 0, 0.12),
    };
  }
}

// ---------------------------------------------------------------------- city

/** The city far below: still air, a wash of traffic and, once in a while, something in the distance. */
export class CityAmbience {
  private readonly haze: Layer;
  private readonly traffic: Layer;
  private readonly tyres: Layer;
  private time = 0;
  private nextEvent = 9;

  constructor(
    private readonly kit: SoundKit,
    private readonly bus: Bus,
    t: number,
  ) {
    const { air, rumble } = kit.buffers;
    const voice = kit.voice(bus, t, { keep: true });
    const slow = { smoothing: 1.1 };
    this.haze = addLayer(kit, voice, voice.loop(rumble, 0.8), [low(300), high(60)], slow);
    this.traffic = addLayer(kit, voice, voice.loop(air, 0.85), [band(260, 0.7)], slow);
    this.tyres = addLayer(kit, voice, voice.loop(air, 1.08), [band(950, 0.6), low(2600)], slow);
  }

  update(dt: number, t: number, playing: boolean): void {
    this.time += dt;
    const presence = playing ? 1 : 0.6;
    const near = 0.5 + 0.5 * Math.sin(this.time * 0.19);
    const far = 0.5 + 0.5 * Math.sin(this.time * 0.31 + 2);
    this.haze.gain.set(presence * 0.024, t);
    this.traffic.gain.set(presence * lerp(0.015, 0.028, near), t);
    this.tyres.gain.set(presence * lerp(0.005, 0.012, far), t);

    if (this.time < this.nextEvent) return;
    this.nextEvent = this.time + this.kit.between(16, 38);
    if (this.kit.random() < 0.55) this.swifts(t);
    else this.horn(t);
  }

  /** A car horn many streets away: two dull tones, mostly echo. */
  private horn(t: number): void {
    const { kit } = this;
    const voice = kit.voice(this.bus, t, { level: 0.006, pan: kit.between(-0.8, 0.8), echo: 1.4 });
    const pitch = kit.between(0.86, 1.08);
    const blasts = kit.random() < 0.5 ? 1 : 2;
    for (let blast = 0; blast < blasts; blast++) {
      for (const frequency of [349, 440]) {
        const at = blast * 0.42;
        voice.tone({ at, frequency: frequency * pitch, attack: 0.05, hold: 0.16, decay: 0.07, level: 1, wave: kit.warmWave });
      }
    }
  }

  /** Swifts hunting between the towers: thin, falling calls that drift past. */
  private swifts(t: number): void {
    const { kit } = this;
    const pan = kit.between(-0.7, 0.7);
    const calls = 2 + Math.floor(kit.random() * 3);
    const voice = kit.voice(this.bus, t, { level: 0.036, pan, echo: 1.2 });
    let at = 0;
    for (let call = 0; call < calls; call++) {
      const pitch = kit.between(4300, 5000);
      voice.noise({
        buffer: kit.buffers.white,
        at,
        attack: 0.05,
        hold: 0.06,
        decay: 0.05,
        level: 1 - call * 0.2,
        filters: [band(pitch, 26, pitch * 0.8, 0.16)],
      });
      at += kit.between(0.17, 0.34);
    }
  }
}

// --------------------------------------------------------------------- music

/** MIDI notes. `low` always sounds, `high` joins in when the runner is in the flow. */
interface Chord {
  low: number[];
  high: number[];
  /** Chords that may follow. All share notes with this one, so the changes stay soft. */
  next: number[];
}

const CHORDS: Chord[] = [
  { low: [50, 57, 64, 66], high: [69, 76], next: [1, 2] }, // D add9
  { low: [47, 54, 57, 62], high: [69, 73], next: [2, 3] }, // B minor 7
  { low: [43, 50, 57, 59], high: [66, 74], next: [0, 3] }, // G maj9
  { low: [45, 52, 59, 62], high: [69, 76], next: [0, 1] }, // A sus4 add9
];

const midiToHertz = (note: number): number => 440 * Math.pow(2, (note - 69) / 12);

/**
 * A held chord far behind everything else. It never has a beat, which would fight with the
 * footsteps; it only opens up while the runner keeps moving fast and closes again when the flow breaks.
 */
export class MusicBed {
  private readonly lowBus: Bus;
  private readonly highBus: Bus;
  private readonly tone: SmoothParam;
  private readonly level: SmoothParam;
  private readonly highLevel: SmoothParam;
  private flow = 0;
  private time = 0;
  private chord = 0;
  private nextChord = 0.6;
  private current: Voice | null = null;
  private currentHigh: Voice | null = null;

  constructor(
    private readonly kit: SoundKit,
    bus: Bus,
  ) {
    const { context } = kit;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.3;
    const level = context.createGain();
    const highLevel = context.createGain();
    highLevel.connect(filter);
    filter.connect(level).connect(bus.dry);
    if (bus.echo) {
      const send = context.createGain();
      send.gain.value = 0.5;
      level.connect(send).connect(bus.echo);
    }
    this.lowBus = { dry: filter, echo: null };
    this.highBus = { dry: highLevel, echo: null };
    this.tone = new SmoothParam(filter.frequency, 500, 0.6);
    this.level = new SmoothParam(level.gain, 0, 0.9);
    this.highLevel = new SmoothParam(highLevel.gain, 0, 0.9);
  }

  update(dt: number, t: number, playing: boolean, speed: number): void {
    this.time += dt;
    const target = playing ? remap01(speed, 4, 10.5) : 0;
    this.flow = damp(this.flow, target, target > this.flow ? 0.16 : 0.45, dt);
    const open = smoothstep(this.flow);
    this.level.set(playing ? lerp(0.003, 0.0056, open) : 0.003, t);
    this.tone.set(lerp(420, 1500, open), t);
    this.highLevel.set(open * 0.6, t);
    if (this.time >= this.nextChord) this.changeChord(t);
  }

  /** Steps aside for the finish bells and comes back at home, in the same key. */
  yieldToBells(t: number): void {
    this.current?.release(t, 0.35);
    this.currentHigh?.release(t, 0.35);
    this.current = this.currentHigh = null;
    this.chord = 0;
    this.nextChord = this.time + 6;
  }

  private changeChord(t: number): void {
    const { kit } = this;
    const { low: lowNotes, high: highNotes, next } = CHORDS[this.chord];
    const seconds = kit.between(9, 12.5);
    this.current?.release(t, 1.1);
    this.currentHigh?.release(t, 0.9);
    this.current = this.hold(this.lowBus, t, lowNotes, seconds);
    this.currentHigh = this.hold(this.highBus, t, highNotes, seconds);
    this.chord = kit.pick(next);
    this.nextChord = this.time + seconds;
  }

  /**
   * Notes enter one after another. Each has a quieter, slightly detuned double on the other side: it
   * adds width, while two equal oscillators would cancel each other in slow, seasick waves.
   */
  private hold(bus: Bus, t: number, notes: number[], seconds: number): Voice {
    const { kit } = this;
    const voice = kit.voice(bus, t, { keep: true });
    for (const [i, note] of notes.entries()) {
      const at = i * kit.between(0.15, 0.5);
      for (const side of [-1, 1]) {
        voice.tone({
          at,
          frequency: midiToHertz(note),
          detune: side * kit.between(1.5, 3.5),
          pan: side * (0.1 + i * 0.13) * (i % 2 === 0 ? 1 : -1),
          attack: kit.between(1.8, 3),
          // Longer than the chord lasts: its successor releases it.
          hold: seconds + 4,
          decay: 1,
          level: (side < 0 ? 1.3 : 0.5) / (1 + i * 0.1),
          wave: kit.warmWave,
        });
      }
    }
    return voice;
  }
}
