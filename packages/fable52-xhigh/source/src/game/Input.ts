import { emptyInput } from '../player/PlayerState';
import type { InputFrame } from '../player/PlayerState';

type KeyAction = 'restart' | 'pause';

const GAME_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'KeyC',
  'KeyE',
  'KeyR',
]);

/**
 * Keyboard, mouse and pointer lock. Raw device state is turned into one
 * InputFrame per physics step. Presses are queued so that a tap between two
 * steps is never lost and never counted twice.
 */
export class Input {
  /** Gameplay input is only read while this is true. */
  enabled = false;
  onLook: (dx: number, dy: number) => void = () => {};
  onAction: (action: KeyAction) => void = () => {};
  onLockChange: (locked: boolean) => void = () => {};

  private readonly keys = new Set<string>();
  private readonly frame: InputFrame = emptyInput();
  private jumpQueued = false;
  private slideQueued = false;
  private vaultQueued = false;
  private target: HTMLElement | null = null;

  get locked(): boolean {
    return this.target !== null && document.pointerLockElement === this.target;
  }

  attach(target: HTMLElement): void {
    this.target = target;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('contextmenu', this.onContextMenu);
  }

  detach(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('contextmenu', this.onContextMenu);
    this.target = null;
  }

  /**
   * Asks the browser to capture the mouse. Resolves to whether it worked.
   * Browsers refuse for about a second after the player presses Esc, so a
   * refusal is normal and the caller just lets the player click again.
   */
  async requestLock(): Promise<boolean> {
    const el = this.target;
    if (!el) return false;
    if (this.locked) return true;
    type LockFn = (options?: { unadjustedMovement?: boolean }) => Promise<void> | void;
    const request = el.requestPointerLock as LockFn;
    try {
      // Raw mouse input where supported: no OS pointer acceleration.
      await request.call(el, { unadjustedMovement: true });
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== 'NotSupportedError') return false;
      try {
        await request.call(el);
      } catch {
        return false;
      }
    }
    if (this.locked) return true;
    // Older browsers return nothing from the request and report through events.
    return new Promise<boolean>((resolve) => {
      const finish = (ok: boolean): void => {
        document.removeEventListener('pointerlockchange', onChange);
        document.removeEventListener('pointerlockerror', onError);
        window.clearTimeout(timer);
        resolve(ok);
      };
      const onChange = (): void => finish(this.locked);
      const onError = (): void => finish(false);
      const timer = window.setTimeout(() => finish(this.locked), 1200);
      document.addEventListener('pointerlockchange', onChange);
      document.addEventListener('pointerlockerror', onError);
    });
  }

  exitLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Drops every held key. Used when the game loses focus or pauses. */
  clear(): void {
    this.keys.clear();
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
  }

  /** True when any movement or action key is down. Used to start the run clock. */
  anyMovement(): boolean {
    if (!this.enabled) return false;
    const k = this.keys;
    return (
      k.has('KeyW') || k.has('KeyA') || k.has('KeyS') || k.has('KeyD') ||
      k.has('ArrowUp') || k.has('ArrowDown') || k.has('ArrowLeft') || k.has('ArrowRight') ||
      k.has('Space')
    );
  }

  /** Builds the input for one physics step and consumes queued presses. */
  sample(): InputFrame {
    const f = this.frame;
    if (!this.enabled) {
      f.moveX = 0;
      f.moveZ = 0;
      f.sprint = false;
      f.jump = false;
      f.slide = false;
      f.jumpPressed = false;
      f.slidePressed = false;
      f.vaultPressed = false;
      return f;
    }
    const k = this.keys;
    const right = k.has('KeyD') || k.has('ArrowRight') ? 1 : 0;
    const left = k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0;
    const fwd = k.has('KeyW') || k.has('ArrowUp') ? 1 : 0;
    const back = k.has('KeyS') || k.has('ArrowDown') ? 1 : 0;
    f.moveX = right - left;
    f.moveZ = fwd - back;
    f.sprint = k.has('ShiftLeft') || k.has('ShiftRight');
    f.jump = k.has('Space');
    f.slide = k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC');
    f.jumpPressed = this.jumpQueued;
    f.slidePressed = this.slideQueued;
    f.vaultPressed = this.vaultQueued;
    this.jumpQueued = false;
    this.slideQueued = false;
    this.vaultQueued = false;
    return f;
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (this.enabled) {
      // Stop the page scrolling on Space and the browser acting on Ctrl+S, Ctrl+D
      // and friends while the slide key is held. Function keys are left alone.
      if (GAME_KEYS.has(code) || (e.ctrlKey && !/^F\d+$/.test(code))) e.preventDefault();
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (!e.repeat) this.onAction('pause');
      return;
    }
    if (e.repeat) return;
    this.keys.add(code);
    if (!this.enabled) return;
    if (code === 'Space') this.jumpQueued = true;
    else if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') this.slideQueued = true;
    else if (code === 'KeyE') this.vaultQueued = true;
    else if (code === 'KeyR') this.onAction('restart');
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readonly onBlur = (): void => {
    this.clear();
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    if (!this.enabled || !this.locked) return;
    const dx = e.movementX;
    const dy = e.movementY;
    // Some browsers report one huge jump right after the lock is taken.
    if (Math.abs(dx) > 600 || Math.abs(dy) > 600) return;
    this.onLook(dx, dy);
  };

  private readonly onPointerLockChange = (): void => {
    this.onLockChange(this.locked);
  };

  private readonly onContextMenu = (e: Event): void => {
    if (this.enabled) e.preventDefault();
  };
}
