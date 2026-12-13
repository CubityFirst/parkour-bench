import { formatTime } from '../game/GameState';

/** Thin DOM wrapper for the in-game heads-up display. */
export class HUD {
  private root = el('hud');
  private timer = el('timer-value');
  private best = el('best-value');
  private progressFill = el('progress-fill');
  private progressLabel = el('progress-label');
  private speedFill = el('speed-fill');
  private hint = el('hint');
  private toast = el('checkpoint-toast');
  private toastText = el('checkpoint-text');
  private banner = el('move-banner');
  private bannerText = el('move-banner-text');

  private toastTimer = 0;
  private bannerTimer = 0;
  private currentHint = '';

  show(bestTime: number | null): void {
    this.root.classList.remove('hidden');
    this.setBest(bestTime);
  }

  hide(): void {
    this.root.classList.add('hidden');
  }

  setBest(bestTime: number | null): void {
    this.best.textContent = bestTime ? `BEST ${formatTime(bestTime)}` : 'NO TIME SET';
  }

  update(dt: number, time: number, speed: number, progress: number, label: string): void {
    this.timer.textContent = formatTime(time);
    const pct = Math.max(0, Math.min(1, progress)) * 100;
    this.progressFill.style.width = `${pct.toFixed(1)}%`;
    this.progressLabel.textContent = label;
    this.speedFill.style.width = `${Math.min(1, speed / 12) * 100}%`;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast.classList.add('hidden');
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner.classList.remove('show');
    }
  }

  setHint(html: string | null): void {
    const text = html ?? '';
    if (text === this.currentHint) return;
    this.currentHint = text;
    if (!text) {
      this.hint.classList.add('hidden');
      return;
    }
    this.hint.innerHTML = text;
    this.hint.classList.remove('hidden');
  }

  flashCheckpoint(label: string, splitSeconds?: number): void {
    this.toastText.textContent = splitSeconds
      ? `CHECKPOINT — ${label} — ${formatTime(splitSeconds)}`
      : `CHECKPOINT — ${label}`;
    this.toast.classList.remove('hidden');
    this.toastTimer = 2.6;
  }

  flashMove(text: string, duration = 0.9): void {
    this.bannerText.textContent = text;
    this.banner.classList.add('show');
    this.bannerTimer = duration;
  }

  resetTransient(): void {
    this.toastTimer = 0;
    this.bannerTimer = 0;
    this.toast.classList.add('hidden');
    this.banner.classList.remove('show');
    this.hint.classList.add('hidden');
    this.currentHint = '';
  }
}

function el(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing UI element #${id}`);
  return node;
}
