export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestart(): void;
  onQuit(): void;
  onSensitivity(multiplier: number): void;
  onReduceMotion(reduce: boolean): void;
}

const SENS_KEY = "rooftopflow.sens";
const MOTION_KEY = "rooftopflow.reduceMotion";

/** All full-screen menus: main, controls, pause, finish and loading. */
export class Menu {
  private menu: HTMLDivElement;
  private controls: HTMLDivElement;
  private pause: HTMLDivElement;
  private finish: HTMLDivElement;
  private loading: HTMLDivElement;

  sensMultiplier: number;
  reduceMotion: boolean;

  constructor(parent: HTMLElement, private cb: MenuCallbacks) {
    this.sensMultiplier = parseFloat(localStorage.getItem(SENS_KEY) || "1");
    this.reduceMotion = localStorage.getItem(MOTION_KEY) === "1";

    const wrap = document.createElement("div");
    wrap.innerHTML = this.template();
    parent.appendChild(wrap);

    this.menu = wrap.querySelector("#menu")!;
    this.controls = wrap.querySelector("#controls-panel")!;
    this.pause = wrap.querySelector("#pause")!;
    this.finish = wrap.querySelector("#finish")!;
    this.loading = wrap.querySelector("#loading")!;

    this.wire();
    this.applySettingsToUI();
  }

  private template(): string {
    return `
    <div id="loading" class="overlay">
      <div class="title">ROOFTOP <span class="flow">FLOW</span></div>
      <div class="spinner"></div>
      <div class="subtitle">Loading the city…</div>
    </div>

    <div id="menu" class="overlay hidden">
      <div class="menu-card">
        <div class="title">ROOFTOP<br/><span class="flow">FLOW</span></div>
        <div class="subtitle">First-person rooftop parkour</div>
        <div class="redbar"></div>
        <div class="btn-row">
          <button class="btn" data-act="start">START GAME</button>
          <button class="btn ghost" data-act="controls">CONTROLS</button>
        </div>
        <div class="settings">
          <div class="setting">
            <label>Mouse sensitivity</label>
            <input type="range" min="0.3" max="2.5" step="0.1" id="sens" />
            <span class="val" id="sens-val">1.0</span>
          </div>
          <div class="setting">
            <label>Reduce camera motion</label>
            <div class="toggle" id="motion"></div>
          </div>
        </div>
        <div class="hint-foot">Reach the red finish gate as fast as you can. Keep your momentum.</div>
      </div>
    </div>

    <div id="controls-panel" class="overlay hidden">
      <div class="menu-card">
        <div class="section-label">Controls</div>
        <div class="ctrl-grid">
          <div class="key">WASD</div><div class="act">Move</div>
          <div class="key">MOUSE</div><div class="act">Look</div>
          <div class="key">SHIFT</div><div class="act">Sprint</div>
          <div class="key">SPACE</div><div class="act">Jump (hold for higher)</div>
          <div class="key">CTRL / C</div><div class="act">Slide</div>
          <div class="key">E</div><div class="act">Vault obstacles</div>
          <div class="key">—</div><div class="act">Wall-run &amp; mantle happen automatically</div>
          <div class="key">R</div><div class="act">Respawn at checkpoint</div>
          <div class="key">ESC</div><div class="act">Pause</div>
        </div>
        <button class="btn" data-act="back">BACK</button>
      </div>
    </div>

    <div id="pause" class="overlay hidden">
      <div class="menu-card">
        <div class="title" style="font-size:clamp(40px,6vw,64px)">PAUSED</div>
        <div class="redbar"></div>
        <div class="btn-row">
          <button class="btn" data-act="resume">RESUME</button>
          <button class="btn ghost" data-act="restart">RESTART RUN</button>
          <button class="btn ghost" data-act="quit">MAIN MENU</button>
        </div>
        <div class="settings">
          <div class="setting">
            <label>Mouse sensitivity</label>
            <input type="range" min="0.3" max="2.5" step="0.1" id="sens2" />
            <span class="val" id="sens2-val">1.0</span>
          </div>
          <div class="setting">
            <label>Reduce camera motion</label>
            <div class="toggle" id="motion2"></div>
          </div>
        </div>
      </div>
    </div>

    <div id="finish" class="overlay hidden">
      <div class="menu-card">
        <div id="newbest" class="newbest hidden">New best time!</div>
        <div class="title">LEVEL<br/>COMPLETE</div>
        <div class="redbar"></div>
        <div class="time-block">
          <div class="tb"><span class="lbl">Your time</span><span class="v" id="finish-time">00:00.00</span></div>
          <div class="tb"><span class="lbl">Best time</span><span class="v" id="finish-best">--:--.--</span></div>
        </div>
        <div class="btn-row">
          <button class="btn" data-act="restart">RUN AGAIN</button>
          <button class="btn ghost" data-act="quit">MAIN MENU</button>
        </div>
      </div>
    </div>`;
  }

  private wire() {
    const click = (sel: string, fn: () => void) => {
      this.querySelectorAll(sel).forEach((b) => b.addEventListener("click", fn));
    };
    click('[data-act="start"]', () => this.cb.onStart());
    click('[data-act="controls"]', () => {
      this.menu.classList.add("hidden");
      this.controls.classList.remove("hidden");
    });
    click('[data-act="back"]', () => {
      this.controls.classList.add("hidden");
      this.menu.classList.remove("hidden");
    });
    click('[data-act="resume"]', () => this.cb.onResume());
    click('[data-act="restart"]', () => this.cb.onRestart());
    click('[data-act="quit"]', () => this.cb.onQuit());

    // Sensitivity sliders (menu + pause kept in sync).
    const sens = this.q<HTMLInputElement>("#sens");
    const sens2 = this.q<HTMLInputElement>("#sens2");
    const onSens = (v: number) => {
      this.sensMultiplier = v;
      localStorage.setItem(SENS_KEY, String(v));
      this.cb.onSensitivity(v);
      this.applySettingsToUI();
    };
    sens.addEventListener("input", () => onSens(parseFloat(sens.value)));
    sens2.addEventListener("input", () => onSens(parseFloat(sens2.value)));

    // Motion toggles.
    const toggleMotion = () => {
      this.reduceMotion = !this.reduceMotion;
      localStorage.setItem(MOTION_KEY, this.reduceMotion ? "1" : "0");
      this.cb.onReduceMotion(this.reduceMotion);
      this.applySettingsToUI();
    };
    this.q("#motion").addEventListener("click", toggleMotion);
    this.q("#motion2").addEventListener("click", toggleMotion);
  }

  private applySettingsToUI() {
    const s = this.sensMultiplier.toFixed(1);
    (this.q("#sens") as HTMLInputElement).value = String(this.sensMultiplier);
    (this.q("#sens2") as HTMLInputElement).value = String(this.sensMultiplier);
    this.q("#sens-val").textContent = s;
    this.q("#sens2-val").textContent = s;
    this.q("#motion").classList.toggle("on", this.reduceMotion);
    this.q("#motion2").classList.toggle("on", this.reduceMotion);
  }

  private q<T extends HTMLElement = HTMLElement>(sel: string): T {
    return document.querySelector(sel) as T;
  }
  private querySelectorAll(sel: string): HTMLElement[] {
    return Array.from(document.querySelectorAll(sel)) as HTMLElement[];
  }

  hideAll() {
    [this.menu, this.controls, this.pause, this.finish, this.loading].forEach((e) =>
      e.classList.add("hidden")
    );
  }
  showLoading() {
    this.hideAll();
    this.loading.classList.remove("hidden");
  }
  showMenu() {
    this.hideAll();
    this.menu.classList.remove("hidden");
  }
  showPause() {
    this.hideAll();
    this.pause.classList.remove("hidden");
  }
  showFinish(time: string, best: string, isBest: boolean) {
    this.hideAll();
    this.q("#finish-time").textContent = time;
    this.q("#finish-best").textContent = best;
    this.q("#newbest").classList.toggle("hidden", !isBest);
    this.finish.classList.remove("hidden");
  }
}
