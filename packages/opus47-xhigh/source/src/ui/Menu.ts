import { formatTime } from './HUD';

type Settings = {
  sensitivity: number;
  reducedMotion: boolean;
  muted: boolean;
};

export class Menu {
  readonly root: HTMLDivElement;
  readonly pause: HTMLDivElement;
  readonly finish: HTMLDivElement;
  readonly clickToPlay: HTMLDivElement;
  readonly loading: HTMLDivElement;
  private finishTimeEl: HTMLDivElement;
  private finishBestEl: HTMLDivElement;
  private finishNewBest: HTMLDivElement;
  private settings: Settings;
  private onStartCb: (() => void) | null = null;
  private onResumeCb: (() => void) | null = null;
  private onRestartCb: (() => void) | null = null;
  private onMainMenuCb: (() => void) | null = null;
  private onSettingsCb: ((s: Settings) => void) | null = null;

  constructor(parent: HTMLElement, settings: Settings) {
    this.settings = { ...settings };

    this.loading = this.makeLoading();
    parent.appendChild(this.loading);

    this.root = this.makeMain();
    parent.appendChild(this.root);

    this.pause = this.makePause();
    parent.appendChild(this.pause);

    const finishEls = this.makeFinish();
    this.finish = finishEls.root;
    this.finishTimeEl = finishEls.time;
    this.finishBestEl = finishEls.best;
    this.finishNewBest = finishEls.newBest;
    parent.appendChild(this.finish);

    this.clickToPlay = this.makeClickToPlay();
    parent.appendChild(this.clickToPlay);
  }

  onStart(cb: () => void) { this.onStartCb = cb; }
  onResume(cb: () => void) { this.onResumeCb = cb; }
  onRestart(cb: () => void) { this.onRestartCb = cb; }
  onMainMenu(cb: () => void) { this.onMainMenuCb = cb; }
  onSettings(cb: (s: Settings) => void) { this.onSettingsCb = cb; }

  showMain() { setVisible(this.root, true); setVisible(this.pause, false); setVisible(this.finish, false); setVisible(this.clickToPlay, false); }
  showPause() { setVisible(this.pause, true); setVisible(this.clickToPlay, false); }
  hidePause() { setVisible(this.pause, false); }
  showFinish(time: number, best: number, isNewBest: boolean) {
    this.finishTimeEl.textContent = formatTime(time);
    this.finishBestEl.textContent = formatTime(best);
    this.finishNewBest.style.display = isNewBest ? 'block' : 'none';
    setVisible(this.finish, true);
    setVisible(this.clickToPlay, false);
  }
  hideAll() {
    setVisible(this.root, false);
    setVisible(this.pause, false);
    setVisible(this.finish, false);
  }
  showLoading() { setVisible(this.loading, true); }
  hideLoading() { setVisible(this.loading, false); }
  showClickToPlay() { setVisible(this.clickToPlay, true); }
  hideClickToPlay() { setVisible(this.clickToPlay, false); }

  private emitSettings() {
    if (this.onSettingsCb) this.onSettingsCb({ ...this.settings });
  }

  private makeMain(): HTMLDivElement {
    const root = div('overlay');
    root.id = 'main-menu';
    const panel = div('panel');

    const title = div('title');
    title.innerHTML = 'ROOFTOP <span class="red">FLOW</span>';
    panel.appendChild(title);
    panel.appendChild(divText('subtitle', 'A rooftop parkour run'));

    panel.appendChild(divText('section-title', 'Run'));
    const start = buttonText('Start Run');
    start.onclick = () => this.onStartCb && this.onStartCb();
    panel.appendChild(start);

    panel.appendChild(div('hr'));
    panel.appendChild(divText('section-title', 'Controls'));

    const grid = div('controls-grid');
    const pairs: Array<[string, string]> = [
      ['WASD', 'Move'],
      ['MOUSE', 'Look'],
      ['SHIFT', 'Sprint'],
      ['SPACE', 'Jump'],
      ['CTRL / C', 'Slide'],
      ['E', 'Vault / mantle'],
      ['R', 'Restart checkpoint'],
      ['ESC', 'Pause'],
    ];
    for (const [k, v] of pairs) {
      const kE = document.createElement('div'); kE.className = 'k'; kE.textContent = k; grid.appendChild(kE);
      const vE = document.createElement('div'); vE.className = 'v'; vE.textContent = v; grid.appendChild(vE);
    }
    panel.appendChild(grid);

    panel.appendChild(divText('section-title', 'Settings'));
    panel.appendChild(this.buildSettings());

    panel.appendChild(div('hr'));
    const foot = div('menu-footer');
    foot.textContent = 'Reach the red gate to finish • falls respawn at last checkpoint';
    panel.appendChild(foot);

    root.appendChild(panel);
    return root;
  }

  private buildSettings(): HTMLDivElement {
    const wrap = div('settings-wrap');

    const row1 = div('row');
    const lbl1 = document.createElement('label');
    lbl1.textContent = 'Mouse sensitivity';
    const rng = document.createElement('input');
    rng.type = 'range';
    rng.min = '5';
    rng.max = '100';
    rng.step = '1';
    rng.value = String(Math.round(this.settings.sensitivity * 100));
    rng.oninput = () => {
      this.settings.sensitivity = Number(rng.value) / 100;
      this.emitSettings();
    };
    row1.appendChild(lbl1);
    row1.appendChild(rng);
    wrap.appendChild(row1);

    const row2 = div('row');
    const lbl2 = document.createElement('label');
    lbl2.textContent = 'Reduced camera motion';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = this.settings.reducedMotion;
    cb.onchange = () => {
      this.settings.reducedMotion = cb.checked;
      this.emitSettings();
    };
    row2.appendChild(lbl2);
    row2.appendChild(cb);
    wrap.appendChild(row2);

    const row3 = div('row');
    const lbl3 = document.createElement('label');
    lbl3.textContent = 'Mute audio';
    const cb2 = document.createElement('input');
    cb2.type = 'checkbox';
    cb2.checked = this.settings.muted;
    cb2.onchange = () => {
      this.settings.muted = cb2.checked;
      this.emitSettings();
    };
    row3.appendChild(lbl3);
    row3.appendChild(cb2);
    wrap.appendChild(row3);

    return wrap;
  }

  private makePause(): HTMLDivElement {
    const root = div('overlay hidden');
    root.id = 'pause-menu';
    const panel = div('panel');
    const title = div('title');
    title.innerHTML = 'PAUSE<span class="red">D</span>';
    panel.appendChild(title);
    panel.appendChild(divText('subtitle', 'Press ESC again to resume'));

    const resume = buttonText('Resume Run');
    resume.onclick = () => this.onResumeCb && this.onResumeCb();
    panel.appendChild(resume);

    const restart = buttonText('Restart Run', 'secondary');
    restart.onclick = () => this.onRestartCb && this.onRestartCb();
    panel.appendChild(restart);

    const menu = buttonText('Main Menu', 'secondary');
    menu.onclick = () => this.onMainMenuCb && this.onMainMenuCb();
    panel.appendChild(menu);

    panel.appendChild(div('hr'));
    panel.appendChild(divText('section-title', 'Settings'));
    panel.appendChild(this.buildSettings());

    root.appendChild(panel);
    return root;
  }

  private makeFinish(): { root: HTMLDivElement; time: HTMLDivElement; best: HTMLDivElement; newBest: HTMLDivElement } {
    const root = div('overlay hidden');
    root.id = 'finish-screen';
    const panel = div('panel');
    const title = div('title');
    title.innerHTML = 'LEVEL <span class="red">COMPLETE</span>';
    panel.appendChild(title);
    panel.appendChild(divText('subtitle', 'Rooftop Flow'));

    const newBest = div('section-title');
    newBest.textContent = '★ New best time!';
    newBest.style.color = 'var(--red)';
    newBest.style.display = 'none';
    panel.appendChild(newBest);

    const grid = div('stat-grid');
    const b1 = div('stat-box');
    b1.appendChild(divText('label', 'TIME'));
    const t1 = div('value');
    t1.textContent = '00:00.000';
    b1.appendChild(t1);
    grid.appendChild(b1);
    const b2 = div('stat-box');
    b2.appendChild(divText('label', 'BEST'));
    const t2 = div('value record');
    t2.textContent = '—';
    b2.appendChild(t2);
    grid.appendChild(b2);
    panel.appendChild(grid);

    const retry = buttonText('Restart Run');
    retry.onclick = () => this.onRestartCb && this.onRestartCb();
    panel.appendChild(retry);

    const menu = buttonText('Main Menu', 'secondary');
    menu.onclick = () => this.onMainMenuCb && this.onMainMenuCb();
    panel.appendChild(menu);

    root.appendChild(panel);
    return { root, time: t1, best: t2, newBest };
  }

  private makeClickToPlay(): HTMLDivElement {
    const root = div('hidden');
    root.id = 'click-to-play';
    root.textContent = 'Click to play';
    return root;
  }

  private makeLoading(): HTMLDivElement {
    const root = div('');
    root.id = 'loading';
    root.textContent = 'Loading rooftops...';
    return root;
  }
}

function div(cls: string): HTMLDivElement {
  const d = document.createElement('div');
  d.className = cls;
  return d;
}

function divText(cls: string, txt: string): HTMLDivElement {
  const d = div(cls);
  d.textContent = txt;
  return d;
}

function buttonText(txt: string, extra = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = 'btn' + (extra ? ' ' + extra : '');
  b.textContent = txt;
  return b;
}

function setVisible(el: HTMLDivElement, v: boolean): void {
  if (v) el.classList.remove('hidden');
  else el.classList.add('hidden');
}
