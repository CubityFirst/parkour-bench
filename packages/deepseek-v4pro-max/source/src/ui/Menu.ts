/**
 * Menu / pause / finish / controls screens plus the shared settings
 * (sensitivity, reduced camera motion, sound). Pure DOM wiring; the Game
 * supplies callbacks.
 */

export type ScreenId = "menu" | "pause" | "controls" | "finish" | "error" | null;

export interface MenuCallbacks {
  onStart(): void;
  onResume(): void;
  onRestart(): void;
  onToMenu(): void;
  onSensitivity(v: number): void;
  onMotionReduce(v: boolean): void;
  onSound(v: boolean): void;
}

const $ = (id: string): HTMLElement => document.getElementById(id)!;

export class Menu {
  sensitivity = 1;
  motionReduce = false;
  sound = true;

  private screens: Record<string, HTMLElement> = {
    menu: $("screen-menu"),
    pause: $("screen-pause"),
    controls: $("screen-controls"),
    finish: $("screen-finish"),
    error: $("screen-error"),
  };

  private sensIn = $("opt-sensitivity") as HTMLInputElement;
  private sensOut = $("opt-sensitivity-out");
  private sensP = $("opt-sensitivity-p") as HTMLInputElement;
  private sensPOut = $("opt-sensitivity-p-out");
  private motionIn = $("opt-motion") as HTMLInputElement;
  private motionP = $("opt-motion-p") as HTMLInputElement;
  private soundIn = $("opt-sound") as HTMLInputElement;
  private soundP = $("opt-sound-p") as HTMLInputElement;

  constructor(cbs: MenuCallbacks) {
    $("btn-start").addEventListener("click", () => cbs.onStart());
    $("btn-controls").addEventListener("click", () => this.show("controls"));
    $("btn-controls-back").addEventListener("click", () => this.show("menu"));
    $("btn-resume").addEventListener("click", () => cbs.onResume());
    $("btn-restart").addEventListener("click", () => cbs.onRestart());
    $("btn-pause-menu").addEventListener("click", () => cbs.onToMenu());
    $("btn-finish-restart").addEventListener("click", () => cbs.onRestart());
    $("btn-finish-menu").addEventListener("click", () => cbs.onToMenu());

    const syncSensOut = (): void => {
      const text = Number(this.sensitivity).toFixed(1);
      this.sensOut.textContent = text;
      this.sensPOut.textContent = text;
    };
    this.sensIn.addEventListener("input", () => {
      this.sensitivity = Number(this.sensIn.value);
      this.sensP.value = String(this.sensitivity);
      syncSensOut();
      cbs.onSensitivity(this.sensitivity);
    });
    this.sensP.addEventListener("input", () => {
      this.sensitivity = Number(this.sensP.value);
      this.sensIn.value = String(this.sensitivity);
      syncSensOut();
      cbs.onSensitivity(this.sensitivity);
    });

    const syncMotion = (): void => {
      this.motionP.checked = this.motionReduce;
      this.motionIn.checked = this.motionReduce;
    };
    this.motionIn.addEventListener("change", () => {
      this.motionReduce = this.motionIn.checked;
      syncMotion();
      cbs.onMotionReduce(this.motionReduce);
    });
    this.motionP.addEventListener("change", () => {
      this.motionReduce = this.motionP.checked;
      syncMotion();
      cbs.onMotionReduce(this.motionReduce);
    });

    const syncSound = (): void => {
      this.soundP.checked = this.sound;
      this.soundIn.checked = this.sound;
    };
    this.soundIn.addEventListener("change", () => {
      this.sound = this.soundIn.checked;
      syncSound();
      cbs.onSound(this.sound);
    });
    this.soundP.addEventListener("change", () => {
      this.sound = this.soundP.checked;
      syncSound();
      cbs.onSound(this.sound);
    });

    syncSensOut();
    syncMotion();
    syncSound();
    this.show("menu");
  }

  show(screen: ScreenId): void {
    for (const [id, el] of Object.entries(this.screens)) {
      el.classList.toggle("hidden", id !== screen);
    }
  }

  setBestLine(text: string): void {
    $("best-time-row").textContent = text;
  }

  showFinish(timeText: string, bestText: string, isNewBest: boolean): void {
    $("finish-time").textContent = timeText;
    $("finish-best").textContent = bestText;
    $("finish-newbest").classList.toggle("hidden", !isNewBest);
    this.show("finish");
  }

  setSensitivity(v: number): void {
    this.sensitivity = v;
    this.sensIn.value = String(v);
    this.sensP.value = String(v);
    this.sensOut.textContent = v.toFixed(1);
  }

  setSound(on: boolean): void {
    this.sound = on;
    this.soundIn.checked = on;
    this.soundP.checked = on;
  }
}
