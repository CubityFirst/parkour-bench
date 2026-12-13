/**
 * Minimal in-game HUD: crosshair, run timer, checkpoint toasts,
 * contextual hint line, interaction prompt, death fade and mute tag.
 */

const $ = (id: string): HTMLElement => document.getElementById(id)!;

export class HUD {
  private root = $("hud");
  private timer = $("timer");
  private cp = $("checkpoint-label");
  private cpNum = this.cp.querySelector("b")!;
  private hint = $("hint");
  private hintSpan = $("hint").querySelector("span")!;
  private interact = $("interact-hint");
  private interactSpan = $("interact-hint").querySelector("span")!;
  private fadeEl = $("fade");
  private muteTag = $("mute-tag");
  private cpTimeout = 0;
  private lastTimerText = "";

  show(on: boolean): void {
    this.root.classList.toggle("hidden", !on);
  }

  setTimer(text: string): void {
    if (text !== this.lastTimerText) {
      this.lastTimerText = text;
      this.timer.textContent = text;
    }
  }

  checkpoint(n: number, total: number): void {
    this.cpNum.textContent = `${n} / ${total}`;
    this.cp.classList.remove("show");
    void this.cp.offsetWidth; // restart animation
    this.cp.classList.add("show");
    window.clearTimeout(this.cpTimeout);
    this.cpTimeout = window.setTimeout(() => this.cp.classList.remove("show"), 2300);
  }

  setHint(text: string | null): void {
    const show = text !== null && text.length > 0;
    this.hint.style.opacity = show ? "1" : "0";
    this.hint.style.transition = "opacity 0.25s ease";
    if (text !== null && text !== this.hintSpan.textContent) {
      this.hintSpan.textContent = text;
    }
  }

  /** Contextual prompt above the bottom hint (e.g. "E — VAULT"). */
  setInteract(text: string | null): void {
    const show = text !== null;
    this.interact.classList.toggle("show", show);
    if (text && text !== this.interactSpan.textContent) {
      this.interactSpan.textContent = text;
    }
  }

  setMutedTag(show: boolean): void {
    this.muteTag.classList.toggle("hidden", !show);
  }

  /** Fade overlay: opacity 0..1, optional dark tint. CSS handles easing. */
  fade(alpha: number, dark = false): void {
    if (dark) this.fadeEl.classList.add("black");
    else this.fadeEl.classList.remove("black");
    this.fadeEl.style.opacity = String(alpha);
  }
}
