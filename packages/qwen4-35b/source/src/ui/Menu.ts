/**
 * Menu / pause / finish overlays and persistent settings
 * (mouse sensitivity, reduced camera motion, best time).
 */
export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onQuitToMenu: () => void;
  onFinishRestart: () => void;
  onFinishMenu: () => void;
}

const KEY_SENS = 'rooftop-flow.sens';
const KEY_MOTION = 'rooftop-flow.reduceMotion';
const KEY_BEST = 'rooftop-flow.best';

export class Menu {
  private menuEl = document.getElementById('menu')!;
  private pauseEl = document.getElementById('pause')!;
  private finishEl = document.getElementById('finish')!;
  private controlsPanel = document.getElementById('controls-panel')!;

  private sensInput = document.getElementById('set-sens') as HTMLInputElement;
  private motionInput = document.getElementById('set-motion') as HTMLInputElement;

  private finishTimeEl = document.getElementById('finish-time')!;
  private finishBestEl = document.getElementById('finish-best')!;
  private newBestEl = document.getElementById('finish-newbest')!;

  /** Current user settings (read by the Game). */
  public sensitivity = 1.0;
  public reduceMotion = false;

  constructor(private cb: MenuCallbacks) {
    // restore settings
    const sens = parseFloat(localStorage.getItem(KEY_SENS) ?? '1');
    if (!Number.isNaN(sens)) this.sensitivity = sens;
    this.sensInput.value = String(this.sensitivity);
    this.reduceMotion = localStorage.getItem(KEY_MOTION) === '1';
    this.motionInput.checked = this.reduceMotion;

    document.getElementById('btn-start')!.addEventListener('click', () => cb.onStart());
    document
      .getElementById('btn-controls')!
      .addEventListener('click', () => this.controlsPanel.classList.toggle('hidden'));
    document.getElementById('btn-resume')!.addEventListener('click', () => cb.onResume());
    document
      .getElementById('btn-restart-cp')!
      .addEventListener('click', () => cb.onRestartCheckpoint());
    document.getElementById('btn-quit')!.addEventListener('click', () => cb.onQuitToMenu());
    document
      .getElementById('btn-finish-restart')!
      .addEventListener('click', () => cb.onFinishRestart());
    document
      .getElementById('btn-finish-menu')!
      .addEventListener('click', () => cb.onFinishMenu());

    this.sensInput.addEventListener('input', () => {
      this.sensitivity = parseFloat(this.sensInput.value);
      localStorage.setItem(KEY_SENS, String(this.sensitivity));
    });
    this.motionInput.addEventListener('change', () => {
      this.reduceMotion = this.motionInput.checked;
      localStorage.setItem(KEY_MOTION, this.reduceMotion ? '1' : '0');
    });
  }

  public showMenu(): void {
    this.menuEl.classList.remove('hidden');
    this.pauseEl.classList.add('hidden');
    this.finishEl.classList.add('hidden');
  }

  public showPause(): void {
    this.menuEl.classList.add('hidden');
    this.pauseEl.classList.remove('hidden');
    this.finishEl.classList.add('hidden');
  }

  public showGame(): void {
    this.menuEl.classList.add('hidden');
    this.pauseEl.classList.add('hidden');
    this.finishEl.classList.add('hidden');
  }

  public showFinish(timeMs: number): void {
    const prevBest = this.getBest();
    const isBest = prevBest === null || timeMs < prevBest;
    if (isBest) this.setBest(timeMs);
    const best = this.getBest();

    this.finishTimeEl.textContent = HUDTime(timeMs);
    this.finishBestEl.textContent = best !== null ? HUDTime(best) : '—';
    this.newBestEl.classList.toggle('hidden', !isBest);

    this.menuEl.classList.add('hidden');
    this.pauseEl.classList.add('hidden');
    this.finishEl.classList.remove('hidden');
  }

  private getBest(): number | null {
    const v = localStorage.getItem(KEY_BEST);
    if (v === null) return null;
    const n = parseInt(v, 10);
    return Number.isNaN(n) ? null : n;
  }

  private setBest(ms: number): void {
    localStorage.setItem(KEY_BEST, String(Math.floor(ms)));
  }
}

// small local helper to avoid a circular import with HUD
function HUDTime(ms: number): string {
  const total = Math.max(0, ms);
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const hh = Math.floor((total % 1000) / 10);
  return `${m}:${s.toString().padStart(2, '0')}.${hh.toString().padStart(2, '0')}`;
}