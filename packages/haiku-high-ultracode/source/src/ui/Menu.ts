import { type Settings } from '../game/Settings';
import { formatTime } from '../game/GameState';

export interface MenuActions {
  onStart(): void;
  onResume(): void;
  onCheckpoint(): void;
  onRestart(): void;
  onMainMenu(): void;
}

export type ScreenName = 'menu' | 'controls' | 'pause' | 'finish';

function el<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node as T;
}

/** Start, pause and finish screens, plus the settings sliders. */
export class Menu {
  private readonly screens: Record<ScreenName, HTMLElement> = {
    menu: el('screen-menu'),
    controls: el('screen-controls'),
    pause: el('screen-pause'),
    finish: el('screen-finish'),
  };
  private readonly history: ScreenName[] = [];

  constructor(
    private readonly actions: MenuActions,
    private readonly settings: Settings,
  ) {
    const sens = el<HTMLInputElement>('set-sens');
    const sensOut = el('val-sens');
    const motion = el<HTMLInputElement>('set-motion');
    sens.value = String(settings.sensitivity);
    motion.checked = settings.reduceMotion;
    const refreshSens = (): void => {
      sensOut.textContent = `${settings.sensitivity.toFixed(2)}x`;
    };
    refreshSens();
    sens.addEventListener('input', () => {
      settings.sensitivity = Number(sens.value);
      refreshSens();
      settings.save();
    });
    motion.addEventListener('change', () => {
      settings.reduceMotion = motion.checked;
      settings.save();
    });

    el('btn-start').addEventListener('click', () => this.actions.onStart());
    el('btn-menu-controls').addEventListener('click', () => this.open('controls'));
    el('btn-pause-controls').addEventListener('click', () => this.open('controls'));
    el('btn-resume').addEventListener('click', () => this.actions.onResume());
    el('btn-checkpoint').addEventListener('click', () => this.actions.onCheckpoint());
    el('btn-pause-restart').addEventListener('click', () => this.actions.onRestart());
    el('btn-pause-menu').addEventListener('click', () => this.actions.onMainMenu());
    el('btn-finish-restart').addEventListener('click', () => this.actions.onRestart());
    el('btn-finish-menu').addEventListener('click', () => this.actions.onMainMenu());
    document.querySelectorAll<HTMLElement>('[data-back]').forEach((btn) =>
      btn.addEventListener('click', () => this.back()),
    );
  }

  /** Shows one screen and hides the rest. */
  show(name: ScreenName): void {
    this.history.length = 0;
    this.display(name);
  }

  /** Shows a screen on top of the current one, so Back returns to it. */
  open(name: ScreenName): void {
    const current = this.currentScreen();
    if (current) this.history.push(current);
    this.display(name);
  }

  back(): void {
    this.display(this.history.pop() ?? 'menu');
  }

  hideAll(): void {
    for (const screen of Object.values(this.screens)) screen.classList.add('hidden');
  }

  setBest(ms: number | null): void {
    el('menu-best').textContent = formatTime(ms);
  }

  showFinish(timeMs: number, bestMs: number | null, isNewBest: boolean): void {
    el('finish-time').textContent = formatTime(timeMs);
    el('finish-best').textContent = formatTime(bestMs);
    el('finish-new').textContent = isNewBest ? 'NEW BEST' : '';
    this.show('finish');
  }

  private display(name: ScreenName): void {
    for (const [key, screen] of Object.entries(this.screens)) {
      screen.classList.toggle('hidden', key !== name);
    }
  }

  private currentScreen(): ScreenName | null {
    for (const [key, screen] of Object.entries(this.screens)) {
      if (!screen.classList.contains('hidden')) return key as ScreenName;
    }
    return null;
  }
}
