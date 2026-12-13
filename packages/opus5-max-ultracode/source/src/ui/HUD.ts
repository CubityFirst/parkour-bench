/**
 * ROOFTOP FLOW - heads-up display.
 *
 * One static DOM tree, built once in the constructor. Every setter is called
 * once per rendered frame, so each one caches the last value it wrote and
 * returns early when nothing changed: a steady frame costs a handful of number
 * compares and zero DOM writes.
 */

import type { MoveState } from '../core/Types.ts';

/** Checkpoint banner lifetime, ms. Must match the `rf-banner` CSS animation. */
const BANNER_MS = 2000;
/** Respawn vignette lifetime, ms. Must match the `rf-flash` CSS animation. */
const FLASH_MS = 480;

const MARKUP = `
<div class="rf-hud__vignette" id="hud-vignette" aria-hidden="true"></div>

<div class="rf-crosshair" id="hud-crosshair" aria-hidden="true">
  <i class="rf-crosshair__tick rf-crosshair__tick--up"></i>
  <i class="rf-crosshair__tick rf-crosshair__tick--right"></i>
  <i class="rf-crosshair__tick rf-crosshair__tick--down"></i>
  <i class="rf-crosshair__tick rf-crosshair__tick--left"></i>
  <span class="rf-crosshair__dot"></span>
</div>

<div class="rf-timer" id="hud-timer"><span class="rf-timer__main">0:00</span><span class="rf-timer__ms">.000</span></div>

<div class="rf-stats" id="hud-stats"><span class="rf-stats__label">FPS</span><span class="rf-stats__value">0</span></div>

<div class="rf-banner" id="hud-checkpoint" role="status" aria-live="polite">
  <div class="rf-banner__index"></div>
  <div class="rf-banner__name"></div>
</div>

<div class="rf-readout">
  <div class="rf-speed" id="hud-speed"><span class="rf-speed__value">0</span><span class="rf-speed__unit">m/s</span></div>
  <div class="rf-state" id="hud-state" data-state="ground">Run</div>
</div>

<div class="rf-hint" id="hud-hint" role="status" aria-live="polite"><span class="rf-hint__inner"></span></div>

<div class="rf-progress" id="hud-progress" aria-hidden="true"><span class="rf-progress__fill"></span></div>
`;

/** Multi-character tokens that are always a key cap in a hint string. */
const MULTI_KEYS = new Set([
  'WASD',
  'SHIFT',
  'CTRL',
  'CONTROL',
  'ALT',
  'SPACE',
  'SPACEBAR',
  'ESC',
  'ESCAPE',
  'TAB',
  'ENTER',
  'MOUSE',
  'LMB',
  'RMB',
]);

/** Single letters that are a key cap only when the context says so. */
const SINGLE_KEYS = new Set(['W', 'A', 'S', 'D', 'E', 'R', 'F', 'Q', 'C', 'V', 'X', 'Z']);

const KEY_TOKEN = /[A-Z][A-Z0-9]*/g;

function query(root: ParentNode, selector: string): HTMLElement {
  const el = root.querySelector(selector);
  if (el === null) throw new Error('HUD: markup is missing ' + selector);
  return el as HTMLElement;
}

function pad2(n: number): string {
  return n < 10 ? '0' + n : '' + n;
}

function pad3(n: number): string {
  if (n < 10) return '00' + n;
  if (n < 100) return '0' + n;
  return '' + n;
}

function stateLabel(state: MoveState, sprinting: boolean): string {
  switch (state) {
    case 'air':
      return 'AIR';
    case 'slide':
      return 'SLIDE';
    case 'wallrun':
      return 'WALL RUN';
    case 'vault':
      return 'VAULT';
    case 'mantle':
      return 'MANTLE';
    case 'ground':
      return sprinting ? 'SPRINT' : 'RUN';
    default:
      return 'RUN';
  }
}

/**
 * A capital run inside a hint is a key cap when it is a known multi-letter key,
 * when it is glued to a `+` or `/` (as in "CTRL+C"), or when it is a single
 * known letter immediately followed by "to" ("E to vault", "hold W to run").
 * That last rule keeps prose words like a bare "A" out of the key boxes.
 */
function isKeyToken(token: string, text: string, start: number, end: number): boolean {
  if (MULTI_KEYS.has(token)) return true;
  if (token.length !== 1 || !SINGLE_KEYS.has(token)) return false;
  const before = start > 0 ? text.charAt(start - 1) : '';
  const after = end < text.length ? text.charAt(end) : '';
  if (before === '+' || before === '/' || after === '+' || after === '/') return true;
  return /^\s+to\b/i.test(text.slice(end));
}

function makeKbd(label: string): HTMLElement {
  const el = document.createElement('kbd');
  el.className = 'rf-kbd';
  el.textContent = label;
  return el;
}

export class HUD {
  private el: HTMLDivElement;
  private vignetteEl: HTMLElement;
  private timeMainEl: HTMLElement;
  private timeMsEl: HTMLElement;
  private speedEl: HTMLElement;
  private stateEl: HTMLElement;
  private bannerEl: HTMLElement;
  private bannerIndexEl: HTMLElement;
  private bannerNameEl: HTMLElement;
  private hintEl: HTMLElement;
  private hintInnerEl: HTMLElement;
  private statsEl: HTMLElement;
  private statsValueEl: HTMLElement;
  private progressFillEl: HTMLElement;

  private lastTimeMs = -1;
  private lastTimeSec = -1;
  private lastSpeed = -1;
  private lastState = '';
  private lastHint: string | null | undefined = undefined;
  private lastFps = -1;
  private lastProgress = -1;
  private statsShown = false;
  private shown = true;
  private bannerTimer = 0;
  private flashTimer = 0;

  constructor(root: HTMLElement) {
    const el = document.createElement('div');
    el.className = 'rf-hud';
    el.innerHTML = MARKUP;
    root.appendChild(el);

    this.el = el;
    this.vignetteEl = query(el, '#hud-vignette');
    this.timeMainEl = query(el, '.rf-timer__main');
    this.timeMsEl = query(el, '.rf-timer__ms');
    this.speedEl = query(el, '.rf-speed__value');
    this.stateEl = query(el, '#hud-state');
    this.bannerEl = query(el, '#hud-checkpoint');
    this.bannerIndexEl = query(el, '.rf-banner__index');
    this.bannerNameEl = query(el, '.rf-banner__name');
    this.hintEl = query(el, '#hud-hint');
    this.hintInnerEl = query(el, '.rf-hint__inner');
    this.statsEl = query(el, '#hud-stats');
    this.statsValueEl = query(el, '.rf-stats__value');
    this.progressFillEl = query(el, '.rf-progress__fill');

    this.stateEl.textContent = 'RUN';
    this.lastState = 'RUN';
  }

  setVisible(v: boolean): void {
    if (v === this.shown) return;
    this.shown = v;
    this.el.classList.toggle('is-hidden', !v);
  }

  /** Formats as M:SS.mmm; the minutes/seconds half only touches the DOM once a second. */
  setTime(seconds: number): void {
    const value = Number.isFinite(seconds) ? seconds : 0;
    const totalMs = value > 0 ? Math.floor(value * 1000) : 0;
    if (totalMs === this.lastTimeMs) return;
    this.lastTimeMs = totalMs;

    const ms = totalMs % 1000;
    const totalSec = (totalMs - ms) / 1000;
    if (totalSec !== this.lastTimeSec) {
      this.lastTimeSec = totalSec;
      const sec = totalSec % 60;
      const min = (totalSec - sec) / 60;
      this.timeMainEl.textContent = min + ':' + pad2(sec);
    }
    this.timeMsEl.textContent = '.' + pad3(ms);
  }

  setSpeed(mps: number): void {
    const v = Number.isFinite(mps) ? Math.max(0, Math.round(mps)) : 0;
    if (v === this.lastSpeed) return;
    this.lastSpeed = v;
    this.speedEl.textContent = '' + v;
  }

  setState(state: MoveState, sprinting: boolean): void {
    const label = stateLabel(state, sprinting);
    if (label === this.lastState) return;
    this.lastState = label;
    this.stateEl.textContent = label;
    this.stateEl.dataset.state = state === 'ground' && sprinting ? 'sprint' : state;
  }

  /** Checkpoint banner, auto-hides after ~2 s. */
  showCheckpoint(name: string, index: number, total: number): void {
    this.bannerIndexEl.textContent = 'CHECKPOINT ' + index + ' / ' + total;
    this.bannerNameEl.textContent = name;

    // Restart the CSS animation from the top even when it is already running:
    // drop the class, force a reflow so the removal is committed, re-add it.
    this.bannerEl.classList.remove('is-active');
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('is-active');

    if (this.bannerTimer !== 0) window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => {
      this.bannerTimer = 0;
      this.bannerEl.classList.remove('is-active');
    }, BANNER_MS);
  }

  /** Contextual hint, or null to clear. Re-renders only when the text changes. */
  showHint(text: string | null): void {
    if (text === this.lastHint) return;
    this.lastHint = text;

    if (text === null || text.length === 0) {
      this.hintEl.classList.remove('is-active');
      return;
    }
    this.renderHint(text);
    this.hintEl.classList.add('is-active');
  }

  setStats(fps: number, visible: boolean): void {
    if (visible !== this.statsShown) {
      this.statsShown = visible;
      this.statsEl.classList.toggle('is-active', visible);
    }
    if (!visible) return;
    const v = Number.isFinite(fps) ? Math.max(0, Math.round(fps)) : 0;
    if (v === this.lastFps) return;
    this.lastFps = v;
    this.statsValueEl.textContent = '' + v;
  }

  /** Red vignette flash on respawn. */
  flashRespawn(): void {
    this.vignetteEl.classList.remove('is-active');
    void this.vignetteEl.offsetWidth;
    this.vignetteEl.classList.add('is-active');

    if (this.flashTimer !== 0) window.clearTimeout(this.flashTimer);
    this.flashTimer = window.setTimeout(() => {
      this.flashTimer = 0;
      this.vignetteEl.classList.remove('is-active');
    }, FLASH_MS);
  }

  /** Progress 0..1 along the route. */
  setProgress(p: number): void {
    const clamped = Number.isFinite(p) ? (p < 0 ? 0 : p > 1 ? 1 : p) : 0;
    const q = Math.round(clamped * 1000) / 1000;
    if (q === this.lastProgress) return;
    this.lastProgress = q;
    this.progressFillEl.style.transform = 'scaleX(' + q + ')';
  }

  dispose(): void {
    if (this.bannerTimer !== 0) {
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = 0;
    }
    if (this.flashTimer !== 0) {
      window.clearTimeout(this.flashTimer);
      this.flashTimer = 0;
    }
    this.el.remove();
  }

  /** Rebuilds the hint line, boxing key names in <kbd>. Never parses HTML. */
  private renderHint(text: string): void {
    const frag = document.createDocumentFragment();
    let cursor = 0;

    KEY_TOKEN.lastIndex = 0;
    let match = KEY_TOKEN.exec(text);
    while (match !== null) {
      const token = match[0];
      const start = match.index;
      const end = start + token.length;
      if (isKeyToken(token, text, start, end)) {
        if (start > cursor) frag.appendChild(document.createTextNode(text.slice(cursor, start)));
        if (token === 'WASD') {
          frag.appendChild(makeKbd('W'));
          frag.appendChild(makeKbd('A'));
          frag.appendChild(makeKbd('S'));
          frag.appendChild(makeKbd('D'));
        } else {
          frag.appendChild(makeKbd(token));
        }
        cursor = end;
      }
      match = KEY_TOKEN.exec(text);
    }
    if (cursor < text.length) frag.appendChild(document.createTextNode(text.slice(cursor)));

    this.hintInnerEl.textContent = '';
    this.hintInnerEl.appendChild(frag);
  }
}
