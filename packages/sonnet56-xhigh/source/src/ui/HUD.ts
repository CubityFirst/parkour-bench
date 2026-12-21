import { formatTime } from '../game/GameState.ts';

const element = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

/** The in-run overlay. Values are only written to the DOM when they change. */
export class HUD {
  private readonly root = element('hud');
  private readonly timer = element('hud-timer');
  private readonly best = element('hud-best');
  private readonly section = element('hud-section');
  private readonly toast = element('hud-toast');
  private readonly hint = element('hud-hint');
  private readonly speed = element('hud-speed');
  private readonly fill = element('hud-speed-fill');
  private readonly cache = new Map<HTMLElement, string>();
  private toastLeft = 0;

  show(visible: boolean): void {
    this.root.hidden = !visible;
  }

  setTimer(seconds: number): void {
    this.text(this.timer, formatTime(seconds));
  }

  setBest(seconds: number | null): void {
    this.text(this.best, seconds === null ? '' : `Best ${formatTime(seconds)}`);
  }

  setSection(name: string): void {
    this.text(this.section, name);
  }

  setSpeed(metresPerSecond: number, momentum: number): void {
    this.text(this.speed, String(Math.round(metresPerSecond * 3.6)));
    const width = `${Math.round(Math.min(1, metresPerSecond / 12) * 100)}%`;
    if (this.fill.style.width !== width) this.fill.style.width = width;
    this.fill.classList.toggle('hot', momentum > 0.85);
  }

  setHint(text: string): void {
    if (this.text(this.hint, text)) this.hint.classList.toggle('visible', text !== '');
  }

  notify(title: string, detail = '', seconds = 2.2): void {
    this.toast.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = title;
    this.toast.append(strong);
    if (detail) {
      const small = document.createElement('span');
      small.textContent = detail;
      this.toast.append(small);
    }
    this.toast.classList.add('visible');
    this.toastLeft = seconds;
  }

  clearToast(): void {
    this.toastLeft = 0;
    this.toast.classList.remove('visible');
  }

  update(dt: number): void {
    if (this.toastLeft <= 0) return;
    this.toastLeft -= dt;
    if (this.toastLeft <= 0) this.toast.classList.remove('visible');
  }

  private text(target: HTMLElement, value: string): boolean {
    if (this.cache.get(target) === value) return false;
    this.cache.set(target, value);
    target.textContent = value;
    return true;
  }
}
