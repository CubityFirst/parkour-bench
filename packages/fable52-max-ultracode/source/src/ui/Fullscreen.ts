/**
 * Fullscreen for the whole page, with the keyboard captured while it lasts.
 *
 * Capturing the keyboard is what makes fullscreen worth offering: Escape then reaches the game
 * (to pause) instead of leaving fullscreen, and Ctrl+W can no longer close the tab in the middle
 * of a slide. Both APIs are optional and may be refused at any time, so every call is guarded and
 * the state shown to the player is only ever what the browser reports back.
 */

/** The Keyboard Lock API, which the standard DOM typings do not describe. */
interface KeyboardLock {
  lock?: (keyCodes?: string[]) => Promise<void>;
  unlock?: () => void;
}

function keyboardLock(): KeyboardLock | undefined {
  return (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;
}

export class FullscreenControl {
  /** False where the browser or the embedding page does not allow fullscreen at all. */
  readonly available: boolean;

  /**
   * True where fullscreen also keeps the browser's own shortcuts away from the game (Ctrl+W above all). Only
   * browsers with the Keyboard Lock API can do that; elsewhere fullscreen is a bigger picture and nothing more.
   */
  get capturesKeys(): boolean {
    return this.available && typeof keyboardLock()?.lock === 'function';
  }

  /**
   * @param onChange called whenever the real fullscreen state changes, and after a request that
   *                 was refused, so a control can go back to showing the truth.
   */
  constructor(private readonly onChange: () => void) {
    this.available =
      document.fullscreenEnabled === true && typeof document.documentElement.requestFullscreen === 'function';
    document.addEventListener('fullscreenchange', this.handleChange);
    document.addEventListener('fullscreenerror', this.handleRefusal);
  }

  /** True while the page really is in fullscreen. */
  get active(): boolean {
    return !!document.fullscreenElement;
  }

  /** Ask to enter or leave fullscreen. Must be called from a user gesture. */
  set(wanted: boolean): void {
    if (!this.available || wanted === this.active) {
      this.onChange();
      return;
    }
    try {
      const request: Promise<void> | undefined = wanted
        ? document.documentElement.requestFullscreen({ navigationUI: 'hide' })
        : document.exitFullscreen();
      // The change event reports success; only a refusal needs handling here.
      if (request && typeof request.then === 'function') request.then(undefined, this.handleRefusal);
    } catch {
      this.handleRefusal();
    }
  }

  dispose(): void {
    document.removeEventListener('fullscreenchange', this.handleChange);
    document.removeEventListener('fullscreenerror', this.handleRefusal);
    this.releaseKeyboard();
  }

  private readonly handleChange = (): void => {
    if (this.active) this.captureKeyboard();
    else this.releaseKeyboard();
    this.onChange();
  };

  private readonly handleRefusal = (): void => {
    this.onChange();
  };

  private captureKeyboard(): void {
    try {
      const pending = keyboardLock()?.lock?.();
      // Fullscreen works without the lock, so a refusal is not worth reporting.
      if (pending && typeof pending.then === 'function') pending.then(undefined, () => {});
    } catch {
      // Keyboard lock is missing or blocked here: fullscreen simply keeps the browser's own keys.
    }
  }

  private releaseKeyboard(): void {
    try {
      keyboardLock()?.unlock?.();
    } catch {
      // Nothing was locked, or the API is unavailable.
    }
  }
}
