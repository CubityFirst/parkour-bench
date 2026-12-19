import { formatTime } from '../game/GameState';
import { PlayerHudSnapshot } from '../player/PlayerController';

export class HUD {
  private readonly root = document.getElementById('hud')!;
  private readonly timerEl = document.getElementById('hud-timer')!;
  private readonly sectionEl = document.getElementById('hud-section')!;
  private readonly progressFill = document.getElementById('hud-progress-fill')!;
  private readonly speedEl = document.getElementById('hud-speed')!;
  private readonly crosshairEl = document.getElementById('crosshair')!;
  private readonly cpBannerEl = document.getElementById('checkpoint-banner')!;
  private readonly cpNameEl = document.getElementById('cp-name')!;
  private readonly actionPromptEl = document.getElementById('action-prompt')!;
  private readonly actionLabelEl = document.getElementById('action-label')!;
  private readonly contextHintEl = document.getElementById('context-hint')!;
  private readonly screenFxEl = document.getElementById('screen-fx')!;

  private bannerTimer = 0;
  private lastHint = '';

  setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  showCheckpoint(name: string): void {
    this.cpNameEl.textContent = name;
    this.cpBannerEl.classList.remove('hidden');
    // Restart animation cleanly
    this.cpBannerEl.style.animation = 'none';
    void this.cpBannerEl.offsetHeight;
    this.cpBannerEl.style.animation = '';
    this.bannerTimer = 2.4;
  }

  update(
    dt: number,
    runTimeSec: number,
    sectionName: string,
    progress: number,
    snapshot: PlayerHudSnapshot,
    hint: string | null
  ): void {
    this.timerEl.textContent = formatTime(runTimeSec);
    this.sectionEl.textContent = sectionName;
    this.progressFill.style.width = `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%`;
    this.speedEl.innerHTML = `${snapshot.speed.toFixed(1)} <small>m/s</small>`;

    this.crosshairEl.classList.toggle('active-target', snapshot.canVault);
    this.crosshairEl.classList.toggle('fast', snapshot.speed > 10.2);

    if (snapshot.canVault) {
      this.actionPromptEl.classList.remove('hidden');
      this.actionLabelEl.textContent = snapshot.isVaultMantle ? 'MANTLE' : 'VAULT';
    } else if (snapshot.isWallRunning) {
      this.actionPromptEl.classList.remove('hidden');
      this.actionLabelEl.textContent = 'WALL RUN';
    } else {
      this.actionPromptEl.classList.add('hidden');
    }

    const nextHint = hint ?? '';
    if (nextHint !== this.lastHint) {
      this.lastHint = nextHint;
      if (nextHint) {
        this.contextHintEl.textContent = nextHint;
        this.contextHintEl.classList.remove('hidden');
      } else {
        this.contextHintEl.classList.add('hidden');
      }
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.cpBannerEl.classList.add('hidden');
      }
    }

    // Subtle speed vignette when sprinting/sliding fast
    const fxStrength = Math.max(0, Math.min(1, (snapshot.speed - 9.8) / 5.5));
    this.screenFxEl.style.opacity = fxStrength.toFixed(3);
  }
}
