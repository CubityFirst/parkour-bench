import { GameState } from "../game/GameState";

/** In-game heads-up display: crosshair, timer, speed, section, hints, pops. */
export class HUD {
  readonly root: HTMLDivElement;
  private timerEl: HTMLDivElement;
  private speedEl: HTMLDivElement;
  private sectionEl: HTMLDivElement;
  private hintEl: HTMLDivElement;
  private popEl: HTMLDivElement;
  private fadeEl: HTMLDivElement;
  private hintTimer = 0;

  constructor(parent: HTMLElement) {
    this.root = document.createElement("div");
    this.root.id = "hud";
    this.root.className = "hidden";
    this.root.innerHTML = `
      <div id="vignette"></div>
      <div id="crosshair"></div>
      <div id="timer">00:00.00</div>
      <div id="speed"><span class="num">0</span> KM/H</div>
      <div id="section-label"><div class="n">SECTION 1</div><div class="t">Tutorial</div></div>
      <div id="hint"></div>
      <div id="checkpoint-pop"></div>
      <div id="fade"></div>
    `;
    parent.appendChild(this.root);
    this.timerEl = this.root.querySelector("#timer")!;
    this.speedEl = this.root.querySelector("#speed")!;
    this.sectionEl = this.root.querySelector("#section-label")!;
    this.hintEl = this.root.querySelector("#hint")!;
    this.popEl = this.root.querySelector("#checkpoint-pop")!;
    this.fadeEl = this.root.querySelector("#fade")!;
  }

  show() {
    this.root.classList.remove("hidden");
  }
  hide() {
    this.root.classList.add("hidden");
  }

  update(time: number, speedMs: number, sectionName: string, sectionIndex: number, dt: number) {
    this.timerEl.textContent = GameState.format(time);
    const kmh = Math.round(speedMs * 3.6);
    (this.speedEl.querySelector(".num") as HTMLElement).textContent = String(kmh);
    (this.sectionEl.querySelector(".n") as HTMLElement).textContent = `SECTION ${sectionIndex}`;
    (this.sectionEl.querySelector(".t") as HTMLElement).textContent = sectionName;

    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.hintEl.classList.remove("show");
    }
  }

  showHint(text: string, seconds = 4) {
    this.hintEl.textContent = text;
    this.hintEl.classList.add("show");
    this.hintTimer = seconds;
  }

  popCheckpoint(name: string) {
    this.popEl.textContent = `CHECKPOINT · ${name.toUpperCase()}`;
    this.popEl.classList.remove("pop");
    // force reflow to restart the animation
    void this.popEl.offsetWidth;
    this.popEl.classList.add("pop");
  }

  flash() {
    this.fadeEl.classList.add("on");
    setTimeout(() => this.fadeEl.classList.remove("on"), 180);
  }
}
