/**
 * The whole soundscape on one BaseAudioContext: mixer, one-shots, loops, ambience and soundtrack.
 * The AudioManager drives it in real time; the preview page drives the same code offline.
 * Every method takes the context time to act at.
 */
import { clamp01 } from '../core/math.ts';
import { DEFAULT_SETTINGS } from '../game/Settings.ts';
import type { PlayerEvent } from '../game/events.ts';
import type { AudioFrame } from './AudioManager.ts';
import { noiseBank } from './dsp.ts';
import { Ambience, MovementLoops } from './loops.ts';
import { createMixer, type Mixer } from './mixer.ts';
import { Soundtrack } from './music.ts';
import * as sfx from './sfx.ts';
import { SynthKit } from './voice.ts';

/** How far ahead the soundtrack is scheduled; frames longer than this make it skip rather than stack. */
const MUSIC_HORIZON = 0.35;

export interface EngineOptions {
  /** Random source for sound variation (tests pass a seeded one). */
  random?: () => number;
  music?: boolean;
  ambience?: boolean;
  /** Initial master and music volume, 0..1. */
  master?: number;
  musicVolume?: number;
}

export class SoundEngine {
  readonly mixer: Mixer;
  private readonly kit: SynthKit;
  private readonly loops: MovementLoops;
  private readonly ambience: Ambience | null;
  private readonly ambienceKit: SynthKit | null;
  private readonly soundtrack: Soundtrack | null;
  private readonly ctx: BaseAudioContext;
  private wallSide: -1 | 1 = 1;
  private paused = false;
  private drive = 0;
  private lastAt = -1;
  private lastHover = -1;

  constructor(ctx: BaseAudioContext, options: EngineOptions = {}) {
    this.ctx = ctx;
    const random = options.random ?? Math.random;
    const noise = noiseBank(ctx);
    this.mixer = createMixer(ctx, options.master ?? DEFAULT_SETTINGS.masterVolume, options.musicVolume ?? DEFAULT_SETTINGS.musicVolume);
    this.kit = new SynthKit(ctx, noise, { dry: this.mixer.sfx, reverb: this.mixer.sfxReverb }, 24, random);
    this.loops = new MovementLoops(ctx, noise, this.mixer.loops);
    if (options.ambience === false) {
      this.ambience = null;
      this.ambienceKit = null;
    } else {
      this.ambienceKit = new SynthKit(ctx, noise, { dry: this.mixer.ambience, reverb: this.mixer.sfxReverb }, 4, random);
      this.ambience = new Ambience(ctx, noise, this.mixer.ambience, this.ambienceKit);
    }
    this.soundtrack = options.music === false ? null : new Soundtrack(ctx, noise, this.mixer.music, this.mixer.musicReverb);
  }

  /** Number of one-shot voices sounding. */
  get voices(): number {
    return this.kit.active;
  }

  setVolumes(master: number, music: number, at: number): void {
    this.mixer.setVolumes(master, music, at);
  }

  handle(event: PlayerEvent, at: number): void {
    const kit = this.kit;
    switch (event.type) {
      case 'step':
        sfx.footstep(kit, at, event.speed, event.foot, event.surface, this.wallSide);
        break;
      case 'jump':
        sfx.jump(kit, at, event.kind, this.wallSide);
        break;
      case 'land':
        sfx.land(kit, at, event.impact, event.kind);
        break;
      case 'slideStart':
        sfx.slideStart(kit, at);
        break;
      case 'slideEnd':
        sfx.slideEnd(kit, at);
        break;
      case 'wallRunStart':
        this.wallSide = event.side;
        this.loops.setWallSide(event.side, at);
        sfx.wallGrab(kit, at, event.side);
        break;
      case 'wallRunEnd':
        sfx.wallRelease(kit, at, this.wallSide);
        break;
      case 'vault':
        sfx.vault(kit, at, event.duration);
        break;
      case 'mantle':
        sfx.mantle(kit, at, event.duration);
        break;
      case 'zipStart':
        sfx.zipGrab(kit, at);
        break;
      case 'zipEnd':
        sfx.zipRelease(kit, at);
        break;
      case 'bonk':
        sfx.bonk(kit, at, event.speed);
        break;
      case 'fall':
        sfx.fall(kit, at);
        this.mixer.duckMusic(0.45, at, 1.1);
        break;
      case 'respawn':
        sfx.respawn(kit, at);
        break;
      case 'checkpoint':
        sfx.checkpoint(kit, at, event.index);
        this.mixer.duckMusic(0.5, at, 1.0);
        break;
      case 'finish':
        sfx.finish(kit, at, event.isNewBest);
        this.mixer.duckMusic(0.25, at, 3);
        break;
    }
  }

  ui(kind: 'hover' | 'click', at: number): void {
    if (kind === 'click') {
      sfx.uiClick(this.kit, at);
    } else if (at - this.lastHover > 0.05) {
      // Sweeping across a row of buttons should tick, not buzz.
      this.lastHover = at;
      sfx.uiHover(this.kit, at);
    }
  }

  update(frame: AudioFrame, at: number): void {
    // Smoothing uses the audio clock, so it behaves the same whatever dt the game passes.
    const elapsed = this.lastAt < 0 ? 0 : Math.min(0.1, Math.max(0, at - this.lastAt));
    this.lastAt = at;

    if (frame.paused !== this.paused) {
      this.paused = frame.paused;
      this.mixer.setPaused(frame.paused, at);
    }
    this.loops.update(frame, at);
    this.ambience?.update(at, frame.paused);

    if (this.soundtrack) {
      const zipping = frame.state === 'zipline';
      const target = frame.paused ? 0 : zipping ? 1 : clamp01((frame.speed - 5.5) / 4.5);
      const rate = target > this.drive ? 0.7 : 0.35;
      this.drive += (target - this.drive) * (1 - Math.exp(-rate * elapsed));
      this.soundtrack.schedule(at, MUSIC_HORIZON, this.drive);
    }
  }

  dispose(): void {
    this.kit.stopAll(this.ctx.currentTime);
    this.ambienceKit?.stopAll(this.ctx.currentTime);
    this.loops.dispose();
    this.ambience?.dispose();
    this.soundtrack?.dispose();
    this.mixer.dispose();
  }
}
