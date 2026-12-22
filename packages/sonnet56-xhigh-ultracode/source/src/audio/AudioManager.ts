/**
 * Every sound in the game, synthesised with the Web Audio API.
 *
 * Signal path: short sounds and sustained layers feed one of three buses (movement, city
 * ambience, interface), then a limiter, then the volume control. Pausing fades the movement
 * bus only, so menu clicks and stingers still sound.
 *
 * Nothing touches the browser until unlock(), and every method is a no-op while there is no
 * running AudioContext, so the module is safe to import and drive in Node.
 */
import { clamp } from '../core/math.ts';
import { DEFAULT_SETTINGS } from '../game/Settings.ts';
import { FLOW_SPEED, HARD_LANDING_SPEED, SLIDE_BOOST_CAP, ZIP_MAX_SPEED } from '../player/constants.ts';
import type { PlayerState, SimEvent } from '../player/types.ts';
import type { AudioView } from '../render/contracts.ts';

/** Fixed trim after the limiter, which adds its own make-up gain. */
const OUTPUT_TRIM = 0.75;
/** Ambience level while paused, relative to normal. */
const PAUSED_AMBIENCE = 0.55;
/** Upper bound on simultaneous short sounds. */
const MAX_VOICES = 80;
/** How long after asking to resume a context is still trusted to start. */
const RESUME_GRACE_MS = 250;
/** Shortest gap between two parameter updates of the sustained layers. */
const DRIVE_INTERVAL = 0.012;
/** Sustained layers fade by themselves if update() stops arriving for this long. */
const HOLD_SECONDS = 0.3;
/** A player who has not moved for this long is frozen (finish screen, stalled loop). */
const FROZEN_AFTER = 0.15;
/** Speed below which there is no wind at all. */
const WIND_FLOOR = 4.4;

type NoiseKind = 'white' | 'pink' | 'brown' | 'grit';

interface AudioScope {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

/** Shape and routing of one short sound. */
interface Envelope {
  /** Peak level. */
  gain: number;
  /** Seconds, attack included. */
  duration: number;
  attack?: number;
  delay?: number;
  pan?: number;
  /** Pan reached by the end of the sound. */
  panTo?: number;
  /** Send level into the shared echo. */
  echo?: number;
  /** 'ui' sounds ignore pause. Default is the movement bus. */
  out?: 'world' | 'ui';
}

interface ToneSpec extends Envelope {
  freq: number;
  /** Frequency glided to over the duration. */
  to?: number;
  type?: OscillatorType;
}

interface NoiseSpec extends Envelope {
  noise: NoiseKind;
  filter: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
}

/** A looping sound that lives for as long as a move does. */
interface Layer {
  /** Level of the whole layer, driven from update(). */
  level: GainNode;
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
}

interface SlideLayer extends Layer {
  hiss: BiquadFilterNode;
  grit: BiquadFilterNode;
}

interface ZipLayer extends Layer {
  motor: OscillatorNode;
  whine: OscillatorNode;
  shell: BiquadFilterNode;
  whirr: BiquadFilterNode;
  flutter: OscillatorNode;
}

interface Wind {
  bodyFilter: BiquadFilterNode;
  bodyGain: GainNode;
  rushFilter: BiquadFilterNode;
  rushGain: GainNode;
}

interface Graph {
  ctx: AudioContext;
  volume: GainNode;
  world: GainNode;
  ambience: GainNode;
  ui: GainNode;
  echo: GainNode;
  noise: Record<NoiseKind, AudioBuffer>;
  wind: Wind;
}

const rand = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
const finite = (v: number, fallback = 0): number => (Number.isFinite(v) ? v : fallback);
const outputGain = (volume: number): number => Math.pow(volume, 1.5) * OUTPUT_TRIM;

export class AudioManager implements AudioView {
  private graph: Graph | null = null;
  private volume = DEFAULT_SETTINGS.volume;
  private paused = false;
  private disposed = false;
  private resumeRequestedAt = 0;
  private voices = 0;
  private slide: SlideLayer | null = null;
  private zip: ZipLayer | null = null;
  /** -1 wall on the left, +1 on the right: where wall sounds are panned. */
  private wallSide: -1 | 0 | 1 = 0;
  private leftFoot = true;
  private clock = 0;
  private lastDrive = -1;
  private lastMoved = 0;
  private readonly lastPos = { x: 0, y: 0, z: 0 };

  unlock(): void {
    if (this.disposed) return;
    this.graph ??= this.createGraph();
    const ctx = this.graph?.ctx;
    if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') this.requestResume(ctx);
  }

  setVolume(volume: number): void {
    this.volume = clamp(finite(volume, this.volume), 0, 1);
    const graph = this.graph;
    if (graph) glide(graph.volume.gain, outputGain(this.volume), graph.ctx.currentTime, 0.04);
  }

  onEvent(event: SimEvent): void {
    switch (event.type) {
      case 'step':
        if (event.onWall) this.wallStep(event.speed);
        else this.footstep(event.speed);
        break;
      case 'jump':
        this.jump();
        break;
      case 'spring':
        this.spring();
        break;
      case 'walljump':
        this.wallJump(event.side);
        break;
      case 'land':
        this.land(event.fallSpeed, event.hard, event.roll);
        break;
      case 'slide-start':
        this.slideDrop();
        break;
      case 'slide-end':
        this.stopSlide();
        break;
      case 'wallrun-start':
        this.wallSide = event.side;
        this.wallTouch();
        break;
      case 'wallrun-end':
        this.wallLeave();
        this.wallSide = 0;
        break;
      case 'vault':
        this.vault(event.duration);
        break;
      case 'mantle':
        this.mantle(event.duration);
        break;
      case 'zip-start':
        this.latch();
        break;
      case 'zip-end':
        this.stopZip();
        this.unlatch();
        break;
      case 'checkpoint':
        this.checkpointChime();
        break;
      case 'respawn':
        this.silenceMovement();
        this.respawnSweep(event.reason);
        break;
      case 'finish':
        this.flourish();
        break;
    }
  }

  update(state: PlayerState, dt: number): void {
    this.clock += finite(dt);
    const graph = this.live();
    if (!graph) return;
    const now = graph.ctx.currentTime;
    if (now >= this.lastDrive && now - this.lastDrive < DRIVE_INTERVAL) return;
    this.lastDrive = now;

    const { pos } = state;
    const last = this.lastPos;
    if (pos.x !== last.x || pos.y !== last.y || pos.z !== last.z) {
      this.lastMoved = now;
      last.x = pos.x;
      last.y = pos.y;
      last.z = pos.z;
    }
    const moving = now - this.lastMoved < FROZEN_AFTER;

    this.driveWind(graph, state, now, moving);
    this.driveSlide(graph, state, now, moving);
    this.driveZip(graph, state, now, moving);
  }

  suspend(): void {
    this.paused = true;
    this.mixForPause();
  }

  resume(): void {
    this.paused = false;
    const ctx = this.graph?.ctx;
    if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') this.requestResume(ctx);
    this.mixForPause();
  }

  click(): void {
    this.tone({ freq: 1320, to: 860, gain: 0.11, duration: 0.05, attack: 0.002, out: 'ui' });
    this.noise({ noise: 'white', filter: 'highpass', freq: 4200, gain: 0.05, duration: 0.018, out: 'ui' });
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const graph = this.graph;
    this.graph = null;
    this.slide = null;
    this.zip = null;
    if (!graph) return;
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVisibility);
    graph.volume.disconnect();
    if (graph.ctx.state !== 'closed') graph.ctx.close().catch(() => undefined);
  }

  // -------------------------------------------------------------------------------------
  // Context management
  // -------------------------------------------------------------------------------------

  private createGraph(): Graph | null {
    const scope = globalThis as unknown as AudioScope;
    const Context = scope.AudioContext ?? scope.webkitAudioContext;
    if (!Context) return null;
    let ctx: AudioContext | null = null;
    try {
      ctx = new Context({ latencyHint: 'interactive' });
      const graph = buildGraph(ctx);
      graph.volume.gain.value = outputGain(this.volume);
      graph.world.gain.value = this.paused ? 0 : 1;
      // The city fades in rather than switching on.
      graph.ambience.gain.value = 0;
      graph.ambience.gain.setTargetAtTime(this.paused ? PAUSED_AMBIENCE : 1, ctx.currentTime, 0.7);
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisibility);
      return graph;
    } catch {
      // Audio is optional: a browser that refuses a context just gets a silent game.
      ctx?.close().catch(() => undefined);
      return null;
    }
  }

  private requestResume(ctx: AudioContext): void {
    this.resumeRequestedAt = Date.now();
    // Refused or left pending without a user gesture; the next unlock() simply tries again.
    ctx.resume().catch(() => undefined);
  }

  /** The graph, but only if sound scheduled now will be heard now rather than piling up. */
  private live(): Graph | null {
    const graph = this.graph;
    if (!graph) return null;
    const { state } = graph.ctx;
    if (state === 'running') return graph;
    const starting = state === 'suspended' && Date.now() - this.resumeRequestedAt < RESUME_GRACE_MS;
    return starting ? graph : null;
  }

  private mixForPause(): void {
    const graph = this.graph;
    if (!graph) return;
    const now = graph.ctx.currentTime;
    glide(graph.world.gain, this.paused ? 0 : 1, now, this.paused ? 0.03 : 0.06);
    glide(graph.ambience.gain, this.paused ? PAUSED_AMBIENCE : 1, now, 0.25);
  }

  /** A hidden tab makes no sound at all. */
  private readonly onVisibility = (): void => {
    const ctx = this.graph?.ctx;
    if (!ctx || ctx.state === 'closed') return;
    if (document.visibilityState === 'hidden') {
      this.resumeRequestedAt = 0;
      ctx.suspend().catch(() => undefined);
    } else {
      this.requestResume(ctx);
    }
  };

  // -------------------------------------------------------------------------------------
  // Sustained layers
  // -------------------------------------------------------------------------------------

  private driveWind(graph: Graph, state: PlayerState, now: number, moving: boolean): void {
    const riding = state.mode === 'zip';
    const speed = riding ? state.zipSpeed : Math.hypot(state.vel.x, state.vel.y, state.vel.z);
    const rush = clamp((finite(speed) - WIND_FLOOR) / (ZIP_MAX_SPEED - WIND_FLOOR), 0, 1.25);
    const air = state.mode === 'air' || riding ? clamp((finite(state.airTime) - 0.2) / 1.3, 0, 1) : 0;
    const amount = moving ? clamp(Math.pow(rush, 1.2) + air * 0.28, 0, 1.2) : 0;
    const gust = 1 + 0.09 * Math.sin(this.clock * 2.1) + 0.06 * Math.sin(this.clock * 5.3 + 1.3);

    const { wind } = graph;
    hold(wind.bodyGain.gain, amount * 0.36 * gust, now, 0.14);
    glide(wind.bodyFilter.frequency, 220 + amount * 820, now, 0.2);
    hold(wind.rushGain.gain, Math.pow(amount, 1.4) * 0.5 * gust, now, 0.12);
    glide(wind.rushFilter.frequency, 650 + amount * 1900 * gust, now, 0.2);
  }

  private driveSlide(graph: Graph, state: PlayerState, now: number, moving: boolean): void {
    if (state.mode !== 'slide') {
      this.stopSlide();
      return;
    }
    const layer = (this.slide ??= startSlide(graph));
    const speed = finite(Math.hypot(state.vel.x, state.vel.z));
    const pace = clamp((speed - 1.5) / (SLIDE_BOOST_CAP - 1.5), 0, 1);
    const contact = !moving || speed < 0.5 ? 0 : state.onGround ? 1 : 0.2;
    hold(layer.level.gain, (0.2 + 0.8 * pace) * contact, now, 0.045);
    // The jitter keeps the scrape grainy instead of sounding like steady static.
    glide(layer.hiss.frequency, 800 + speed * 160 + rand(-90, 90), now, 0.05);
    glide(layer.grit.frequency, 1800 + speed * 170, now, 0.08);
  }

  private driveZip(graph: Graph, state: PlayerState, now: number, moving: boolean): void {
    if (state.mode !== 'zip') {
      this.stopZip();
      return;
    }
    const layer = (this.zip ??= startZip(graph));
    const speed = clamp(finite(state.zipSpeed), 0, ZIP_MAX_SPEED * 1.2);
    const pitch = 62 + speed * 9.5;
    glide(layer.motor.frequency, pitch, now, 0.09);
    glide(layer.whine.frequency, pitch * 3.02, now, 0.09);
    glide(layer.shell.frequency, pitch * 5, now, 0.09);
    glide(layer.whirr.frequency, 600 + speed * 130, now, 0.09);
    glide(layer.flutter.frequency, 11 + speed * 1.7, now, 0.1);
    const level = moving ? 0.45 + 0.55 * clamp(speed / ZIP_MAX_SPEED, 0, 1) : 0;
    hold(layer.level.gain, level, now, 0.08);
  }

  private stopSlide(): void {
    if (this.graph && this.slide) release(this.graph.ctx, this.slide);
    this.slide = null;
  }

  private stopZip(): void {
    if (this.graph && this.zip) release(this.graph.ctx, this.zip);
    this.zip = null;
  }

  private silenceMovement(): void {
    this.stopSlide();
    this.stopZip();
    this.wallSide = 0;
    const graph = this.graph;
    if (!graph) return;
    const now = graph.ctx.currentTime;
    glide(graph.wind.bodyGain.gain, 0, now, 0.03);
    glide(graph.wind.rushGain.gain, 0, now, 0.03);
  }

  // -------------------------------------------------------------------------------------
  // Movement sounds
  // -------------------------------------------------------------------------------------

  private footstep(speed: number): void {
    const weight = 0.4 + 0.6 * clamp(finite(speed) / FLOW_SPEED, 0, 1);
    this.leftFoot = !this.leftFoot;
    const pan = this.leftFoot ? -0.14 : 0.14;
    // Heel, sole, then a little loose grit.
    this.tone({ freq: rand(100, 135), to: 52, gain: 0.17 * weight, duration: 0.075, attack: 0.002, pan });
    this.noise({
      noise: 'pink',
      filter: 'bandpass',
      freq: rand(620, 1150),
      q: 0.9,
      gain: 0.5 * weight * rand(0.8, 1.1),
      duration: rand(0.05, 0.085),
      pan,
    });
    this.noise({
      noise: 'grit',
      filter: 'highpass',
      freq: rand(2500, 4200),
      gain: 0.2 * weight * rand(0.3, 1),
      duration: rand(0.05, 0.09),
      delay: rand(0.008, 0.022),
      pan,
    });
  }

  /** Tighter and brighter than a floor step, with the hollow knock of a wall panel. */
  private wallStep(speed: number): void {
    const weight = 0.55 + 0.45 * clamp(finite(speed) / FLOW_SPEED, 0, 1);
    const pan = this.wallSide * 0.42;
    this.tone({ freq: rand(195, 245), to: 120, gain: 0.1 * weight, duration: 0.065, attack: 0.002, pan });
    this.noise({ noise: 'white', filter: 'bandpass', freq: rand(1900, 2800), q: 1.6, gain: 0.22 * weight, duration: 0.045, pan });
    this.noise({ noise: 'pink', filter: 'bandpass', freq: rand(410, 560), q: 3.2, gain: 0.45 * weight, duration: 0.095, pan });
    this.noise({ noise: 'grit', filter: 'highpass', freq: 3000, gain: 0.22 * weight, duration: 0.085, delay: 0.015, pan });
  }

  private jump(): void {
    this.tone({ freq: rand(140, 165), to: 62, gain: 0.2, duration: 0.09 });
    this.noise({ noise: 'white', filter: 'bandpass', freq: 1350, q: 0.8, gain: 0.11, duration: 0.05 });
    this.noise({ noise: 'pink', filter: 'bandpass', freq: 420, to: 1500, q: 1.1, gain: 0.42, duration: 0.3, attack: 0.09 });
    this.breath(0.01, 0.17, 0.17);
  }

  private spring(): void {
    this.tone({ freq: 125, to: 48, gain: 0.34, duration: 0.14 });
    this.tone({ type: 'triangle', freq: 130, to: 520, gain: 0.17, duration: 0.24, attack: 0.008 });
    this.tone({ freq: 262, to: 790, gain: 0.07, duration: 0.18, attack: 0.008 });
    this.tone({ freq: 742, to: 705, gain: 0.04, duration: 0.2, echo: 0.2 });
    this.noise({ noise: 'pink', filter: 'bandpass', freq: 500, to: 2700, q: 1, gain: 0.45, duration: 0.55, attack: 0.12 });
  }

  private wallJump(side: -1 | 1): void {
    const pan = side * 0.5;
    this.tone({ freq: 190, to: 66, gain: 0.3, duration: 0.11, pan });
    this.noise({ noise: 'white', filter: 'bandpass', freq: 1700, q: 1, gain: 0.24, duration: 0.06, pan });
    this.noise({ noise: 'grit', filter: 'highpass', freq: 2600, gain: 0.25, duration: 0.11, pan });
    // The rush of air leaves the wall with the player.
    this.noise({
      noise: 'pink',
      filter: 'bandpass',
      freq: 550,
      to: 2000,
      q: 1,
      gain: 0.45,
      duration: 0.34,
      attack: 0.08,
      pan,
      panTo: -pan,
    });
    this.breath(0.02, 0.18, 0.15);
  }

  private wallTouch(): void {
    const pan = this.wallSide * 0.5;
    this.tone({ freq: 205, to: 105, gain: 0.14, duration: 0.085, pan });
    this.noise({ noise: 'white', filter: 'bandpass', freq: 1500, q: 1, gain: 0.18, duration: 0.06, pan });
    this.noise({ noise: 'grit', filter: 'highpass', freq: 2400, gain: 0.22, duration: 0.14, attack: 0.02, pan });
  }

  private wallLeave(): void {
    const pan = this.wallSide * 0.4;
    this.noise({ noise: 'pink', filter: 'bandpass', freq: 1400, to: 650, q: 1, gain: 0.18, duration: 0.13, attack: 0.02, pan });
  }

  private land(fallSpeed: number, hard: boolean, roll: boolean): void {
    const fall = Math.max(0, finite(fallSpeed));
    const weight = clamp((fall - 3) / (HARD_LANDING_SPEED - 3), 0, 1);

    this.tone({ freq: 118 - 36 * weight, to: 38, gain: 0.2 + 0.4 * weight, duration: 0.11 + 0.2 * weight, attack: 0.003 });
    this.noise({
      noise: 'white',
      filter: 'bandpass',
      freq: 1500,
      to: 800,
      q: 0.8,
      gain: 0.11 + 0.16 * weight,
      duration: 0.055 + 0.045 * weight,
    });
    this.noise({
      noise: 'pink',
      filter: 'lowpass',
      freq: 380 + 800 * weight,
      to: 160,
      gain: 0.3 + 0.45 * weight,
      duration: 0.13 + 0.22 * weight,
    });
    this.noise({
      noise: 'grit',
      filter: 'highpass',
      freq: 2600,
      gain: 0.1 + 0.2 * weight,
      duration: 0.1 + 0.1 * weight,
      delay: 0.015,
    });

    if (hard) {
      this.noise({ noise: 'brown', filter: 'lowpass', freq: 190, gain: 0.55, duration: 0.55, attack: 0.012 });
      this.breath(0.09, 0.34, 0.2);
    }

    if (roll) {
      this.noise({ noise: 'pink', filter: 'bandpass', freq: 350, to: 1700, q: 1, gain: 0.4, duration: 0.28, attack: 0.16, delay: 0.03, pan: -0.3, panTo: 0.15 });
      this.noise({ noise: 'pink', filter: 'bandpass', freq: 1500, to: 450, q: 1, gain: 0.34, duration: 0.3, attack: 0.05, delay: 0.27, pan: 0.15, panTo: 0.3 });
      // Shoulder, hip and feet meet the roof in turn.
      this.tone({ freq: 130, to: 60, gain: 0.14, duration: 0.08, delay: 0.14, pan: -0.2 });
      this.tone({ freq: 110, to: 55, gain: 0.12, duration: 0.08, delay: 0.27 });
      this.tone({ freq: 125, to: 58, gain: 0.1, duration: 0.07, delay: 0.42, pan: 0.2 });
    }
  }

  private slideDrop(): void {
    this.tone({ freq: 105, to: 46, gain: 0.18, duration: 0.12 });
    this.noise({ noise: 'pink', filter: 'bandpass', freq: 1900, to: 550, q: 0.8, gain: 0.38, duration: 0.26, attack: 0.025 });
    this.noise({ noise: 'grit', filter: 'highpass', freq: 2200, gain: 0.22, duration: 0.14, delay: 0.02 });
  }

  private vault(duration: number): void {
    const d = clamp(finite(duration, 0.45), 0.2, 1.2);
    this.handPlant(0.02, -0.25, 1);
    this.breath(0.02, 0.15, 0.1);
    this.noise({
      noise: 'pink',
      filter: 'bandpass',
      freq: 800,
      to: 2300,
      q: 0.9,
      gain: 0.32,
      duration: d * 0.9,
      attack: d * 0.4,
      delay: 0.04,
      pan: -0.15,
      panTo: 0.15,
    });
    this.handPlant(d * 0.4, 0.25, 0.6);
  }

  private mantle(duration: number): void {
    const d = clamp(finite(duration, 0.6), 0.25, 1.4);
    this.handPlant(0, -0.3, 1.05);
    this.handPlant(0.085, 0.3, 0.9);
    this.breath(d * 0.18, 0.3, 0.17);
    this.noise({
      noise: 'pink',
      filter: 'bandpass',
      freq: 500,
      to: 1400,
      q: 0.9,
      gain: 0.34,
      duration: d * 0.7,
      attack: d * 0.3,
      delay: d * 0.15,
    });
    // Knee and foot come up over the lip.
    this.tone({ freq: 135, to: 60, gain: 0.16, duration: 0.09, delay: d * 0.72 });
    this.noise({ noise: 'white', filter: 'bandpass', freq: 1100, q: 0.9, gain: 0.1, duration: 0.06, delay: d * 0.76 });
  }

  private handPlant(delay: number, pan: number, strength: number): void {
    this.tone({ freq: 170, to: 80, gain: 0.15 * strength, duration: 0.07, delay, pan });
    this.noise({ noise: 'white', filter: 'bandpass', freq: rand(1700, 2300), q: 1.2, gain: 0.2 * strength, duration: 0.045, delay, pan });
    this.noise({ noise: 'grit', filter: 'highpass', freq: 3000, gain: 0.2 * strength, duration: 0.07, delay: delay + 0.01, pan });
  }

  /** A soft exhale: two bands of filtered noise, roughly where an open mouth resonates. */
  private breath(delay: number, duration: number, gain: number): void {
    const attack = duration * 0.3;
    this.noise({ noise: 'pink', filter: 'bandpass', freq: rand(760, 940), to: 620, q: 1.6, gain, duration, attack, delay });
    this.noise({ noise: 'pink', filter: 'bandpass', freq: rand(2000, 2400), to: 1800, q: 2.6, gain: gain * 0.6, duration, attack, delay });
  }

  /** The trolley snapping onto the cable. */
  private latch(): void {
    this.noise({ noise: 'white', filter: 'highpass', freq: 2600, gain: 0.26, duration: 0.03 });
    this.tone({ type: 'triangle', freq: 225, to: 118, gain: 0.26, duration: 0.11 });
    this.tone({ freq: 1870, gain: 0.07, duration: 0.14, echo: 0.15 });
    this.tone({ freq: 2935, gain: 0.04, duration: 0.09 });
    this.noise({ noise: 'white', filter: 'bandpass', freq: 3200, q: 2, gain: 0.2, duration: 0.025, delay: 0.07 });
    this.tone({ freq: 1420, gain: 0.04, duration: 0.07, delay: 0.07 });
  }

  private unlatch(): void {
    this.noise({ noise: 'white', filter: 'bandpass', freq: 2800, q: 1.6, gain: 0.18, duration: 0.03 });
    this.tone({ freq: 1610, gain: 0.04, duration: 0.08 });
    this.noise({ noise: 'pink', filter: 'bandpass', freq: 1600, to: 500, q: 1, gain: 0.24, duration: 0.22, attack: 0.04 });
  }

  // -------------------------------------------------------------------------------------
  // Stingers
  // -------------------------------------------------------------------------------------

  private bell(freq: number, delay: number, gain: number, duration: number): void {
    this.tone({ freq, gain, duration, delay, attack: 0.006, echo: 0.45, out: 'ui' });
    this.tone({ freq: freq * 2.004, gain: gain * 0.22, duration: duration * 0.55, delay, out: 'ui' });
    this.tone({ freq: freq * 3.01, gain: gain * 0.07, duration: duration * 0.3, delay, out: 'ui' });
  }

  private checkpointChime(): void {
    this.bell(659.25, 0, 0.13, 0.9);
    this.bell(987.77, 0.11, 0.11, 1.15);
  }

  private flourish(): void {
    const arpeggio = [329.63, 493.88, 659.25, 830.61, 987.77, 1318.51];
    arpeggio.forEach((freq, i) => this.bell(freq, i * 0.095, 0.1, i === arpeggio.length - 1 ? 2.2 : 1.4));
    for (const freq of [164.81, 246.94, 415.3]) {
      this.tone({ type: 'triangle', freq, gain: 0.065, duration: 2.8, attack: 0.3, delay: 0.1, out: 'ui' });
    }
    this.noise({ noise: 'white', filter: 'highpass', freq: 6500, gain: 0.035, duration: 1.7, attack: 0.55, out: 'ui' });
  }

  private respawnSweep(reason: 'fall' | 'manual'): void {
    const fell = reason === 'fall';
    if (fell) {
      this.noise({ noise: 'pink', filter: 'lowpass', freq: 1800, to: 150, gain: 0.45, duration: 0.3, attack: 0.02, out: 'ui' });
    }
    const delay = fell ? 0.12 : 0;
    this.noise({ noise: 'pink', filter: 'bandpass', freq: 320, to: 2400, q: 1.1, gain: 0.4, duration: 0.36, attack: 0.24, delay, out: 'ui' });
    this.tone({ freq: 392, to: 587.33, gain: 0.06, duration: 0.45, attack: 0.12, delay: delay + 0.1, echo: 0.35, out: 'ui' });
  }

  // -------------------------------------------------------------------------------------
  // Short sound primitives
  // -------------------------------------------------------------------------------------

  private tone(spec: ToneSpec): void {
    const graph = this.live();
    if (!graph || this.voices >= MAX_VOICES) return;
    const { ctx } = graph;
    const start = ctx.currentTime + (spec.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = spec.type ?? 'sine';
    osc.frequency.setValueAtTime(spec.freq, start);
    if (spec.to !== undefined) osc.frequency.exponentialRampToValueAtTime(spec.to, start + spec.duration);
    this.route(graph, osc, [osc], spec, start);
    osc.start(start);
    osc.stop(start + spec.duration + 0.02);
  }

  private noise(spec: NoiseSpec): void {
    const graph = this.live();
    if (!graph || this.voices >= MAX_VOICES) return;
    const { ctx } = graph;
    const start = ctx.currentTime + (spec.delay ?? 0);
    const buffer = graph.noise[spec.noise];
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rand(0.92, 1.08);
    const filter = ctx.createBiquadFilter();
    filter.type = spec.filter;
    filter.Q.value = spec.q ?? 0.7;
    filter.frequency.setValueAtTime(spec.freq, start);
    if (spec.to !== undefined) filter.frequency.exponentialRampToValueAtTime(spec.to, start + spec.duration);
    source.connect(filter);
    this.route(graph, source, [source, filter], spec, start);
    // A random starting point so no two bursts are the same.
    source.start(start, Math.random() * buffer.duration);
    source.stop(start + spec.duration + 0.02);
  }

  /** Envelope, pan and send one short sound, freeing every node once its source ends. */
  private route(graph: Graph, source: AudioScheduledSourceNode, chain: AudioNode[], env: Envelope, start: number): void {
    const { ctx } = graph;
    const end = start + env.duration;
    const amp = ctx.createGain();
    amp.gain.value = 0;
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(env.gain, start + Math.min(env.attack ?? 0.004, env.duration * 0.8));
    amp.gain.exponentialRampToValueAtTime(0.0001, end);
    chain[chain.length - 1].connect(amp);
    chain.push(amp);

    let tail: AudioNode = amp;
    if (env.pan !== undefined && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clamp(env.pan, -1, 1), start);
      if (env.panTo !== undefined) panner.pan.linearRampToValueAtTime(clamp(env.panTo, -1, 1), end);
      amp.connect(panner);
      chain.push(panner);
      tail = panner;
    }
    tail.connect(env.out === 'ui' ? graph.ui : graph.world);
    if (env.echo) {
      const send = gainNode(ctx, env.echo, graph.echo);
      tail.connect(send);
      chain.push(send);
    }

    this.voices++;
    source.onended = () => {
      this.voices--;
      for (const node of chain) node.disconnect();
    };
  }
}

// ---------------------------------------------------------------------------------------
// Graph construction
// ---------------------------------------------------------------------------------------

/** Glide a parameter toward a value with time constant `tau`, replacing anything scheduled. */
function glide(param: AudioParam, value: number, now: number, tau: number): void {
  param.cancelScheduledValues(now);
  param.setTargetAtTime(value, now, tau);
}

/** A glide that fades back to silence by itself unless it is renewed. */
function hold(param: AudioParam, value: number, now: number, tau: number): void {
  glide(param, value, now, tau);
  param.setTargetAtTime(0, now + HOLD_SECONDS, 0.15);
}

function gainNode(ctx: AudioContext, value: number, destination?: AudioNode): GainNode {
  const node = ctx.createGain();
  node.gain.value = value;
  if (destination) node.connect(destination);
  return node;
}

function filterNode(
  ctx: AudioContext,
  type: BiquadFilterType,
  frequency: number,
  q: number,
  destination: AudioNode,
): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  node.connect(destination);
  return node;
}

function oscillator(ctx: AudioContext, type: OscillatorType, frequency: number, destination: AudioNode): OscillatorNode {
  const node = ctx.createOscillator();
  node.type = type;
  node.frequency.value = frequency;
  node.connect(destination);
  node.start();
  return node;
}

function loopSource(ctx: AudioContext, buffer: AudioBuffer, destination: AudioNode): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(destination);
  source.start(0, Math.random() * buffer.duration);
  return source;
}

/** Slow oscillation added on top of a parameter's own value. */
function sway(ctx: AudioContext, hz: number, depth: number, param: AudioParam): void {
  const amount = gainNode(ctx, depth);
  amount.connect(param);
  oscillator(ctx, 'sine', hz, amount);
}

function noiseBuffer(ctx: AudioContext, seconds: number, fill: (data: Float32Array) => void): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  fill(buffer.getChannelData(0));
  return buffer;
}

/** Remove drift and offset so a loop joins without a tick, then set its loudness. */
function seamless(data: Float32Array, rms: number): void {
  const n = data.length;
  const first = data[0];
  const slope = (data[n - 1] - first) / (n - 1);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    data[i] -= first + slope * i;
    sum += data[i];
  }
  const mean = sum / n;
  let energy = 0;
  for (let i = 0; i < n; i++) {
    data[i] -= mean;
    energy += data[i] * data[i];
  }
  const scale = rms / Math.sqrt(energy / n || 1);
  for (let i = 0; i < n; i++) data[i] = clamp(data[i] * scale, -1, 1);
}

function createNoise(ctx: AudioContext): Record<NoiseKind, AudioBuffer> {
  return {
    white: noiseBuffer(ctx, 2, (data) => {
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }),
    pink: noiseBuffer(ctx, 4, (data) => {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = b0 + b1 + b2 + white * 0.1848;
      }
      seamless(data, 0.25);
    }),
    brown: noiseBuffer(ctx, 5, (data) => {
      let level = 0;
      for (let i = 0; i < data.length; i++) {
        level = (level + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        data[i] = level;
      }
      seamless(data, 0.3);
    }),
    // Sparse, very short grains: loose gravel under a shoe.
    grit: noiseBuffer(ctx, 2, (data) => {
      let grain = 0;
      for (let i = 0; i < data.length; i++) {
        if (Math.random() < 0.0025) grain = 0.3 + Math.random() * 0.7;
        grain *= 0.965;
        data[i] = (Math.random() * 2 - 1) * grain;
      }
    }),
  };
}

function buildGraph(ctx: AudioContext): Graph {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.knee.value = 10;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.22;
  const volume = gainNode(ctx, 1, ctx.destination);
  limiter.connect(volume);

  const world = gainNode(ctx, 1, limiter);
  const ambience = gainNode(ctx, 1, limiter);
  const ui = gainNode(ctx, 1, limiter);

  // A short damped echo gives the chimes some space without a reverb impulse.
  const echo = gainNode(ctx, 1);
  const delay = ctx.createDelay(1);
  delay.delayTime.value = 0.21;
  const damping = ctx.createBiquadFilter();
  damping.type = 'lowpass';
  damping.frequency.value = 2600;
  const feedback = gainNode(ctx, 0.32, delay);
  echo.connect(delay);
  delay.connect(damping);
  damping.connect(feedback);
  damping.connect(gainNode(ctx, 0.5, ui));

  const noise = createNoise(ctx);

  const bodyGain = gainNode(ctx, 0, world);
  const bodyFilter = filterNode(ctx, 'lowpass', 300, 0.7, bodyGain);
  loopSource(ctx, noise.brown, bodyFilter);
  const rushGain = gainNode(ctx, 0, world);
  const rushFilter = filterNode(ctx, 'bandpass', 900, 0.7, rushGain);
  loopSource(ctx, noise.pink, rushFilter);

  buildCity(ctx, noise, ambience);

  return { ctx, volume, world, ambience, ui, echo, noise, wind: { bodyFilter, bodyGain, rushFilter, rushGain } };
}

/** A calm city heard from high up. The slow sways use unrelated periods so it never repeats audibly. */
function buildCity(ctx: AudioContext, noise: Record<NoiseKind, AudioBuffer>, destination: AudioNode): void {
  // Low traffic rumble from the streets.
  const rumble = gainNode(ctx, 0.085, destination);
  loopSource(ctx, noise.brown, filterNode(ctx, 'lowpass', 240, 0.7, rumble));
  sway(ctx, 0.061, 0.025, rumble.gain);

  // Open air around the rooftops.
  const air = gainNode(ctx, 0.06, destination);
  loopSource(ctx, noise.pink, filterNode(ctx, 'bandpass', 900, 0.5, air));
  sway(ctx, 0.097, 0.022, air.gain);

  // Distant vehicles drifting from one side to the other.
  let passingOut = destination;
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.connect(destination);
    sway(ctx, 0.037, 0.7, panner.pan);
    passingOut = panner;
  }
  const passing = gainNode(ctx, 0.06, passingOut);
  loopSource(ctx, noise.pink, filterNode(ctx, 'lowpass', 520, 0.7, passing));
  sway(ctx, 0.083, 0.048, passing.gain);
}

/** Fabric and soles skating over roofing: hiss, grit and a low rumble. */
function startSlide(graph: Graph): SlideLayer {
  const { ctx, noise } = graph;
  const level = gainNode(ctx, 0, graph.world);
  const hissGain = gainNode(ctx, 0.26, level);
  const hiss = filterNode(ctx, 'bandpass', 1400, 0.8, hissGain);
  const gritGain = gainNode(ctx, 0.5, level);
  const grit = filterNode(ctx, 'highpass', 2600, 0.7, gritGain);
  const rumbleGain = gainNode(ctx, 0.2, level);
  const rumble = filterNode(ctx, 'lowpass', 280, 0.7, rumbleGain);
  const sources = [
    loopSource(ctx, noise.white, hiss),
    loopSource(ctx, noise.grit, grit),
    loopSource(ctx, noise.brown, rumble),
  ];
  return { level, hiss, grit, sources, nodes: [level, hissGain, hiss, gritGain, grit, rumbleGain, rumble] };
}

/** The whirr of a trolley on a steel cable: motor drone, whine and fluttering wheel noise. */
function startZip(graph: Graph): ZipLayer {
  const { ctx, noise } = graph;
  const level = gainNode(ctx, 0, graph.world);

  const motorGain = gainNode(ctx, 0.085, level);
  const shell = filterNode(ctx, 'lowpass', 700, 0.7, motorGain);
  const motor = oscillator(ctx, 'sawtooth', 130, shell);
  const whineGain = gainNode(ctx, 0.035, level);
  const whine = oscillator(ctx, 'triangle', 390, whineGain);

  const chop = gainNode(ctx, 0.45, level);
  const whirr = filterNode(ctx, 'bandpass', 1500, 2.6, chop);
  const wheels = loopSource(ctx, noise.white, whirr);
  const depth = gainNode(ctx, 0.3);
  depth.connect(chop.gain);
  const flutter = oscillator(ctx, 'sine', 22, depth);

  return {
    level,
    motor,
    whine,
    shell,
    whirr,
    flutter,
    sources: [motor, whine, wheels, flutter],
    nodes: [level, motorGain, shell, whineGain, chop, whirr, depth],
  };
}

/** Fade a sustained layer out, then stop and disconnect it. */
function release(ctx: AudioContext, layer: Layer): void {
  const now = ctx.currentTime;
  glide(layer.level.gain, 0, now, 0.035);
  layer.sources[0].onended = () => {
    for (const node of [...layer.sources, ...layer.nodes]) node.disconnect();
  };
  for (const source of layer.sources) source.stop(now + 0.25);
}
