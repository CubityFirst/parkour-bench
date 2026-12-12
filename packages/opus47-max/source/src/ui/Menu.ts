import { formatTime, GameSettings } from "../game/GameState";

export interface MenuCallbacks {
  onStart: () => void;
  onResume: () => void;
  onRestartRun: () => void;
  onRestartLevel: () => void;
  onQuitToMenu: () => void;
  onFinishRetry: () => void;
  onSensitivityChange: (v: number) => void;
  onMotionChange: (on: boolean) => void;
}

export class Menu {
  private menuEl: HTMLElement;
  private controlsEl: HTMLElement;
  private pauseEl: HTMLElement;
  private finishEl: HTMLElement;
  private focusPrompt: HTMLElement;
  private loadingEl: HTMLElement;

  private settings: GameSettings;
  private cb: MenuCallbacks;

  constructor(settings: GameSettings, cb: MenuCallbacks) {
    this.settings = settings;
    this.cb = cb;

    this.menuEl = document.getElementById("menu")!;
    this.controlsEl = document.getElementById("controls")!;
    this.pauseEl = document.getElementById("pause")!;
    this.finishEl = document.getElementById("finish")!;
    this.focusPrompt = document.getElementById("focus-prompt")!;
    this.loadingEl = document.getElementById("loading")!;

    this.wire();
  }

  private wire(): void {
    document.getElementById("btn-start")!.addEventListener("click", () => this.cb.onStart());
    document.getElementById("btn-controls")!.addEventListener("click", () => this.showControls());
    document.getElementById("btn-controls-back")!.addEventListener("click", () => this.hideControls());

    document.getElementById("btn-resume")!.addEventListener("click", () => this.cb.onResume());
    document.getElementById("btn-restart-run")!.addEventListener("click", () => this.cb.onRestartRun());
    document.getElementById("btn-restart-level")!.addEventListener("click", () => this.cb.onRestartLevel());
    document.getElementById("btn-quit")!.addEventListener("click", () => this.cb.onQuitToMenu());

    document.getElementById("btn-retry")!.addEventListener("click", () => this.cb.onFinishRetry());
    document.getElementById("btn-quit-finish")!.addEventListener("click", () => this.cb.onQuitToMenu());

    // Settings (main menu)
    const sens = document.getElementById("opt-sensitivity") as HTMLInputElement;
    const sensVal = document.getElementById("opt-sensitivity-val") as HTMLElement;
    const motion = document.getElementById("opt-motion") as HTMLInputElement;
    sens.value = String(this.settings.sensitivity);
    motion.checked = this.settings.cameraMotion;
    sensVal.textContent = (+sens.value).toFixed(2);
    sens.addEventListener("input", () => {
      sensVal.textContent = (+sens.value).toFixed(2);
      this.settings.sensitivity = +sens.value;
      this.cb.onSensitivityChange(this.settings.sensitivity);
      // sync pause slider too
      const p = document.getElementById("pause-sensitivity") as HTMLInputElement;
      p.value = sens.value;
    });
    motion.addEventListener("change", () => {
      this.settings.cameraMotion = motion.checked;
      this.cb.onMotionChange(motion.checked);
      const p = document.getElementById("pause-motion") as HTMLInputElement;
      p.checked = motion.checked;
    });

    // Settings (pause)
    const pSens = document.getElementById("pause-sensitivity") as HTMLInputElement;
    const pMotion = document.getElementById("pause-motion") as HTMLInputElement;
    pSens.value = String(this.settings.sensitivity);
    pMotion.checked = this.settings.cameraMotion;
    pSens.addEventListener("input", () => {
      this.settings.sensitivity = +pSens.value;
      this.cb.onSensitivityChange(this.settings.sensitivity);
      sens.value = pSens.value;
      sensVal.textContent = (+pSens.value).toFixed(2);
    });
    pMotion.addEventListener("change", () => {
      this.settings.cameraMotion = pMotion.checked;
      this.cb.onMotionChange(pMotion.checked);
      motion.checked = pMotion.checked;
    });

    // Focus prompt click
    this.focusPrompt.addEventListener("click", () => this.cb.onResume());
  }

  showMenu(): void {
    this.menuEl.classList.remove("hidden");
    this.hideControls();
    this.hidePause();
    this.hideFinish();
    this.hideFocusPrompt();
  }
  hideMenu(): void { this.menuEl.classList.add("hidden"); }

  showControls(): void { this.controlsEl.classList.remove("hidden"); this.menuEl.classList.add("hidden"); }
  hideControls(): void {
    this.controlsEl.classList.add("hidden");
    // if not in game, bring menu back
    if (this.pauseEl.classList.contains("hidden") && this.finishEl.classList.contains("hidden")) {
      this.menuEl.classList.remove("hidden");
    }
  }

  showPause(): void { this.pauseEl.classList.remove("hidden"); this.hideFocusPrompt(); }
  hidePause(): void { this.pauseEl.classList.add("hidden"); }

  showFocusPrompt(): void { this.focusPrompt.classList.remove("hidden"); }
  hideFocusPrompt(): void { this.focusPrompt.classList.add("hidden"); }

  showFinish(time: number, best: number | null, isPB: boolean, delta: number | null): void {
    document.getElementById("finish-time")!.textContent = formatTime(time);
    document.getElementById("finish-best")!.textContent = best == null ? formatTime(time) : formatTime(best);
    const deltaEl = document.getElementById("finish-delta")!;
    if (isPB) {
      deltaEl.textContent = delta == null ? "NEW RECORD" : `NEW RECORD · −${formatTime(Math.abs(delta))}`;
      deltaEl.classList.add("pb");
    } else {
      deltaEl.textContent = delta == null ? "" : `+${formatTime(delta)}`;
      deltaEl.classList.remove("pb");
    }
    this.finishEl.classList.remove("hidden");
  }
  hideFinish(): void { this.finishEl.classList.add("hidden"); }

  setLoading(progress: number | null, label?: string): void {
    const fill = this.loadingEl.querySelector(".fill") as HTMLElement;
    const text = this.loadingEl.querySelector("div:last-of-type") as HTMLElement;
    if (progress == null) {
      this.loadingEl.classList.add("hidden");
      return;
    }
    this.loadingEl.classList.remove("hidden");
    fill.style.width = Math.max(0, Math.min(100, progress * 100)).toFixed(0) + "%";
    if (label) text.textContent = label;
  }
}
