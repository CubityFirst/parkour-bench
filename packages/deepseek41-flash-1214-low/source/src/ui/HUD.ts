import type { Hint, SectionDef } from '../game/GameState';

export function formatTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const cs = Math.floor((safe * 100) % 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export class HUD {
  private readonly root: HTMLElement;
  private timeEl!: HTMLElement;
  private bestEl!: HTMLElement;
  private sectionEl!: HTMLElement;
  private cpEl!: HTMLElement;
  private hintEl!: HTMLElement;
  private hintKeysEl!: HTMLElement;
  private hintTextEl!: HTMLElement;
  private speedValueEl!: HTMLElement;
  private speedFillEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private toastKickerEl!: HTMLElement;
  private toastTitleEl!: HTMLElement;
  private toastSubEl!: HTMLElement;

  private lastTimeText = '';
  private lastHintKey = '__unset__';
  private lastSectionIndex = -1;
  private lastSpeed = -1;
  private toastTimer: number | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.root.innerHTML = `
      <div class="hud-shade" aria-hidden="true"></div>
      <header class="hud-top">
        <div class="hud-side hud-left">
          <div class="hud-brand"><span class="hud-brand-mark"></span>ROOFTOP FLOW<span class="hud-brand-tag">07</span></div>
          <div class="hud-label">CURRENT SECTION</div>
          <div class="hud-section" id="hud-section">01 · MOVEMENT TUTORIAL</div>
        </div>
        <div class="hud-timer-wrap">
          <div class="hud-label">RUN TIME</div>
          <div class="hud-time" id="hud-time">00:00.00</div>
          <div class="hud-cp" id="hud-cp">CP 0 / 5</div>
        </div>
        <div class="hud-side hud-right">
          <div class="hud-label">LOCAL BEST</div>
          <div class="hud-best" id="hud-best">—</div>
          <div class="hud-label hud-best-note">SAVED ON THIS DEVICE</div>
        </div>
      </header>

      <div class="hud-crosshair" aria-hidden="true">
        <span class="ch-dot"></span>
        <span class="ch-line ch-top"></span>
        <span class="ch-line ch-right"></span>
        <span class="ch-line ch-bottom"></span>
        <span class="ch-line ch-left"></span>
      </div>

      <div class="hud-hint" id="hud-hint">
        <span class="hud-hint-keys" id="hud-hint-keys"></span>
        <span class="hud-hint-text" id="hud-hint-text"></span>
      </div>

      <div class="hud-speed" aria-hidden="true">
        <div class="hud-speed-readout"><span class="hud-label">SPEED</span><strong id="hud-speed-value">0</strong><span class="hud-speed-unit">KM/H</span></div>
        <div class="hud-speed-bar"><i id="hud-speed-fill"></i></div>
      </div>

      <div class="hud-toast" id="hud-toast" role="status" aria-live="polite">
        <div class="hud-toast-accent"></div>
        <div class="hud-toast-body">
          <div class="hud-toast-kicker" id="hud-toast-kicker">CHECKPOINT</div>
          <div class="hud-toast-title" id="hud-toast-title">CHECKPOINT 01</div>
          <div class="hud-toast-sub" id="hud-toast-sub">SAVED · 00:00.00</div>
        </div>
      </div>
    `;

    this.timeEl = this.root.querySelector('#hud-time') as HTMLElement;
    this.bestEl = this.root.querySelector('#hud-best') as HTMLElement;
    this.sectionEl = this.root.querySelector('#hud-section') as HTMLElement;
    this.cpEl = this.root.querySelector('#hud-cp') as HTMLElement;
    this.hintEl = this.root.querySelector('#hud-hint') as HTMLElement;
    this.hintKeysEl = this.root.querySelector('#hud-hint-keys') as HTMLElement;
    this.hintTextEl = this.root.querySelector('#hud-hint-text') as HTMLElement;
    this.speedValueEl = this.root.querySelector('#hud-speed-value') as HTMLElement;
    this.speedFillEl = this.root.querySelector('#hud-speed-fill') as HTMLElement;
    this.toastEl = this.root.querySelector('#hud-toast') as HTMLElement;
    this.toastKickerEl = this.root.querySelector('#hud-toast-kicker') as HTMLElement;
    this.toastTitleEl = this.root.querySelector('#hud-toast-title') as HTMLElement;
    this.toastSubEl = this.root.querySelector('#hud-toast-sub') as HTMLElement;
  }

  show(): void {
    this.root.style.transition = '';
    this.root.style.opacity = '';
    this.root.classList.add('is-visible');
  }

  /**
   * Hide the HUD. `immediate` skips the fade (used when a full-screen finish
   * overlay appears on the same frame so no HUD text ghosts through the shade).
   */
  hide(immediate = false): void {
    if (immediate) {
      this.root.classList.remove('is-visible');
      this.root.style.transition = 'none';
      this.root.style.opacity = '0';
    } else {
      this.root.style.transition = '';
      this.root.style.opacity = '';
      this.root.classList.remove('is-visible');
    }
    this.hintEl.classList.remove('is-shown');
  }

  /** Clear cached strings so a fresh run redraws everything. */
  reset(): void {
    this.lastTimeText = '';
    this.lastHintKey = '__unset__';
    this.lastSectionIndex = -1;
    this.lastSpeed = -1;
    this.setTime(0);
    this.setHint(null);
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.toastEl.classList.remove('is-shown');
  }

  setTime(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.lastTimeText) {
      this.lastTimeText = text;
      this.timeEl.textContent = text;
    }
  }

  setBest(seconds: number | null): void {
    this.bestEl.textContent = seconds === null ? '—' : formatTime(seconds);
  }

  setSection(section: SectionDef): void {
    if (section.index === this.lastSectionIndex) return;
    this.lastSectionIndex = section.index;
    this.sectionEl.textContent = section.label;
    // Small tick animation on section change.
    this.sectionEl.classList.remove('is-ticking');
    void this.sectionEl.offsetWidth;
    this.sectionEl.classList.add('is-ticking');
  }

  setCheckpointProgress(current: number, total: number): void {
    this.cpEl.textContent = `CP ${current} / ${total}`;
  }

  setSpeed(kmh: number): void {
    if (kmh === this.lastSpeed) return;
    this.lastSpeed = kmh;
    this.speedValueEl.textContent = String(kmh);
    const pct = Math.max(0, Math.min(100, (kmh / 44) * 100));
    this.speedFillEl.style.transform = `scaleX(${(pct / 100).toFixed(3)})`;
  }

  setHint(hint: Hint | null): void {
    const key = hint ? `${hint.keys}|${hint.text}` : '__none__';
    if (key === this.lastHintKey) return;
    this.lastHintKey = key;

    if (!hint) {
      this.hintEl.classList.remove('is-shown');
      return;
    }

    const tokens = hint.keys.trim().split(/\s+/);
    const keysHtml = tokens
      .map((token) => (token === '/' ? '<span class="hud-key-sep">/</span>' : `<kbd class="hud-key">${token}</kbd>`))
      .join('');
    this.hintKeysEl.innerHTML = keysHtml;
    this.hintTextEl.textContent = hint.text;
    this.hintEl.classList.remove('is-shown');
    void this.hintEl.offsetWidth;
    this.hintEl.classList.add('is-shown');
  }

  showCheckpointToast(index: number, label: string, section: string, time: number): void {
    this.toastKickerEl.textContent = 'CHECKPOINT REACHED';
    this.toastTitleEl.textContent = `${String(index).padStart(2, '0')} · ${label.toUpperCase()}`;
    this.toastSubEl.textContent = `${section.toUpperCase()} · ${formatTime(time)}`;
    this.showToast(2600);
  }

  showRespawnToast(label: string): void {
    this.toastKickerEl.textContent = 'RESPAWNED';
    this.toastTitleEl.textContent = label;
    this.toastSubEl.textContent = 'BACK ON THE ROOF · KEEP MOVING';
    this.showToast(1900);
  }

  showBestToast(bestTime: number): void {
    this.toastKickerEl.textContent = 'NEW LOCAL BEST';
    this.toastTitleEl.textContent = formatTime(bestTime);
    this.toastSubEl.textContent = 'SAVED ON THIS DEVICE';
    this.showToast(2400);
  }

  private showToast(duration: number): void {
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastEl.classList.remove('is-shown');
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('is-shown');
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('is-shown');
      this.toastTimer = null;
    }, duration);
  }
}
