import type { PlayerEvent, PlayerStateName } from '../player/PlayerController';
import type { SurfaceKind } from '../world/types';
import { footstep } from './footsteps';
import { CityAmbience, MusicBed, SlideLoop, TrolleyLoop, WindLoop } from './loops';
import { Mixer } from './Mixer';
import {
  jump,
  landing,
  mantle,
  slideStart,
  slideStop,
  vault,
  wallKick,
  wallTouch,
  zipClip,
  zipRelease,
} from './moves';
import * as signals from './signals';
import type { SoundBuffers } from './buffers';
import { SoundKit } from './SoundKit';
import type { Voice } from './Voice';

/** Continuous values the ambience and movement loops follow. */
export interface AudioFrame {
  state: PlayerStateName;
  speed: number;
  verticalSpeed: number;
  /** False in menus and while paused: loops fade out. */
  playing: boolean;
}

/** Seconds after a landing in which a footstep is part of that landing. */
const LANDING_COVERS_STEP = 0.1;

/**
 * Turns game events into sound. Works on any BaseAudioContext and takes explicit times, so the very
 * same code can be rendered offline and measured.
 */
export class Soundscape {
  readonly mixer: Mixer;
  readonly kit: SoundKit;

  private readonly wind: WindLoop;
  private readonly slide: SlideLoop;
  private readonly trolley: TrolleyLoop;
  private readonly city: CityAmbience;
  private readonly music: MusicBed;

  /** Slides and jumps do not say what they happen on; the last step or landing does. */
  private surface: SurfaceKind = 'concrete';
  private wallSide: 1 | -1 = 1;
  private lastLanding = -1;
  private playing = false;
  private finale: Voice[] = [];
  private respawnSwell: Voice | null = null;

  constructor(context: BaseAudioContext, buffers: SoundBuffers, destination: AudioNode = context.destination) {
    const t = context.currentTime;
    this.kit = new SoundKit(context, buffers);
    this.mixer = new Mixer(context, buffers.space, destination);
    const { beds } = this.mixer;
    this.wind = new WindLoop(this.kit, beds, t);
    this.slide = new SlideLoop(this.kit, beds);
    this.trolley = new TrolleyLoop(this.kit, beds);
    this.city = new CityAmbience(this.kit, beds, t);
    this.music = new MusicBed(this.kit, beds);
  }

  update(dt: number, t: number, frame: AudioFrame): void {
    const { playing, state, speed, verticalSpeed } = frame;
    if (playing && !this.playing) this.endFinale(t);
    this.playing = playing;
    this.wind.update(dt, t, playing, speed, verticalSpeed);
    this.slide.update(t, playing && state === 'slide', speed, this.surface);
    this.trolley.update(t, playing && state === 'zip', Math.hypot(speed, verticalSpeed));
    this.city.update(dt, t, playing);
    this.music.update(dt, t, playing, speed);
    this.kit.sweep();
  }

  handleEvent(event: PlayerEvent, t: number): void {
    const { kit } = this;
    const { moves } = this.mixer;
    switch (event.type) {
      case 'footstep':
        if (!event.wall) this.surface = event.surface;
        // The stride continues where it was before the jump; a step right after touchdown would stutter.
        if (t - this.lastLanding < LANDING_COVERS_STEP) break;
        footstep(kit, moves, t, { ...event, wall: event.wall ? this.wallSide : 0 });
        break;
      case 'jump':
        jump(kit, moves, t, this.surface, event.fromSlide);
        break;
      case 'land':
        this.surface = event.surface;
        this.lastLanding = t;
        landing(kit, moves, t, event.surface, event.impact);
        break;
      case 'slideStart':
        slideStart(kit, moves, t, this.surface);
        break;
      case 'slideEnd':
        slideStop(kit, moves, t);
        break;
      case 'wallRunStart':
        this.wallSide = event.side;
        wallTouch(kit, moves, t, event.side);
        break;
      case 'wallJump':
        wallKick(kit, moves, t, event.side);
        break;
      case 'vault':
        vault(kit, moves, t, event.duration);
        break;
      case 'mantle':
        mantle(kit, moves, t, event.duration, event.quick);
        break;
      case 'zipStart':
        zipClip(kit, moves, t);
        break;
      case 'zipEnd':
        zipRelease(kit, moves, t);
        break;
    }
  }

  checkpoint(t: number): void {
    signals.checkpoint(this.kit, this.mixer.signals, t);
  }

  finish(t: number, isNewBest: boolean): void {
    this.endFinale(t);
    this.music.yieldToBells(t);
    this.finale = signals.finish(this.kit, this.mixer.signals, t, isNewBest);
  }

  fall(t: number): void {
    signals.fall(this.kit, this.mixer.signals, t);
  }

  respawn(t: number): void {
    // Restarting several times in a row replaces the swell instead of piling it up.
    this.respawnSwell?.release(t, 0.02);
    this.respawnSwell = signals.respawn(this.kit, this.mixer.signals, t);
  }

  uiClick(t: number): void {
    signals.uiClick(this.kit, this.mixer.ui, t);
  }

  uiHover(t: number): void {
    signals.uiHover(this.kit, this.mixer.ui, t);
  }

  /** A new run cuts the bells of the last one short. */
  private endFinale(t: number): void {
    for (const voice of this.finale) voice.release(t, 0.16);
    this.finale.length = 0;
  }
}
