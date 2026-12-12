import { formatTime, GameState } from '../game/GameState';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error('Missing UI element #' + id);
  return node as T;
}

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onQuit(): void;
  onRestartRun(): void;
  onSettingsChanged(): void;
}

/**
 * Main menu, pause menu and finish screen.
 *
 * The two sensitivity/motion sliders are mirrored between the main and pause
 * menus and write straight into GameState.settings.
 */
export class Menu {
  private menu = el('menu');
  private pause = el('pause');
  private finish = el('finish');
  private loading = el('loading');
  private panelMain = el('panel-main');
  private panelControls = el('panel-controls');

  private sens = el<HTMLInputElement>('sens');
  private sens2 = el<HTMLInputElement>('sens2');
  private motion = el<HTMLInputElement>('motion');
  private motion2 = el<HTMLInputElement>('motion2');

  constructor(private state: GameState, cb: MenuCallbacks) {
    el('btn-start').addEventListener('click', () => cb.onStart());
    el('btn-controls').addEventListener('click', () => {
      this.panelMain.classList.add('hidden');
      this.panelControls.classList.remove('hidden');
    });
    el('btn-back').addEventListener('click', () => {
      this.panelControls.classList.add('hidden');
      this.panelMain.classList.remove('hidden');
    });

    el('btn-resume').addEventListener('click', () => cb.onResume());
    el('btn-restart-cp').addEventListener('click', () => cb.onRestartCheckpoint());
    el('btn-quit').addEventListener('click', () => cb.onQuit());
    el('btn-again').addEventListener('click', () => cb.onRestartRun());
    el('btn-menu').addEventListener('click', () => cb.onQuit());

    const bindSens = (a: HTMLInputElement, b: HTMLInputElement, labelId: string, otherLabelId: string) => {
      a.addEventListener('input', () => {
        const v = Number(a.value);
        this.state.settings.sensitivity = v;
        b.value = a.value;
        el(labelId).textContent = v.toFixed(2);
        el(otherLabelId).textContent = v.toFixed(2);
        this.state.saveSettings();
        cb.onSettingsChanged();
      });
    };
    bindSens(this.sens, this.sens2, 'sens-value', 'sens2-value');
    bindSens(this.sens2, this.sens, 'sens2-value', 'sens-value');

    const bindMotion = (a: HTMLInputElement, b: HTMLInputElement, labelId: string, otherLabelId: string) => {
      a.addEventListener('input', () => {
        const v = Number(a.value);
        this.state.settings.motion = v;
        b.value = a.value;
        const text = Math.round(v * 100) + '%';
        el(labelId).textContent = text;
        el(otherLabelId).textContent = text;
        this.state.saveSettings();
        cb.onSettingsChanged();
      });
    };
    bindMotion(this.motion, this.motion2, 'motion-value', 'motion2-value');
    bindMotion(this.motion2, this.motion, 'motion2-value', 'motion-value');

    this.syncSettingsUI();
  }

  private syncSettingsUI(): void {
    const s = this.state.settings;
    this.sens.value = String(s.sensitivity);
    this.sens2.value = String(s.sensitivity);
    this.motion.value = String(s.motion);
    this.motion2.value = String(s.motion);
    el('sens-value').textContent = s.sensitivity.toFixed(2);
    el('sens2-value').textContent = s.sensitivity.toFixed(2);
    el('motion-value').textContent = Math.round(s.motion * 100) + '%';
    el('motion2-value').textContent = Math.round(s.motion * 100) + '%';
  }

  hideLoading(): void {
    this.loading.classList.add('hidden');
  }

  showMenu(): void {
    this.refreshBest();
    this.panelControls.classList.add('hidden');
    this.panelMain.classList.remove('hidden');
    this.menu.classList.remove('hidden');
    this.pause.classList.add('hidden');
    this.finish.classList.add('hidden');
  }

  showPause(): void {
    this.pause.classList.remove('hidden');
  }

  hidePause(): void {
    this.pause.classList.add('hidden');
  }

  hideAll(): void {
    this.menu.classList.add('hidden');
    this.pause.classList.add('hidden');
    this.finish.classList.add('hidden');
  }

  showFinish(time: number, resets: number): void {
    el('finish-time').textContent = formatTime(time);
    const best = this.state.bestTime;
    el('finish-best').textContent = best !== null ? formatTime(best) : '—';
    el('finish-resets').textContent = String(resets);
    el('pb-banner').classList.toggle('hidden', !this.state.isNewBest);
    this.finish.classList.remove('hidden');
  }

  private refreshBest(): void {
    const best = this.state.bestTime;
    el('menu-best').textContent = best !== null ? formatTime(best) : '—';
  }
}
