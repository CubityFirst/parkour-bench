export interface Settings {
  sensitivity: number;
  reduceMotion: boolean;
  sound: boolean;
}

export class Menu {
  root: HTMLDivElement;
  private onStart: () => void;
  settings: Settings;
  private onSettings: (s: Settings) => void;

  constructor(parent: HTMLElement, settings: Settings, onStart: () => void, onSettings: (s: Settings) => void) {
    this.settings = settings;
    this.onStart = onStart;
    this.onSettings = onSettings;
    this.root = document.createElement("div");
    this.root.className = "overlay menu";
    this.root.innerHTML = `
      <div class="panel">
        <h1 class="title">ROOFTOP<span>FLOW</span></h1>
        <p class="subtitle">A first-person rooftop parkour run</p>
        <button class="btn primary" id="btn-start">START RUN</button>
        <div class="settings">
          <label>Mouse sensitivity <span id="sens-val">${settings.sensitivity.toFixed(2)}</span>
            <input type="range" id="set-sens" min="0.2" max="2.5" step="0.05" value="${settings.sensitivity}">
          </label>
          <label class="check">
            <input type="checkbox" id="set-motion" ${settings.reduceMotion ? "checked" : ""}> Reduce camera motion
          </label>
          <label class="check">
            <input type="checkbox" id="set-sound" ${settings.sound ? "checked" : ""}> Sound
          </label>
        </div>
        <div class="controls">
          <h3>CONTROLS</h3>
          <div class="grid">
            <span>WASD</span><span>Move</span>
            <span>Mouse</span><span>Look</span>
            <span>Shift</span><span>Sprint</span>
            <span>Space</span><span>Jump / Wall-jump</span>
            <span>Ctrl / C</span><span>Slide</span>
            <span>E</span><span>Vault</span>
            <span>R</span><span>Restart checkpoint</span>
            <span>Esc</span><span>Pause</span>
          </div>
          <p class="tip">Sprint toward the <b style="color:#e02318">red</b> markers. Run fast into walls while airborne to wall-run. Slide under low beams.</p>
        </div>
      </div>`;
    parent.appendChild(this.root);

    this.root.querySelector<HTMLButtonElement>("#btn-start")!.onclick = () => this.onStart();
    const sens = this.root.querySelector<HTMLInputElement>("#set-sens")!;
    const sensVal = this.root.querySelector<HTMLSpanElement>("#sens-val")!;
    sens.oninput = () => {
      this.settings.sensitivity = parseFloat(sens.value);
      sensVal.textContent = this.settings.sensitivity.toFixed(2);
      this.onSettings(this.settings);
    };
    this.root.querySelector<HTMLInputElement>("#set-motion")!.onchange = (e) => {
      this.settings.reduceMotion = (e.target as HTMLInputElement).checked;
      this.onSettings(this.settings);
    };
    this.root.querySelector<HTMLInputElement>("#set-sound")!.onchange = (e) => {
      this.settings.sound = (e.target as HTMLInputElement).checked;
      this.onSettings(this.settings);
    };
  }

  show(v: boolean) {
    this.root.style.display = v ? "flex" : "none";
  }
}

export class PauseMenu {
  root: HTMLDivElement;
  constructor(parent: HTMLElement, onResume: () => void, onRestart: () => void, onQuit: () => void) {
    this.root = document.createElement("div");
    this.root.className = "overlay pause";
    this.root.innerHTML = `
      <div class="panel small">
        <h2>PAUSED</h2>
        <button class="btn primary" id="p-resume">RESUME</button>
        <button class="btn" id="p-restart">RESTART LEVEL</button>
        <button class="btn" id="p-quit">MAIN MENU</button>
      </div>`;
    parent.appendChild(this.root);
    this.root.querySelector<HTMLButtonElement>("#p-resume")!.onclick = onResume;
    this.root.querySelector<HTMLButtonElement>("#p-restart")!.onclick = onRestart;
    this.root.querySelector<HTMLButtonElement>("#p-quit")!.onclick = onQuit;
    this.show(false);
  }
  show(v: boolean) {
    this.root.style.display = v ? "flex" : "none";
  }
}

export class FinishScreen {
  root: HTMLDivElement;
  private timeEl: HTMLDivElement;
  private bestEl: HTMLDivElement;
  constructor(parent: HTMLElement, onRestart: () => void, onMenu: () => void) {
    this.root = document.createElement("div");
    this.root.className = "overlay finish";
    this.root.innerHTML = `
      <div class="panel">
        <h1 class="title done">LEVEL<span>COMPLETE</span></h1>
        <div class="result">
          <div class="time" id="f-time">0.00s</div>
          <div class="best" id="f-best"></div>
        </div>
        <button class="btn primary" id="f-restart">RUN AGAIN</button>
        <button class="btn" id="f-menu">MAIN MENU</button>
      </div>`;
    parent.appendChild(this.root);
    this.timeEl = this.root.querySelector("#f-time")!;
    this.bestEl = this.root.querySelector("#f-best")!;
    this.root.querySelector<HTMLButtonElement>("#f-restart")!.onclick = onRestart;
    this.root.querySelector<HTMLButtonElement>("#f-menu")!.onclick = onMenu;
    this.show(false);
  }
  show(v: boolean) {
    this.root.style.display = v ? "flex" : "none";
  }
  setTimes(time: number, best: number, isNewBest: boolean) {
    this.timeEl.textContent = `${time.toFixed(2)}s`;
    this.bestEl.innerHTML = isNewBest
      ? `<span class="newbest">NEW BEST!</span>`
      : `Best: ${best.toFixed(2)}s`;
  }
}
