import type { MoveMode } from '../player/PlayerState';
import type { SurfaceKind } from '../world/CollisionWorld';
import { chain, type Dial, type Mixer } from './Mixer';

/** What the runner is doing, as far as the sounds that never stop are concerned. */
export interface AudioFrame {
  mode: MoveMode;
  /** Speed in m/s, including vertical speed in the air and on a cable. */
  speed: number;
  momentum: number;
  /** What the runner is standing or sliding on, if anything. */
  surface: SurfaceKind | null;
  /** True while a run is in progress; everything here falls silent otherwise. */
  active: boolean;
}

/** Seconds for a loop to die away once whatever makes it is over. */
const RELEASE = 0.12;

/** The sounds of movement that last: made once, always running, and turned up only while they are needed. */
export class Loops {
  private readonly loops: readonly { update(frame: AudioFrame): void }[];

  constructor(mixer: Mixer) {
    this.loops = [new Wind(mixer), new Scrape(mixer), new Trolley(mixer)];
  }

  update(frame: AudioFrame): void {
    for (const loop of this.loops) loop.update(frame);
  }
}

/** Air rushing past the ears: a low roar that opens up with speed, and a sharper edge near the top of it. */
class Wind {
  private readonly roar: Dial;
  private readonly roarTone: Dial;
  private readonly edge: Dial;
  private readonly edgeTone: Dial;

  constructor(mixer: Mixer) {
    const gusts = mixer.gain(1);
    chain(gusts, mixer.input);
    // Two slow waves that never line up keep it from sounding like a tap left running.
    for (const [rate, depth] of [[0.23, 0.17], [0.61, 0.11]] as const) {
      const wave = mixer.gain(depth);
      chain(mixer.oscillator('sine', rate), wave);
      wave.connect(gusts.gain);
    }

    const roarFilter = mixer.filter('lowpass', 400);
    const roar = mixer.gain(0);
    chain(mixer.loop(mixer.air), mixer.filter('highpass', 90), roarFilter, roar, gusts);
    const edgeFilter = mixer.filter('bandpass', 1500, 1.1);
    const edge = mixer.gain(0);
    chain(mixer.loop(mixer.air, 1.31), edgeFilter, edge, gusts);

    this.roar = mixer.dial(roar.gain);
    this.roarTone = mixer.dial(roarFilter.frequency);
    this.edge = mixer.dial(edge.gain);
    this.edgeTone = mixer.dial(edgeFilter.frequency);
  }

  update({ mode, speed, momentum, active }: AudioFrame): void {
    const open = mode === 'air' || mode === 'zipline';
    const rush = active ? clamp((speed - 3) / 14, 0, 1.25) : 0;
    const pace = active ? 0.3 : RELEASE;
    this.roar.to(0.26 * rush ** 1.5 * (open ? 1.4 : 1), pace);
    this.edge.to(0.17 * rush ** 2 * (open ? 1.5 : 1) * (0.6 + 0.4 * momentum), pace);
    if (rush === 0) return;
    this.roarTone.to(320 + 700 * rush, 0.3);
    this.edgeTone.to(1100 + 1100 * rush, 0.3);
  }
}

/** How a slide sounds on something: how high, how gritty and how smooth. */
const SCRAPES: Record<SurfaceKind, { tone: number; grit: number; hiss: number }> = {
  concrete: { tone: 1150, grit: 1, hiss: 0.4 },
  metal: { tone: 1800, grit: 0.75, hiss: 0.55 },
  glass: { tone: 2500, grit: 0.28, hiss: 0.95 },
};

/** Cloth and rubber dragged along the floor during a slide. */
class Scrape {
  private readonly level: Dial;
  private readonly gritLevel: Dial;
  private readonly gritTone: Dial;
  private readonly hissLevel: Dial;
  private readonly hissTone: Dial;

  constructor(mixer: Mixer) {
    const out = mixer.gain(0);
    chain(out, mixer.input);
    chain(out, mixer.gain(0.1), mixer.echo);

    const gritFilter = mixer.filter('bandpass', 1150, 0.7);
    const grit = mixer.gain(1);
    chain(mixer.loop(mixer.grit), gritFilter, grit, out);
    const hissFilter = mixer.filter('bandpass', 1700, 0.6);
    const hiss = mixer.gain(0.4);
    chain(mixer.loop(mixer.air, 1.17), hissFilter, hiss, out);
    // The weight behind it.
    chain(mixer.loop(mixer.air, 0.8), mixer.filter('lowpass', 210), mixer.gain(0.55), out);

    this.level = mixer.dial(out.gain);
    this.gritLevel = mixer.dial(grit.gain);
    this.gritTone = mixer.dial(gritFilter.frequency);
    this.hissLevel = mixer.dial(hiss.gain);
    this.hissTone = mixer.dial(hissFilter.frequency);
  }

  update({ mode, speed, surface, active }: AudioFrame): void {
    if (!active || mode !== 'slide') {
      this.level.to(0, RELEASE);
      return;
    }
    const pace = clamp(speed / 12, 0, 1.2);
    const { tone, grit, hiss } = SCRAPES[surface ?? 'concrete'];
    this.level.to(0.38 * pace ** 0.8, 0.06);
    this.gritLevel.to(grit, 0.05);
    this.gritTone.to(tone * (0.6 + 0.5 * pace), 0.08);
    this.hissLevel.to(hiss, 0.05);
    this.hissTone.to(tone * (0.9 + 0.8 * pace), 0.08);
  }
}

/** Hz the wheels sing at for every m/s along the cable. */
const WHEEL_PITCH = 52;

/** Small steel wheels running along the cable: a breathy whine that climbs with speed, over a low purr. */
class Trolley {
  private readonly level: Dial;
  /** Every pitch in here is a fixed multiple of the speed. */
  private readonly pitches: { dial: Dial; perSpeed: number }[] = [];

  constructor(private readonly mixer: Mixer) {
    const out = mixer.gain(0);
    chain(out, mixer.input);
    chain(out, mixer.gain(0.16), mixer.echo);
    this.level = mixer.dial(out.gain);

    // The wheels are not perfectly round.
    const wobble = mixer.gain(1);
    chain(wobble, out);
    const wave = mixer.oscillator('sine', 8);
    const depth = mixer.gain(0.3);
    chain(wave, depth);
    depth.connect(wobble.gain);
    this.follow(wave.frequency, 1.3);

    for (const [multiple, sharpness, level] of [[1, 9, 1.5], [2.02, 12, 0.9], [3.4, 12, 0.4]] as const) {
      const whine = mixer.filter('bandpass', WHEEL_PITCH * multiple * 8, sharpness);
      chain(mixer.loop(mixer.air, 0.9 + 0.1 * multiple), whine, mixer.gain(level), wobble);
      this.follow(whine.frequency, WHEEL_PITCH * multiple);
    }
    const purr = mixer.oscillator('sawtooth', 50);
    chain(purr, mixer.filter('lowpass', 520), mixer.gain(0.055), wobble);
    this.follow(purr.frequency, WHEEL_PITCH / 8);
  }

  update({ mode, speed, active }: AudioFrame): void {
    if (!active || mode !== 'zipline') {
      this.level.to(0, RELEASE);
      return;
    }
    this.level.to(0.42 * clamp(speed / 16, 0, 1.1) ** 0.8, 0.12);
    for (const { dial, perSpeed } of this.pitches) dial.to(Math.max(2, speed) * perSpeed, 0.1);
  }

  private follow(pitch: AudioParam, perSpeed: number): void {
    this.pitches.push({ dial: this.mixer.dial(pitch), perSpeed });
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
