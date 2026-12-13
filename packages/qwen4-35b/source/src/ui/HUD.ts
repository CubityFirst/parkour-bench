/**
 * Minimal DOM-based HUD: crosshair, run timer, contextual hints,
 * checkpoint notifications, respawn fade and a speed vignette.
 */
export class HUD {
  private root: HTMLElement;
  private crosshair: HTMLElement;
  private timerEl: HTMLElement;
  private hintEl: HTMLElement;
  private notificationEl: HTMLElement;
  private fadeEl: HTMLElement;
  private speedlinesEl: HTMLElement;

  private hintTimeout: number | null = null;
  private notificationTimeout: number | null = null;

  constructor() {
    this.root = document.getElementById('hud')!;
    this.crosshair = document.getElementById('crosshair')!;
    this.timerEl = document.getElementById('timer')!;
    this.hintEl = document.getElementById('hint')!;
    this.notificationEl = document.getElementById('notification')!;
    this.fadeEl = document.getElementById('fade')!;
    this.speedlinesEl = document.getElementById('speedlines')!;
  }

  public show(): void {
    this.root.classList.remove('hidden');
  }

  public hide(): void {
    this.root.classList.add('hidden');
    this.hideHint();
    this.hideNotification();
  }

  /** mm:ss.hh */
  public static formatTime(ms: number): string {
    const total = Math.max(0, ms);
    const m = Math.floor(total / 60000);
    const s = Math.floor((total % 60000) / 1000);
    const hh = Math.floor((total % 1000) / 10);
    return `${m}:${s.toString().padStart(2, '0')}.${hh.toString().padStart(2, '0')}`;
  }

  public setTimer(ms: number): void {
    this.timerEl.textContent = HUD.formatTime(ms);
  }

  public showHint(text: string, durationMs = 4200): void {
    this.hintEl.textContent = text;
    this.hintEl.classList.remove('hidden');
    if (this.hintTimeout !== null) window.clearTimeout(this.hintTimeout);
    this.hintTimeout = window.setTimeout(() => this.hideHint(), durationMs);
  }

  public hideHint(): void {
    this.hintEl.classList.add('hidden');
  }

  public showNotification(html: string, durationMs = 2600): void {
    this.notificationEl.innerHTML = html;
    this.notificationEl.classList.remove('hidden');
    if (this.notificationTimeout !== null)
      window.clearTimeout(this.notificationTimeout);
    this.notificationTimeout = window.setTimeout(
      () => this.hideNotification(),
      durationMs
    );
  }

  public hideNotification(): void {
    this.notificationEl.classList.add('hidden');
  }

  /** Crosshair reacts to parkour moves. */
  public setCrosshairActive(active: boolean): void {
    this.crosshair.classList.toggle('active', active);
  }

  /** Speed vignette 0..1. */
  public setSpeedIntensity(v: number): void {
    this.speedlinesEl.style.opacity = String(Math.min(1, Math.max(0, v)));
  }

  /** Respawn fade: true = black out, false = reveal. Resolves after transition. */
  public async fade(on: boolean): Promise<void> {
    this.fadeEl.classList.toggle('on', on);
    await new Promise((r) => setTimeout(r, 300));
  }
}