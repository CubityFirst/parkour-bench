export class HUD {
  root: HTMLDivElement;
  private timerEl: HTMLDivElement;
  private speedEl: HTMLDivElement;
  private stateEl: HTMLDivElement;
  private hintEl: HTMLDivElement;
  private notifEl: HTMLDivElement;
  private notifTimer = 0;

  constructor(parent: HTMLElement) {
    this.root = document.createElement("div");
    this.root.className = "hud";
    this.root.innerHTML = `
      <div class="crosshair"></div>
      <div class="hud-top">
        <div class="timer" id="hud-timer">0.00</div>
      </div>
      <div class="hud-bottom">
        <div class="state" id="hud-state">RUN</div>
        <div class="speed" id="hud-speed">0 m/s</div>
      </div>
      <div class="hint" id="hud-hint"></div>
      <div class="notif" id="hud-notif"></div>
    `;
    parent.appendChild(this.root);
    this.timerEl = this.root.querySelector("#hud-timer")!;
    this.speedEl = this.root.querySelector("#hud-speed")!;
    this.stateEl = this.root.querySelector("#hud-state")!;
    this.hintEl = this.root.querySelector("#hud-hint")!;
    this.notifEl = this.root.querySelector("#hud-notif")!;
  }

  show(v: boolean) {
    this.root.style.display = v ? "block" : "none";
  }

  setTimer(t: number) {
    this.timerEl.textContent = t.toFixed(2);
  }
  setSpeed(s: number) {
    this.speedEl.textContent = `${s.toFixed(1)} m/s`;
  }
  setState(s: string) {
    this.stateEl.textContent = s;
  }
  setHint(s: string) {
    this.hintEl.textContent = s;
  }

  notify(text: string) {
    this.notifEl.textContent = text;
    this.notifEl.classList.remove("show");
    // reflow to restart animation
    void this.notifEl.offsetWidth;
    this.notifEl.classList.add("show");
  }

  update(dt: number) {
    if (this.notifTimer > 0) this.notifTimer -= dt;
  }
}
