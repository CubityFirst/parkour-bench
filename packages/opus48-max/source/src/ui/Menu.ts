import { Settings } from './Settings';
import { formatTime } from './HUD';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestart(): void;
  onMainMenu(): void;
  onSettingsChanged(): void;
}

type Panel = 'main' | 'controls' | 'pause' | 'finish' | 'none';

const CONTROLS_HTML = `
  <table class="controls-table">
    <tr><td>WASD / Arrows</td><td>Move</td></tr>
    <tr><td>Mouse</td><td>Look around</td></tr>
    <tr><td>Shift</td><td>Sprint</td></tr>
    <tr><td>Space</td><td>Jump (hold for higher)</td></tr>
    <tr><td>Ctrl / C</td><td>Slide</td></tr>
    <tr><td>E</td><td>Vault / Interact</td></tr>
    <tr><td>R</td><td>Restart at checkpoint</td></tr>
    <tr><td>Esc</td><td>Pause</td></tr>
  </table>`;

function settingsBlock(): string {
  return `
  <div class="settings">
    <label class="setting">
      <span>Mouse sensitivity</span>
      <input type="range" class="set-sens" min="0" max="1" step="0.01" />
    </label>
    <label class="setting setting-row">
      <span>Reduce camera motion</span>
      <input type="checkbox" class="set-motion" />
    </label>
    <label class="setting setting-row">
      <span>Sound</span>
      <input type="checkbox" class="set-audio" />
    </label>
    <label class="setting setting-row">
      <span>Bloom / glow</span>
      <input type="checkbox" class="set-bloom" />
    </label>
  </div>`;
}

/**
 * All full-screen overlays: main menu, controls, pause and finish screens.
 * Owns the settings controls and keeps them in sync across panels.
 */
export class Menu {
  readonly root: HTMLDivElement;
  private panels: Record<string, HTMLElement> = {};
  current: Panel = 'main';

  constructor(parent: HTMLElement, private settings: Settings, private cb: MenuCallbacks) {
    this.root = document.createElement('div');
    this.root.className = 'menu-root';
    this.root.innerHTML = `
      <div class="menu-backdrop"></div>
      <div class="panel panel-main" data-panel="main">
        <h1 class="title">ROOFTOP<span>FLOW</span></h1>
        <p class="tagline">Keep moving. Never touch the brakes.</p>
        <div class="btn-row">
          <button class="btn btn-primary" data-act="start">START RUN</button>
          <button class="btn" data-act="controls">CONTROLS</button>
        </div>
        ${settingsBlock()}
        <p class="hint-small">A first-person parkour sprint across the rooftops.</p>
      </div>

      <div class="panel panel-controls" data-panel="controls">
        <h2>CONTROLS</h2>
        ${CONTROLS_HTML}
        <div class="btn-row"><button class="btn" data-act="back">BACK</button></div>
      </div>

      <div class="panel panel-pause" data-panel="pause">
        <h2>PAUSED</h2>
        <div class="btn-row">
          <button class="btn btn-primary" data-act="resume">RESUME</button>
          <button class="btn" data-act="restart">RESTART CHECKPOINT</button>
          <button class="btn" data-act="mainmenu">MAIN MENU</button>
        </div>
        ${settingsBlock()}
      </div>

      <div class="panel panel-finish" data-panel="finish">
        <h2 class="finish-title">LEVEL COMPLETE</h2>
        <div class="finish-times">
          <div class="finish-row"><span>TIME</span><b class="finish-time">0.00</b></div>
          <div class="finish-row"><span>BEST</span><b class="finish-best">—</b></div>
        </div>
        <div class="new-best">NEW BEST!</div>
        <div class="btn-row">
          <button class="btn btn-primary" data-act="restart-full">RUN AGAIN</button>
          <button class="btn" data-act="mainmenu">MAIN MENU</button>
        </div>
      </div>
    `;
    parent.appendChild(this.root);

    for (const el of Array.from(this.root.querySelectorAll<HTMLElement>('.panel'))) {
      this.panels[el.dataset.panel!] = el;
    }

    this.root.addEventListener('click', this.onClick);
    this.wireSettings();
    this.syncInputs();
    this.show('main');
  }

  private onClick = (e: MouseEvent): void => {
    const t = e.target as HTMLElement;
    const act = t.dataset.act;
    if (!act) return;
    switch (act) {
      case 'start': this.cb.onStart(); break;
      case 'controls': this.show('controls'); break;
      case 'back': this.show(this.current === 'controls' ? 'main' : 'pause'); break;
      case 'resume': this.cb.onResume(); break;
      case 'restart': this.cb.onRestart(); break;
      case 'restart-full': this.cb.onRestart(); break;
      case 'mainmenu': this.cb.onMainMenu(); break;
    }
  };

  private wireSettings(): void {
    const bind = <T extends HTMLInputElement>(cls: string, handler: (el: T) => void): void => {
      for (const el of Array.from(this.root.querySelectorAll<T>(cls))) {
        el.addEventListener('input', () => {
          handler(el);
          this.settings.save();
          this.cb.onSettingsChanged();
          this.syncInputs();
        });
      }
    };
    bind<HTMLInputElement>('.set-sens', (el) => (this.settings.data.sensitivity = parseFloat(el.value)));
    bind<HTMLInputElement>('.set-motion', (el) => (this.settings.data.reduceMotion = el.checked));
    bind<HTMLInputElement>('.set-audio', (el) => (this.settings.data.audio = el.checked));
    bind<HTMLInputElement>('.set-bloom', (el) => (this.settings.data.bloom = el.checked));
  }

  private syncInputs(): void {
    const d = this.settings.data;
    this.root.querySelectorAll<HTMLInputElement>('.set-sens').forEach((e) => (e.value = String(d.sensitivity)));
    this.root.querySelectorAll<HTMLInputElement>('.set-motion').forEach((e) => (e.checked = d.reduceMotion));
    this.root.querySelectorAll<HTMLInputElement>('.set-audio').forEach((e) => (e.checked = d.audio));
    this.root.querySelectorAll<HTMLInputElement>('.set-bloom').forEach((e) => (e.checked = d.bloom));
  }

  show(panel: Panel): void {
    this.current = panel;
    this.root.style.display = panel === 'none' ? 'none' : 'flex';
    for (const key of Object.keys(this.panels)) {
      this.panels[key].style.display = key === panel ? 'flex' : 'none';
    }
    if (panel !== 'none') this.syncInputs();
  }

  showMain(): void { this.show('main'); }
  showPause(): void { this.show('pause'); }

  showFinish(timeSec: number, bestSec: number | null, isNewBest: boolean): void {
    this.root.querySelector('.finish-time')!.textContent = formatTime(timeSec);
    this.root.querySelector('.finish-best')!.textContent = bestSec !== null ? formatTime(bestSec) : '—';
    (this.root.querySelector('.new-best') as HTMLElement).style.display = isNewBest ? 'block' : 'none';
    this.show('finish');
  }

  hide(): void { this.show('none'); }

  get isOpen(): boolean { return this.current !== 'none'; }
}
