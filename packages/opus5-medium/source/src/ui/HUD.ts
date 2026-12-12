import { formatTime } from '../game/GameState';

const $ = (id: string) => document.getElementById(id) as HTMLElement;

/** Thin wrapper over the HUD DOM. Everything is text/opacity updates — no layout churn. */
export class HUD {
  private root = $('hud');
  private timer = $('timer');
  private best = $('best-time');
  private speedValue = $('speed-value');
  private speedFill = $('speed-fill');
  private section = $('section-label');
  private stateLabel = $('state-label');
  private hint = $('hint');
  private toastEl = $('toast');
  private speedlines = $('speedlines');
  private flashEl = $('damage-flash');

  private toastTimer = 0;
  private hintTimer = 0;
  private lastTimerText = '';
  private lastSpeed = -1;

  setVisible(v: boolean) { this.root.classList.toggle('hidden', !v); }

  setTime(seconds: number) {
    const text = formatTime(seconds);
    if (text !== this.lastTimerText) {
      this.timer.textContent = text;
      this.lastTimerText = text;
    }
  }

  setBest(seconds: number | null) {
    this.best.textContent = seconds === null ? 'BEST —' : `BEST ${formatTime(seconds)}`;
  }

  setSpeed(metresPerSecond: number) {
    const kmh = Math.round(metresPerSecond * 3.6);
    if (kmh !== this.lastSpeed) {
      this.speedValue.textContent = String(kmh);
      this.lastSpeed = kmh;
    }
    const pct = Math.min(100, (metresPerSecond / 15) * 100);
    this.speedFill.style.width = pct + '%';
    this.speedFill.classList.toggle('fast', metresPerSecond > 10.6);
    this.speedlines.style.opacity = String(Math.max(0, Math.min(0.9, (metresPerSecond - 9.5) / 6)));
  }

  setSection(index: number, total: number) {
    this.section.textContent = `SECTION ${index} / ${total}`;
  }

  setState(text: string) {
    if (this.stateLabel.textContent !== text) this.stateLabel.textContent = text;
    this.stateLabel.classList.toggle('on', text !== '');
  }

  showHint(text: string, duration = 4.5) {
    this.hint.innerHTML = text;
    this.hint.classList.add('on');
    this.hintTimer = duration;
  }

  hideHint() {
    this.hint.classList.remove('on');
    this.hintTimer = 0;
  }

  toast(text: string, duration = 1.6) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('on');
    this.toastTimer = duration;
  }

  flash() {
    this.flashEl.classList.add('on');
    requestAnimationFrame(() => requestAnimationFrame(() => this.flashEl.classList.remove('on')));
  }

  update(dt: number) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('on');
    }
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.hint.classList.remove('on');
    }
  }
}
