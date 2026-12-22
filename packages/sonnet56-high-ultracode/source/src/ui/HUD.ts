import { formatTime } from '../game/GameState';

const BANNER_MS = 3200;
const FLASH_MS = 520;
/** Key names inside hint text that are drawn as keycaps. */
const KEY_NAMES = /\b(WASD|SHIFT|SPACE|CTRL|ESC|W|C|E|R)\b/;

const TEMPLATE = `
  <div class="hud-flash"></div>
  <div class="hud-panel hud-timer">
    <span class="hud-label">Time</span>
    <span class="hud-time">00:00.00</span>
  </div>
  <div class="hud-panel hud-progress">
    <span class="hud-label">Checkpoint</span>
    <span class="hud-count">0/0</span>
    <span class="hud-route" aria-hidden="true"></span>
  </div>
  <div class="hud-banner" role="status" aria-live="polite">
    <span class="hud-banner-title"></span>
    <span class="hud-banner-detail"></span>
  </div>
  <div class="hud-crosshair" aria-hidden="true"></div>
  <div class="hud-capture">
    <strong>Click to capture mouse</strong>
    <span>Esc pauses</span>
  </div>
  <div class="hud-hint"></div>
`;

/**
 * In-run overlay. It never takes pointer events, so clicks always reach the canvas.
 * Setters are safe to call every frame: the DOM is only written when a value changes.
 */
export class HUD {
  private readonly element = document.createElement('div');
  private readonly time: HTMLElement;
  private readonly count: HTMLElement;
  private readonly route: HTMLElement;
  private readonly banner: HTMLElement;
  private readonly bannerTitle: HTMLElement;
  private readonly bannerDetail: HTMLElement;
  private readonly hint: HTMLElement;
  private readonly capture: HTMLElement;
  private readonly wash: HTMLElement;

  private visible = false;
  private timeText = '';
  private checkpoint = '';
  private hintText: string | null = null;
  private bannerAnimation: Animation | null = null;
  private flashAnimation: Animation | null = null;

  constructor(root: HTMLElement) {
    this.element.className = 'hud';
    this.element.hidden = true;
    this.element.innerHTML = TEMPLATE;
    const find = (selector: string) => this.element.querySelector<HTMLElement>(selector)!;
    this.time = find('.hud-time');
    this.count = find('.hud-count');
    this.route = find('.hud-route');
    this.banner = find('.hud-banner');
    this.bannerTitle = find('.hud-banner-title');
    this.bannerDetail = find('.hud-banner-detail');
    this.hint = find('.hud-hint');
    this.capture = find('.hud-capture');
    this.wash = find('.hud-flash');
    root.appendChild(this.element);
    document.addEventListener('pointerlockchange', this.syncCapture);
    this.syncCapture();
  }

  show(visible: boolean): void {
    this.syncCapture();
    if (visible === this.visible) return;
    this.visible = visible;
    this.element.hidden = !visible;
    if (!visible) {
      this.bannerAnimation?.cancel();
      this.flashAnimation?.cancel();
    }
  }

  setTimer(seconds: number): void {
    const text = formatTime(seconds);
    if (text === this.timeText) return;
    this.timeText = text;
    this.time.textContent = text;
  }

  setCheckpoint(current: number, total: number): void {
    const key = `${current}/${total}`;
    if (key === this.checkpoint) return;
    this.checkpoint = key;
    this.count.textContent = key;
    while (this.route.childElementCount > total) this.route.lastElementChild!.remove();
    while (this.route.childElementCount < total) this.route.appendChild(document.createElement('i'));
    Array.from(this.route.children).forEach((stop, index) => stop.classList.toggle('done', index < current));
  }

  /** A short banner: a small heading over a large line. Replaces whatever is showing. */
  notify(title: string, detail?: string): void {
    this.bannerTitle.textContent = title;
    this.bannerDetail.textContent = detail ?? '';
    this.bannerAnimation?.cancel();
    this.bannerAnimation = this.banner.animate(
      [
        { opacity: 0, transform: 'translate(-50%, -8px)' },
        { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.07 },
        { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.84 },
        { opacity: 0, transform: 'translate(-50%, 0)' },
      ],
      { duration: BANNER_MS, easing: 'ease-out' },
    );
  }

  setHint(text: string | null): void {
    if (text === this.hintText) return;
    this.hintText = text;
    this.hint.classList.toggle('visible', text !== null);
    // Keep the old words while fading out.
    if (text === null) return;
    const parts = text.split(new RegExp(KEY_NAMES, 'g'));
    this.hint.replaceChildren(
      ...parts.map((part, index) => {
        if (index % 2 === 0) return document.createTextNode(part);
        const key = document.createElement('kbd');
        key.textContent = part;
        return key;
      }),
    );
  }

  /** Brief screen wash used on respawn. */
  flash(): void {
    this.flashAnimation?.cancel();
    this.flashAnimation = this.wash.animate([{ opacity: 0.92 }, { opacity: 0 }], {
      duration: FLASH_MS,
      easing: 'ease-in',
    });
  }

  dispose(): void {
    document.removeEventListener('pointerlockchange', this.syncCapture);
    this.bannerAnimation?.cancel();
    this.flashAnimation?.cancel();
    this.element.remove();
  }

  /** The browser can refuse pointer lock (for instance just after Esc), so say how to get it back. */
  private readonly syncCapture = (): void => {
    this.capture.classList.toggle('visible', !document.pointerLockElement);
  };
}
