import { GameSettings, formatTime } from '../game/GameState';

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
  onRestartCheckpoint: () => void;
  onSettingsChange: (settings: GameSettings) => void;
}

export class Menu {
  private readonly mainOverlay: HTMLDivElement;
  private readonly controlsOverlay: HTMLDivElement;
  private readonly pauseOverlay: HTMLDivElement;
  private readonly finishOverlay: HTMLDivElement;

  private readonly finishTimeEl: HTMLParagraphElement;
  private readonly finishBestEl: HTMLParagraphElement;

  constructor(container: HTMLElement, settings: GameSettings, cb: MenuCallbacks) {
    // MAIN MENU
    this.mainOverlay = document.createElement('div');
    this.mainOverlay.className = 'overlay';
    this.mainOverlay.innerHTML = `
      <div class="panel">
        <div class="brand-bar"></div>
        <h1 class="title">ROOFTOP <span>FLOW</span></h1>
        <p class="subtitle">Momentum-based first-person rooftop parkour</p>
        <div class="btn-group">
          <button id="btn-start" class="btn btn-primary">START GAME</button>
          <button id="btn-controls" class="btn">CONTROLS</button>
        </div>
        <div class="settings">
          <label class="setting-row">
            <span>Mouse Sensitivity</span>
            <input id="opt-sens" type="range" min="0.2" max="2.5" step="0.1" value="${settings.mouseSensitivity}" />
          </label>
          <label class="setting-row">
            <span>Reduce Camera Motion</span>
            <input id="opt-motion" type="checkbox" ${settings.reduceMotion ? 'checked' : ''} />
          </label>
        </div>
      </div>
    `;

    // CONTROLS OVERLAY
    this.controlsOverlay = document.createElement('div');
    this.controlsOverlay.className = 'overlay hidden';
    this.controlsOverlay.innerHTML = `
      <div class="panel">
        <div class="brand-bar"></div>
        <h2 class="section-title">CONTROLS</h2>
        <div class="controls-grid">
          <div><kbd>WASD</kbd> Move</div>
          <div><kbd>Mouse</kbd> Look around</div>
          <div><kbd>Shift</kbd> Sprint</div>
          <div><kbd>Space</kbd> Jump / Wall-jump</div>
          <div><kbd>Ctrl / C</kbd> Slide</div>
          <div><kbd>E</kbd> Vault obstacle</div>
          <div><kbd>R</kbd> Restart checkpoint</div>
          <div><kbd>Esc</kbd> Pause / Unlock mouse</div>
        </div>
        <button id="btn-controls-back" class="btn btn-primary">BACK</button>
      </div>
    `;

    // PAUSE OVERLAY
    this.pauseOverlay = document.createElement('div');
    this.pauseOverlay.className = 'overlay hidden';
    this.pauseOverlay.innerHTML = `
      <div class="panel">
        <div class="brand-bar"></div>
        <h2 class="section-title">PAUSED</h2>
        <div class="btn-group">
          <button id="btn-resume" class="btn btn-primary">RESUME</button>
          <button id="btn-cp" class="btn">RESTART CHECKPOINT</button>
          <button id="btn-pause-restart" class="btn">RESTART LEVEL</button>
        </div>
      </div>
    `;

    // FINISH OVERLAY
    this.finishOverlay = document.createElement('div');
    this.finishOverlay.className = 'overlay hidden';
    this.finishOverlay.innerHTML = `
      <div class="panel">
        <div class="brand-bar"></div>
        <h2 class="section-title">LEVEL <span>COMPLETE</span></h2>
        <p class="stat-line" id="finish-time">TIME: 00:00.00</p>
        <p class="stat-line subtle" id="finish-best">BEST: --:--.--</p>
        <div class="btn-group">
          <button id="btn-finish-restart" class="btn btn-primary">RESTART</button>
        </div>
      </div>
    `;

    container.append(this.mainOverlay, this.controlsOverlay, this.pauseOverlay, this.finishOverlay);

    this.finishTimeEl = this.finishOverlay.querySelector('#finish-time')!;
    this.finishBestEl = this.finishOverlay.querySelector('#finish-best')!;

    this.mainOverlay.querySelector('#btn-start')!.addEventListener('click', cb.onStart);
    this.mainOverlay.querySelector('#btn-controls')!.addEventListener('click', () => {
      this.mainOverlay.classList.add('hidden');
      this.controlsOverlay.classList.remove('hidden');
    });
    this.controlsOverlay.querySelector('#btn-controls-back')!.addEventListener('click', () => {
      this.controlsOverlay.classList.add('hidden');
      this.mainOverlay.classList.remove('hidden');
    });

    this.pauseOverlay.querySelector('#btn-resume')!.addEventListener('click', cb.onResume);
    this.pauseOverlay.querySelector('#btn-cp')!.addEventListener('click', cb.onRestartCheckpoint);
    this.pauseOverlay.querySelector('#btn-pause-restart')!.addEventListener('click', cb.onRestart);
    this.finishOverlay.querySelector('#btn-finish-restart')!.addEventListener('click', cb.onRestart);

    const sensInput = this.mainOverlay.querySelector('#opt-sens') as HTMLInputElement;
    const motionInput = this.mainOverlay.querySelector('#opt-motion') as HTMLInputElement;
    const emitSettings = () => {
      cb.onSettingsChange({
        mouseSensitivity: parseFloat(sensInput.value) || 1.0,
        reduceMotion: motionInput.checked,
      });
    };
    sensInput.addEventListener('input', emitSettings);
    motionInput.addEventListener('change', emitSettings);
  }

  public showMain(): void {
    this.hideAll();
    this.mainOverlay.classList.remove('hidden');
  }

  public showPause(): void {
    this.hideAll();
    this.pauseOverlay.classList.remove('hidden');
  }

  public showFinish(timeSeconds: number, bestSeconds: number | null, isNewBest: boolean): void {
    this.hideAll();
    this.finishTimeEl.textContent = `TIME: ${formatTime(timeSeconds)}`;
    const bestLabel = bestSeconds !== null ? formatTime(bestSeconds) : formatTime(timeSeconds);
    this.finishBestEl.textContent = isNewBest
      ? `BEST: ${bestLabel} (NEW BEST!)`
      : `BEST: ${bestLabel}`;
    this.finishOverlay.classList.remove('hidden');
  }

  public hideAll(): void {
    this.mainOverlay.classList.add('hidden');
    this.controlsOverlay.classList.add('hidden');
    this.pauseOverlay.classList.add('hidden');
    this.finishOverlay.classList.add('hidden');
  }
}
