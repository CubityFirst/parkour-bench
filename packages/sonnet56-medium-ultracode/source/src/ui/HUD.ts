/** In-game overlay: timer, hints, checkpoint notices, speed meter and respawn flash. */

/** Formats seconds as "m:ss.cc". */
export function formatTime(seconds: number): string {
  // The epsilon stops values such as 0.29 from truncating to 0.28.
  const cs = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds * 100 + 1e-6)) : 0;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(cs / 6000)}:${pad(Math.floor(cs / 100) % 60)}.${pad(cs % 100)}`;
}

/** Speed (m/s) at which the meter bar is full. */
const METER_MAX = 12;
/** How long the checkpoint notice stays up, in seconds of play. */
const TOAST_SECONDS = 2.2;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent: HTMLElement): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  parent.appendChild(node);
  return node;
}

export class HUD {
  private readonly container: HTMLDivElement;
  private readonly flash: HTMLDivElement;
  private readonly timer: HTMLDivElement;
  private readonly section: HTMLDivElement;
  private readonly sectionCount: HTMLSpanElement;
  private readonly sectionLabel: HTMLSpanElement;
  private readonly hint: HTMLDivElement;
  private readonly toast: HTMLDivElement;
  private readonly toastTitle: HTMLDivElement;
  private readonly toastLabel: HTMLDivElement;
  private readonly speedValue: HTMLSpanElement;
  private readonly speedBar: HTMLDivElement;

  // Cached values so per-frame calls do not touch the DOM needlessly.
  private timeText = '';
  private hintText: string | null = null;
  private speedText = '';
  private sectionKey = '';
  private toastLeft = 0;

  constructor(root: HTMLElement) {
    this.container = el('div', 'hud', root);
    this.container.hidden = true;

    el('div', 'hud-crosshair', this.container);
    this.timer = el('div', 'hud-timer', this.container);

    this.section = el('div', 'hud-section', this.container);
    this.sectionCount = el('span', 'hud-section-count', this.section);
    this.sectionLabel = el('span', 'hud-section-label', this.section);
    this.section.hidden = true;

    this.toast = el('div', 'hud-toast', this.container);
    this.toast.setAttribute('role', 'status');
    this.toastTitle = el('div', 'hud-toast-title', this.toast);
    this.toastLabel = el('div', 'hud-toast-label', this.toast);

    this.hint = el('div', 'hud-hint', this.container);
    this.hint.hidden = true;

    const speed = el('div', 'hud-speed', this.container);
    const readout = el('div', 'hud-speed-readout', speed);
    this.speedValue = el('span', 'hud-speed-value', readout);
    el('span', 'hud-speed-unit', readout).textContent = 'm/s';
    this.speedBar = el('div', 'hud-speed-bar', el('div', 'hud-speed-track', speed));

    // Outside the container so a respawn flash is independent of HUD visibility.
    this.flash = el('div', 'hud-flash', root);

    this.setTime(0);
    this.setSpeed(0);
  }

  show(): void {
    this.container.hidden = false;
  }

  hide(): void {
    this.container.hidden = true;
  }

  setTime(seconds: number): void {
    const text = formatTime(seconds);
    if (text === this.timeText) return;
    this.timeText = text;
    this.timer.textContent = text;
  }

  /** Text in square brackets is rendered as a key cap, e.g. "[Shift] sprint". */
  setHint(text: string | null): void {
    if (text === this.hintText) return;
    this.hintText = text;
    this.hint.textContent = '';
    this.hint.hidden = !text;
    if (!text) return;
    // With a capturing group, odd indices of the split are the key names.
    text.split(/\[([^\]]+)\]/).forEach((part, i) => {
      if (i % 2 === 1) el('kbd', 'keycap', this.hint).textContent = part;
      else if (part) this.hint.append(part);
    });
  }

  /** Brief notification. `index` is shown as given (1-based). */
  checkpoint(label: string, index: number, total: number): void {
    this.toastTitle.textContent = `Checkpoint ${index} / ${total}`;
    this.toastLabel.textContent = label;
    this.toast.classList.add('is-visible');
    this.toastLeft = TOAST_SECONDS;
  }

  /** Advance HUD timing. Only called while playing, so notices wait out a pause. */
  update(dt: number): void {
    if (this.toastLeft <= 0) return;
    this.toastLeft -= dt;
    if (this.toastLeft <= 0) this.toast.classList.remove('is-visible');
  }

  /** Forget notices and hints from the previous run. */
  reset(): void {
    this.toastLeft = 0;
    this.toast.classList.remove('is-visible');
    this.flash.getAnimations().forEach((a) => a.cancel());
    this.setHint(null);
  }

  /** Behind the pause menu only the timer, section and speed stay visible. */
  setPaused(paused: boolean): void {
    this.container.classList.toggle('is-paused', paused);
  }

  /** Persistent section indicator. `index` is shown as given (1-based). */
  setSection(index: number, total: number, label: string): void {
    const key = `${index}/${total}/${label}`;
    if (key === this.sectionKey) return;
    this.sectionKey = key;
    this.section.hidden = false;
    this.sectionCount.textContent = `${index}/${total}`;
    this.sectionLabel.textContent = label;
  }

  setSpeed(mps: number): void {
    const speed = Number.isFinite(mps) ? Math.max(0, mps) : 0;
    const text = speed.toFixed(1);
    if (text === this.speedText) return;
    this.speedText = text;
    this.speedValue.textContent = text;
    this.speedBar.style.transform = `scaleX(${Math.min(1, speed / METER_MAX).toFixed(3)})`;
  }

  /** Quick white flash that fades out, used on respawn. */
  fade(): void {
    this.flash.getAnimations().forEach((a) => a.cancel());
    this.flash.animate([{ opacity: 1 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], {
      duration: 450,
      easing: 'ease-out',
    });
  }

  dispose(): void {
    this.container.remove();
    this.flash.remove();
  }
}
