import { GameState } from '../game/GameState';
import { PlayerHudSnapshot } from '../player/PlayerController';

export class HUD {
  private readonly root = document.getElementById('hud')!;
  private readonly timerEl = document.getElementById('timer-value')!;
  private readonly sectionEl = document.getElementById('section-label')!;
  private readonly speedEl = document.getElementById('speed-value')!;
  private readonly stateEl = document.getElementById('state-badge')!;
  private readonly toastEl = document.getElementById('checkpoint-toast')!;
  private readonly hintBanner = document.getElementById('hint-banner')!;
  private readonly hintText = document.getElementById('hint-text')!;

  private toastTimer = 0;

  public setVisible(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  public update(elapsedMs: number, section: string, player: PlayerHudSnapshot, dt: number): void {
    this.timerEl.textContent = GameState.formatTime(elapsedMs);
    this.sectionEl.textContent = section;
    this.speedEl.textContent = player.speed.toFixed(1);
    this.stateEl.textContent = player.stateLabel;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastEl.classList.add('hidden');
      }
    }
  }

  public showCheckpointToast(label = 'CHECKPOINT REACHED'): void {
    this.toastEl.textContent = label;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = 2.4;
  }

  public setHint(text: string | null): void {
    if (!text) {
      this.hintBanner.classList.add('hidden');
    } else {
      this.hintText.textContent = text;
      this.hintBanner.classList.remove('hidden');
    }
  }
}
