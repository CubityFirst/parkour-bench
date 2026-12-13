import { formatTime } from '../utils/math';

const $ = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing UI element: #${id}`);
  return element as T;
};

export class HUD {
  private readonly root = $('hud');
  private readonly timer = $('hud-timer');
  private readonly section = $('hud-section');
  private readonly checkpoint = $('hud-checkpoint');
  private readonly hint = $('hud-hint');
  private readonly speed = $('hud-speed');
  private readonly crosshair = $('crosshair');
  private readonly actionPrompt = $('action-prompt');
  private readonly actionText = $('action-prompt-text');
  private readonly actionKey = document.querySelector('#action-prompt .key') as HTMLElement;
  private readonly checkpointToast = $('checkpoint-toast');
  private readonly cpIndex = $('cp-index');
  private readonly sectionToast = $('section-toast');
  private readonly sectionNum = document.querySelector('.section-num') as HTMLElement;
  private readonly sectionTitle = $('section-toast-title');
  private readonly fallToast = $('fall-toast');
  private readonly speedVignette = $('speed-vignette');
  private readonly toast = $('toast');

  private lastTimerText = '';
  private lastSpeed = -1;
  private hintTimeout: number | null = null;
  private checkpointTimeout: number | null = null;
  private sectionTimeout: number | null = null;
  private fallTimeout: number | null = null;
  private toastTimeout: number | null = null;

  constructor() {
    this.root.classList.add('hidden');
  }

  show(): void {
    this.root.classList.remove('hidden');
    this.root.classList.remove('hud-dim');
  }

  hide(): void {
    this.root.classList.add('hidden');
  }

  dim(dim: boolean): void {
    this.root.classList.toggle('hud-dim', dim);
  }

  setTimer(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.lastTimerText) {
      this.timer.textContent = text;
      this.lastTimerText = text;
    }
  }

  setSection(index: number, title: string): void {
    const text = `${index.toString().padStart(2, '0')} · ${title}`;
    if (this.section.textContent !== text) this.section.textContent = text;
  }

  setCheckpoint(index: number, total: number): void {
    this.checkpoint.textContent = `CP ${Math.min(index + 1, total).toString().padStart(2, '0')} / ${total
      .toString()
      .padStart(2, '0')}`;
  }

  setSpeed(kmh: number): void {
    const rounded = Math.round(kmh);
    if (rounded !== this.lastSpeed) {
      this.speed.textContent = rounded.toString();
      this.lastSpeed = rounded;
    }
    const intensity = Math.max(0, Math.min(1, (kmh - 26) / 26));
    this.speedVignette.style.opacity = (intensity * 0.8).toFixed(2);
  }

  setActionPrompt(text: string | null, key = 'E'): void {
    if (text) {
      this.actionText.textContent = text;
      this.actionKey.textContent = key;
      this.actionPrompt.classList.remove('hidden');
      this.crosshair.classList.add('action');
    } else {
      this.actionPrompt.classList.add('hidden');
      this.crosshair.classList.remove('action');
    }
  }

  showHint(html: string, duration = 3.6): void {
    if (this.hintTimeout !== null) window.clearTimeout(this.hintTimeout);
    this.hint.innerHTML = html;
    this.hint.classList.add('show');
    this.hintTimeout = window.setTimeout(() => {
      this.hint.classList.remove('show');
      this.hintTimeout = null;
    }, duration * 1000);
  }

  showCheckpointToast(index: number, total: number): void {
    this.cpIndex.textContent = `${index.toString().padStart(2, '0')} / ${total
      .toString()
      .padStart(2, '0')}`;
    this.checkpointToast.classList.add('show');
    if (this.checkpointTimeout !== null) window.clearTimeout(this.checkpointTimeout);
    this.checkpointTimeout = window.setTimeout(() => {
      this.checkpointToast.classList.remove('show');
      this.checkpointTimeout = null;
    }, 2200);
  }

  showSectionToast(index: number, title: string): void {
    this.sectionNum.textContent = index.toString().padStart(2, '0');
    this.sectionTitle.textContent = title;
    this.sectionToast.classList.add('show');
    if (this.sectionTimeout !== null) window.clearTimeout(this.sectionTimeout);
    this.sectionTimeout = window.setTimeout(() => {
      this.sectionToast.classList.remove('show');
      this.sectionTimeout = null;
    }, 3200);
  }

  showFallToast(text = 'RECOVERING · LAST CHECKPOINT'): void {
    this.fallToast.textContent = text;
    this.fallToast.classList.add('show');
    if (this.fallTimeout !== null) window.clearTimeout(this.fallTimeout);
    this.fallTimeout = window.setTimeout(() => {
      this.fallToast.classList.remove('show');
      this.fallTimeout = null;
    }, 1700);
  }

  showToast(text: string, duration = 2.4): void {
    this.toast.textContent = text;
    this.toast.classList.remove('hidden');
    if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => {
      this.toast.classList.add('hidden');
      this.toastTimeout = null;
    }, duration * 1000);
  }

  resetHints(): void {
    if (this.hintTimeout !== null) window.clearTimeout(this.hintTimeout);
    this.hintTimeout = null;
    this.hint.classList.remove('show');
    this.hint.innerHTML = '';
    this.setActionPrompt(null);
  }
}
