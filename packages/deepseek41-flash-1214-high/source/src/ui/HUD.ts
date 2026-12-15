import { TOTAL_CHECKPOINTS } from '../game/GameState';
import { clamp, damp, formatTime } from '../utils/math';
import { CheckpointDef } from '../world/Checkpoints';
import { HintZone } from '../world/Level';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing UI element #${id}`);
  return node as T;
}

/** Minimal in-game HUD: timer, chapter, checkpoints, hints, toast and speed. */
export class HUD {
  private readonly root = el<HTMLDivElement>('hud');
  private readonly chapterNum = el<HTMLSpanElement>('hud-chapter-num');
  private readonly chapterIndex = el<HTMLSpanElement>('hud-chapter-total');
  private readonly chapterName = el<HTMLSpanElement>('hud-chapter-name');
  private readonly timer = el<HTMLSpanElement>('hud-timer');
  private readonly cpCount = el<HTMLSpanElement>('hud-cp-count');
  private readonly best = el<HTMLSpanElement>('hud-best');
  private readonly progress = el<HTMLDivElement>('hud-progress');
  private readonly crosshair = el<HTMLDivElement>('hud-crosshair');
  private readonly stateLabel = el<HTMLDivElement>('hud-state');
  private readonly cpBanner = el<HTMLDivElement>('hud-checkpoint-banner');
  private readonly cpBannerNum = el<HTMLSpanElement>('cp-banner-num');
  private readonly cpBannerName = el<HTMLSpanElement>('cp-banner-name');
  private readonly toast = el<HTMLDivElement>('hud-toast');
  private readonly hint = el<HTMLDivElement>('hud-hint');
  private readonly hintKeys = el<HTMLDivElement>('hud-hint-keys');
  private readonly hintText = el<HTMLDivElement>('hud-hint-text');
  private readonly speedValue = el<HTMLSpanElement>('hud-speed-value');
  private readonly speedFill = el<HTMLElement>('hud-speed-fill');
  private readonly speedBox = el<HTMLDivElement>('hud-speed');
  private readonly fxSpeed = el<HTMLDivElement>('fx-speed');

  private readonly nodes: HTMLSpanElement[] = [];
  private hintTimer = 0;
  private bannerTimer = 0;
  private toastTimer = 0;
  private shownSpeed = 0;
  private lastTimerText = '';
  private readonly baseTitle: Record<string, string> = {};

  constructor() {
    this.progress.innerHTML = '';
    for (let i = 0; i < 6; i++) {
      const node = document.createElement('span');
      node.className = 'progress-node';
      node.dataset.step = String(i);
      this.progress.appendChild(node);
      this.nodes.push(node);
    }
    const labels = ['Start', 'First Steps', 'Rooftop Jumps', 'Low Clearance', 'Wall Run', 'Final Sprint'];
    this.nodes.forEach((n, i) => {
      n.title = labels[i] ?? '';
    });
    this.setBest(null);
    this.updateTimer(0);
    this.setVisible(false);
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('is-hidden', !visible);
    if (!visible) {
      this.fxSpeed.style.opacity = '0';
    }
  }

  setChapter(index: number, name: string): void {
    const num = String(index).padStart(2, '0');
    this.chapterNum.textContent = num;
    this.chapterIndex.textContent = num;
    this.chapterName.textContent = name;
  }

  updateTimer(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.lastTimerText) {
      this.lastTimerText = text;
      this.timer.textContent = text;
    }
  }

  setCheckpoint(current: number): void {
    this.cpCount.textContent = String(current);
    this.nodes.forEach((node, i) => {
      node.classList.toggle('is-done', i <= current);
      node.classList.toggle('is-current', i === current + 1 && current < TOTAL_CHECKPOINTS);
    });
  }

  setProgressComplete(): void {
    this.nodes.forEach((node) => {
      node.classList.add('is-done');
      node.classList.remove('is-current');
    });
  }

  setBest(best: number | null): void {
    const text = best === null ? '--:--.--' : formatTime(best);
    this.best.textContent = text;
  }

  /** Reserve the last digit width so the timer does not jitter. */
  setHint(zone: HintZone, duration = 5.2): void {
    this.hintKeys.innerHTML = '';
    zone.keys.forEach((key, i) => {
      if (i > 0) {
        const sep = document.createElement('span');
        sep.className = 'hint-key-sep';
        sep.textContent = '+';
        this.hintKeys.appendChild(sep);
      }
      const kbd = document.createElement('kbd');
      kbd.textContent = key;
      this.hintKeys.appendChild(kbd);
    });
    this.hintText.textContent = zone.text;
    this.hintTimer = duration;
    this.hint.classList.remove('is-visible');
    // Restart the entry animation.
    void this.hint.offsetWidth;
    this.hint.classList.add('is-visible');
  }

  showCheckpointBanner(def: CheckpointDef, duration = 3.4): void {
    this.cpBannerNum.textContent = String(def.index).padStart(2, '0');
    this.cpBannerName.textContent = def.name;
    this.bannerTimer = duration;
    this.cpBanner.classList.remove('is-visible');
    void this.cpBanner.offsetWidth;
    this.cpBanner.classList.add('is-visible');
  }

  showToast(text: string, duration = 2.2): void {
    this.toast.textContent = text;
    this.toastTimer = duration;
    this.toast.classList.add('is-visible');
  }

  clearTransient(): void {
    this.hintTimer = 0;
    this.bannerTimer = 0;
    this.toastTimer = 0;
    this.hint.classList.remove('is-visible');
    this.cpBanner.classList.remove('is-visible');
    this.toast.classList.remove('is-visible');
  }

  update(dt: number, speed: number, ready: boolean, stateText: string, vaultReady: boolean): void {
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.hint.classList.remove('is-visible');
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.cpBanner.classList.remove('is-visible');
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast.classList.remove('is-visible');
    }

    this.crosshair.classList.toggle('is-vaultable', vaultReady);
    const label = stateText || (vaultReady ? 'VAULT READY' : '');
    if (this.stateLabel.textContent !== label) this.stateLabel.textContent = label;
    this.stateLabel.classList.toggle('is-visible', label.length > 0);
    this.stateLabel.classList.toggle('is-vault', !stateText && vaultReady);

    if (!ready) {
      this.shownSpeed = damp(this.shownSpeed, 0, 10, dt);
    } else {
      this.shownSpeed = damp(this.shownSpeed, speed, 12, dt);
    }
    this.speedValue.textContent = this.shownSpeed.toFixed(1);
    const ratio = clamp(this.shownSpeed / 12.3, 0, 1);
    this.speedFill.style.transform = `scaleX(${ratio.toFixed(3)})`;
    this.speedBox.classList.toggle('is-fast', this.shownSpeed > 8.6);
    this.speedBox.classList.toggle('is-sliding', stateText === 'SLIDE');
    this.fxSpeed.style.opacity = ready ? String(clamp((this.shownSpeed - 7.2) / 5.0, 0, 0.95) * 0.85) : '0';
  }
}
