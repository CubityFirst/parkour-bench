import { GameState } from '../game/GameState';

export class HUD {
  private root: HTMLElement;
  private hud: HTMLElement;
  private timer: HTMLElement;
  private hint: HTMLElement;
  private checkpointNotify: HTMLElement;
  private stateLabel: HTMLElement;
  private pauseMenu: HTMLElement;
  private finishScreen: HTMLElement;
  private deathOverlay: HTMLElement;
  private checkpointTimer = 0;

  constructor(container: HTMLElement) {
    this.root = container;
    this.root.innerHTML = `
      <div id="hud">
        <div id="crosshair"></div>
        <div id="timer">0.00</div>
        <div id="hint">SPRINT · JUMP · SLIDE · VAULT</div>
        <div id="checkpoint-notify">CHECKPOINT</div>
        <div id="state-label"></div>
      </div>
      <div id="pause-menu">
        <h2>PAUSED</h2>
        <button class="menu-btn" id="pause-resume">RESUME</button>
        <button class="menu-btn" id="pause-menu-btn">MAIN MENU</button>
      </div>
      <div id="finish-screen">
        <h2>LEVEL COMPLETE</h2>
        <div class="time-label">YOUR TIME</div>
        <div class="time-value" id="finish-time">0.00</div>
        <div class="best-label" id="finish-best"></div>
        <button class="menu-btn red" id="finish-restart">PLAY AGAIN</button>
        <button class="menu-btn" id="finish-menu">MAIN MENU</button>
      </div>
      <div id="death-overlay"></div>
    `;

    this.hud = this.root.querySelector('#hud')!;
    this.timer = this.root.querySelector('#timer')!;
    this.hint = this.root.querySelector('#hint')!;
    this.checkpointNotify = this.root.querySelector('#checkpoint-notify')!;
    this.stateLabel = this.root.querySelector('#state-label')!;
    this.pauseMenu = this.root.querySelector('#pause-menu')!;
    this.finishScreen = this.root.querySelector('#finish-screen')!;
    this.deathOverlay = this.root.querySelector('#death-overlay')!;
  }

  showHUD(visible: boolean) {
    this.hud.classList.toggle('visible', visible);
  }

  showPause(visible: boolean, onResume: () => void, onMenu: () => void) {
    this.pauseMenu.classList.toggle('visible', visible);
    if (visible) {
      this.root.querySelector('#pause-resume')!.addEventListener('click', onResume, { once: true });
      this.root.querySelector('#pause-menu-btn')!.addEventListener('click', onMenu, { once: true });
    }
  }

  showFinish(state: GameState, onRestart: () => void, onMenu: () => void) {
    this.finishScreen.classList.add('visible');
    (this.root.querySelector('#finish-time') as HTMLElement).textContent = state.formatTime(state.elapsedMs);
    const best = this.root.querySelector('#finish-best') as HTMLElement;
    best.textContent = state.bestMs ? `BEST: ${state.formatTime(state.bestMs)}` : '';
    this.root.querySelector('#finish-restart')!.addEventListener('click', onRestart, { once: true });
    this.root.querySelector('#finish-menu')!.addEventListener('click', onMenu, { once: true });
  }

  hideFinish() {
    this.finishScreen.classList.remove('visible');
  }

  updateTimer(ms: number, state: GameState) {
    this.timer.textContent = state.formatTime(ms);
  }

  notifyCheckpoint() {
    this.checkpointNotify.classList.add('show');
    this.checkpointTimer = 2;
  }

  flashDeath() {
    this.deathOverlay.classList.add('flash');
    setTimeout(() => this.deathOverlay.classList.remove('flash'), 400);
  }

  setHint(text: string) {
    this.hint.textContent = text;
  }

  setStateLabel(text: string) {
    this.stateLabel.textContent = text;
  }

  update(dt: number) {
    if (this.checkpointTimer > 0) {
      this.checkpointTimer -= dt;
      if (this.checkpointTimer <= 0) {
        this.checkpointNotify.classList.remove('show');
      }
    }
  }
}
