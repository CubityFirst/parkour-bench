import type { PlayerEvent, PlayerView } from '../player/PlayerState.ts';
import { clamp, dbToGain, lerp } from './Dsp.ts';
import { Glide } from './Glide.ts';
import { Mixer } from './Mixer.ts';
import { Pad } from './Pad.ts';
import type { SoundBank } from './SoundBank.ts';

/** Full sprint, m/s. */
const SPRINT_SPEED = 10;
/** A landing already contains both feet; a step event this soon after it would only double it. */
const STEP_AFTER_LANDING = 0.09;

const spread = (amount: number) => (Math.random() * 2 - 1) * amount;

/**
 * Turns what the runner does into sound. Works on any BaseAudioContext, so the same graph that plays in the game
 * can be rendered offline and measured.
 */
export class Soundscape {
  private readonly context: BaseAudioContext;
  private readonly mixer: Mixer;
  private readonly pad: Pad;
  private readonly windGain: Glide;
  private readonly windTone: Glide;
  private readonly airGain: Glide;
  private readonly airTone: Glide;
  private readonly slideGain: Glide;
  private readonly slideTone: Glide;
  private readonly brushGain: Glide;
  private readonly brushPan: Glide;
  private readonly zipGain: Glide;
  private readonly zipRate: Glide;
  private readonly cityGain: Glide;
  private paused = false;
  private flow = 0;
  private padRest = 0;
  private wallSide = 0;
  private quietUntil = 0;
  private untilHorn = 14;

  constructor(context: BaseAudioContext, bank: SoundBank) {
    this.context = context;
    this.mixer = new Mixer(context, bank);
    const { world, ambience } = this.mixer;
    const filter = (type: BiquadFilterType, frequency: number, Q: number) => new BiquadFilterNode(context, { type, frequency, Q });
    const silentGain = () => new GainNode(context, { gain: 0 });

    const wind = this.mixer.loop('windLoop');
    const windTone = filter('lowpass', 300, -3);
    const windGain = silentGain();
    wind.connect(windTone).connect(windGain).connect(world);
    const airTone = filter('bandpass', 1500, 0.7);
    const airGain = silentGain();
    wind.connect(airTone).connect(airGain).connect(world);
    this.windGain = new Glide(windGain.gain, context, 0.16);
    this.windTone = new Glide(windTone.frequency, context, 0.16);
    this.airGain = new Glide(airGain.gain, context, 0.2);
    this.airTone = new Glide(airTone.frequency, context, 0.2);

    const scrape = this.mixer.loop('scrapeLoop');
    const slideTone = filter('lowpass', 1500, -3);
    const slideGain = silentGain();
    scrape.connect(slideTone).connect(slideGain).connect(world);
    const brushTone = filter('highpass', 900, -3);
    const brushGain = silentGain();
    const brushPan = new StereoPannerNode(context);
    scrape.connect(brushTone).connect(brushGain).connect(brushPan).connect(world);
    this.slideGain = new Glide(slideGain.gain, context, 0.045);
    this.slideTone = new Glide(slideTone.frequency, context, 0.08);
    this.brushGain = new Glide(brushGain.gain, context, 0.06);
    this.brushPan = new Glide(brushPan.pan, context, 0.01);

    const zip = this.mixer.loop('zipLoop');
    const zipGain = silentGain();
    zip.connect(zipGain).connect(world);
    this.zipGain = new Glide(zipGain.gain, context, 0.07);
    this.zipRate = new Glide(zip.playbackRate, context, 0.09);

    const cityGain = silentGain();
    this.mixer.loop('cityLoop').connect(cityGain).connect(ambience);
    this.cityGain = new Glide(cityGain.gain, context, 0.8);
    this.cityGain.to(dbToGain(-29));

    this.pad = new Pad(context, world);
  }

  setVolume(volume: number): void {
    this.mixer.setVolume(clamp(volume, 0, 1));
  }

  /** Pausing silences the run but leaves the city murmuring under the menu. */
  setPaused(on: boolean): void {
    if (on === this.paused) return;
    this.paused = on;
    const now = this.context.currentTime;
    this.mixer.world.gain.setTargetAtTime(on ? 0 : 1, now, on ? 0.03 : 0.08);
    this.mixer.ambience.gain.setTargetAtTime(on ? 0.5 : 1, now, 0.15);
  }

  handle(event: PlayerEvent): void {
    if (this.paused) return;
    switch (event.type) {
      case 'footstep':
        this.footstep(event.side, event.speed, event.surface);
        break;
      case 'jump':
        this.jump(event.from);
        break;
      case 'land':
        this.land(event.impact);
        break;
      case 'slide-start':
        this.mixer.play('slideStart', { level: -7.5, rate: 1 + spread(0.05), priority: 1 });
        break;
      case 'slide-end':
        this.mixer.play('slideEnd', { level: -11, rate: 1 + spread(0.06) });
        break;
      case 'wallrun-start':
        this.wallSide = event.side;
        this.mixer.play('wallStep', { level: -6, rate: 0.93, pan: event.side * 0.3, priority: 1 });
        this.quietUntil = this.context.currentTime + STEP_AFTER_LANDING;
        break;
      case 'vault':
        this.mixer.play('vault', { level: -7, rate: 1 + spread(0.05), priority: 1 });
        break;
      case 'mantle':
        this.mixer.play('mantle', { level: -8, rate: 1 + spread(0.05), priority: 1 });
        break;
      case 'zipline-start':
        this.mixer.play('zipAttach', { level: -5, priority: 1 });
        break;
      case 'zipline-end':
        this.mixer.play('zipRelease', { level: -8, priority: 1 });
        break;
      case 'wallrun-end':
        break;
    }
  }

  /** Follows the runner's motion with the continuous layers. Call once per frame. */
  update(dt: number, view: PlayerView): void {
    if (this.paused) return;
    const speed = Math.hypot(view.vx, view.vy, view.vz);
    const effort = speed / SPRINT_SPEED;
    const airborne = view.mode === 'air' || view.mode === 'zipline';

    const wind = clamp((speed - 2.5) / (SPRINT_SPEED - 2.5), 0, 2);
    const exposure = airborne ? 1.5 : 1;
    this.windGain.to(Math.min(0.2, 0.062 * wind ** 1.5 * exposure));
    this.windTone.to(260 + 620 * wind);
    this.airGain.to(Math.min(0.17, 0.06 * wind ** 2 * exposure));
    this.airTone.to(1100 + 700 * wind);

    const sliding = view.mode === 'slide' ? clamp(view.speed / SPRINT_SPEED, 0, 1.2) : 0;
    this.slideGain.to(sliding > 0.05 ? 0.19 * sliding ** 0.8 : 0);
    if (sliding > 0) this.slideTone.to(650 + 2300 * sliding);

    const brushing = view.mode === 'wallrun' ? clamp(effort, 0, 1.2) : 0;
    this.brushGain.to(brushing * 0.08);
    if (brushing > 0) this.brushPan.to(view.wallSide * 0.55);

    const riding = view.mode === 'zipline';
    this.zipGain.to(riding ? 0.04 + 0.08 * clamp(effort, 0, 1.4) : 0);
    if (riding) this.zipRate.to(clamp(0.45 + 0.55 * effort, 0.5, 1.6));

    // The city disappears behind the rush of air.
    this.cityGain.to(dbToGain(-29 - 7 * clamp(effort, 0, 1)));

    this.padRest = Math.max(0, this.padRest - dt);
    const moving = view.speed > 4 && this.padRest === 0;
    this.flow = clamp(this.flow + dt * (moving ? 0.16 : this.padRest > 0 ? -0.8 : -0.12), 0, 1);
    this.pad.update(this.flow);

    this.untilHorn -= dt;
    if (this.untilHorn < 0) {
      this.untilHorn = 22 + Math.random() * 30;
      this.mixer.play('horn', { level: -33, rate: 0.9 + Math.random() * 0.2, pan: spread(0.8), bus: 'cue' });
    }
  }

  checkpoint(): void {
    this.mixer.play('checkpoint', { level: -11, bus: 'cue', priority: 2 });
  }

  finish(): void {
    this.padRest = 6;
    this.mixer.play('finish', { level: -10, bus: 'cue', priority: 2 });
  }

  respawn(): void {
    this.mixer.play('respawn', { level: -16, bus: 'cue', priority: 2 });
  }

  fall(): void {
    this.mixer.play('fall', { level: -16, bus: 'cue', priority: 2 });
  }

  ui(kind: 'hover' | 'click'): void {
    if (kind === 'hover') this.mixer.play('uiHover', { level: -21, rate: 1 + spread(0.02), bus: 'cue' });
    else this.mixer.play('uiClick', { level: -12, bus: 'cue', priority: 1 });
  }

  private footstep(side: -1 | 1, speed: number, surface: 'roof' | 'metal' | 'wall'): void {
    if (this.context.currentTime < this.quietUntil) return;
    const effort = clamp((speed - 2) / (SPRINT_SPEED - 2), 0, 1.1);
    const level = lerp(-21, -6.5, Math.sqrt(effort)) + spread(1.3);
    // Left and right shoe differ a little in tone as well as in place.
    const rate = 1 + side * 0.012 + spread(0.045);
    const cutoff = lerp(2600, 9000, effort) * (1 + spread(0.2));
    if (surface === 'metal') {
      this.mixer.play('metalStep', { level: level - 1, rate, pan: side * 0.1, cutoff });
    } else if (surface === 'wall') {
      this.mixer.play('wallStep', { level: level + 0.5, rate, pan: this.wallSide * 0.3, cutoff });
    } else {
      // Around the change of gait both kinds of step occur, so there is no audible switch.
      const sprinting = speed + spread(0.7) > 7.6;
      this.mixer.play(sprinting ? 'sprint' : 'jog', { level: sprinting ? level + 1.5 : level, rate, pan: side * 0.1, cutoff });
    }
  }

  private jump(from: 'ground' | 'slide' | 'wall' | 'zipline'): void {
    if (from === 'wall') this.mixer.play('wallStep', { level: -5, rate: 0.9, pan: this.wallSide * 0.3, priority: 1 });
    const level = from === 'ground' ? -9 : from === 'zipline' ? -15 : -11;
    this.mixer.play('jump', { level: level + spread(1), rate: 1 + spread(0.05), priority: 1 });
  }

  private land(impact: number): void {
    // Stepping off a kerb is about 2 m/s, a standing jump 5, a drop of one storey 9 or more.
    const force = clamp((impact - 1.5) / 9, 0, 1.2);
    if (force === 0) return;
    this.quietUntil = this.context.currentTime + STEP_AFTER_LANDING;
    const rate = 1.08 - 0.12 * force + spread(0.03);
    this.mixer.play('softLanding', { level: lerp(-15, -5, Math.sqrt(force)), rate, cutoff: lerp(1800, 9000, force), priority: 1 });
    if (force > 0.45) this.mixer.play('hardLanding', { level: lerp(-14, -2, clamp((force - 0.45) / 0.6, 0, 1)), rate, priority: 1 });
  }
}
