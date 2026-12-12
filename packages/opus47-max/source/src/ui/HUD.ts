import { formatTime } from "../game/GameState";

export class HUD {
  private hudEl: HTMLElement;
  private timerEl: HTMLElement;
  private sectionEl: HTMLElement;
  private hintEl: HTMLElement;
  private speedEl: HTMLElement;
  private stateTagEl: HTMLElement;
  private toastEl: HTMLElement;
  private crosshair: HTMLElement;
  private toastTimer: number | null = null;
  private hintTimer: number | null = null;

  constructor() {
    this.hudEl = document.getElementById("hud")!;
    this.timerEl = document.getElementById("timer")!;
    this.sectionEl = document.getElementById("section-label")!;
    this.hintEl = document.getElementById("hint")!;
    this.speedEl = document.getElementById("speed")!;
    this.stateTagEl = document.getElementById("state-tag")!;
    this.toastEl = document.getElementById("toast")!;
    this.crosshair = document.getElementById("crosshair")!;
  }

  show(): void {
    this.hudEl.classList.remove("hidden");
    this.crosshair.classList.remove("hidden");
  }

  hide(): void {
    this.hudEl.classList.add("hidden");
    this.crosshair.classList.add("hidden");
    this.clearHint();
    this.clearToast();
  }

  setTimer(seconds: number): void {
    this.timerEl.textContent = formatTime(seconds);
  }

  setSection(label: string): void {
    this.sectionEl.textContent = label;
  }

  setSpeed(speed: number, state: string): void {
    this.speedEl.textContent = `${(speed * 3.6).toFixed(0)} km/h · ${state.toUpperCase()}`;
  }

  setStateTag(label: string): void {
    this.stateTagEl.textContent = label;
    if (label) this.stateTagEl.classList.add("on");
    else this.stateTagEl.classList.remove("on");
  }

  hint(text: string, durationMs = 3500): void {
    this.hintEl.textContent = text;
    this.hintEl.classList.add("on");
    if (this.hintTimer) window.clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => {
      this.hintEl.classList.remove("on");
    }, durationMs);
  }

  clearHint(): void {
    if (this.hintTimer) window.clearTimeout(this.hintTimer);
    this.hintTimer = null;
    this.hintEl.classList.remove("on");
  }

  toast(text: string, durationMs = 1600): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add("on");
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove("on");
    }, durationMs);
  }

  clearToast(): void {
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = null;
    this.toastEl.classList.remove("on");
  }
}
