import { formatTime } from '../game/GameState';
import { byId } from './dom';

/** In-game overlay: timer, section name and hint, checkpoint toast, speed readout. */
export class HUD {
  private readonly root = byId('hud');
  private readonly timerEl = byId('timer');
  private readonly sectionEl = byId('section');
  private readonly hintEl = byId('hint');
  private readonly toastEl = byId('checkpoint');
  private readonly speedEl = byId('speed');
  private readonly fadeEl = byId('fade');
  private toastTimer = 0;
  private fadeTimer = 0;
  private currentSection = '';

  show(): void {
    this.root.classList.remove('hidden');
  }

  hide(): void {
    this.root.classList.add('hidden');
  }

  setTime(seconds: number): void {
    this.timerEl.textContent = formatTime(seconds);
  }

  setSpeed(metresPerSecond: number): void {
    this.speedEl.textContent = `${metresPerSecond.toFixed(1)} M/S`;
  }

  /** Updates the section name and hint only when the section changes. */
  setSection(name: string, hint: string): void {
    if (name === this.currentSection) return;
    this.currentSection = name;
    this.sectionEl.textContent = name;
    this.hintEl.textContent = hint;
  }

  /** Shows a short centred message, such as a checkpoint notice. */
  flash(text: string): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), 2200);
  }

  /** Quick dark fade used when respawning. */
  fade(): void {
    this.fadeEl.classList.add('on');
    window.clearTimeout(this.fadeTimer);
    this.fadeTimer = window.setTimeout(() => this.fadeEl.classList.remove('on'), 180);
  }
}
