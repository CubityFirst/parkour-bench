import { formatTime } from '../game/GameState';

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** In-run overlay: timer, checkpoint toast, contextual hint and screen flashes. */
export class HUD {
  private root = el('hud');
  private timer = el('timer');
  private section = el('section');
  private toast = el('toast');
  private hintBox = el('hint');
  private prompt = el('prompt');
  private fade = el('fade');
  private speed = el('speedbar');
  private lines = el('speedlines');
  private toastTimer = 0;
  private hintText = '';

  show(visible: boolean): void {
    this.root.classList.toggle('hidden', !visible);
  }

  update(time: number, section: string, speed: number, rush: number, dt: number): void {
    this.timer.textContent = formatTime(time);
    this.section.textContent = section;
    this.speed.style.transform = `scaleX(${Math.min(1, speed / 16)})`;
    this.lines.style.opacity = String(rush);
    if (this.toastTimer > 0 && (this.toastTimer -= dt) <= 0) this.toast.classList.remove('show');
  }

  hint(text: string): void {
    if (text === this.hintText) return;
    this.hintText = text;
    if (text) this.hintBox.textContent = text;
    this.hintBox.classList.toggle('show', text !== '');
  }

  notify(title: string, detail: string): void {
    this.toast.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = title;
    const span = document.createElement('span');
    span.textContent = detail;
    this.toast.append(strong, span);
    this.toast.classList.add('show');
    this.toastTimer = 2.2;
  }

  clearToast(): void {
    this.toastTimer = 0;
    this.toast.classList.remove('show');
  }

  captureMouse(visible: boolean): void {
    this.prompt.classList.toggle('hidden', !visible);
  }

  flash(): void {
    this.fade.classList.remove('flash');
    void this.fade.offsetWidth;
    this.fade.classList.add('flash');
  }
}
