/**
 * The game's sound, all of it synthesised with the Web Audio API: there are no audio files.
 *
 * This class is the part that deals with the browser. It creates the audio context on a user
 * gesture, keeps the master volume in step with the settings, and passes player events, cues
 * and the per-frame update on to the SoundEngine, where the sounds themselves are made.
 *
 * Sound is never allowed to break the game. If Web Audio is missing, refuses to start or throws,
 * every method here quietly does nothing.
 */
import type { Settings } from '../core/Settings';
import type { PlayerEvent, PlayerState } from '../player/PlayerTypes';
import type { AudioCue } from './CueSounds';
import { NoiseBank } from './NoiseBank';
import { SoundEngine } from './SoundEngine';

export type { AudioCue } from './CueSounds';

/**
 * A context that has just been told to start stays "suspended" for a few milliseconds, with its
 * clock standing still, so a sound scheduled in that moment plays as soon as it runs. That is
 * wanted for the click that starts a run, but only briefly: if the browser never starts the
 * context, sounds must not queue up behind it.
 */
const RESUME_GRACE_MS = 500;
/** The rate most output devices run at. The noise is rendered for it before the first press. */
const LIKELY_SAMPLE_RATE = 48000;

function isInterfaceCue(cue: AudioCue): boolean {
  return cue === 'uiMove' || cue === 'uiSelect' || cue === 'uiBack';
}

export class AudioManager {
  private context: AudioContext | null = null;
  private engine: SoundEngine | null = null;
  /** Noise rendered ahead of the first press, see prepare(). */
  private preparedNoise: NoiseBank | null = null;
  /** Set when Web Audio is unavailable or has thrown; the game then runs silent. */
  private failure: unknown = null;
  private disposed = false;
  private resumeRequestedAt = -Infinity;
  private readonly unsubscribeSettings: () => void;
  private readonly listeners = new AbortController();

  constructor(private readonly settings: Settings) {
    this.unsubscribeSettings = settings.onChange((data, changed) => {
      if (changed !== 'masterVolume' && changed !== null) return;
      try {
        this.engine?.setMasterVolume(data.masterVolume);
      } catch (error) {
        this.fail(error);
      }
    });
    document.addEventListener('visibilitychange', this.handleVisibilityChange, { signal: this.listeners.signal });
  }

  /** Tools only: the live engine, for metering. Null until audio has been unlocked. */
  get debugEngine(): SoundEngine | null {
    return this.engine;
  }

  /** Tools only: what made the audio give up, or null if it has not. */
  get debugFailure(): unknown {
    return this.failure;
  }

  /**
   * Render the noise buffers ahead of time. They need no audio context, and they are the one slow
   * part of starting the sound that is the game's own: with them ready, the first press only has
   * to wait for the browser to open the audio device. Call once, behind the menu.
   */
  prepare(): void {
    if (this.disposed || this.failure !== null || this.context || this.preparedNoise) return;
    try {
      this.preparedNoise = new NoiseBank(LIKELY_SAMPLE_RATE);
    } catch {
      // No AudioBuffer outside a context here: unlock() will find out whether there is sound at all.
      this.preparedNoise = null;
    }
  }

  /** Create or resume the audio context. Call from a user gesture. */
  unlock(): void {
    if (this.disposed || this.failure !== null) return;
    try {
      if (!this.context) {
        if (typeof AudioContext === 'undefined') {
          this.fail(new Error('Web Audio is not available'));
          return;
        }
        this.context = new AudioContext({ latencyHint: 'interactive' });
        // A device at another rate gets a bank of its own, rendered now.
        const noise = this.preparedNoise?.sampleRate === this.context.sampleRate ? this.preparedNoise : undefined;
        this.preparedNoise = null;
        this.engine = new SoundEngine(this.context, noise ? { noise } : {});
        this.engine.setMasterVolume(this.settings.value.masterVolume, true);
      }
      if (this.context.state !== 'running') {
        this.resumeRequestedAt = performance.now();
        // Refused when the browser does not count this call as a gesture; the next one tries again.
        this.context.resume().catch(() => undefined);
      }
    } catch (error) {
      this.fail(error);
    }
  }

  onPlayerEvent(event: PlayerEvent, state: Readonly<PlayerState>): void {
    const engine = this.audibleEngine();
    if (!engine) return;
    try {
      engine.playerEvent(event, state);
    } catch (error) {
      this.fail(error);
    }
  }

  /** Continuous sounds (wind, slide, wall run, the bed). `active` is false in menus and while paused. */
  update(state: Readonly<PlayerState>, dt: number, active: boolean): void {
    const engine = this.audibleEngine();
    if (!engine) return;
    try {
      engine.update(state, dt, active);
    } catch (error) {
      this.fail(error);
    }
  }

  play(cue: AudioCue): void {
    // An interface tick always answers a click or a key press, and that gesture may start the
    // audio. It gives the menu its sounds before the first run has begun.
    if (isInterfaceCue(cue) && this.context?.state !== 'running' && navigator.userActivation?.isActive) {
      this.unlock();
    }
    const engine = this.audibleEngine();
    if (!engine) return;
    try {
      engine.cue(cue);
    } catch (error) {
      this.fail(error);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.unsubscribeSettings();
    this.listeners.abort();
    this.preparedNoise = null;
    this.release();
  }

  /** The engine, if a sound scheduled now would be heard when it should be. */
  private audibleEngine(): SoundEngine | null {
    const context = this.context;
    if (!context || !this.engine) return null;
    if (context.state === 'running') return this.engine;
    const starting = context.state === 'suspended' && performance.now() - this.resumeRequestedAt < RESUME_GRACE_MS;
    return starting ? this.engine : null;
  }

  private readonly handleVisibilityChange = (): void => {
    try {
      if (document.hidden) {
        // A hidden tab stops rendering frames, so update() will not be there to fade the layers out.
        this.engine?.silenceLayers();
      } else if (this.context && this.context.state !== 'running') {
        // Some browsers halt the audio of a tab they put in the background, and leave it halted.
        this.context.resume().catch(() => undefined);
      }
    } catch (error) {
      this.fail(error);
    }
  };

  /** Web Audio let the game down: let go of it and carry on in silence. */
  private fail(error: unknown): void {
    this.failure = error ?? new Error('audio failed');
    this.release();
  }

  private release(): void {
    const engine = this.engine;
    const context = this.context;
    this.engine = null;
    this.context = null;
    try {
      engine?.dispose();
    } catch {
      // Nodes of a context that is already gone; closing it below releases them anyway.
    }
    // Closing fails only if the context is already closed.
    context?.close().catch(() => undefined);
  }
}
