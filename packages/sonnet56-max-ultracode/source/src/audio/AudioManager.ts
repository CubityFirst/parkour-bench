/**
 * All sound, synthesised with the Web Audio API. This class owns the live AudioContext; the sound
 * design itself lives in SoundEngine. Every method is safe before unlock() and without Web Audio.
 */
import type { PlayerEvent } from '../game/events.ts';
import { DEFAULT_SETTINGS, type Settings } from '../game/Settings.ts';
import type { MoveState } from '../player/PlayerController.ts';
import { SoundEngine } from './engine.ts';

export interface AudioFrame {
  /** Horizontal speed in m/s (top speed is about 10.5; a zipline reaches 19). */
  speed: number;
  /** Downward speed in m/s (positive while falling). */
  fallSpeed: number;
  state: MoveState;
  /** True while a menu is open: fade out movement loops. */
  paused: boolean;
}

/** Scheduling margin so envelopes never start in the past. */
const LEAD = 0.005;

export class AudioManager {
  private context: AudioContext | null = null;
  private engine: SoundEngine | null = null;
  private master = DEFAULT_SETTINGS.masterVolume;
  private music = DEFAULT_SETTINGS.musicVolume;
  private readonly abort = new AbortController();
  /** Disposed, or the browser refused to give us audio. */
  private closed = false;
  private warned = false;

  /** Create or resume the audio context. Must be called from a user gesture. */
  unlock(): void {
    if (this.closed) return;
    try {
      if (!this.context) this.create();
      const context = this.context;
      if (context && context.state !== 'running' && context.state !== 'closed' && !document.hidden) {
        context.resume().catch(() => {});
      }
    } catch (error) {
      console.warn('Audio is unavailable', error);
      this.teardown();
      this.closed = true;
    }
  }

  applySettings(settings: Settings): void {
    this.master = settings.masterVolume;
    this.music = settings.musicVolume;
    if (this.engine && this.context) this.engine.setVolumes(this.master, this.music, this.context.currentTime);
  }

  handleEvent(event: PlayerEvent): void {
    this.play(LEAD, (engine, at) => engine.handle(event, at));
  }

  update(_dt: number, frame: AudioFrame): void {
    this.play(0, (engine, at) => engine.update(frame, at));
  }

  ui(kind: 'hover' | 'click'): void {
    this.play(LEAD, (engine, at) => engine.ui(kind, at));
  }

  dispose(): void {
    this.closed = true;
    this.abort.abort();
    this.teardown();
  }

  /** Run against the engine when audio is live. A sound must never be able to stop the game loop. */
  private play(lead: number, action: (engine: SoundEngine, at: number) => void): void {
    const context = this.context;
    const engine = this.engine;
    if (!engine || context?.state !== 'running') return;
    try {
      action(engine, context.currentTime + lead);
    } catch (error) {
      if (!this.warned) console.warn('Audio glitch (further ones are silent)', error);
      this.warned = true;
    }
  }

  private create(): void {
    const Context = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return;
    const context = new Context({ latencyHint: 'interactive' });
    this.context = context;
    this.engine = new SoundEngine(context, { master: this.master, musicVolume: this.music });
    // Frames stop in a hidden tab, which would leave loops stuck on; silence everything instead.
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) context.suspend().catch(() => {});
        else context.resume().catch(() => {});
      },
      { signal: this.abort.signal },
    );
  }

  private teardown(): void {
    try {
      this.engine?.dispose();
      this.context?.close().catch(() => {});
    } catch {
      /* the context may already be closed */
    }
    this.engine = null;
    this.context = null;
  }
}
