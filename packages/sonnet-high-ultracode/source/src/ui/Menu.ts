import { formatTime } from '../game/GameState';
import { saveSettings, type Settings } from '../game/Settings';

function el<T extends HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Missing element #${id}`);
  return e as T;
}

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartLevel(): void;
  onMainMenu(): void;
  onSettingsChanged(s: Settings): void;
  onClick(): void;
}

type Screen = 'menu' | 'controls' | 'pause' | 'finish';

/** Main menu, controls panel, pause menu and finish screen. */
export class Menu {
  private readonly screens: Record<Screen, HTMLElement> = {
    menu: el('menu'),
    controls: el('controls'),
    pause: el('pause'),
    finish: el('finish'),
  };
  /** Screen to return to when the controls panel is closed. */
  private controlsBack: Screen = 'menu';

  constructor(
    private readonly settings: Settings,
    private readonly cb: MenuCallbacks,
  ) {
    const click = (id: string, fn: () => void) =>
      el(id).addEventListener('click', () => {
        this.cb.onClick();
        fn();
      });
    click('btn-start', () => this.cb.onStart());
    click('btn-controls', () => this.openControls('menu'));
    click('btn-controls-back', () => this.show(this.controlsBack));
    click('btn-resume', () => this.cb.onResume());
    click('btn-restart-cp', () => this.cb.onRestartCheckpoint());
    click('btn-restart-level', () => this.cb.onRestartLevel());
    click('btn-pause-controls', () => this.openControls('pause'));
    click('btn-to-menu', () => this.cb.onMainMenu());
    click('btn-restart', () => this.cb.onRestartLevel());
    click('btn-finish-menu', () => this.cb.onMainMenu());

    this.bindSettings();
  }

  private bindSettings(): void {
    const sens = [el<HTMLInputElement>('set-sens'), el<HTMLInputElement>('pause-sens')];
    const sensOut = [el<HTMLOutputElement>('out-sens'), el<HTMLOutputElement>('pout-sens')];
    const motion = [el<HTMLInputElement>('set-motion'), el<HTMLInputElement>('pause-motion')];
    const vol = el<HTMLInputElement>('set-vol');
    const volOut = el<HTMLOutputElement>('out-vol');

    const sync = () => {
      sens.forEach((i) => (i.value = String(this.settings.sensitivity)));
      sensOut.forEach((o) => (o.textContent = this.settings.sensitivity.toFixed(2)));
      motion.forEach((i) => (i.checked = this.settings.reduceMotion));
      vol.value = String(this.settings.volume);
      volOut.textContent = `${Math.round(this.settings.volume * 100)}%`;
    };
    sync();

    const changed = () => {
      sync();
      saveSettings(this.settings);
      this.cb.onSettingsChanged(this.settings);
    };
    sens.forEach((i) =>
      i.addEventListener('input', () => {
        this.settings.sensitivity = Number(i.value);
        changed();
      }),
    );
    motion.forEach((i) =>
      i.addEventListener('change', () => {
        this.settings.reduceMotion = i.checked;
        changed();
      }),
    );
    vol.addEventListener('input', () => {
      this.settings.volume = Number(vol.value);
      changed();
    });
  }

  private openControls(back: Screen): void {
    this.controlsBack = back;
    this.show('controls');
  }

  show(which: Screen | null): void {
    for (const key of Object.keys(this.screens) as Screen[]) {
      this.screens[key].classList.toggle('hidden', key !== which);
    }
  }

  showMenu(best: number | null): void {
    el('menu-best').innerHTML = best !== null ? `BEST TIME &nbsp;<b>${formatTime(best)}</b>` : '';
    this.show('menu');
  }

  showPause(): void {
    this.show('pause');
  }

  showFinish(time: number, best: number | null, newBest: boolean): void {
    el('fin-time').textContent = formatTime(time);
    el('fin-best').textContent = best !== null ? formatTime(best) : '--:--.--';
    el('fin-badge').classList.toggle('hidden', !newBest);
    this.show('finish');
  }

  hide(): void {
    this.show(null);
  }

  setLockNote(visible: boolean): void {
    el('lock-note').classList.toggle('hidden', !visible);
  }
}
