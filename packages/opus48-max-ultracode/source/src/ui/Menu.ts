import { CAM } from '../core/constants';
import { GameState } from '../game/GameState';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  html?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (html !== undefined) e.innerHTML = html;
  return e;
}

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onSettingsChange: () => void;
}

/** All out-of-game screens: main menu, pause, finish, and the controls/settings panel. */
export class Menu {
  readonly root: HTMLDivElement;
  private readonly main: HTMLDivElement;
  private readonly pause: HTMLDivElement;
  private readonly finishPanel: HTMLDivElement;
  private readonly controls: HTMLDivElement;
  private readonly mainBest: HTMLDivElement;
  private readonly finishTime: HTMLDivElement;
  private readonly finishBest: HTMLDivElement;
  private readonly finishTag: HTMLDivElement;
  private controlsReturn: 'main' | 'pause' = 'main';

  // settings inputs (kept to refresh from state)
  private sensInput!: HTMLInputElement;
  private sensVal!: HTMLSpanElement;
  private motionInput!: HTMLInputElement;
  private volInput!: HTMLInputElement;

  constructor(
    parent: HTMLElement,
    private readonly state: GameState,
    private readonly cb: MenuCallbacks,
  ) {
    this.root = el('div', 'menu');

    // ---- Main menu ----
    this.main = el('div', 'panel main');
    this.main.appendChild(el('h1', 'title', 'ROOFTOP<span class="accent">FLOW</span>'));
    this.main.appendChild(el('p', 'subtitle', 'A first-person rooftop parkour sprint.'));
    this.mainBest = el('div', 'best-line', '');
    this.main.appendChild(this.mainBest);
    const startBtn = el('button', 'btn primary', 'START');
    startBtn.addEventListener('click', () => this.cb.onStart());
    this.main.appendChild(startBtn);
    const ctrlBtn = el('button', 'btn', 'CONTROLS &amp; SETTINGS');
    ctrlBtn.addEventListener('click', () => this.showControls('main'));
    this.main.appendChild(ctrlBtn);
    this.main.appendChild(el('p', 'tip', 'Keep your momentum. Red marks the way.'));
    this.root.appendChild(this.main);

    // ---- Pause ----
    this.pause = el('div', 'panel pause hidden');
    this.pause.appendChild(el('h2', '', 'PAUSED'));
    const resumeBtn = el('button', 'btn primary', 'RESUME');
    resumeBtn.addEventListener('click', () => this.cb.onResume());
    const restartBtn = el('button', 'btn', 'RESTART RUN');
    restartBtn.addEventListener('click', () => this.cb.onRestart());
    const pauseCtrlBtn = el('button', 'btn', 'CONTROLS & SETTINGS');
    pauseCtrlBtn.addEventListener('click', () => this.showControls('pause'));
    const pauseMenuBtn = el('button', 'btn ghost', 'MAIN MENU');
    pauseMenuBtn.addEventListener('click', () => this.cb.onMainMenu());
    this.pause.append(resumeBtn, restartBtn, pauseCtrlBtn, pauseMenuBtn);
    this.root.appendChild(this.pause);

    // ---- Finish ----
    this.finishPanel = el('div', 'panel finish hidden');
    this.finishPanel.appendChild(el('h2', 'complete', 'LEVEL COMPLETE'));
    this.finishTag = el('div', 'new-best hidden', 'NEW BEST!');
    this.finishPanel.appendChild(this.finishTag);
    const timeRow = el('div', 'result-row');
    timeRow.appendChild(el('span', 'result-k', 'TIME'));
    this.finishTime = el('div', 'result-v', '0.000');
    timeRow.appendChild(this.finishTime);
    this.finishPanel.appendChild(timeRow);
    const bestRow = el('div', 'result-row');
    bestRow.appendChild(el('span', 'result-k', 'BEST'));
    this.finishBest = el('div', 'result-v', '0.000');
    bestRow.appendChild(this.finishBest);
    this.finishPanel.appendChild(bestRow);
    const againBtn = el('button', 'btn primary', 'RUN AGAIN');
    againBtn.addEventListener('click', () => this.cb.onRestart());
    const finishMenuBtn = el('button', 'btn ghost', 'MAIN MENU');
    finishMenuBtn.addEventListener('click', () => this.cb.onMainMenu());
    this.finishPanel.append(againBtn, finishMenuBtn);
    this.root.appendChild(this.finishPanel);

    // ---- Controls & settings ----
    this.controls = el('div', 'panel controls hidden');
    this.controls.appendChild(el('h2', '', 'CONTROLS'));
    this.controls.appendChild(this.buildControlsList());
    this.controls.appendChild(this.buildSettings());
    const backBtn = el('button', 'btn primary', 'BACK');
    backBtn.addEventListener('click', () => this.back());
    this.controls.appendChild(backBtn);
    this.root.appendChild(this.controls);

    parent.appendChild(this.root);
    this.refresh();
  }

  private buildControlsList(): HTMLElement {
    const rows: Array<[string, string]> = [
      ['W A S D', 'Move'],
      ['Mouse', 'Look'],
      ['Shift', 'Sprint'],
      ['Space', 'Jump (hold = higher)'],
      ['Ctrl / C', 'Slide'],
      ['E', 'Vault / mantle'],
      ['R', 'Restart from checkpoint'],
      ['Esc', 'Pause'],
    ];
    const list = el('div', 'controls-list');
    for (const [k, v] of rows) {
      const row = el('div', 'control-row');
      row.appendChild(el('span', 'key', k));
      row.appendChild(el('span', 'act', v));
      list.appendChild(row);
    }
    return list;
  }

  private buildSettings(): HTMLElement {
    const wrap = el('div', 'settings');

    const sensRow = el('div', 'setting');
    sensRow.appendChild(el('label', '', 'Mouse sensitivity'));
    this.sensInput = el('input', 'slider');
    this.sensInput.type = 'range';
    this.sensInput.min = '1';
    this.sensInput.max = '100';
    this.sensVal = el('span', 'setting-val', '');
    this.sensInput.addEventListener('input', () => {
      const t = (parseFloat(this.sensInput.value) - 1) / 99;
      this.state.settings.sensitivity =
        CAM.mouseSensitivityMin + t * (CAM.mouseSensitivityMax - CAM.mouseSensitivityMin);
      this.sensVal.textContent = (this.state.settings.sensitivity * 1000).toFixed(2);
      this.cb.onSettingsChange();
      this.state.saveSettings();
    });
    const sensControls = el('div', 'setting-ctrl');
    sensControls.append(this.sensInput, this.sensVal);
    sensRow.appendChild(sensControls);
    wrap.appendChild(sensRow);

    const motionRow = el('div', 'setting');
    motionRow.appendChild(el('label', '', 'Reduce camera motion'));
    this.motionInput = el('input', 'toggle');
    this.motionInput.type = 'checkbox';
    this.motionInput.addEventListener('change', () => {
      this.state.settings.reducedMotion = this.motionInput.checked;
      this.cb.onSettingsChange();
      this.state.saveSettings();
    });
    const motionCtrl = el('div', 'setting-ctrl');
    motionCtrl.appendChild(this.motionInput);
    motionRow.appendChild(motionCtrl);
    wrap.appendChild(motionRow);

    const volRow = el('div', 'setting');
    volRow.appendChild(el('label', '', 'Volume'));
    this.volInput = el('input', 'slider');
    this.volInput.type = 'range';
    this.volInput.min = '0';
    this.volInput.max = '100';
    this.volInput.addEventListener('input', () => {
      this.state.settings.volume = parseFloat(this.volInput.value) / 100;
      this.cb.onSettingsChange();
      this.state.saveSettings();
    });
    const volCtrl = el('div', 'setting-ctrl');
    volCtrl.appendChild(this.volInput);
    volRow.appendChild(volCtrl);
    wrap.appendChild(volRow);

    return wrap;
  }

  /** Push current state.settings into the input widgets + best-time line. */
  refresh(): void {
    const s = this.state.settings;
    const t = (s.sensitivity - CAM.mouseSensitivityMin) / (CAM.mouseSensitivityMax - CAM.mouseSensitivityMin);
    this.sensInput.value = String(Math.round(1 + t * 99));
    this.sensVal.textContent = (s.sensitivity * 1000).toFixed(2);
    this.motionInput.checked = s.reducedMotion;
    this.volInput.value = String(Math.round(s.volume * 100));
    this.mainBest.textContent =
      this.state.bestTime !== null ? `Best: ${GameState.format(this.state.bestTime)}` : 'No best time yet';
  }

  private hideAll(): void {
    for (const p of [this.main, this.pause, this.finishPanel, this.controls]) p.classList.add('hidden');
  }

  showMain(): void {
    this.hideAll();
    this.refresh();
    this.root.classList.remove('hidden');
    this.root.classList.add('backdrop');
    this.main.classList.remove('hidden');
  }
  showPause(): void {
    this.hideAll();
    this.root.classList.remove('hidden');
    this.root.classList.add('backdrop');
    this.pause.classList.remove('hidden');
  }
  showFinish(result: { time: number; best: number; isNew: boolean }): void {
    this.hideAll();
    this.refresh();
    this.finishTime.textContent = GameState.format(result.time);
    this.finishBest.textContent = GameState.format(result.best);
    this.finishTag.classList.toggle('hidden', !result.isNew);
    this.root.classList.remove('hidden');
    this.root.classList.add('backdrop');
    this.finishPanel.classList.remove('hidden');
  }
  private showControls(from: 'main' | 'pause'): void {
    this.controlsReturn = from;
    this.hideAll();
    this.refresh();
    this.controls.classList.remove('hidden');
  }
  private back(): void {
    if (this.controlsReturn === 'pause') this.showPause();
    else this.showMain();
  }
  hide(): void {
    this.hideAll();
    this.root.classList.add('hidden');
    this.root.classList.remove('backdrop');
  }

  /** Remove the menu DOM (and, with it, every child button listener) from the page. */
  dispose(): void {
    this.root.remove();
  }
}
