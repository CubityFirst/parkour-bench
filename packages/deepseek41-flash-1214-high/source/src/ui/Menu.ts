import { Settings, TOTAL_CHECKPOINTS } from '../game/GameState';
import { formatTime } from '../utils/math';

export interface FinishResult {
  time: number;
  best: number;
  isNewBest: boolean;
  topSpeed: number;
  respawns: number;
  splits: Array<{ index: number; name: string; time: number }>;
}

export interface PauseInfo {
  time: number;
  chapterIndex: number;
  chapterName: string;
  checkpoints: number;
}

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onRestartRun: () => void;
  onQuit: () => void;
  onFinishRestart: () => void;
  onFinishMenu: () => void;
  onSensitivity: (value: number) => void;
  onReducedMotion: (reduced: boolean) => void;
  onUiClick: () => void;
  onUiBack: () => void;
}

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing UI element #${id}`);
  return node as T;
}

/** Owns the main menu, controls sheet, pause menu, finish screen and settings widgets. */
export class Menu {
  private readonly menuScreen = el<HTMLElement>('screen-menu');
  private readonly controlsScreen = el<HTMLElement>('screen-controls');
  private readonly pauseScreen = el<HTMLElement>('screen-pause');
  private readonly finishScreen = el<HTMLElement>('screen-finish');
  private readonly bootScreen = el<HTMLElement>('boot-screen');
  private readonly webglError = el<HTMLElement>('webgl-error');
  private readonly lockPrompt = el<HTMLElement>('lock-prompt');
  private readonly fade = el<HTMLElement>('fade-overlay');
  private readonly flash = el<HTMLElement>('fx-flash');

  private readonly menuBest = el<HTMLElement>('menu-best-time');
  private readonly finishTime = el<HTMLElement>('finish-time');
  private readonly finishBest = el<HTMLElement>('finish-best');
  private readonly finishSub = el<HTMLElement>('finish-sub');
  private readonly finishNewBest = el<HTMLElement>('finish-new-best');
  private readonly finishSplits = el<HTMLOListElement>('finish-splits');
  private readonly finishTopSpeed = el<HTMLElement>('finish-top-speed');
  private readonly finishRespawns = el<HTMLElement>('finish-respawns');
  private readonly finishBestNote = el<HTMLElement>('finish-best-note');

  private readonly pauseTime = el<HTMLElement>('pause-time');
  private readonly pauseChapter = el<HTMLElement>('pause-chapter');
  private readonly pauseCp = el<HTMLElement>('pause-cp');
  private readonly pauseFill = el<HTMLElement>('pause-progress-fill');

  private readonly sensInputs: HTMLInputElement[] = [];
  private readonly sensValues: HTMLOutputElement[] = [];
  private readonly motionButtons: HTMLButtonElement[] = [];

  private controlsReturn: 'menu' | 'pause' = 'menu';
  private lastFocus: HTMLElement | null = null;
  private fadeTimer: number | null = null;
  private finishTimer: number | null = null;

  constructor(
    private readonly settings: Settings,
    private readonly cb: MenuCallbacks,
  ) {
    this.sensInputs = Array.from(document.querySelectorAll<HTMLInputElement>('.js-sensitivity'));
    this.sensValues = Array.from(document.querySelectorAll<HTMLOutputElement>('.js-sensitivity-value'));
    this.motionButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.js-motion-btn'));

    this.bind();
    this.applySettings(settings);
    for (const input of this.sensInputs) input.value = String(settings.sensitivity);
    this.setBest(null);
  }

  private bind(): void {
    const click = (fn: () => void, sound: 'click' | 'back' = 'click'): void => {
      if (sound === 'click') this.cb.onUiClick();
      else this.cb.onUiBack();
      fn();
    };

    el<HTMLButtonElement>('btn-start').addEventListener('click', () => click(this.cb.onStart));
    el<HTMLButtonElement>('btn-controls').addEventListener('click', () =>
      click(() => this.openControls('menu'), 'click'),
    );
    el<HTMLButtonElement>('btn-controls-close').addEventListener('click', () =>
      click(() => this.closeControls(), 'back'),
    );
    el<HTMLButtonElement>('btn-controls-ok').addEventListener('click', () =>
      click(() => this.closeControls(), 'back'),
    );
    el<HTMLButtonElement>('btn-resume').addEventListener('click', () => click(this.cb.onResume));
    el<HTMLButtonElement>('btn-pause-checkpoint').addEventListener('click', () => click(this.cb.onRestartCheckpoint));
    el<HTMLButtonElement>('btn-pause-restart').addEventListener('click', () => click(this.cb.onRestartRun));
    el<HTMLButtonElement>('btn-pause-controls').addEventListener('click', () =>
      click(() => this.openControls('pause'), 'click'),
    );
    el<HTMLButtonElement>('btn-pause-quit').addEventListener('click', () => click(this.cb.onQuit, 'back'));
    el<HTMLButtonElement>('btn-finish-restart').addEventListener('click', () => click(this.cb.onFinishRestart));
    el<HTMLButtonElement>('btn-finish-menu').addEventListener('click', () => click(this.cb.onFinishMenu, 'back'));

    // Clicking the dimmed backdrop closes the controls sheet.
    this.controlsScreen.addEventListener('click', (e) => {
      if (e.target === this.controlsScreen) {
        this.cb.onUiBack();
        this.closeControls();
      }
    });

    for (const input of this.sensInputs) {
      input.addEventListener('input', () => {
        const value = Number.parseFloat(input.value);
        if (!Number.isFinite(value)) return;
        this.syncSensitivityUI(value);
        this.cb.onSensitivity(value);
      });
    }

    for (const btn of this.motionButtons) {
      btn.addEventListener('click', () => {
        const motion = btn.dataset.motion;
        const reduced = motion === 'reduced';
        this.syncMotionUI(reduced);
        this.cb.onUiClick();
        this.cb.onReducedMotion(reduced);
      });
    }
  }

  private syncSensitivityUI(value: number): void {
    this.settings.sensitivity = value;
    for (const input of this.sensInputs) {
      if (Number.parseFloat(input.value) !== value) input.value = String(value);
    }
    for (const out of this.sensValues) out.textContent = `${value.toFixed(2)}×`;
  }

  private syncMotionUI(reduced: boolean): void {
    this.settings.reducedMotion = reduced;
    for (const btn of this.motionButtons) {
      const active = (btn.dataset.motion === 'reduced') === reduced;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  applySettings(settings: Settings): void {
    this.syncSensitivityUI(settings.sensitivity);
    this.syncMotionUI(settings.reducedMotion);
  }

  setBest(best: number | null): void {
    this.menuBest.textContent = best === null ? '--:--.--' : formatTime(best);
  }

  /* ------------------------------- Screens ------------------------------- */

  showBoot(): void {
    this.bootScreen.classList.remove('is-hidden');
  }

  hideBoot(): void {
    this.bootScreen.classList.add('is-leaving');
    window.setTimeout(() => {
      this.bootScreen.classList.add('is-hidden');
      this.bootScreen.classList.remove('is-leaving');
    }, 520);
  }

  showWebglError(message: string): void {
    this.webglError.classList.remove('is-hidden');
    this.bootScreen.classList.add('is-hidden');
    const panel = this.webglError.querySelector('p');
    if (panel) panel.textContent = message;
  }

  showMenu(): void {
    this.menuScreen.classList.remove('is-hidden', 'is-leaving');
    this.pauseScreen.classList.add('is-hidden');
    this.finishScreen.classList.add('is-hidden');
    this.controlsScreen.classList.add('is-hidden');
  }

  hideMenu(): void {
    this.menuScreen.classList.add('is-hidden');
  }

  showPause(info: PauseInfo): void {
    this.pauseTime.textContent = formatTime(info.time);
    this.pauseChapter.textContent = `SECTOR ${String(info.chapterIndex).padStart(2, '0')} / 06 — ${info.chapterName}`;
    this.pauseCp.textContent = `CHECKPOINT ${info.checkpoints} / ${TOTAL_CHECKPOINTS}`;
    const pct = Math.max(0, Math.min(100, (info.checkpoints / TOTAL_CHECKPOINTS) * 100));
    this.pauseFill.style.width = `${pct}%`;
    this.pauseScreen.classList.remove('is-hidden');
  }

  hidePause(): void {
    this.pauseScreen.classList.add('is-hidden');
  }

  setControlsOpen(open: boolean): void {
    this.controlsScreen.classList.toggle('is-hidden', !open);
  }

  openControls(returnTo: 'menu' | 'pause'): void {
    this.controlsReturn = returnTo;
    this.lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.controlsScreen.classList.remove('is-hidden');
    // Restart the card entrance.
    const card = this.controlsScreen.querySelector<HTMLElement>('.modal-card');
    if (card) {
      card.style.animation = 'none';
      void card.offsetWidth;
      card.style.animation = '';
    }
    window.setTimeout(() => {
      el<HTMLButtonElement>('btn-controls-close').focus({ preventScroll: true });
    }, 30);
  }

  closeControls(): void {
    this.controlsScreen.classList.add('is-hidden');
    if (this.lastFocus && document.contains(this.lastFocus)) {
      this.lastFocus.focus({ preventScroll: true });
    }
    this.lastFocus = null;
    void this.controlsReturn;
  }

  get controlsOpen(): boolean {
    return !this.controlsScreen.classList.contains('is-hidden');
  }

  showFinish(result: FinishResult): void {
    if (this.finishTimer !== null) window.clearTimeout(this.finishTimer);
    this.finishTime.textContent = formatTime(result.time);
    this.finishBest.textContent = formatTime(result.best);
    this.finishNewBest.classList.toggle('is-hidden', !result.isNewBest);
    this.finishBestNote.textContent = result.isNewBest
      ? 'Saved locally on this device'
      : 'Saved locally on this device';
    this.finishSub.textContent = result.isNewBest
      ? 'New personal best. The Meridian rooftops have a new pace-setter.'
      : 'Clean line. The Meridian rooftops are behind you.';
    this.finishTopSpeed.innerHTML = `${result.topSpeed.toFixed(1)}<small> M/S</small>`;
    this.finishRespawns.textContent = String(result.respawns);

    this.finishSplits.innerHTML = '';
    const rows: Array<{ label: string; sub: string; time: number; accent?: boolean }> = result.splits.map((s) => ({
      label: `CHECKPOINT ${String(s.index).padStart(2, '0')}`,
      sub: s.name,
      time: s.time,
    }));
    rows.push({ label: 'FINISH ARCH', sub: 'LEVEL COMPLETE', time: result.time, accent: true });
    for (const row of rows) {
      const li = document.createElement('li');
      li.className = row.accent ? 'is-finish' : '';
      const label = document.createElement('span');
      label.className = 'split-label';
      label.innerHTML = `<b>${row.label}</b><small>${row.sub}</small>`;
      const time = document.createElement('span');
      time.className = 'split-time';
      time.textContent = formatTime(row.time);
      li.append(label, time);
      this.finishSplits.appendChild(li);
    }

    this.finishScreen.classList.remove('is-hidden');
    this.pauseScreen.classList.add('is-hidden');
    // Focus the primary action after the entrance animation begins.
    this.finishTimer = window.setTimeout(() => {
      el<HTMLButtonElement>('btn-finish-restart').focus({ preventScroll: true });
      this.finishTimer = null;
    }, 650);
  }

  hideFinish(): void {
    this.finishScreen.classList.add('is-hidden');
    if (this.finishTimer !== null) {
      window.clearTimeout(this.finishTimer);
      this.finishTimer = null;
    }
  }

  setLockPrompt(visible: boolean): void {
    this.lockPrompt.classList.toggle('is-hidden', !visible);
  }

  /** Brief fade to cover respawn teleports without jarring camera cuts. */
  fadeRespawn(midpoint: () => void, done: () => void): void {
    if (this.fadeTimer !== null) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.fade.classList.add('is-visible');
    this.fadeTimer = window.setTimeout(() => {
      midpoint();
      this.fadeTimer = window.setTimeout(() => {
        this.fade.classList.remove('is-visible');
        this.fadeTimer = window.setTimeout(() => {
          this.fadeTimer = null;
          done();
        }, 150);
      }, 80);
    }, 150);
  }

  /** White/red flash used at the finish line. */
  flashFinish(): void {
    this.flash.classList.remove('is-active');
    void this.flash.offsetWidth;
    this.flash.classList.add('is-active');
  }

  /** Force-close the fade if the player restarts. */
  clearFade(): void {
    if (this.fadeTimer !== null) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
    this.fade.classList.remove('is-visible');
  }
}
