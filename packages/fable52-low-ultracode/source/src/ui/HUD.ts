import type { IHUD } from '../types';
import { TUNING } from '../config';
import { formatTime } from '../game/GameState';

function el(className: string, parent: HTMLElement, tag = 'div'): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  parent.appendChild(node);
  return node;
}

/** Minimal in-game overlay. Everything is pointer-events: none. */
export class HUD implements IHUD {
  private readonly root: HTMLElement;
  private readonly timer: HTMLElement;
  private readonly speedFill: HTMLElement;
  private readonly speedValue: HTMLElement;
  private readonly banner: HTMLElement;
  private readonly bannerName: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly wallRun: HTMLElement;
  private readonly wallRunFill: HTMLElement;
  private readonly flashEl: HTMLElement;

  private timerText = '';
  private speedShown = -1;
  private hintText: string | null = null;
  private wallShown = -1;
  private bannerTimeout = 0;
  private flashTimeout = 0;

  constructor(root: HTMLElement) {
    this.root = el('hud', root);
    this.root.setAttribute('aria-hidden', 'true');

    const cross = el('hud-crosshair', this.root);
    el('hud-crosshair-dot', cross);
    el('hud-crosshair-tick tick-l', cross);
    el('hud-crosshair-tick tick-r', cross);
    el('hud-crosshair-tick tick-b', cross);

    this.timer = el('hud-timer', this.root);
    this.timer.textContent = formatTime(0);

    const speed = el('hud-speed', this.root);
    const speedRow = el('hud-speed-row', speed);
    this.speedValue = el('hud-speed-value', speedRow, 'span');
    this.speedValue.textContent = '0.0';
    el('hud-speed-unit', speedRow, 'span').textContent = 'M/S';
    const track = el('hud-speed-track', speed);
    this.speedFill = el('hud-speed-fill', track);
    // Marker showing where sprint top speed sits on the bar.
    const mark = el('hud-speed-mark', track);
    mark.style.left = `${(TUNING.sprintSpeed / TUNING.slideMaxSpeed) * 100}%`;

    this.banner = el('hud-banner', this.root);
    el('hud-banner-label', this.banner).textContent = 'CHECKPOINT';
    this.bannerName = el('hud-banner-name', this.banner);

    this.wallRun = el('hud-wallrun', this.root);
    this.wallRunFill = el('hud-wallrun-fill', this.wallRun);

    this.hint = el('hud-hint', this.root);
    this.flashEl = el('hud-flash', this.root);

    this.setVisible(false);
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('is-hidden', !visible);
  }

  setTimer(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.timerText) {
      this.timerText = text;
      this.timer.textContent = text;
    }
  }

  setSpeed(speed: number): void {
    const tenths = Math.round(speed * 10);
    if (tenths === this.speedShown) return;
    this.speedShown = tenths;
    this.speedValue.textContent = (tenths / 10).toFixed(1);
    const fraction = Math.min(1, Math.max(0, speed / TUNING.slideMaxSpeed));
    this.speedFill.style.transform = `scaleX(${fraction.toFixed(3)})`;
    this.speedFill.classList.toggle('is-fast', speed > TUNING.walkSpeed + 1);
  }

  showCheckpoint(name: string): void {
    this.bannerName.textContent = name;
    // Restart the CSS animation.
    this.banner.classList.remove('is-shown');
    void this.banner.offsetWidth;
    this.banner.classList.add('is-shown');
    window.clearTimeout(this.bannerTimeout);
    this.bannerTimeout = window.setTimeout(() => this.banner.classList.remove('is-shown'), 2600);
  }

  setHint(text: string | null): void {
    if (text === this.hintText) return;
    this.hintText = text;
    if (text) {
      this.hint.textContent = text;
      this.hint.classList.add('is-shown');
    } else {
      this.hint.classList.remove('is-shown');
    }
  }

  setWallRun(fraction: number | null): void {
    if (fraction === null) {
      if (this.wallShown !== -1) {
        this.wallShown = -1;
        this.wallRun.classList.remove('is-shown');
      }
      return;
    }
    const pct = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
    if (pct === this.wallShown) return;
    if (this.wallShown === -1) this.wallRun.classList.add('is-shown');
    this.wallShown = pct;
    this.wallRunFill.style.transform = `scaleX(${pct / 100})`;
    this.wallRun.classList.toggle('is-low', pct < 30);
  }

  flash(text: string): void {
    this.flashEl.textContent = text;
    this.flashEl.classList.remove('is-shown');
    void this.flashEl.offsetWidth;
    this.flashEl.classList.add('is-shown');
    window.clearTimeout(this.flashTimeout);
    this.flashTimeout = window.setTimeout(() => this.flashEl.classList.remove('is-shown'), 1000);
  }

  /** Clear transient elements (used when a run restarts). */
  clearTransient(): void {
    window.clearTimeout(this.bannerTimeout);
    window.clearTimeout(this.flashTimeout);
    this.banner.classList.remove('is-shown');
    this.flashEl.classList.remove('is-shown');
    this.setHint(null);
    this.setWallRun(null);
  }

  dispose(): void {
    window.clearTimeout(this.bannerTimeout);
    window.clearTimeout(this.flashTimeout);
    this.root.remove();
  }
}
