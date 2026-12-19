import { formatTime, type GameSettings, type GameSnapshot } from '../game/GameState';

export class HUD {
  private readonly root: HTMLDivElement;
  private readonly speedLines: HTMLDivElement;
  private readonly crosshair: HTMLDivElement;
  private readonly timerEl: HTMLDivElement;
  private readonly sectionEl: HTMLDivElement;
  private readonly pipsWrap: HTMLDivElement;
  private readonly pipEls: HTMLDivElement[] = [];
  private readonly speedValEl: HTMLSpanElement;
  private readonly speedFillEl: HTMLDivElement;
  private readonly toastEl: HTMLDivElement;
  private readonly hintEl: HTMLDivElement;
  private readonly clickResumeEl: HTMLDivElement;

  private lastPipCount = -1;
  private lastHint: string | null = null;
  private lastToast: string | null = null;

  constructor(container: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud-root';

    this.speedLines = document.createElement('div');
    this.speedLines.className = 'hud-speed-lines';

    this.crosshair = document.createElement('div');
    this.crosshair.className = 'hud-crosshair';

    const timerWrap = document.createElement('div');
    timerWrap.className = 'hud-timer-wrap';
    this.timerEl = document.createElement('div');
    this.timerEl.className = 'hud-timer';
    this.timerEl.textContent = '00:00.00';
    const timerBar = document.createElement('div');
    timerBar.className = 'hud-timer-bar';
    timerWrap.append(this.timerEl, timerBar);

    const sectionWrap = document.createElement('div');
    sectionWrap.className = 'hud-section-wrap';
    this.sectionEl = document.createElement('div');
    this.sectionEl.className = 'hud-section-label';
    this.sectionEl.textContent = '1 · Movement Tutorial';
    this.pipsWrap = document.createElement('div');
    this.pipsWrap.className = 'hud-cp-pips';
    sectionWrap.append(this.sectionEl, this.pipsWrap);

    const speedWrap = document.createElement('div');
    speedWrap.className = 'hud-speed-wrap';
    const speedRow = document.createElement('div');
    speedRow.className = 'hud-speed-row';
    this.speedValEl = document.createElement('span');
    this.speedValEl.className = 'hud-speed-val';
    this.speedValEl.textContent = '0.0';
    const speedUnit = document.createElement('span');
    speedUnit.className = 'hud-speed-unit';
    speedUnit.textContent = 'M/S';
    speedRow.append(this.speedValEl, speedUnit);
    const speedTrack = document.createElement('div');
    speedTrack.className = 'hud-speed-track';
    this.speedFillEl = document.createElement('div');
    this.speedFillEl.className = 'hud-speed-fill';
    speedTrack.append(this.speedFillEl);
    speedWrap.append(speedRow, speedTrack);

    const resetHint = document.createElement('div');
    resetHint.className = 'hud-reset-hint';
    resetHint.textContent = '[R] CHECKPOINT   ·   [ESC] PAUSE';

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'hud-toast';

    this.hintEl = document.createElement('div');
    this.hintEl.className = 'hud-context-hint';

    this.clickResumeEl = document.createElement('div');
    this.clickResumeEl.className = 'hud-click-resume';
    this.clickResumeEl.textContent = 'CLICK TO LOCK MOUSE';

    this.root.append(
      this.speedLines,
      this.crosshair,
      timerWrap,
      sectionWrap,
      speedWrap,
      resetHint,
      this.toastEl,
      this.hintEl,
      this.clickResumeEl
    );
    container.appendChild(this.root);
  }

  update(snap: GameSnapshot, settings: GameSettings): void {
    const show = snap.phase === 'playing';
    this.root.classList.toggle('visible', show);
    if (!show) return;

    this.timerEl.textContent = formatTime(snap.elapsedTime);
    this.sectionEl.textContent = snap.currentSection;

    if (this.lastPipCount !== snap.totalCheckpoints) {
      this.pipsWrap.innerHTML = '';
      this.pipEls.length = 0;
      for (let i = 1; i <= snap.totalCheckpoints; i++) {
        const pip = document.createElement('div');
        pip.className = 'hud-cp-pip';
        this.pipsWrap.appendChild(pip);
        this.pipEls.push(pip);
      }
      this.lastPipCount = snap.totalCheckpoints;
    }

    for (let i = 0; i < this.pipEls.length; i++) {
      this.pipEls[i].classList.toggle('active', i < snap.checkpointIndex);
    }

    this.speedValEl.textContent = snap.speed.toFixed(1);
    const pct = Math.max(0, Math.min(100, (snap.speed / 18.0) * 100));
    this.speedFillEl.style.width = `${pct.toFixed(1)}%`;

    // Subtle edge pulse when moving very fast
    const fastAmt =
      settings.reduceMotion ? 0 : Math.max(0, Math.min(1, (snap.speed - 11.2) / 9.0));
    this.speedLines.style.opacity = fastAmt.toFixed(2);

    const hasActionTarget = Boolean(
      snap.contextHint &&
        (snap.contextHint.includes('VAULT') ||
          snap.contextHint.includes('ZIPLINE') ||
          snap.contextHint.includes('WALL JUMP'))
    );
    this.crosshair.classList.toggle('action', hasActionTarget);

    if (snap.contextHint !== this.lastHint) {
      this.lastHint = snap.contextHint;
      this.hintEl.textContent = snap.contextHint ?? '';
      this.hintEl.classList.toggle('visible', Boolean(snap.contextHint));
    }

    if (snap.checkpointToast !== this.lastToast) {
      this.lastToast = snap.checkpointToast;
      this.toastEl.textContent = snap.checkpointToast ?? '';
      this.toastEl.classList.toggle('visible', Boolean(snap.checkpointToast));
    }

    this.clickResumeEl.classList.toggle('visible', !snap.pointerLocked);
  }

  dispose(): void {
    this.root.remove();
  }
}
