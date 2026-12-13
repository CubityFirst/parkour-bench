import { GameState } from '../game/GameState';

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestart(): void;
  onSensitivity(value: number): void;
  onMotion(reduced: boolean): void;
  onMute(muted: boolean): void;
}

export interface MenuSettings {
  sensitivity: number; // 0.5..2.0 multiplier
  reduceMotion: boolean;
  muted: boolean;
}

/** Main menu, controls panel, settings, pause menu and finish screen. */
export class Menu {
  readonly root: HTMLDivElement;

  constructor(parent: HTMLElement, private cb: MenuCallbacks, private settings: MenuSettings) {
    this.root = document.createElement('div');
    this.root.className = 'menu-layer';
    this.root.innerHTML = this.template();
    parent.appendChild(this.root);
    this.wire();
    this.showMain();
  }

  private template(): string {
    return `
      <div class="screen" id="screen-main">
        <div class="brand">
          <h1>ROOFTOP<span>FLOW</span></h1>
          <p class="tagline">Keep your momentum. Never stop running.</p>
        </div>
        <div class="menu-buttons">
          <button class="btn primary" id="btn-start">START GAME</button>
          <button class="btn" id="btn-controls">CONTROLS</button>
        </div>
        <div class="settings">
          <label class="setting">
            <span>Mouse sensitivity</span>
            <input type="range" id="set-sens" min="0.5" max="2" step="0.05" value="${this.settings.sensitivity}" />
          </label>
          <label class="setting checkbox">
            <input type="checkbox" id="set-motion" ${this.settings.reduceMotion ? 'checked' : ''} />
            <span>Reduce camera motion</span>
          </label>
          <label class="setting checkbox">
            <input type="checkbox" id="set-mute" ${this.settings.muted ? 'checked' : ''} />
            <span>Mute audio</span>
          </label>
        </div>
        <p class="footer-hint">Click START, then move the mouse to look. Esc to pause.</p>
      </div>

      <div class="screen hidden" id="screen-controls">
        <h2>CONTROLS</h2>
        <table class="controls-table">
          <tr><td>WASD</td><td>Move</td></tr>
          <tr><td>Mouse</td><td>Look</td></tr>
          <tr><td>Shift</td><td>Sprint</td></tr>
          <tr><td>Space</td><td>Jump (hold for higher)</td></tr>
          <tr><td>Ctrl / C</td><td>Slide</td></tr>
          <tr><td>E</td><td>Vault / interact</td></tr>
          <tr><td>R</td><td>Restart from checkpoint</td></tr>
          <tr><td>Esc</td><td>Pause</td></tr>
        </table>
        <p class="tip">Run along red walls to wall-run. Slide under red vents. Jump off walls to cross big gaps.</p>
        <button class="btn" id="btn-controls-back">BACK</button>
      </div>

      <div class="screen hidden" id="screen-pause">
        <h2>PAUSED</h2>
        <div class="menu-buttons">
          <button class="btn primary" id="btn-resume">RESUME</button>
          <button class="btn" id="btn-restart-pause">RESTART LEVEL</button>
        </div>
        <div class="settings">
          <label class="setting">
            <span>Mouse sensitivity</span>
            <input type="range" id="set-sens2" min="0.5" max="2" step="0.05" value="${this.settings.sensitivity}" />
          </label>
          <label class="setting checkbox">
            <input type="checkbox" id="set-motion2" ${this.settings.reduceMotion ? 'checked' : ''} />
            <span>Reduce camera motion</span>
          </label>
          <label class="setting checkbox">
            <input type="checkbox" id="set-mute2" ${this.settings.muted ? 'checked' : ''} />
            <span>Mute audio</span>
          </label>
        </div>
      </div>

      <div class="screen hidden" id="screen-finish">
        <h2 class="finish-title">LEVEL COMPLETE</h2>
        <div class="finish-times">
          <div class="time-row"><span>Time</span><strong id="finish-time">0:00.00</strong></div>
          <div class="time-row"><span>Best</span><strong id="finish-best">—</strong></div>
        </div>
        <div class="menu-buttons">
          <button class="btn primary" id="btn-finish-restart">RUN AGAIN</button>
        </div>
      </div>
    `;
  }

  private wire(): void {
    const q = <T extends HTMLElement>(id: string) => this.root.querySelector<T>(`#${id}`)!;

    q<HTMLButtonElement>('btn-start').onclick = () => this.cb.onStart();
    q<HTMLButtonElement>('btn-controls').onclick = () => this.showControls();
    q<HTMLButtonElement>('btn-controls-back').onclick = () => this.showMain();
    q<HTMLButtonElement>('btn-resume').onclick = () => this.cb.onResume();
    q<HTMLButtonElement>('btn-restart-pause').onclick = () => this.cb.onRestart();
    q<HTMLButtonElement>('btn-finish-restart').onclick = () => this.cb.onRestart();

    const bindSens = (el: HTMLInputElement) => {
      el.oninput = () => {
        const v = parseFloat(el.value);
        this.settings.sensitivity = v;
        this.cb.onSensitivity(v);
        this.syncInputs();
      };
    };
    const bindMotion = (el: HTMLInputElement) => {
      el.onchange = () => {
        this.settings.reduceMotion = el.checked;
        this.cb.onMotion(el.checked);
        this.syncInputs();
      };
    };
    const bindMute = (el: HTMLInputElement) => {
      el.onchange = () => {
        this.settings.muted = el.checked;
        this.cb.onMute(el.checked);
        this.syncInputs();
      };
    };
    bindSens(q<HTMLInputElement>('set-sens'));
    bindSens(q<HTMLInputElement>('set-sens2'));
    bindMotion(q<HTMLInputElement>('set-motion'));
    bindMotion(q<HTMLInputElement>('set-motion2'));
    bindMute(q<HTMLInputElement>('set-mute'));
    bindMute(q<HTMLInputElement>('set-mute2'));
  }

  private syncInputs(): void {
    const q = <T extends HTMLElement>(id: string) => this.root.querySelector<T>(`#${id}`);
    const sens = [q<HTMLInputElement>('set-sens'), q<HTMLInputElement>('set-sens2')];
    const motion = [q<HTMLInputElement>('set-motion'), q<HTMLInputElement>('set-motion2')];
    const mute = [q<HTMLInputElement>('set-mute'), q<HTMLInputElement>('set-mute2')];
    sens.forEach((e) => e && (e.value = String(this.settings.sensitivity)));
    motion.forEach((e) => e && (e.checked = this.settings.reduceMotion));
    mute.forEach((e) => e && (e.checked = this.settings.muted));
  }

  private screens(): NodeListOf<HTMLElement> {
    return this.root.querySelectorAll<HTMLElement>('.screen');
  }

  private show(id: string): void {
    this.screens().forEach((s) => s.classList.add('hidden'));
    this.root.querySelector(`#${id}`)!.classList.remove('hidden');
    this.root.style.display = 'flex';
  }

  showMain(): void { this.show('screen-main'); }
  showControls(): void { this.show('screen-controls'); }
  showPause(): void { this.show('screen-pause'); }

  showFinish(time: number, best: number | null): void {
    this.root.querySelector('#finish-time')!.textContent = GameState.format(time);
    this.root.querySelector('#finish-best')!.textContent = best !== null ? GameState.format(best) : '—';
    this.show('screen-finish');
  }

  hide(): void {
    this.root.style.display = 'none';
  }
}
