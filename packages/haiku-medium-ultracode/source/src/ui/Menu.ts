import { formatTime, type Settings } from '../game/GameState';
import { byId } from './dom';

export interface MenuActions {
  onStart: () => void;
  onResume: () => void;
  onRestartCheckpoint: () => void;
  onMainMenu: () => void;
  onSettings: (settings: Settings) => void;
}

/** Main menu, controls screen, pause menu, and finish screen. */
export class Menu {
  private readonly menu = byId('menu');
  private readonly mainPanel = byId('menu-main');
  private readonly controlsPanel = byId('menu-controls');
  private readonly pause = byId('pause');
  private readonly finish = byId('finish');
  private readonly sens = byId<HTMLInputElement>('sens');
  private readonly sensLabel = byId('sens-val');
  private readonly motion = byId<HTMLSelectElement>('motion');
  private readonly bestMenu = byId('best-menu');
  private readonly finalTime = byId('final-time');
  private readonly bestTime = byId('best-time');
  private readonly newBest = byId('new-best');

  constructor(private readonly actions: MenuActions, settings: Settings) {
    this.sens.value = String(settings.sensitivity);
    this.sensLabel.textContent = `${settings.sensitivity.toFixed(1)}×`;
    this.motion.value = settings.reduceMotion ? 'reduced' : 'full';

    byId('btn-start').addEventListener('click', () => actions.onStart());
    byId('btn-controls').addEventListener('click', () => this.showControls(true));
    byId('btn-back').addEventListener('click', () => this.showControls(false));
    byId('btn-resume').addEventListener('click', () => actions.onResume());
    byId('btn-pause-restart').addEventListener('click', () => actions.onRestartCheckpoint());
    byId('btn-pause-menu').addEventListener('click', () => actions.onMainMenu());
    byId('btn-restart').addEventListener('click', () => actions.onStart());
    byId('btn-finish-menu').addEventListener('click', () => actions.onMainMenu());

    const emit = (): void => {
      actions.onSettings({
        sensitivity: Number(this.sens.value),
        reduceMotion: this.motion.value === 'reduced',
      });
    };
    this.sens.addEventListener('input', () => {
      this.sensLabel.textContent = `${Number(this.sens.value).toFixed(1)}×`;
      emit();
    });
    this.motion.addEventListener('change', emit);
  }

  showMain(best: number | null): void {
    this.setVisible(this.menu, true);
    this.setVisible(this.mainPanel, true);
    this.setVisible(this.controlsPanel, false);
    this.setVisible(this.pause, false);
    this.setVisible(this.finish, false);
    this.bestMenu.textContent = best === null ? '--' : formatTime(best);
  }

  showPause(): void {
    this.setVisible(this.menu, false);
    this.setVisible(this.finish, false);
    this.setVisible(this.pause, true);
  }

  showFinish(time: number, best: number, isNewBest: boolean): void {
    this.setVisible(this.menu, false);
    this.setVisible(this.pause, false);
    this.setVisible(this.finish, true);
    this.finalTime.textContent = formatTime(time);
    this.bestTime.textContent = formatTime(best);
    this.setVisible(this.newBest, isNewBest);
  }

  hide(): void {
    this.setVisible(this.menu, false);
    this.setVisible(this.pause, false);
    this.setVisible(this.finish, false);
  }

  private showControls(show: boolean): void {
    this.setVisible(this.mainPanel, !show);
    this.setVisible(this.controlsPanel, show);
  }

  private setVisible(el: HTMLElement, visible: boolean): void {
    el.classList.toggle('hidden', !visible);
  }
}
