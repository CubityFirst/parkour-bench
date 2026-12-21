import { formatTime, type GameState } from '../game/GameState';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export interface MenuActions {
  start(): void;
  resume(): void;
  restartCheckpoint(): void;
  restartRun(): void;
  quit(): void;
  settingsChanged(): void;
  click(): void;
}

type Screen = 'main' | 'pause' | 'finish' | null;

/** Main menu, pause menu and finish screen, sharing one settings and controls panel. */
export class Menu {
  private screen: Screen = 'main';
  private panel: string | null = null;

  constructor(private readonly state: GameState, private readonly actions: MenuActions) {
    const on = (id: string, fn: () => void) => $(id).addEventListener('click', () => {
      actions.click();
      fn();
    });
    on('start', actions.start);
    on('resume', actions.resume);
    on('pause-checkpoint', actions.restartCheckpoint);
    on('pause-restart', actions.restartRun);
    on('pause-quit', actions.quit);
    on('finish-restart', actions.restartRun);
    on('finish-quit', actions.quit);
    for (const b of document.querySelectorAll<HTMLElement>('[data-panel]')) {
      b.addEventListener('click', () => {
        actions.click();
        this.showPanel(this.panel === b.dataset.panel ? null : b.dataset.panel!);
      });
    }
    this.bindSettings();
    this.showBest();
  }

  show(screen: Screen): void {
    this.screen = screen;
    for (const s of ['main', 'pause', 'finish']) $(s).classList.toggle('on', s === screen);
    document.body.classList.toggle('in-menu', screen !== null);
    this.showPanel(null);
    this.showBest();
    const first = { main: 'start', pause: 'resume', finish: 'finish-restart' };
    if (screen) $(first[screen]).focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur();
  }

  showFinish(previous: number | null, record: boolean): void {
    this.show('finish');
    $('final-time').textContent = formatTime(this.state.time);
    $('final-best').textContent = formatTime(this.state.best?.time ?? this.state.time);
    $('final-falls').textContent = String(this.state.falls);
    const verdict = $('verdict');
    verdict.classList.toggle('record', record);
    verdict.textContent = previous === null ? 'First run on the board' : record
      ? `New best, ${(previous - this.state.time).toFixed(2)} s faster` : `${(this.state.time - previous).toFixed(2)} s off your best`;
  }

  private showPanel(name: string | null): void {
    this.panel = name;
    for (const p of document.querySelectorAll<HTMLElement>('.panel')) p.classList.toggle('on', p.id === name);
    for (const b of document.querySelectorAll<HTMLElement>('[data-panel]')) b.setAttribute('aria-expanded', String(b.dataset.panel === name));
    document.body.classList.toggle('panel-open', name !== null && this.screen !== null);
  }

  private showBest(): void {
    $('menu-best').textContent = this.state.best ? `Best time ${formatTime(this.state.best.time)}` : 'No time set yet';
  }

  private bindSettings(): void {
    const { settings } = this.state;
    const slider = (id: string, get: () => number, set: (v: number) => void, label: (v: number) => string) => {
      const el = $<HTMLInputElement>(id);
      const out = $(`${id}-value`);
      const paint = () => {
        out.textContent = label(get());
        el.style.setProperty('--fill', `${((Number(el.value) - Number(el.min)) / (Number(el.max) - Number(el.min))) * 100}%`);
      };
      el.value = String(get());
      paint();
      el.addEventListener('input', () => {
        set(Number(el.value));
        paint();
        this.actions.settingsChanged();
      });
    };
    slider('sensitivity', () => settings.sensitivity, (v) => (settings.sensitivity = v), (v) => v.toFixed(2));
    slider('volume', () => settings.volume, (v) => (settings.volume = v), (v) => `${Math.round(v * 100)}%`);
    const motion = $<HTMLInputElement>('motion');
    motion.checked = settings.reducedMotion;
    motion.addEventListener('change', () => {
      settings.reducedMotion = motion.checked;
      this.actions.settingsChanged();
    });
    const full = $<HTMLInputElement>('fullscreen');
    full.addEventListener('change', () => {
      if (full.checked) void document.documentElement.requestFullscreen?.().catch(() => (full.checked = false));
      else if (document.fullscreenElement) void document.exitFullscreen();
    });
    document.addEventListener('fullscreenchange', () => {
      full.checked = !!document.fullscreenElement;
      // In fullscreen, Chromium can hand Ctrl+W and friends to the page, so Ctrl is safe for sliding.
      const kb = (navigator as Navigator & { keyboard?: { lock?(keys: string[]): Promise<void>; unlock?(): void } }).keyboard;
      if (document.fullscreenElement) void kb?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyR', 'KeyC', 'ControlLeft']).catch(() => {});
      else kb?.unlock?.();
    });
  }
}
