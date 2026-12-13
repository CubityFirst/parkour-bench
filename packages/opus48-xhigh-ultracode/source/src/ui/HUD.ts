/* ============================================================================
   HUD — the minimal in-game overlay: crosshair, run timer, section label,
   speed, contextual hints, checkpoint toast and the respawn fade.
   ========================================================================== */

export function formatTime(seconds: number): { main: string; ms: string } {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds * 100) % 100);
  const main = `${m}:${s.toString().padStart(2, '0')}`;
  return { main, ms: `.${cs.toString().padStart(2, '0')}` };
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
}

export class HUD {
  readonly root = el('div', 'overlay hidden');
  private hud = el('div', 'hud');
  private crosshair = el('div', 'crosshair');
  private timerEl = el('div', 'timer');
  private stageEl = el('div', 'stage');
  private speedEl = el('div', 'speed');
  private hintEl = el('div', 'hint');
  private toastEl = el('div', 'toast');
  private vignette = el('div', 'vignette');
  private fade = el('div', 'fade');
  private toastTimer = 0;
  private hintTimer = 0;

  constructor(parent: HTMLElement) {
    this.root.id = 'hud';
    this.root.style.pointerEvents = 'none';
    this.root.classList.remove('overlay');

    this.hud.appendChild(this.crosshair);
    this.hud.appendChild(this.timerEl);
    this.hud.appendChild(this.stageEl);
    this.hud.appendChild(this.speedEl);
    this.hud.appendChild(this.hintEl);
    this.hud.appendChild(this.toastEl);

    this.root.appendChild(this.hud);
    parent.appendChild(this.vignette);
    parent.appendChild(this.root);
    parent.appendChild(this.fade);

    this.setTime(0);
    this.setSpeed(0);
    this.setStage('TUTORIAL');
    this.vignette.style.display = 'none';
  }

  show(): void {
    this.root.classList.remove('hidden');
    this.vignette.style.display = '';
  }

  hide(): void {
    this.root.classList.add('hidden');
    this.vignette.style.display = 'none';
  }

  setTime(seconds: number): void {
    const { main, ms } = formatTime(seconds);
    this.timerEl.innerHTML = `${main}<span class="ms">${ms}</span>`;
  }

  setStage(label: string): void {
    this.stageEl.textContent = label;
  }

  setSpeed(mps: number): void {
    const kmh = Math.round(mps * 3.6);
    this.speedEl.innerHTML = `<span class="num">${kmh}</span><span class="unit">KM/H</span>`;
  }

  setCrosshairActive(active: boolean): void {
    this.crosshair.classList.toggle('active', active);
  }

  showHint(html: string, autoHideSec = 0): void {
    this.hintEl.innerHTML = html;
    this.hintEl.classList.add('show');
    this.hintTimer = autoHideSec;
  }

  hideHint(): void {
    this.hintEl.classList.remove('show');
    this.hintTimer = 0;
  }

  showToast(label: string): void {
    this.toastEl.innerHTML = `<span class="dot"></span>${label}`;
    this.toastEl.classList.add('show');
    this.toastTimer = 2.0;
  }

  /** Flash to black and fade back (used on respawn). */
  flashFade(): void {
    this.fade.classList.add('show');
    // next frame, begin easing out
    requestAnimationFrame(() => {
      requestAnimationFrame(() => this.fade.classList.remove('show'));
    });
  }

  update(dt: number): void {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('show');
    }
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.hideHint();
    }
  }
}
