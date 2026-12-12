import { formatTime, type Settings } from '../game/GameState';

const $ = (id: string) => document.getElementById(id) as HTMLElement;

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestartCheckpoint(): void;
  onRestartRun(): void;
  onQuitToMenu(): void;
  onSettingsChanged(settings: Settings): void;
}

/**
 * Owns the main menu, pause menu and finish screen, and keeps the two copies of the
 * sensitivity / motion sliders in sync.
 */
export class Menu {
  private menu = $('menu');
  private menuMain = $('menu-main');
  private menuControls = $('menu-controls');
  private menuSettings = $('menu-settings');
  private pause = $('pause');
  private finish = $('finish');
  private loading = $('loading');

  constructor(private settings: Settings, private cb: MenuCallbacks) {
    this.bindButtons();
    this.bindSettings();
    this.applySettingsToInputs();
  }

  private bindButtons() {
    $('btn-start').onclick = () => this.cb.onStart();
    $('btn-controls').onclick = () => this.showSubPanel(this.menuControls);
    $('btn-settings').onclick = () => this.showSubPanel(this.menuSettings);
    for (const el of Array.from(document.querySelectorAll('[data-back]'))) {
      (el as HTMLElement).onclick = () => this.showSubPanel(null);
    }
    $('btn-resume').onclick = () => this.cb.onResume();
    $('btn-restart-cp').onclick = () => this.cb.onRestartCheckpoint();
    $('btn-restart-run').onclick = () => this.cb.onRestartRun();
    $('btn-quit').onclick = () => this.cb.onQuitToMenu();
    $('btn-again').onclick = () => this.cb.onRestartRun();
    $('btn-finish-menu').onclick = () => this.cb.onQuitToMenu();
  }

  private bindSettings() {
    const range = (id: string, apply: (v: number) => void) => {
      const el = document.getElementById(id) as HTMLInputElement;
      el.oninput = () => { apply(Number(el.value)); this.applySettingsToInputs(); this.emit(); };
    };
    range('opt-sens', (v) => (this.settings.sensitivity = v));
    range('opt-sens2', (v) => (this.settings.sensitivity = v));
    range('opt-motion', (v) => (this.settings.motion = v));
    range('opt-motion2', (v) => (this.settings.motion = v));
    range('opt-fov', (v) => (this.settings.fov = v));

    const check = (id: string, apply: (v: boolean) => void) => {
      const el = document.getElementById(id) as HTMLInputElement;
      el.onchange = () => { apply(el.checked); this.emit(); };
    };
    check('opt-bloom', (v) => (this.settings.bloom = v));
    check('opt-hands', (v) => (this.settings.hands = v));
    check('opt-audio', (v) => (this.settings.audio = v));
  }

  private emit() { this.cb.onSettingsChanged(this.settings); }

  private applySettingsToInputs() {
    const set = (id: string, value: string | number | boolean) => {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (!el) return;
      if (typeof value === 'boolean') el.checked = value;
      else el.value = String(value);
    };
    set('opt-sens', this.settings.sensitivity);
    set('opt-sens2', this.settings.sensitivity);
    set('opt-motion', this.settings.motion);
    set('opt-motion2', this.settings.motion);
    set('opt-fov', this.settings.fov);
    set('opt-bloom', this.settings.bloom);
    set('opt-hands', this.settings.hands);
    set('opt-audio', this.settings.audio);

    const text = (id: string, v: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    text('sens-value', this.settings.sensitivity.toFixed(2));
    text('sens-value2', this.settings.sensitivity.toFixed(2));
    text('motion-value', Math.round(this.settings.motion * 100) + '%');
    text('motion-value2', Math.round(this.settings.motion * 100) + '%');
    text('fov-value', String(Math.round(this.settings.fov)));
  }

  private showSubPanel(panel: HTMLElement | null) {
    this.menuMain.classList.toggle('hidden', panel !== null);
    this.menuControls.classList.toggle('hidden', panel !== this.menuControls);
    this.menuSettings.classList.toggle('hidden', panel !== this.menuSettings);
  }

  hideLoading() { this.loading.classList.add('hidden'); }

  showMenu(best: number | null) {
    this.showSubPanel(null);
    $('menu-best').textContent = best === null ? '—' : formatTime(best);
    this.menu.classList.remove('hidden');
    this.pause.classList.add('hidden');
    this.finish.classList.add('hidden');
  }

  hideAll() {
    this.menu.classList.add('hidden');
    this.pause.classList.add('hidden');
    this.finish.classList.add('hidden');
  }

  showPause() { this.pause.classList.remove('hidden'); }
  hidePause() { this.pause.classList.add('hidden'); }

  showFinish(time: number, best: number | null, isRecord: boolean, stats: Record<string, string | number>) {
    $('finish-time').textContent = formatTime(time);
    $('finish-best').textContent = best === null ? '—' : formatTime(best);
    $('finish-record').classList.toggle('hidden', !isRecord);
    $('finish-stats').innerHTML = Object.entries(stats)
      .map(([k, v]) => `<div><b>${v}</b>${k}</div>`)
      .join('');
    this.finish.classList.remove('hidden');
  }
}
