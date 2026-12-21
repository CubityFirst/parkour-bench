/** The in-run overlay: clock, section, crosshair, hints, prompts and fades. */

import { formatTime } from '../game/GameState.ts';
import { el, keycap } from './dom.ts';

export class HUD {
  readonly element: HTMLElement;
  private readonly clock = el('div', { class: 'hud-clock' }, '00:00.00');
  private readonly best = el('div', { class: 'hud-best' });
  private readonly sectionNumber = el('span', { class: 'hud-section-number' });
  private readonly sectionName = el('span', { class: 'hud-section-name' });
  private readonly progress = el('div', { class: 'hud-progress' });
  private readonly toast = el('div', { class: 'hud-toast', role: 'status' });
  private readonly hint = el('div', { class: 'hud-hint' });
  private readonly prompt = el('div', { class: 'hud-prompt' });
  private readonly speed = el('div', { class: 'hud-speed-fill' });
  private readonly veil = el('div', { class: 'hud-veil' });
  private hintText = '';
  private promptText = '';
  private toastTimer = 0;
  private shownClock = '';

  constructor(sections: number) {
    for (let i = 0; i < sections; i++) this.progress.append(el('i'));
    this.element = el(
      'div',
      { class: 'hud', hidden: '' },
      el('div', { class: 'hud-top-left' }, this.clock, this.best),
      el('div', { class: 'hud-top-right' }, el('div', { class: 'hud-section' }, this.sectionNumber, this.sectionName), this.progress),
      el('div', { class: 'hud-crosshair' }),
      this.toast,
      this.prompt,
      this.hint,
      el('div', { class: 'hud-speed' }, el('span', {}, 'MOMENTUM'), el('div', { class: 'hud-speed-track' }, this.speed)),
    );
  }

  /** The fade sits outside the HUD so it can cover the screen on its own. */
  get fadeLayer(): HTMLElement {
    return this.veil;
  }

  show(visible: boolean): void {
    this.element.hidden = !visible;
  }

  setClock(seconds: number): void {
    const text = formatTime(seconds);
    if (text !== this.shownClock) this.clock.textContent = this.shownClock = text;
  }

  setBest(best: number | null): void {
    this.best.textContent = best === null ? 'NO BEST YET' : `BEST ${formatTime(best)}`;
  }

  setSection(index: number, name: string): void {
    this.sectionNumber.textContent = String(index + 1).padStart(2, '0');
    this.sectionName.textContent = name.toUpperCase();
    Array.from(this.progress.children).forEach((bar, i) => {
      bar.className = i < index ? 'done' : i === index ? 'current' : '';
    });
  }

  announce(title: string, detail: string): void {
    this.toast.replaceChildren(el('strong', {}, title), el('span', {}, detail));
    this.toast.classList.add('visible');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove('visible'), 2200);
  }

  clearAnnouncement(): void {
    window.clearTimeout(this.toastTimer);
    this.toast.classList.remove('visible');
  }

  setHint(keys: string[], text: string): void {
    const signature = `${keys.join('+')} ${text}`;
    if (signature === this.hintText) return;
    this.hintText = signature;
    if (text) this.hint.replaceChildren(...keys.map(keycap), el('span', {}, text));
    this.hint.classList.toggle('visible', Boolean(text));
  }

  setPrompt(key: string, label: string): void {
    const signature = key + label;
    if (signature === this.promptText) return;
    this.promptText = signature;
    if (label) this.prompt.replaceChildren(keycap(key), el('span', {}, label));
    this.prompt.classList.toggle('visible', Boolean(label));
  }

  setSpeed(fraction: number): void {
    this.speed.style.transform = `scaleX(${Math.min(1, Math.max(0, fraction)).toFixed(3)})`;
    this.speed.classList.toggle('full', fraction > 0.82);
  }

  /** 0 is clear, 1 is white-out; used when respawning. */
  setFade(amount: number): void {
    this.veil.style.opacity = amount.toFixed(3);
  }
}
