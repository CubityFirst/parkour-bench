import { MOVE, SLIDE } from '../config';
import { formatTime } from '../game/GameState';
import { el, formatDelta, keyCap } from './dom';

export interface HudFrame {
  time: number;
  /** m/s */
  speed: number;
  /** True while pressing E would vault something. */
  canVault: boolean;
}

interface Hint {
  keys: string[];
  text: string;
}

const NOTICE_SECONDS = 2.2;
/** Matches the .hud-hint transition: the old hint leaves before the next one. */
const HINT_SWAP_SECONDS = 0.16;
/** The bar is full at the fastest slide and turns red just under full sprint. */
const FULL_BAR_SPEED = SLIDE.boostMaxSpeed;
const FAST_SPEED = MOVE.sprintSpeed * 0.94;
const RUSH_START = MOVE.sprintSpeed * 0.9;
const RUSH_FULL = 16;
const RUSH_MAX_OPACITY = 0.3;

/**
 * In-run overlay: crosshair, clock, hints, checkpoint notice, respawn fade.
 * Every setter compares with the last value first, so a steady frame costs
 * nothing but the clock's text.
 */
export class HUD {
  private readonly clock = document.createTextNode('00:00.00');
  private readonly speedFill = el('i');
  private readonly speedBar = el('div', 'hud-speed', this.speedFill);
  private readonly crosshair = el('div', 'hud-cross');
  private readonly vaultPrompt = el('div', 'hud-vault', keyCap('E'), 'Vault');
  private readonly hintBox = el('div', 'hud-hint');
  private readonly noticeName = el('strong');
  private readonly noticeCount = el('span', 'hud-notice-count');
  private readonly noticeDelta = el('span', 'hud-notice-delta');
  private readonly notice = el('div', 'hud-notice', this.noticeCount, this.noticeName, this.noticeDelta);
  private readonly rush = el('div', 'hud-rush');
  private readonly fade = el('div', 'hud-fade');
  private readonly root: HTMLElement;

  private speed = 0;
  private shownSpeed = -1;
  private shownRush = -1;
  private shownFade = -1;
  private fast = false;
  private canVault = false;
  private noticeTimer = 0;
  private hint: Hint | null = null;
  /** Above zero while the previous hint is still fading out. */
  private hintSwapTimer = 0;

  constructor(parent: HTMLElement) {
    this.notice.setAttribute('role', 'status');
    this.speedBar.setAttribute('aria-hidden', 'true');
    this.root = el(
      'div', 'hud',
      this.rush, this.crosshair, this.vaultPrompt, this.hintBox, this.notice,
      el('div', 'hud-clock', el('span', 'hud-time', this.clock), this.speedBar),
      this.fade,
    );
    this.root.hidden = true;
    parent.append(this.root);
  }

  setVisible(visible: boolean): void {
    this.root.hidden = !visible;
    if (!visible) this.hideNotice();
  }

  /** 0 clear .. 1 fully white. */
  setFade(amount: number): void {
    if (amount === this.shownFade) return;
    this.shownFade = amount;
    this.fade.style.opacity = String(amount);
  }

  setHint(hint: { keys: string[]; text: string } | null): void {
    const wasShown = this.hint !== null;
    this.hint = hint;
    this.hintBox.classList.remove('is-on');
    if (wasShown) this.hintSwapTimer = HINT_SWAP_SECONDS;
    else if (this.hintSwapTimer <= 0) this.presentHint();
  }

  /** `delta` is seconds against the best run's split, negative when ahead. */
  showCheckpoint(name: string, index: number, total: number, delta: number | null): void {
    this.noticeName.textContent = name;
    this.noticeCount.textContent = `${index} / ${total}`;
    this.noticeDelta.hidden = delta === null;
    if (delta !== null) {
      this.noticeDelta.textContent = formatDelta(delta);
      this.noticeDelta.classList.toggle('is-ahead', delta < 0);
    }
    this.notice.classList.add('is-on');
    this.noticeTimer = NOTICE_SECONDS;
  }

  update(frame: HudFrame, dt: number): void {
    const time = formatTime(frame.time).padStart(8, '0');
    if (time !== this.clock.data) this.clock.data = time;

    // A little smoothing keeps the bar calm through steps and landings.
    this.speed += (frame.speed - this.speed) * (1 - Math.exp(-dt * 12));
    this.updateSpeed();

    if (frame.canVault !== this.canVault) {
      this.canVault = frame.canVault;
      this.crosshair.classList.toggle('is-active', frame.canVault);
      this.vaultPrompt.classList.toggle('is-on', frame.canVault);
    }

    // Timed here rather than with setTimeout, so both wait while paused.
    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.hideNotice();
    }
    if (this.hintSwapTimer > 0) {
      this.hintSwapTimer -= dt;
      if (this.hintSwapTimer <= 0) this.presentHint();
    }
  }

  dispose(): void {
    this.root.remove();
  }

  private updateSpeed(): void {
    const filled = Math.round(Math.min(1, this.speed / FULL_BAR_SPEED) * 200) / 200;
    if (filled !== this.shownSpeed) {
      this.shownSpeed = filled;
      this.speedFill.style.transform = `scaleX(${filled})`;
    }
    const fast = this.speed >= FAST_SPEED;
    if (fast !== this.fast) {
      this.fast = fast;
      this.speedBar.classList.toggle('is-fast', fast);
    }
    const amount = Math.min(1, Math.max(0, (this.speed - RUSH_START) / (RUSH_FULL - RUSH_START)));
    const rush = Math.round(amount * RUSH_MAX_OPACITY * 50) / 50;
    if (rush !== this.shownRush) {
      this.shownRush = rush;
      this.rush.style.opacity = String(rush);
    }
  }

  private presentHint(): void {
    if (!this.hint) return;
    const keys = el('span', 'keys', ...this.hint.keys.map(keyCap));
    this.hintBox.replaceChildren(keys, el('span', '', this.hint.text));
    this.hintBox.classList.add('is-on');
  }

  hideNotice(): void {
    this.noticeTimer = 0;
    this.notice.classList.remove('is-on');
  }
}
