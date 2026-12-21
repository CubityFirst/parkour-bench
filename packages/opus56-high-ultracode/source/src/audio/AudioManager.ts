import type { PlayerEvent, PlayerView } from '../player/PlayerState.ts';
import { SAMPLE_RATE } from './Dsp.ts';
import { SoundBank } from './SoundBank.ts';
import { Soundscape } from './Soundscape.ts';

/**
 * Owns the browser side of sound: autoplay rules, hidden tabs and missing support.
 * Every method is safe to call at any time; without a running context they do nothing.
 */
export class AudioManager {
  private readonly bank: SoundBank | null;
  private context: AudioContext | null = null;
  private soundscape: Soundscape | null = null;
  private volume = 1;
  private paused = false;
  private bakeTimer = 0;
  private disposed = false;

  constructor() {
    const supported = typeof AudioContext !== 'undefined' && typeof AudioBuffer !== 'undefined';
    this.bank = supported ? new SoundBank() : null;
    if (!supported) return;
    document.addEventListener('visibilitychange', this.followVisibility);
    this.bakeInBackground();
  }

  unlock(): void {
    if (!this.bank || this.disposed) return;
    if (!this.context) {
      try {
        // The baked impulse responses only load into a context with the same sample rate.
        this.context = new AudioContext({ latencyHint: 'interactive', sampleRate: SAMPLE_RATE });
      } catch {
        // No output device, or too many contexts: play on in silence.
        return;
      }
      this.buildWhenReady();
    }
    this.followVisibility();
  }

  setVolume(volume: number): void {
    this.volume = volume;
    this.soundscape?.setVolume(volume);
  }

  setPaused(on: boolean): void {
    this.paused = on;
    this.soundscape?.setPaused(on);
  }

  handle(event: PlayerEvent): void {
    this.soundscape?.handle(event);
  }

  update(dt: number, view: PlayerView): void {
    this.soundscape?.update(dt, view);
  }

  checkpoint(): void {
    this.soundscape?.checkpoint();
  }

  finish(): void {
    this.soundscape?.finish();
  }

  respawn(): void {
    this.soundscape?.respawn();
  }

  fall(): void {
    this.soundscape?.fall();
  }

  ui(kind: 'hover' | 'click'): void {
    this.soundscape?.ui(kind);
  }

  dispose(): void {
    this.disposed = true;
    window.clearTimeout(this.bakeTimer);
    document.removeEventListener('visibilitychange', this.followVisibility);
    this.context?.close().catch(() => {});
    this.context = null;
    this.soundscape = null;
  }

  /** Synthesis starts while the menu is showing, in slices short enough not to disturb a frame. */
  private readonly bakeInBackground = (): void => {
    if (!this.bank || this.disposed) return;
    this.bank.bake(4);
    if (this.bank.complete) this.buildWhenReady();
    else this.bakeTimer = window.setTimeout(this.bakeInBackground, 8);
  };

  private buildWhenReady(): void {
    if (!this.context || !this.bank?.complete || this.soundscape) return;
    this.soundscape = new Soundscape(this.context, this.bank);
    this.soundscape.setVolume(this.volume);
    this.soundscape.setPaused(this.paused);
  }

  /** A hidden tab goes quiet and stops using the processor. */
  private readonly followVisibility = (): void => {
    if (!this.context) return;
    const change = document.hidden ? this.context.suspend() : this.context.resume();
    // Refused without a user gesture; the next unlock() tries again.
    change.catch(() => {});
  };
}
