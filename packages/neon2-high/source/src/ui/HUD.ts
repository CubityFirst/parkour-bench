import { formatTime, SectionInfo } from '../game/GameState';
import { ActionPrompt } from '../player/ParkourSystem';

export class HUD {
  private root = document.getElementById('hud')!;
  private sectionLabel = document.getElementById('hud-section-label')!;
  private sectionName = document.getElementById('hud-section-name')!;
  private checkpointCount = document.getElementById('hud-checkpoint-count')!;
  private timerEl = document.getElementById('hud-timer')!;
  private bestEl = document.getElementById('hud-best')!;
  private speedFill = document.getElementById('hud-speed-fill')!;
  private speedText = document.getElementById('hud-speed-text')!;
  private bannerEl = document.getElementById('hud-banner')!;
  private crosshairEl = document.getElementById('crosshair')!;
  private actionPromptEl = document.getElementById('hud-action-prompt')!;
  private hintEl = document.getElementById('hud-hint')!;
  private speedOverlay = document.getElementById('speed-overlay')!;

  private bannerTimer = 0;

  public show(): void {
    this.root.classList.remove('hidden');
  }

  public hide(): void {
    this.root.classList.add('hidden');
    this.speedOverlay.style.opacity = '0';
  }

  public setSection(section: SectionInfo, reached: number, total: number): void {
    this.sectionLabel.textContent = section.code;
    this.sectionName.textContent = section.name;
    this.checkpointCount.textContent = `CHECKPOINT ${reached} / ${total}`;
  }

  public setBestTime(best: number | null): void {
    this.bestEl.textContent = best !== null ? `BEST ${formatTime(best)}` : 'BEST --:--.--';
  }

  public showBanner(text: string, duration = 2.4): void {
    this.bannerEl.textContent = text;
    this.bannerEl.classList.add('visible');
    this.bannerTimer = duration;
  }

  public update(
    dt: number,
    elapsedTime: number,
    speed: number,
    isSpecialMove: boolean,
    prompt: ActionPrompt | null,
    hint: string | null,
    reduceMotion: boolean,
  ): void {
    this.timerEl.textContent = formatTime(elapsedTime);

    const speedPct = Math.min(100, (speed / 14.0) * 100);
    this.speedFill.style.width = `${speedPct.toFixed(1)}%`;
    this.speedText.textContent = `${speed.toFixed(1)} m/s`;

    // Crosshair responds subtly to high speed or parkour action
    if (isSpecialMove || speed > 10.5) {
      this.crosshairEl.classList.add('active');
    } else {
      this.crosshairEl.classList.remove('active');
    }

    // Subtle edge speed vignette when flying fast (disabled if reduceMotion is on)
    if (reduceMotion) {
      this.speedOverlay.style.opacity = '0';
    } else {
      const rush = Math.max(0, Math.min(1, (speed - 9.5) / 10.0));
      this.speedOverlay.style.opacity = (rush * 0.55).toFixed(3);
    }

    // Action prompt ([E] VAULT / [E] RIDE ZIPLINE)
    if (prompt) {
      this.actionPromptEl.innerHTML = `<span class="prompt-key">${prompt.key}</span><span class="prompt-label">${prompt.label}</span>`;
      this.actionPromptEl.classList.add('visible');
    } else {
      this.actionPromptEl.classList.remove('visible');
    }

    // Contextual hint bar
    if (hint) {
      this.hintEl.textContent = hint;
      this.hintEl.classList.add('visible');
    } else {
      this.hintEl.classList.remove('visible');
    }

    // Banner decay
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerEl.classList.remove('visible');
      }
    }
  }
}
