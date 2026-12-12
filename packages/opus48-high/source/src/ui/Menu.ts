/**
 * Menu — all the full-screen overlays: loading, main menu (with settings),
 * controls reference, pause menu and the finish screen. Communicates with the
 * game via a small set of callbacks and reads/writes GameState.settings.
 */

import { GameState, formatTime } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onToMenu: () => void;
}

export class Menu {
  private state: GameState;
  private cb: MenuCallbacks;

  private loading: HTMLElement;
  private menu: HTMLElement;
  private controls: HTMLElement;
  private pause: HTMLElement;
  private finish: HTMLElement;

  constructor(parent: HTMLElement, state: GameState, cb: MenuCallbacks) {
    this.state = state;
    this.cb = cb;

    const container = document.createElement('div');
    container.innerHTML = this.template();
    parent.appendChild(container);

    this.loading = container.querySelector('#loading')!;
    this.menu = container.querySelector('#menu')!;
    this.controls = container.querySelector('#controls-panel')!;
    this.pause = container.querySelector('#pause')!;
    this.finish = container.querySelector('#finish')!;

    this.wire(container);
    this.syncSettings(container);
  }

  private template(): string {
    return `
      <div id="loading">
        <div class="loader">
          <div class="mark"></div>
          <div class="txt">Building the city…</div>
        </div>
      </div>

      <div id="menu" class="overlay">
        <div class="menu-panel">
          <div class="brand"><div class="mark"></div><h1>ROOFTOP <span class="flow">FLOW</span></h1></div>
          <div class="tagline">Chain sprints, slides, wall-runs and vaults across the skyline. One route. Beat your time.</div>
          <div class="menu-actions">
            <button class="primary" data-act="start">Start Run</button>
            <button class="ghost" data-act="controls">Controls</button>
          </div>
          <div class="settings">
            <div class="setting">
              <label>Mouse Sensitivity</label>
              <div class="control">
                <input type="range" min="0.3" max="2" step="0.05" data-set="sens" />
                <span class="value" data-val="sens">1.0</span>
              </div>
            </div>
            <div class="setting">
              <label>Reduce Camera Motion</label>
              <div class="control"><div class="toggle" data-set="reduce"></div></div>
            </div>
            <div class="setting">
              <label>Sound</label>
              <div class="control"><div class="toggle" data-set="sound"></div></div>
            </div>
          </div>
        </div>
      </div>

      <div id="controls-panel" class="overlay hidden">
        <div class="menu-panel">
          <h2>Controls</h2>
          <div class="controls-grid">
            <span class="key">WASD</span><span class="desc">Move</span>
            <span class="key">Mouse</span><span class="desc">Look around</span>
            <span class="key">Shift</span><span class="desc">Sprint (hold)</span>
            <span class="key">Space</span><span class="desc">Jump — hold longer to jump higher</span>
            <span class="key">Ctrl / C</span><span class="desc">Slide (while running)</span>
            <span class="key">E</span><span class="desc">Vault / mantle</span>
            <span class="key">R</span><span class="desc">Restart from last checkpoint</span>
            <span class="key">Esc</span><span class="desc">Pause / release mouse</span>
          </div>
          <div class="tagline" style="margin:0 0 22px">
            Sprint alongside a <b style="color:var(--red)">red wall</b> in mid-air to wall-run across wide gaps.
            Slide under <b style="color:var(--red)">red ducts</b>. Red marks the way.
          </div>
          <div class="menu-actions">
            <button class="primary" data-act="controls-back">Back</button>
          </div>
        </div>
      </div>

      <div id="pause" class="overlay hidden">
        <div class="menu-panel pause-panel">
          <h2>Paused</h2>
          <div class="menu-actions">
            <button class="primary" data-act="resume">Resume</button>
            <button class="ghost" data-act="restart">Restart Run</button>
            <button class="ghost" data-act="tomenu">Main Menu</button>
          </div>
        </div>
      </div>

      <div id="finish" class="overlay hidden">
        <div class="finish-panel">
          <div class="kicker">Run Complete</div>
          <h1>LEVEL COMPLETE</h1>
          <div class="time-rows">
            <div class="time-row">
              <span class="label">Your Time</span>
              <span class="t" data-fin="time">0:00.000<span class="newbest hidden" data-fin="newbest">NEW BEST</span></span>
            </div>
            <div class="time-row best">
              <span class="label">Best Time</span>
              <span class="t" data-fin="best">—</span>
            </div>
          </div>
          <div class="menu-actions">
            <button class="primary" data-act="restart">Run Again</button>
            <button class="ghost" data-act="tomenu">Main Menu</button>
          </div>
        </div>
      </div>
    `;
  }

  private wire(root: HTMLElement) {
    root.querySelectorAll('[data-act]').forEach((el) => {
      el.addEventListener('click', () => {
        const act = (el as HTMLElement).dataset.act;
        switch (act) {
          case 'start':
            this.cb.onStart();
            break;
          case 'controls':
            this.menu.classList.add('hidden');
            this.controls.classList.remove('hidden');
            break;
          case 'controls-back':
            this.controls.classList.add('hidden');
            this.menu.classList.remove('hidden');
            break;
          case 'resume':
            this.cb.onResume();
            break;
          case 'restart':
            this.cb.onRestart();
            break;
          case 'tomenu':
            this.cb.onToMenu();
            break;
        }
      });
    });

    // Sensitivity slider
    const sens = root.querySelector('[data-set="sens"]') as HTMLInputElement;
    const sensVal = root.querySelector('[data-val="sens"]') as HTMLElement;
    sens.addEventListener('input', () => {
      this.state.settings.sensitivity = parseFloat(sens.value);
      sensVal.textContent = this.state.settings.sensitivity.toFixed(2);
      this.state.saveSettings();
    });

    // Toggles
    const reduce = root.querySelector('[data-set="reduce"]') as HTMLElement;
    reduce.addEventListener('click', () => {
      this.state.settings.reduceMotion = !this.state.settings.reduceMotion;
      reduce.classList.toggle('on', this.state.settings.reduceMotion);
      this.state.saveSettings();
    });
    const sound = root.querySelector('[data-set="sound"]') as HTMLElement;
    sound.addEventListener('click', () => {
      this.state.settings.sound = !this.state.settings.sound;
      sound.classList.toggle('on', this.state.settings.sound);
      this.state.saveSettings();
    });
  }

  private syncSettings(root: HTMLElement) {
    const sens = root.querySelector('[data-set="sens"]') as HTMLInputElement;
    const sensVal = root.querySelector('[data-val="sens"]') as HTMLElement;
    sens.value = String(this.state.settings.sensitivity);
    sensVal.textContent = this.state.settings.sensitivity.toFixed(2);
    (root.querySelector('[data-set="reduce"]') as HTMLElement).classList.toggle(
      'on',
      this.state.settings.reduceMotion,
    );
    (root.querySelector('[data-set="sound"]') as HTMLElement).classList.toggle(
      'on',
      this.state.settings.sound,
    );
  }

  hideLoading() {
    this.loading.classList.add('hidden');
  }

  showMenu() {
    this.menu.classList.remove('hidden');
    this.controls.classList.add('hidden');
    this.pause.classList.add('hidden');
    this.finish.classList.add('hidden');
  }

  hideMenu() {
    this.menu.classList.add('hidden');
    this.controls.classList.add('hidden');
  }

  showPause() {
    this.pause.classList.remove('hidden');
  }

  hidePause() {
    this.pause.classList.add('hidden');
  }

  showFinish(time: number, best: number | null, isBest: boolean) {
    const t = formatTime(time);
    const timeEl = this.finish.querySelector('[data-fin="time"]')!;
    const bestEl = this.finish.querySelector('[data-fin="best"]')!;
    const newbest = this.finish.querySelector('[data-fin="newbest"]')!;
    timeEl.childNodes[0].textContent = `${t.main}.${t.ms}`;
    if (best !== null) {
      const b = formatTime(best);
      bestEl.textContent = `${b.main}.${b.ms}`;
    } else {
      bestEl.textContent = '—';
    }
    newbest.classList.toggle('hidden', !isBest);
    this.finish.classList.remove('hidden');
  }

  hideFinish() {
    this.finish.classList.add('hidden');
  }
}
