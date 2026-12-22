import type { PlayerEvent } from '../player/PlayerController';
import { createSoundBuffers, SAMPLE_RATE, type SoundBuffers } from './buffers';
import { Soundscape, type AudioFrame } from './Soundscape';

export type { AudioFrame } from './Soundscape';

/** Sounds are scheduled this far ahead, so their attack is never cut by the audio thread. */
const LOOK_AHEAD = 0.004;
/** How long after unlock() sounds may be queued although the context is still starting up. */
const START_GRACE = 0.6;

/**
 * Owns the audio context and its life cycle: created with the first user gesture, silent while the
 * tab is hidden, and gone without a trace if the browser has no Web Audio or anything in it fails.
 * Sound is never worth an exception in the game loop, so every call here is safe at any time.
 */
export class AudioManager {
  private context: AudioContext | null = null;
  private soundscape: Soundscape | null = null;
  private buffers: SoundBuffers | null = null;
  private unavailable = false;
  private volume = 0.7;
  private startDeadline = 0;
  private hideTimer = 0;

  /** Renders the raw material of all sounds, so that the first click does not have to wait for it. */
  prepare(): void {
    if (this.unavailable || this.buffers) return;
    try {
      this.buffers = createSoundBuffers();
    } catch (error) {
      this.fail(error);
    }
  }

  /** Must be called from a user gesture at least once. */
  unlock(): void {
    if (this.unavailable) return;
    try {
      if (!this.context) this.open();
      this.wake();
    } catch (error) {
      this.fail(error);
    }
  }

  setVolume(volume: number): void {
    this.volume = volume;
    this.play((soundscape, t) => soundscape.mixer.setVolume(volume, t));
  }

  handleEvent(event: PlayerEvent): void {
    this.play((soundscape, t) => soundscape.handleEvent(event, t));
  }

  /** Once per rendered frame. */
  update(dt: number, frame: AudioFrame): void {
    const { context, soundscape } = this;
    if (!context || !soundscape || context.state !== 'running') return;
    try {
      soundscape.update(dt, context.currentTime, frame);
    } catch (error) {
      this.fail(error);
    }
  }

  checkpoint(): void {
    this.play((soundscape, t) => soundscape.checkpoint(t));
  }

  finish(isNewBest: boolean): void {
    this.play((soundscape, t) => soundscape.finish(t, isNewBest));
  }

  fall(): void {
    this.play((soundscape, t) => soundscape.fall(t));
  }

  respawn(): void {
    this.play((soundscape, t) => soundscape.respawn(t));
  }

  uiClick(): void {
    this.play((soundscape, t) => soundscape.uiClick(t));
  }

  uiHover(): void {
    this.play((soundscape, t) => soundscape.uiHover(t));
  }

  dispose(): void {
    this.unavailable = true;
    this.close();
  }

  private open(): void {
    this.prepare();
    if (!this.buffers) return;
    this.context = new AudioContext({ latencyHint: 'interactive', sampleRate: SAMPLE_RATE });
    this.soundscape = new Soundscape(this.context, this.buffers);
    this.soundscape.mixer.setVolume(this.volume, this.context.currentTime, 0.25);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  /** Starts the context, or restarts it after the browser suspended it. */
  private wake(): void {
    const { context } = this;
    if (!context || context.state === 'running' || document.hidden) return;
    this.startDeadline = performance.now() + START_GRACE * 1000;
    // Rejected when the browser still wants a user gesture; the next click tries again.
    context.resume().catch(() => {});
  }

  /**
   * Runs `action` if it can be heard now. While the context is suspended its clock stands still, and
   * everything scheduled meanwhile would go off at once when it resumes.
   */
  private play(action: (soundscape: Soundscape, t: number) => void): void {
    const { context, soundscape } = this;
    if (!context || !soundscape) return;
    if (context.state !== 'running' && performance.now() > this.startDeadline) return;
    try {
      action(soundscape, context.currentTime + LOOK_AHEAD);
    } catch (error) {
      this.fail(error);
    }
  }

  /** The game loop stops in a hidden tab, so nobody would fade the wind: fade and suspend here. */
  private readonly onVisibilityChange = (): void => {
    const { context, soundscape } = this;
    if (!context || !soundscape) return;
    window.clearTimeout(this.hideTimer);
    if (document.hidden) {
      soundscape.mixer.setVolume(0, context.currentTime);
      this.hideTimer = window.setTimeout(() => void context.suspend().catch(() => {}), 200);
    } else {
      this.wake();
      soundscape.mixer.setVolume(this.volume, context.currentTime, 0.25);
    }
  };

  private fail(error: unknown): void {
    console.warn('Sound is switched off:', error);
    this.unavailable = true;
    this.close();
  }

  private close(): void {
    window.clearTimeout(this.hideTimer);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.context?.close().catch(() => {});
    this.context = null;
    this.soundscape = null;
  }
}
