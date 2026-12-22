/**
 * In-run overlay: crosshair, clock, section, contextual hints, action prompt, checkpoint
 * notification, a small speed / flow meter and the white-out used for respawns.
 * Plain DOM, updated only when a value actually changes.
 */
import { formatTime } from '../core/math.ts';
import type { MovePrompt } from '../player/PlayerController.ts';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, parent?: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  parent?.appendChild(node);
  return node;
}

/** Turns "[E] vault" into text with key caps. */
export function renderKeyText(target: HTMLElement, text: string): void {
  target.textContent = '';
  const parts = text.split(/(\[[^\]]+\])/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('[') && part.endsWith(']')) {
      el('kbd', 'key', target, part.slice(1, -1));
    } else {
      target.appendChild(document.createTextNode(part));
    }
  }
}

const PROMPT_TEXT: Record<Exclude<MovePrompt, null>, string> = {
  vault: 'VAULT',
  climb: 'CLIMB',
  zip: 'RIDE THE LINE',
};

export class HUD {
  readonly root: HTMLElement;
  private readonly clock: HTMLElement;
  private readonly clockWrap: HTMLElement;
  private readonly best: HTMLElement;
  private readonly section: HTMLElement;
  private readonly sectionIndex: HTMLElement;
  private readonly pips: HTMLElement[] = [];
  private readonly hint: HTMLElement;
  private readonly hintText: HTMLElement;
  private readonly prompt: HTMLElement;
  private readonly promptText: HTMLElement;
  private readonly crosshair: HTMLElement;
  private readonly toast: HTMLElement;
  private readonly toastTitle: HTMLElement;
  private readonly toastTime: HTMLElement;
  private readonly toastDelta: HTMLElement;
  private readonly speed: HTMLElement;
  private readonly flowFill: HTMLElement;
  private readonly notice: HTMLElement;
  private readonly fadeEl: HTMLElement;

  private lastClock = '';
  private lastHint: string | null = null;
  private lastPrompt: MovePrompt = null;
  private lastSpeed = -1;
  private lastFlow = -1;
  private lastFade = -1;
  private toastTimer = 0;
  private noticeTimer = 0;

  constructor(parent: HTMLElement) {
    this.root = el('div', 'hud hidden', parent);
    this.root.setAttribute('aria-hidden', 'true');

    const top = el('div', 'hud-top', this.root);
    const left = el('div', 'hud-section', top);
    this.sectionIndex = el('span', 'hud-section-index', left, '01');
    this.section = el('span', 'hud-section-name', left, '');
    const pipRow = el('div', 'hud-pips', left);
    for (let i = 0; i < 6; i++) this.pips.push(el('i', 'pip', pipRow));

    this.clockWrap = el('div', 'hud-clock', top);
    this.clock = el('span', 'hud-clock-value', this.clockWrap, '0:00.00');
    this.best = el('div', 'hud-best', top, '');

    this.crosshair = el('div', 'crosshair', this.root);
    this.prompt = el('div', 'hud-prompt', this.root);
    el('kbd', 'key', this.prompt, 'E');
    this.promptText = el('span', '', this.prompt, '');

    this.toast = el('div', 'hud-toast', this.root);
    this.toastTitle = el('div', 'hud-toast-title', this.toast, 'CHECKPOINT');
    const row = el('div', 'hud-toast-row', this.toast);
    this.toastTime = el('span', 'hud-toast-time', row, '');
    this.toastDelta = el('span', 'hud-toast-delta', row, '');

    this.hint = el('div', 'hud-hint', this.root);
    this.hintText = el('div', 'hud-hint-text', this.hint);

    const meter = el('div', 'hud-meter', this.root);
    this.speed = el('span', 'hud-speed', meter, '0');
    el('span', 'hud-speed-unit', meter, 'km/h');
    const flow = el('div', 'hud-flow', meter);
    this.flowFill = el('i', '', flow);

    this.notice = el('div', 'hud-notice', this.root);
    this.fadeEl = el('div', 'fade', parent);
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  setTime(seconds: number, running: boolean): void {
    const text = formatTime(seconds);
    if (text !== this.lastClock) {
      this.lastClock = text;
      this.clock.textContent = text;
    }
    this.clockWrap.classList.toggle('waiting', !running);
  }

  setBest(time: number | null): void {
    this.best.textContent = time === null ? '' : `BEST  ${formatTime(time)}`;
  }

  /** `index` is 1-based. */
  setSection(index: number, name: string): void {
    this.sectionIndex.textContent = index.toString().padStart(2, '0');
    this.section.textContent = name;
    this.pips.forEach((p, i) => {
      p.classList.toggle('done', i < index - 1);
      p.classList.toggle('now', i === index - 1);
    });
  }

  setHint(text: string | null): void {
    if (text === this.lastHint) return;
    this.lastHint = text;
    if (text) renderKeyText(this.hintText, text);
    this.hint.classList.toggle('show', !!text);
  }

  setPrompt(prompt: MovePrompt): void {
    if (prompt === this.lastPrompt) return;
    this.lastPrompt = prompt;
    if (prompt) this.promptText.textContent = PROMPT_TEXT[prompt];
    this.prompt.classList.toggle('show', !!prompt);
    this.crosshair.classList.toggle('active', !!prompt);
  }

  /** `speed` in m/s, `flow` 0..1. */
  setSpeed(speed: number, flow: number): void {
    const kmh = Math.round(speed * 3.6);
    if (kmh !== this.lastSpeed) {
      this.lastSpeed = kmh;
      this.speed.textContent = kmh.toString();
    }
    const f = Math.round(flow * 100);
    if (f !== this.lastFlow) {
      this.lastFlow = f;
      this.flowFill.style.transform = `scaleX(${(f / 100).toFixed(2)})`;
      this.flowFill.classList.toggle('full', f >= 99);
    }
  }

  /** Checkpoint notification. `delta` is the difference to the best run, if there is one. */
  checkpoint(title: string, time: number, delta: number | null): void {
    this.toastTitle.textContent = title;
    this.toastTime.textContent = formatTime(time);
    if (delta === null) {
      this.toastDelta.textContent = '';
      this.toastDelta.className = 'hud-toast-delta';
    } else {
      const sign = delta <= 0 ? '−' : '+';
      this.toastDelta.textContent = `${sign}${Math.abs(delta).toFixed(2)}`;
      this.toastDelta.className = `hud-toast-delta ${delta <= 0 ? 'ahead' : 'behind'}`;
    }
    this.toast.classList.remove('show');
    // Restart the CSS animation.
    void this.toast.offsetWidth;
    this.toast.classList.add('show');
    this.toastTimer = 2.4;
  }

  /** Small one-line message (quality change, fallback controls). */
  showNotice(text: string, seconds = 4): void {
    this.notice.textContent = text;
    this.notice.classList.add('show');
    this.noticeTimer = seconds;
  }

  /** 0 = clear, 1 = fully white. */
  setFade(amount: number): void {
    const a = Math.round(amount * 100) / 100;
    if (a === this.lastFade) return;
    this.lastFade = a;
    this.fadeEl.style.opacity = a.toString();
  }

  update(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast.classList.remove('show');
    }
    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.notice.classList.remove('show');
    }
  }

  /** Clears everything transient (new run, back to menu). */
  reset(): void {
    this.setHint(null);
    this.setPrompt(null);
    this.toast.classList.remove('show');
    this.toastTimer = 0;
    this.setSpeed(0, 0);
  }
}
