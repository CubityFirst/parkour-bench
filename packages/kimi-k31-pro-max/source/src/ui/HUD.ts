import { PlayerController } from '../player/PlayerController';
import { formatTime } from '../player/PlayerPhysics';

export interface HUDData {
  time: number;
  checkpoint: number;
  checkpoints: number;
  progress: number;
  section: string;
  hint: string;
}

export class HUD {
  private readonly root = this.get('hud');
  private readonly timer = this.get('hud-timer');
  private readonly speed = this.get('speed-value');
  private readonly speedBar = this.get('speed-bar');
  private readonly section = this.get('section-label');
  private readonly progress = this.get('route-progress');
  private readonly checkpoint = this.get('checkpoint-count');
  private readonly hint = this.get('context-hint');
  private readonly toast = this.get('checkpoint-toast');
  private readonly action = this.get('action-label');
  private readonly crosshair = this.get('crosshair');
  private readonly speedLines = this.get('speed-lines');
  private toastTimeout = 0;
  private lastHint = '';

  show(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  update(player: PlayerController, data: HUDData, reducedMotion: boolean): void {
    this.timer.textContent = formatTime(data.time);
    this.speed.textContent = String(Math.round(player.speed * 3.6)).padStart(2, '0');
    this.speedBar.style.transform = `scaleX(${Math.min(1, player.speed / 13)})`;
    this.section.textContent = data.section;
    this.progress.style.transform = `scaleX(${Math.max(0, Math.min(1, data.progress))})`;
    this.checkpoint.textContent = `${String(data.checkpoint).padStart(2, '0')} / ${String(data.checkpoints).padStart(2, '0')}`;
    if (data.hint !== this.lastHint) {
      this.hint.innerHTML = data.hint;
      this.lastHint = data.hint;
    }
    this.hint.classList.toggle('faded', data.hint.length === 0);
    const labels: Record<string, string> = {
      slide: 'LOW PROFILE', vault: 'VAULT', mantle: 'LEDGE RECOVERY', wallrun: 'WALL RUN', air: '', run: '',
    };
    this.action.textContent = labels[player.action];
    this.action.classList.toggle('visible', Boolean(labels[player.action]));
    this.crosshair.classList.toggle('active', player.action === 'wallrun' || player.action === 'vault');
    const intensity = reducedMotion ? 0 : Math.max(0, (player.speed - 8) / 6);
    this.speedLines.style.opacity = String(Math.min(0.32, intensity * 0.32));
  }

  notifyCheckpoint(name: string, index: number): void {
    window.clearTimeout(this.toastTimeout);
    this.toast.innerHTML = `<span class="toast-kicker">CHECKPOINT ${String(index).padStart(2, '0')}</span><strong>${name}</strong>`;
    this.toast.classList.remove('show');
    void this.toast.offsetWidth;
    this.toast.classList.add('show');
    this.toastTimeout = window.setTimeout(() => this.toast.classList.remove('show'), 2800);
  }

  notifyRespawn(): void {
    this.toast.innerHTML = '<span class="toast-kicker">LINE BROKEN</span><strong>CHECKPOINT RESTORED</strong>';
    this.toast.classList.add('show');
    this.toastTimeout = window.setTimeout(() => this.toast.classList.remove('show'), 2200);
    const fade = this.get('respawn-flash');
    fade.classList.remove('flash');
    void fade.offsetWidth;
    fade.classList.add('flash');
  }

  private get(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) throw new Error(`Missing HUD element #${id}`);
    return element;
  }
}
